// Čistá mzda: rozhraní nástroje. Výpočet je v core/cista-mzda/logic.js, sazby a hranice
// v data/cz-mzda-<rok>.json (roky podle manifestu), texty v core/cista-mzda/texts.json (cs, en, vi).
// Výchozí rok je „aktuální“: nejnovější rok s daty, který už začal; uloží se jen jiná volba.
import { root, money, num, val, out, row, field, select, panel, result, updateOnInput, escapeHtml, loadJson, today, toolState, memoryNote, texts } from '../kit.js';
import { netSalary, dataYear } from '../core/cista-mzda/logic.js';

export default async function salary() {
  const [{ manifest, state, save }, t] = await Promise.all([toolState('cista-mzda'), texts('cista-mzda')]);
  const years = manifest.inputs.properties.year.enum.filter(year => year !== 'current');
  const current = dataYear(years, today());
  const all = Object.fromEntries(await Promise.all(years.map(async year => [year, await loadJson(`/tools/data/cz-mzda-${year}.json`)])));
  const data = all[current];
  const link = (url, label) => `<a href="${escapeHtml(url)}">${t(label)}</a>`;
  const sources = [
    link(data.sources.tax, 'sourceTax'),
    link(data.sources.social, 'sourceSocial'),
    link(data.sources.health, 'sourceHealth'),
  ].join(' · ');

  root.innerHTML = panel(
    `<div class="grid">${field('gross', t('gross'), state.gross)}` +
    `${select('discount', t('declaration'), [['yes', t('signed')], ['no', t('unsigned')]])}` +
    `${select('year', t('year'), years.map(year => [year, year]))}</div>${result()}`,
  ) + `<p class="note"><span id="year-note"></span> ${sources}.</p>`;
  document.querySelector('#discount').value = state.declaration;
  document.querySelector('#year').value = state.year === 'current' ? current : state.year;

  const update = () => {
    state.gross = num('gross');
    state.declaration = val('discount');
    const year = val('year');
    state.year = year === current ? 'current' : year;
    document.querySelector('#year-note').textContent = t('note', { year });
    const { socialInsurance, healthInsurance, taxAdvance, net } = netSalary(state, all[year]);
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
