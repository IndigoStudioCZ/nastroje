// Splátky: rozhraní nástroje. Výpočet je v core/splatky/logic.js,
// texty v core/splatky/texts.json (cs, en, vi).
import { root, money, num, out, row, field, panel, result, updateOnInput, toolState, memoryNote, texts } from '../kit.js';
import { loanPayment } from '../core/splatky/logic.js';

export default async function payments() {
  const [{ state, save }, t] = await Promise.all([toolState('splatky'), texts('splatky')]);

  root.innerHTML = panel(
    `<div class="grid three">${field('principal', t('principal'), state.principal)}` +
    `${field('rate', t('rate'), state.rate)}` +
    `${field('years', t('years'), state.years)}</div>${result()}`,
  ) + `<p class="note">${t('note')}</p>`;

  const update = () => {
    state.principal = num('principal');
    state.rate = num('rate');
    state.years = num('years');
    save(state);
    const loan = loanPayment(state);
    if (!loan) return out(t('noTerm'));
    out(money(loan.payment), row(t('total'), money(loan.total)) + row(t('interest'), money(loan.interest)));
  };
  updateOnInput(update);
  memoryNote('nastroje:splatky');
}
