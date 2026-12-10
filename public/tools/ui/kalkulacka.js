// Kalkulačka: rozhraní nástroje. Výpočet výrazu a úpravy displeje jsou v core/kalkulacka/logic.js,
// texty v core/kalkulacka/texts.json (cs, en, vi).
// Paměť: jen obsah displeje (poslední výraz nebo výsledek), aby šlo po návratu pokračovat
// a výpočet poslat odkazem (?vyraz=); historie výpočtů se nevede.
import { root, panel, nf, escapeHtml, toolState, memoryNote, texts } from '../kit.js';
import { calculate, press } from '../core/kalkulacka/logic.js';

// desetinný oddělovač tlačítka a výsledku podle jazyka stránky (česky čárka, anglicky tečka)
const DECIMAL = nf.formatToParts(1.5).find(part => part.type === 'decimal')?.value || ',';
const KEYS = ['C', '(', ')', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', DECIMAL, '⌫', '='];

export default async function calculator() {
  const [{ state, save }, t] = await Promise.all([toolState('kalkulacka'), texts('kalkulacka')]);
  const keys = KEYS.map(key => `<button type="button" data-key="${key}" class="${key === '=' ? 'equals' : ''}">${key}</button>`);

  root.innerHTML = panel(
    `<input id="display" class="display" aria-label="${t('expression')}" value="${escapeHtml(state.expression)}" inputmode="decimal">` +
    `<div class="keypad">${keys.join('')}</div>` +
    '<p id="calc-status" class="status" role="status"></p>',
  );
  const display = document.querySelector('#display');
  const status = document.querySelector('#calc-status');

  const remember = () => {
    state.expression = display.value;
    save(state);
  };
  const run = () => {
    const { display: next, error } = calculate({ expression: display.value, decimal: DECIMAL });
    // při chybě zůstane výraz na displeji a pod ním se objeví hláška
    status.textContent = error ? t(error) : '';
    display.value = next;
    remember();
  };

  root.addEventListener('click', event => {
    const key = event.target.closest('[data-key]')?.dataset.key;
    if (!key) return;
    if (key === '=') {
      run();
      return;
    }
    display.value = press(display.value, key);
    remember();
  });
  display.addEventListener('keydown', event => {
    if (event.key === 'Enter') run();
  });
  display.addEventListener('input', remember);
  memoryNote('nastroje:kalkulacka');
}
