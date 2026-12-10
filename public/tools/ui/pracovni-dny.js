// Pracovní dny: rozhraní nástroje. Výpočet je v core/pracovni-dny/logic.js, české státní svátky
// v data/cz-svatky.json, texty v core/pracovni-dny/texts.json (cs, en, vi).
// Datum rovné dnešku se ukládá jako „today“, takže se příště doplní nový dnešek.
import { root, nf, val, out, field, panel, result, updateOnInput, today, locale, loadJson, toolState, texts, memoryNote } from '../kit.js';
import { workingDays } from '../core/pracovni-dny/logic.js';

// Tvar podle čísla (1 pracovní den / 2 pracovní dny / 5 pracovních dnů): klíče <key>_one|few|many|other.
// Místní pomocník; kandidát do kit.js, až ho bude potřebovat víc nástrojů.
const pluralRules = new Intl.PluralRules(locale);
const plural = (t, key, n) => t(`${key}_${pluralRules.select(n)}`, { n: nf.format(n) });

const resolve = value => (value === 'today' ? today() : value);
const relative = value => (value === today() ? 'today' : value);

export default async function workdays() {
  const [{ state, save }, data, t] = await Promise.all([
    toolState('pracovni-dny'),
    loadJson('/tools/data/cz-svatky.json'),
    texts('pracovni-dny'),
  ]);

  root.innerHTML = panel(
    '<div class="grid">' +
    field('start', t('start'), resolve(state.start), 'date') +
    field('end', t('end'), resolve(state.end), 'date') +
    '</div>' +
    '<label class="field" style="margin-top:1rem"><span>' +
    `<input id="holidays" type="checkbox"${state.holidays ? ' checked' : ''} style="width:auto;min-height:0"> ${t('holidays')}` +
    `</span></label>${result()}`,
  ) + `<p class="note">${t('note')}</p>`;

  updateOnInput(() => {
    const holidays = document.querySelector('#holidays').checked;
    const input = { start: val('start'), end: val('end'), holidays };
    save({ start: relative(input.start), end: relative(input.end), holidays: holidays ? 1 : 0 });
    const outcome = workingDays(input, data);
    out(outcome.error ? t(outcome.error) : plural(t, 'count', outcome.count));
  });
  memoryNote('nastroje:pracovni-dny');
}
