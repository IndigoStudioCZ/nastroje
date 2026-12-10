// Úroky: rozhraní nástroje. Výpočet je v core/uroky/logic.js,
// texty v core/uroky/texts.json (cs, en, vi).
import { root, money, num, val, out, row, field, select, panel, result, updateOnInput, toolState, memoryNote, texts } from '../kit.js';
import { interest } from '../core/uroky/logic.js';

export default async function interestTool() {
  const [{ state, save }, t] = await Promise.all([toolState('uroky'), texts('uroky')]);

  root.innerHTML = panel(
    `<div class="grid">${field('principal', t('principal'), state.principal)}` +
    `${field('rate', t('rate'), state.rate)}` +
    `${field('years', t('years'), state.years)}` +
    `${select('kind', t('kind'), [['compound', t('compound')], ['simple', t('simple')]])}</div>${result()}`,
  );
  document.querySelector('#kind').value = state.kind;

  const update = () => {
    state.principal = num('principal');
    state.rate = num('rate');
    state.years = num('years');
    state.kind = val('kind');
    const calc = interest(state);
    if (calc) out(money(calc.total), row(t('earned'), money(calc.interest)));
    else out(t('invalid'));
    save(state);
  };
  updateOnInput(update);
  memoryNote('nastroje:uroky');
}
