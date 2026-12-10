// Převod formátů: rozpoznání formátu, CSV/TSV, XML, query string a typy hodnot. Čisté funkce
// bez DOM a bez sítě. YAML čte a zapisuje knihovna js-yaml, kterou dodá volající (argument
// `yaml` s funkcemi load a dump); bez ní převod z YAML a do YAML skončí chybou yamlUnavailable.
//
// Data mezi formáty putují jako hodnoty JSON. CSV a TSV pracují se seznamem objektů
// (první řádek = názvy sloupců), u XML se atributy značí @ a text prvku #text.
// Chyby, které hlásíme sami, nesou kód (error.code); texty k nim jsou v texts.json.

export const FORMATS = ['json', 'yaml', 'csv', 'csv-semicolon', 'tsv', 'xml', 'query'];

// Typ souboru a přípona ke stažení
export const MIME = {
  json: 'application/json',
  yaml: 'application/yaml',
  csv: 'text/csv',
  'csv-semicolon': 'text/csv',
  tsv: 'text/tab-separated-values',
  xml: 'application/xml',
  query: 'text/plain',
};
export const EXTENSION = { json: 'json', yaml: 'yaml', csv: 'csv', 'csv-semicolon': 'csv', tsv: 'tsv', xml: 'xml', query: 'txt' };

const failure = code => Object.assign(new Error(code), { code });
const stripBom = text => (text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text);

/** Text buňky jako číslo nebo true/false, když tak vypadá; jinak beze změny. */
export function typed(text) {
  if (/^-?(0|[1-9]\d*)(\.\d+)?$/.test(text)) return Number(text);
  if (text === 'true') return true;
  if (text === 'false') return false;
  return text;
}

/** Odhad formátu vloženého textu. */
export function detectFormat(text) {
  const trimmed = stripBom(text).trim();
  const first = trimmed.split('\n')[0];
  if (/^[[{]/.test(trimmed)) return 'json';
  if (trimmed.startsWith('<')) return 'xml';
  if (!trimmed.includes('\n') && (/^https?:\/\/\S*\?/.test(trimmed) || /^\??[^\s:=&]+=\S*(&|$)/.test(trimmed))) return 'query';
  if (first.includes('\t')) return 'tsv';
  if (trimmed.includes('\n') && /[,;]/.test(first) && !/^\s*-|:\s/.test(first)) return 'csv';
  return 'yaml';
}

/** Oddělovač CSV podle prvního řádku: středník, když je ho víc než čárek. */
export function guessSeparator(text) {
  const first = stripBom(text).trim().split('\n')[0];
  return first.split(';').length > first.split(',').length ? ';' : ',';
}

/** CSV/TSV na seznam objektů; uvozovky, zdvojené uvozovky a konce řádků uvnitř uvozovek. */
export function parseDelimited(text, separator) {
  const rows = [];
  let cells = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && !cell) {
      quoted = true;
    } else if (c === separator) {
      cells.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      cells.push(cell);
      rows.push(cells);
      cells = [];
      cell = '';
    } else {
      cell += c;
    }
  }
  if (cell || cells.length) {
    cells.push(cell);
    rows.push(cells);
  }
  // prázdné řádky se vynechají; první neprázdný řádek jsou názvy sloupců
  const [head = [], ...body] = rows.filter(row => row.some(Boolean));
  return body.map(row => Object.fromEntries(head.map((name, i) => [name, typed(row[i] ?? '')])));
}

/**
 * Seznam objektů (nebo polí) na CSV/TSV. Vnořené hodnoty se zapíší jako JSON.
 * `valueHeader` je název sloupce pro seznam samotných hodnot (česky „hodnota“).
 */
