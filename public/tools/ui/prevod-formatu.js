// prevod-formatu: uživatelské rozhraní nástroje (výpočty postupně do core/prevod-formatu/logic.js)
import { root, val, field, select, panel, escapeHtml } from '../kit.js';

// Převod dat mezi formáty. CSV a TSV pracují se seznamem objektů (první řádek = názvy sloupců).
const FORMATS = [['json','JSON','application/json'],['yaml','YAML','application/yaml'],['csv','CSV','text/csv'],['csv-semicolon','CSV se středníkem (Excel)','text/csv'],['tsv','TSV','text/tab-separated-values'],['xml','XML','application/xml'],['query','Query string (URL)','text/plain']];

const typed = s => /^-?(0|[1-9]\d*)(\.\d+)?$/.test(s) ? Number(s) : s === 'true' ? true : s === 'false' ? false : s;

function parseDelimited(text, sep) {
  const rows = []; let cells = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c !== '"') cell += c; else if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"' && !cell) quoted = true;
    else if (c === sep) { cells.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; cells.push(cell); rows.push(cells); cells = []; cell = ''; }
    else cell += c;
  }
  if (cell || cells.length) { cells.push(cell); rows.push(cells); }
  const [head = [], ...body] = rows.filter(r => r.some(Boolean));
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, typed(r[i] ?? '')])));
}

