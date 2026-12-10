// Datum: rozhraní nástroje. Výpočet je v core/datum/logic.js, texty v core/datum/texts.json
// (cs, en, vi). Datum rovné dnešku se ukládá jako „today“, takže se příště doplní nový dnešek.
import { root, nf, num, val, out, row, field, panel, result, updateOnInput, today, locale, toolState, texts, memoryNote } from '../kit.js';
import { calculate } from '../core/datum/logic.js';

// Tvar podle čísla (1 den / 2 dny / 5 dní): klíče <key>_one|few|many|other v texts.json.

const resolve = value => (value === 'today' ? today() : value);
const relative = value => (value === today() ? 'today' : value);

export default async function dateTool() {
  const [{ state, save }, t] = await Promise.all([toolState('datum'), texts('datum')]);
  const longDate = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' });

  root.innerHTML = panel(
    '<div class="grid">' +
    field('start', t('start'), resolve(state.start), 'date') +
    field('end', t('end'), resolve(state.end), 'date') +
    field('shift', t('shift'), state.shift) +
    `</div>${result()}`,
  );

  updateOnInput(() => {
    const input = { start: val('start'), end: val('end'), shift: num('shift') };
    save({ start: relative(input.start), end: relative(input.end), shift: input.shift });
    const outcome = calculate(input);
    if (!outcome) return out(t('pick'));
    const shifted = outcome.shifted ? longDate.format(new Date(`${outcome.shifted}T12:00:00Z`)) : t('outOfRange');
    out(
      t.plural('days', Math.abs(outcome.days)),
      row(t('difference'), t(outcome.relation)) + row(t('shifted'), shifted),
    );
  });
  memoryNote('nastroje:datum');
}