export function toDelimited(data, separator, valueHeader = 'hodnota') {
  const list = Array.isArray(data) ? data : [data];
  const cell = value => {
    const text = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
    return text.includes(separator) || /["\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  if (list.every(Array.isArray)) return list.map(row => row.map(cell).join(separator)).join('\n');
  const isObject = row => row && typeof row === 'object';
  const head = [...new Set(list.flatMap(row => (isObject(row) ? Object.keys(row) : [valueHeader])))];
  const rows = list.map(row => head.map(name => (isObject(row) ? row[name] : row)));
  return [head, ...rows].map(row => row.map(cell).join(separator)).join('\n');
}

/** Query string (i celá adresa s ?) na objekt; opakovaný klíč dá seznam. */
export function parseQuery(text) {
  const result = {};
  const query = text.trim().replace(/^[^?]*\?/, '').replace(/#.*$/, '');
  for (const [key, value] of new URLSearchParams(query)) {
    result[key] = Object.hasOwn(result, key) ? [].concat(result[key], typed(value)) : typed(value);
  }
  return result;
}

/** Objekt na query string; seznam dá opakovaný klíč, vnořené hodnoty se zapíší jako JSON. */
export function toQuery(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw failure('queryNeedsObject');
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(data)) {
    for (const item of [].concat(value)) params.append(key, item && typeof item === 'object' ? JSON.stringify(item) : item ?? '');
  }
  return params.toString();
}

// ----- XML -----
// Vlastní malý parser (bez DOMParser, aby logika běžela i mimo prohlížeč): prvky, atributy,
// text, CDATA, komentáře, instrukce a DOCTYPE (přeskočí se), znakové entity. Nedobře
// utvořené XML (neuzavřený prvek, dva kořeny, neznámá entita…) skončí chybou invalidXml.

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decodeEntities(text) {
  return text.replace(/&(?:(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z_][\w.-]*);)?/g, (match, entity) => {
    if (!entity) throw failure('invalidXml');
    if (entity[0] === '#') {
      const code = entity[1] === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10);
      if (code > 0x10FFFF) throw failure('invalidXml');
      return String.fromCodePoint(code);
    }
    if (!Object.hasOwn(ENTITIES, entity)) throw failure('invalidXml');
    return ENTITIES[entity];
  });
}