function toDelimited(data, sep) {
  const list = Array.isArray(data) ? data : [data];
  const cell = v => { const s = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return s.includes(sep) || /["\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
  if (list.every(Array.isArray)) return list.map(r => r.map(cell).join(sep)).join('\n');
  const head = [...new Set(list.flatMap(r => r && typeof r === 'object' ? Object.keys(r) : ['hodnota']))];
  return [head, ...list.map(r => head.map(h => r && typeof r === 'object' ? r[h] : r))].map(r => r.map(cell).join(sep)).join('\n');
}

function fromXml(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.querySelector('parsererror')) throw Error('Neplatné XML.');
  const convert = el => {
    const obj = {}, text = [...el.childNodes].filter(n => n.nodeType === 3 || n.nodeType === 4).map(n => n.nodeValue).join('').trim();
    if (!el.children.length && !el.attributes.length) return typed(text);
    for (const a of el.attributes) obj[`@${a.name}`] = typed(a.value);
    for (const c of el.children) obj[c.tagName] = Object.hasOwn(obj, c.tagName) ? [].concat(obj[c.tagName], [convert(c)]) : convert(c);
    if (text) obj['#text'] = typed(text);
    return obj;
  };
  return { [doc.documentElement.tagName]: convert(doc.documentElement) };
}

function toXml(data) {
  const name = n => String(n).replace(/[^\w.-]/g, '_').replace(/^(?=[\d.-]|$)/, '_');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' })[c]);
  const node = (tag, v, pad) => {
    if (Array.isArray(v)) return v.map(x => node(tag, x, pad)).join('');
    if (!v || typeof v !== 'object') return `${pad}<${tag}>${v === null || v === undefined ? '' : esc(v)}</${tag}>\n`;
    const entries = Object.entries(v), attrs = entries.filter(([k]) => k.startsWith('@')).map(([k, x]) => ` ${name(k.slice(1))}="${esc(x)}"`).join('');
    const kids = entries.filter(([k]) => !k.startsWith('@') && k !== '#text'), text = v['#text'] === undefined ? '' : esc(v['#text']);
    return kids.length ? `${pad}<${tag}${attrs}>\n${text ? `${pad}  ${text}\n` : ''}${kids.map(([k, x]) => node(name(k), x, `${pad}  `)).join('')}${pad}</${tag}>\n` : `${pad}<${tag}${attrs}>${text}</${tag}>\n`;
  };
  const keys = data && typeof data === 'object' && !Array.isArray(data) ? Object.keys(data) : [];
  const body = keys.length === 1 && !keys[0].startsWith('@') && !Array.isArray(data[keys[0]]) ? node(name(keys[0]), data[keys[0]], '') : node('root', Array.isArray(data) ? { item: data } : data, '');
  return `<?xml version="1.0" encoding="UTF-8"?>\n${body}`.trimEnd();
}

export default async function formatConverter() {
  const sample = '[\n  { "nastroj": "Kalkulačka", "adresa": "kalkulacka.indigostudio.cz", "oblibeny": true },\n  { "nastroj": "QR kód", "adresa": "qr-kod.indigostudio.cz", "oblibeny": false }\n]';
  root.innerHTML=panel(`<div class="grid">${select('from','Z formátu',[['auto','Rozpoznat automaticky'],...FORMATS])}${select('to','Na formát',FORMATS)}</div><label class="field" style="margin-top:1rem"><span>Vstup</span><textarea id="input" class="code" spellcheck="false">${escapeHtml(sample)}</textarea></label><div class="actions"><button id="swap" class="button secondary">Prohodit vstup a výsledek</button></div><label class="field" style="margin-top:1rem"><span>Výsledek</span><textarea id="output" class="code" readonly spellcheck="false"></textarea></label><div class="actions"><button id="copy" class="button">Kopírovat výsledek</button><button id="download" class="button secondary">Stáhnout</button><span id="status" class="status" role="status"></span></div>`)+'<p class="note">Převod probíhá ve vašem prohlížeči. CSV a TSV převádí seznam objektů na řádky, vnořené hodnoty zapíše jako JSON. U XML se atributy značí @ a text prvku #text.</p>';
  const yaml = await import('../js-yaml.js');
  const input = document.querySelector('#input'), output = document.querySelector('#output'), status = document.querySelector('#status'), label = id => FORMATS.find(f => f[0] === id)?.[1] || id;
  document.querySelector('#to').value = 'yaml';
  const detect = text => { const t = text.trim(), first = t.split('\n')[0]; if (/^[[{]/.test(t)) return 'json'; if (t.startsWith('<')) return 'xml'; if (!t.includes('\n') && (/^https?:\/\/\S*\?/.test(t) || /^\??[^\s:=&]+=\S*(&|$)/.test(t))) return 'query'; if (first.includes('\t')) return 'tsv'; if (t.includes('\n') && /[,;]/.test(first) && !/^\s*-|:\s/.test(first)) return 'csv'; return 'yaml'; };
  const parse = {
    json: t => JSON.parse(t), yaml: t => yaml.load(t), xml: fromXml, tsv: t => parseDelimited(t, '\t'),
    csv: t => { const first = t.trim().split('\n')[0]; return parseDelimited(t.trim(), first.split(';').length > first.split(',').length ? ';' : ','); },
    query: t => { const obj = {}; for (const [k, v] of new URLSearchParams(t.trim().replace(/^[^?]*\?/, '').replace(/#.*$/, ''))) obj[k] = Object.hasOwn(obj, k) ? [].concat(obj[k], typed(v)) : typed(v); return obj; },
  };
  parse['csv-semicolon'] = parse.csv;
  const serialize = {
    json: d => JSON.stringify(d, null, 2) ?? '', yaml: d => yaml.dump(d, { lineWidth: -1, noRefs: true }).trimEnd(), xml: toXml,
    csv: d => toDelimited(d, ','), 'csv-semicolon': d => toDelimited(d, ';'), tsv: d => toDelimited(d, '\t'),
    query: d => { if (!d || typeof d !== 'object' || Array.isArray(d)) throw Error('Query string potřebuje objekt s klíči a hodnotami.'); const p = new URLSearchParams(); for (const [k, v] of Object.entries(d)) for (const x of [].concat(v)) p.append(k, x && typeof x === 'object' ? JSON.stringify(x) : x ?? ''); return p.toString(); },
  };
  let detected;
  const convert = () => {
    const text = input.value;
    status.classList.remove('error');
    if (!text.trim()) { output.value = ''; status.textContent = ''; return; }
    detected = val('from') === 'auto' ? detect(text) : val('from');
    let data;
    try { data = parse[detected](text); }
    catch (error) { output.value = ''; status.classList.add('error'); status.textContent = `Vstup se nepodařilo přečíst jako ${label(detected)}: ${error.message}`; return; }
    try { output.value = serialize[val('to')](data); status.textContent = val('from') === 'auto' ? `Rozpoznaný vstup: ${label(detected)}.` : ''; }
    catch (error) { output.value = ''; status.classList.add('error'); status.textContent = `Převod na ${label(val('to'))} se nezdařil: ${error.message}`; }
  };
  input.addEventListener('input', convert);
  root.addEventListener('change', convert);
  document.querySelector('#swap').onclick = () => { const to = val('to'); input.value = output.value; document.querySelector('#to').value = detected && detected !== to ? detected : 'json'; document.querySelector('#from').value = to; convert(); };
  document.querySelector('#copy').onclick = async () => { try { await navigator.clipboard.writeText(output.value); status.textContent = 'Zkopírováno.'; } catch { status.textContent = 'Kopírování se nezdařilo.'; } };
  document.querySelector('#download').onclick = () => { const [id, , type] = FORMATS.find(f => f[0] === val('to')), url = URL.createObjectURL(new Blob([output.value], { type })), a = document.createElement('a'); a.href = url; a.download = `prevod.${{ yaml: 'yaml', xml: 'xml', json: 'json', tsv: 'tsv', query: 'txt' }[id] || 'csv'}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  convert();
}
