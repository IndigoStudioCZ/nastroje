// Generátor hesel: rozhraní nástroje. Skládání hesel je v core/generator-hesel/logic.js,
// texty v core/generator-hesel/texts.json (cs, en, vi). Citlivý nástroj: hesla se nikdy neukládají,
// nejsou v adrese ani v historii. Volby (délka, počet, sady znaků) nese jen adresa, zařízení si
// nepamatuje nic (manifest: persist false, sensitive true), proto ani odkaz Zapomenout.
import { root, num, field, panel, toolState, texts } from '../kit.js';
import { generate, fromUint32, LIMITS } from '../core/generator-hesel/logic.js';

// kryptograficky bezpečná náhoda; zahazování čísel nad hranicí (bez zkreslení) řeší fromUint32
const randomInt = fromUint32(() => crypto.getRandomValues(new Uint32Array(1))[0]);

export default async function password() {
  const [{ state, save }, t] = await Promise.all([toolState('generator-hesel'), texts('generator-hesel')]);
  const limits = name => `min="${LIMITS[name][0]}" max="${LIMITS[name][1]}" step="1"`;
  const checkbox = name => `<label><input id="${name}" type="checkbox"${state[name] ? ' checked' : ''}> ${t(name)}</label>`;

  root.innerHTML = panel(
    `<div class="grid">${field('length', t('length'), state.length, 'number', limits('length'))}${field('count', t('count'), state.count, 'number', limits('count'))}</div>` +
    `<div class="actions">${checkbox('symbols')}${checkbox('digits')}</div>` +
    `<div class="actions"><button class="button" id="generate">${t('generate')}</button></div>` +
    `<div id="passwords" class="result" style="overflow-wrap:anywhere"></div>` +
    `<p class="hint">${t('hint')}</p>`,
  );

  const readOptions = () => {
    state.length = num('length');
    state.count = num('count');
    state.symbols = document.querySelector('#symbols').checked ? 1 : 0;
    state.digits = document.querySelector('#digits').checked ? 1 : 0;
  };
  // změna voleb se propíše jen do adresy (deep link), hesla se generují až tlačítkem
  root.addEventListener('change', () => {
    readOptions();
    save(state);
  });

  const render = () => {
    readOptions();
    const passwords = generate(state, randomInt).map(text => {
      const line = document.createElement('p');
      line.textContent = text;
      return line;
    });
    document.querySelector('#passwords').replaceChildren(...passwords);
  };
  document.querySelector('#generate').addEventListener('click', render);
  render();
}
