// Hodinová sazba: rozhraní nástroje. Výpočet je v core/hodinova-sazba/logic.js,
// texty v core/hodinova-sazba/texts.json (cs, en, vi).
import { root, money, num, out, field, panel, result, updateOnInput, toolState, memoryNote, texts } from '../kit.js';
import { hourlyRate } from '../core/hodinova-sazba/logic.js';

export default async function hourly() {
  const [{ state, save }, t] = await Promise.all([toolState('hodinova-sazba'), texts('hodinova-sazba')]);

  root.innerHTML = panel(
    `<div class="grid three">${field('target', t('target'), state.target)}` +
    `${field('costs', t('costs'), state.costs)}` +
    `${field('hours', t('hours'), state.hours)}</div>${result()}`,
  ) + `<p class="note">${t('note')}</p>`;

  const update = () => {
    state.target = num('target');
    state.costs = num('costs');
    state.hours = num('hours');
    const { rate } = hourlyRate(state);
    out(rate === null ? t('noHours') : t('perHour', { amount: money(rate) }));
    save(state);
  };
  updateOnInput(update);
  memoryNote('nastroje:hodinova-sazba');
}
