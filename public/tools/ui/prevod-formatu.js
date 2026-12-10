// Převod formátů: rozhraní nástroje. Rozpoznání, CSV/TSV, XML a query string jsou
// v core/prevod-formatu/logic.js, YAML dodává knihovna js-yaml, texty v texts.json (cs, en, vi).
// Pamatuje si jen volbu formátů; vložená data se nikdy neukládají ani nenesou v adrese.
import { root, val, select, panel, escapeHtml, toolState, memoryNote, texts } from '../kit.js';
import { FORMATS, MIME, EXTENSION, detectFormat, parse, serialize } from '../core/prevod-formatu/logic.js';

export default async function formatConverter() {
  const [{ state, save }, t] = await Promise.all([toolState('prevod-formatu'), texts('prevod-formatu')]);
  const formats = FORMATS.map(id => [id, t(`format.${id}`)]);
  const label = id => t(`format.${id}`);

  root.innerHTML = panel(
    `<div class="grid">${select('from', t('from'), [['auto', t('auto')], ...formats])}${select('to', t('to'), formats)}</div>` +
    `<label class="field" style="margin-top:1rem"><span>${t('input')}</span><textarea id="input" class="code" spellcheck="false">${escapeHtml(t('sample'))}</textarea></label>` +
    `<div class="actions"><button id="swap" class="button secondary">${t('swap')}</button></div>` +
    `<label class="field" style="margin-top:1rem"><span>${t('output')}</span><textarea id="output" class="code" readonly spellcheck="false"></textarea></label>` +
    `<div class="actions"><button id="copy" class="button">${t('copy')}</button><button id="download" class="button secondary">${t('download')}</button><span id="status" class="status" role="status"></span></div>`,
  ) + `<p class="note">${t('note')}</p>`;

  const yaml = await import('../js-yaml.js');
  const input = document.querySelector('#input');
  const output = document.querySelector('#output');
  const status = document.querySelector('#status');
  const fromSelect = document.querySelector('#from');
  const toSelect = document.querySelector('#to');
  fromSelect.value = state.from;
  toSelect.value = state.to;
  const options = { yaml, valueHeader: t('valueHeader') };
  // důvod chyby: náš kód má vlastní text, chyby JSON a YAML hlásí knihovna
  const reason = error => (error.code ? t(error.code) : error.message);
  const fail = message => {
    output.value = '';
    status.classList.add('error');
    status.textContent = message;
  };

  let detected;
  const convert = () => {
    const text = input.value;
    status.classList.remove('error');
    if (!text.trim()) {
      output.value = '';
      status.textContent = '';
      return;
    }
    detected = state.from === 'auto' ? detectFormat(text) : state.from;
    let data;
    try {
      data = parse(text, detected, options);
    } catch (error) {
      fail(t('parseFailed', { format: label(detected), reason: reason(error) }));
      return;
    }
    try {
      output.value = serialize(data, state.to, options);
      status.textContent = state.from === 'auto' ? t('detected', { format: label(detected) }) : '';
    } catch (error) {
      fail(t('serializeFailed', { format: label(state.to), reason: reason(error) }));
    }
  };
  const update = () => {
    state.from = val('from');
    state.to = val('to');
    save(state);
    convert();
  };

  input.addEventListener('input', convert);
  root.addEventListener('change', event => {
    if (event.target === fromSelect || event.target === toSelect) update();
    else convert();
  });
  // výsledek se stane vstupem; cílem je původní (rozpoznaný) vstupní formát, jinak JSON
  document.querySelector('#swap').addEventListener('click', () => {
    const to = state.to;
    input.value = output.value;
    toSelect.value = detected && detected !== to ? detected : 'json';
    fromSelect.value = to;
    update();
  });
  document.querySelector('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = t('copied');
    } catch {
      status.textContent = t('copyFailed');
    }
  });
  document.querySelector('#download').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([output.value], { type: MIME[state.to] }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${t('fileName')}.${EXTENSION[state.to]}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  convert();
  memoryNote('nastroje:prevod-formatu');
}
