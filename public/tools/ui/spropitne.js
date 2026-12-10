// Spropitné: rozhraní nástroje. Výpočet je v core/spropitne/logic.js,
// texty v core/spropitne/texts.json (cs, en, vi).
import { root, money, num, out, row, field, panel, result, updateOnInput, toolState, memoryNote, texts } from '../kit.js';
import { split } from '../core/spropitne/logic.js';

export default async function tip() {
  const [{ state, save }, t] = await Promise.all([toolState('spropitne'), texts('spropitne')]);

  root.innerHTML = panel(
    '<div class="grid three">' +
    field('bill', t('bill'), state.bill) +
    field('percent', t('percent'), state.percent) +
    field('people', t('people'), state.people, 'number', 'min="1" step="1"') +
    `</div>${result()}`,
  );

  updateOnInput(() => {
    state.bill = num('bill');
    state.percent = num('percent');
    state.people = num('people');
    const { tip, total, perPerson } = split(state);
    out(money(perPerson), row(t('tip'), money(tip)) + row(t('total'), money(total)) + row(t('perPerson'), money(perPerson)));
    save(state);
  });
  memoryNote('nastroje:spropitne');
}
