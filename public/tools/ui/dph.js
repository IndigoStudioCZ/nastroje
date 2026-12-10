// DPH: rozhraní nástroje. Výpočet je v core/dph/logic.js, sazby v data/cz-dph.json,
// texty v core/dph/texts.json (cs, en, vi). Vzor pro ostatní nástroje.
import { root, money, num, out, row, field, select, panel, result, updateOnInput, escapeHtml, loadJson, toolState, memoryNote, texts, locale } from '../kit.js';
import { calculate } from '../core/dph/logic.js';

export default async function vat() {
  const [{ state, save }, data, t] = await Promise.all([toolState('dph'), loadJson('/tools/data/cz-dph.json'), texts('dph')]);
  if (!data.rates.some(rate => rate.value === state.rate)) state.rate = data.rates[0].value;
  const validFrom = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(`${data.validFrom}T12:00:00`));
  const modes = ['add', 'remove'].map(mode => `<button data-mode="${mode}" class="${state.mode === mode ? 'active' : ''}" aria-pressed="${state.mode === mode}">${t(mode)}</button>`);

  root.innerHTML = panel(
    `<div class="grid">${field('amount', t('amount'), state.amount)}${select('rate', t('rate'), data.rates.map(rate => [rate.value, rate.label]))}</div>` +
    `<div class="tabs" style="margin-top:1.2rem">${modes.join('')}</div>${result()}`,
  ) + `<p class="note">${t('note', { date: validFrom })} <a href="${escapeHtml(data.source)}">${t('source')}</a>.</p>`;
  document.querySelector('#rate').value = String(state.rate);

  const update = () => {
    state.amount = num('amount');
    state.rate = num('rate');
    const { base, vat, total } = calculate(state);
    out(money(state.mode === 'add' ? total : base), row(t('base'), money(base)) + row(t('vat'), money(vat)) + row(t('total'), money(total)));
    save(state);
  };
  root.addEventListener('click', event => {
    const mode = event.target.dataset.mode;
    if (!mode) return;
    state.mode = mode;
    root.querySelectorAll('[data-mode]').forEach(button => {
      button.classList.toggle('active', button === event.target);
      button.setAttribute('aria-pressed', String(button === event.target));
    });
    update();
  });
  updateOnInput(update);
  memoryNote('nastroje:dph');
}
