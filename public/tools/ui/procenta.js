// Procenta: rozhraní nástroje. Výpočty jsou v core/procenta/logic.js,
// texty v core/procenta/texts.json (cs, en, vi).
import { root, nf, num, out, field, panel, result, updateOnInput, toolState, memoryNote, texts } from '../kit.js';
import { calculate } from '../core/procenta/logic.js';

const MODES = ['part', 'share', 'change'];

export default async function percentages() {
  const [{ state, save }, t] = await Promise.all([toolState('procenta'), texts('procenta')]);
  const tabs = MODES.map(mode => {
    const active = state.mode === mode;
    return `<button class="${active ? 'active' : ''}" aria-pressed="${active}" data-mode="${mode}">${t(mode)}</button>`;
  });

  root.innerHTML = panel(
    `<div class="tabs">${tabs.join('')}</div>` +
    `<div class="grid">${field('a', t('first'), state.a)}${field('b', t('second'), state.b)}</div>${result()}`,
  );

  const update = () => {
    state.a = num('a');
    state.b = num('b');
    const value = calculate(state);
    if (value === null) out(t('divideByZero'));
    else out(state.mode === 'part' ? nf.format(value) : t('percent', { n: nf.format(value) }));
    save(state);
  };
  root.addEventListener('click', event => {
    const mode = event.target.dataset.mode;
    if (!mode) return;
    state.mode = mode;
    root.querySelectorAll('[data-mode]').forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    // popisky polí podle zvoleného výpočtu
    const labels = [t(`${mode}A`), t(`${mode}B`)];
    root.querySelectorAll('.field span').forEach((span, index) => { span.textContent = labels[index]; });
    update();
  });
  updateOnInput(update);
  memoryNote('nastroje:procenta');
}