/** XML na strom { name, attributes: [[název, hodnota]], children: [prvek | { text }] }. */
export function parseXml(source) {
  const text = stripBom(source);
  const stack = [];
  let root = null, i = 0;
  const fail = () => { throw failure('invalidXml'); };
  const skipTo = (end, from) => { const at = text.indexOf(end, from); if (at < 0) fail(); return at + end.length; };
  const name = () => {
    const match = /[^\s/>=<"'!?]+/y;
    match.lastIndex = i;
    const found = match.exec(text);
    if (!found) fail();
    i = match.lastIndex;
    return found[0];
  };
  const space = () => { while (/\s/.test(text[i] ?? '')) i++; };

  while (i < text.length) {
    if (text.startsWith('<?', i)) {
      i = skipTo('?>', i + 2);
    } else if (text.startsWith('<!--', i)) {
      i = skipTo('-->', i + 4);
    } else if (text.startsWith('<![CDATA[', i)) {
      if (!stack.length) fail();
      const end = text.indexOf(']]>', i + 9);
      if (end < 0) fail();
      stack.at(-1).children.push({ text: text.slice(i + 9, end) });
      i = end + 3;
    } else if (text.startsWith('<!DOCTYPE', i)) {
      if (root || stack.length) fail();
      // vnitřní podmnožina [ … ] může obsahovat znak >
      let depth = 0;
      for (i += 9; i < text.length; i++) {
        if (text[i] === '[') depth++;
        else if (text[i] === ']') depth--;
        else if (text[i] === '>' && depth <= 0) break;
      }
      if (i >= text.length) fail();
      i++;
    } else if (text.startsWith('</', i)) {
      i += 2;
      const tag = name();
      space();
      if (text[i] !== '>' || stack.at(-1)?.name !== tag) fail();
      i++;
      stack.pop();
    } else if (text[i] === '<') {
      i++;
      const element = { name: name(), attributes: [], children: [] };
      for (;;) {
        space();
        if (text[i] === '>' || text.startsWith('/>', i)) break;
        if (i >= text.length) fail();
        const attribute = name();
        space();
        if (text[i] !== '=') fail();
        i++;
        space();
        const quote = text[i];
        if (quote !== '"' && quote !== "'") fail();
        const end = text.indexOf(quote, i + 1);
        if (end < 0) fail();
        const raw = text.slice(i + 1, end);
        if (raw.includes('<') || element.attributes.some(([existing]) => existing === attribute)) fail();
        // normalizace hodnoty atributu podle XML: tabulátor a konce řádků = mezera
        element.attributes.push([attribute, decodeEntities(raw.replace(/[\t\n\r]/g, ' '))]);
        i = end + 1;
      }
      if (stack.length) stack.at(-1).children.push(element);
      else if (root) fail();
      else root = element;
      if (text[i] === '>') { stack.push(element); i++; }
      else i += 2;
    } else {
      const end = text.indexOf('<', i) < 0 ? text.length : text.indexOf('<', i);
      const raw = text.slice(i, end);
      if (stack.length) stack.at(-1).children.push({ text: decodeEntities(raw) });
      else if (raw.trim()) fail();
      i = end;
    }
  }
  if (stack.length || !root) fail();
  return root;
}

/** XML na data: { kořen: { "@atribut": …, potomek: …, "#text": … } }, opakované prvky = seznam. */
export function fromXml(text) {
  const convert = element => {
    const own = element.children.filter(child => 'text' in child).map(child => child.text).join('').trim();
    const children = element.children.filter(child => 'name' in child);
    if (!children.length && !element.attributes.length) return typed(own);
    const result = {};
    for (const [name, value] of element.attributes) result[`@${name}`] = typed(value);
    for (const child of children) {
      result[child.name] = Object.hasOwn(result, child.name) ? [].concat(result[child.name], [convert(child)]) : convert(child);
    }
    if (own) result['#text'] = typed(own);
    return result;
  };
  const root = parseXml(text);
  return { [root.name]: convert(root) };
}

/** Data na XML s odsazením dvěma mezerami; jediný klíč objektu je kořen, jinak <root>. */
export function toXml(data) {
  const name = key => String(key).replace(/[^\w.-]/g, '_').replace(/^(?=[\d.-]|$)/, '_');
  const escape = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const node = (tag, value, pad) => {
    if (Array.isArray(value)) return value.map(item => node(tag, item, pad)).join('');
    if (!value || typeof value !== 'object') return `${pad}<${tag}>${value === null || value === undefined ? '' : escape(value)}</${tag}>\n`;
    const entries = Object.entries(value);
    const attributes = entries.filter(([key]) => key.startsWith('@')).map(([key, item]) => ` ${name(key.slice(1))}="${escape(item)}"`).join('');
    const children = entries.filter(([key]) => !key.startsWith('@') && key !== '#text');
    const text = value['#text'] === undefined ? '' : escape(value['#text']);
    if (!children.length) return `${pad}<${tag}${attributes}>${text}</${tag}>\n`;
    return `${pad}<${tag}${attributes}>\n${text ? `${pad}  ${text}\n` : ''}${children.map(([key, item]) => node(name(key), item, `${pad}  `)).join('')}${pad}</${tag}>\n`;
  };
  const keys = data && typeof data === 'object' && !Array.isArray(data) ? Object.keys(data) : [];
  const body = keys.length === 1 && !keys[0].startsWith('@') && !Array.isArray(data[keys[0]])
    ? node(name(keys[0]), data[keys[0]], '')
    : node('root', Array.isArray(data) ? { item: data } : data, '');
  return `<?xml version="1.0" encoding="UTF-8"?>\n${body}`.trimEnd();
}

// ----- Převod -----

/** Text ve formátu `format` na data. Chyby JSON a YAML hlásí knihovna vlastní zprávou. */
export function parse(source, format, { yaml } = {}) {
  const text = stripBom(source);
  switch (format) {
    case 'json': return JSON.parse(text);
    case 'yaml':
      if (!yaml) throw failure('yamlUnavailable');
      return yaml.load(text);
    case 'xml': return fromXml(text);
    case 'tsv': return parseDelimited(text, '\t');
    // CSV s čárkou i se středníkem: oddělovač podle prvního řádku
    case 'csv':
    case 'csv-semicolon': return parseDelimited(text.trim(), guessSeparator(text));
    case 'query': return parseQuery(text);
    default: throw failure('unknownFormat');
  }
}

/** Data na text ve formátu `format`. */
export function serialize(data, format, { yaml, valueHeader } = {}) {
  switch (format) {
    case 'json': return JSON.stringify(data, null, 2) ?? '';
    case 'yaml':
      if (!yaml) throw failure('yamlUnavailable');
      return yaml.dump(data, { lineWidth: -1, noRefs: true }).trimEnd();
    case 'xml': return toXml(data);
    case 'csv': return toDelimited(data, ',', valueHeader);
    case 'csv-semicolon': return toDelimited(data, ';', valueHeader);
    case 'tsv': return toDelimited(data, '\t', valueHeader);
    case 'query': return toQuery(data);
    default: throw failure('unknownFormat');
  }
}

/**
 * Celý převod: { text, from ('auto' nebo formát), to } → { output, detected, error }.
 * error je null, nebo { stage: 'parse' | 'serialize', code }; code 'syntax' = chyba hlášená
 * knihovnou (JSON, YAML), jinak náš kód (invalidXml, queryNeedsObject…). Prázdný vstup = prázdný výstup.
 */
export function convert({ text, from = 'auto', to }, options = {}) {
  if (!text.trim()) return { output: '', detected: null, error: null };
  const detected = from === 'auto' ? detectFormat(text) : from;
  let data;
  try {
    data = parse(text, detected, options);
  } catch (error) {
    return { output: '', detected, error: { stage: 'parse', code: error.code || 'syntax' } };
  }
  try {
    return { output: serialize(data, to, options), detected, error: null };
  } catch (error) {
    return { output: '', detected, error: { stage: 'serialize', code: error.code || 'syntax' } };
  }
}
