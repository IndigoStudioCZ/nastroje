// Trojčlenka: rozhraní nástroje. Výpočet je v core/trojclenka/logic.js,
// texty v core/trojclenka/texts.json (cs, en, vi).
import { root, nf, num, out, field, panel, result, updateOnInput, toolState, memoryNote, texts } from '../kit.js';
import { solve } from '../core/trojclenka/logic.js';

export default async function ruleOfThree() {
  const [{ state, save }, t] = await Promise.all([toolState('trojclenka'), texts('trojclenka')]);
  const modes = ['direct', 'inverse'].map(mode => {
    const active = state.mode === mode;
    return `<button data-mode="${mode}" class="${active ? 'active' : ''}" aria-pressed="${active}">${t(mode)}</button>`;
  });

  root.innerHTML = panel(
    `<div class="tabs">${modes.join('')}</div>` +
    `<div class="grid three">${field('a', t('a'), state.a)}${field('b', t('b'), state.b)}${field('c', t('c'), state.c)}</div>` +
    `<p class="hint">${t('hint')}</p>${result()}`,
  );

  const update = () => {
    state.a = num('a');
    state.b = num('b');
    state.c = num('c');
    const value = solve({ a: state.a, b: state.b, c: state.c, inverse: state.mode === 'inverse' });
    out(value === null ? t('nonzero') : nf.format(value));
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
    update();
  });
  updateOnInput(update);
  memoryNote('nastroje:trojclenka');
}
