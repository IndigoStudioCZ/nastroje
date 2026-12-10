// Čistá mzda: rozhraní nástroje. Výpočet je v core/cista-mzda/logic.js, sazby a hranice
// v data/cz-mzda-2026.json, texty v core/cista-mzda/texts.json (cs, en, vi).
import { root, money, num, val, out, row, field, select, panel, result, updateOnInput, escapeHtml, loadJson, toolState, memoryNote, texts } from '../kit.js';
import { netSalary } from '../core/cista-mzda/logic.js';

export default async function salary() {
  const [{ state, save }, data, t] = await Promise.all([
    toolState('cista-mzda'),
    loadJson('/tools/data/cz-mzda-2026.json'),
    texts('cista-mzda'),
  ]);
  const link = (url, label) => `<a href="${escapeHtml(url)}">${t(label)}</a>`;
  const sources = [
    link(data.sources.tax, 'sourceTax'),
    link(data.sources.social, 'sourceSocial'),
    link(data.sources.health, 'sourceHealth'),
  ].join(' · ');

  root.innerHTML = panel(
    `<div class="grid">${field('gross', t('gross'), state.gross)}` +
    `${select('discount', t('declaration'), [['yes', t('signed')], ['no', t('unsigned')]])}</div>${result()}`,
  ) + `<p class="note">${t('note', { year: data.validFrom.slice(0, 4) })} ${sources}.</p>`;
  document.querySelector('#discount').value = state.declaration;

  const update = () => {
    state.gross = num('gross');
    state.declaration = val('discount');
    const { socialInsurance, healthInsurance, taxAdvance, net } = netSalary(state, data);
    out(
      money(net),
      row(t('social'), money(socialInsurance)) +
      row(t('health'), money(healthInsurance)) +
      row(t('taxAdvance'), money(taxAdvance)),
    );
    save(state);
  };
  updateOnInput(update);
  memoryNote('nastroje:cista-mzda');
}
