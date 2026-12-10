// Formátování textu: rozhraní nástroje. Úpravy textu jsou v core/formatovani-textu/logic.js,
// texty v core/formatovani-textu/texts.json (cs, en, vi). Text se nikam neukládá ani nevkládá
// do adresy (vloží se, upraví a zkopíruje), nástroj nemá volby, a tak ani paměť a deep link.
import { root, val, panel, texts, locale } from '../kit.js';
import { transform, ACTION_IDS } from '../core/formatovani-textu/logic.js';

export default async function textFormat() {
  const t = await texts('formatovani-textu');
  const buttons = ACTION_IDS.map(action => `<button class="button secondary" data-action="${action}">${t(action)}</button>`);

  root.innerHTML = panel(
    `<label class="field"><span>${t('input')}</span><textarea id="input" placeholder="${t('placeholder')}"></textarea></label>` +
    `<div class="actions">${buttons.join('')}</div>` +
    `<label class="field" style="margin-top:1.2rem"><span>${t('output')}</span><textarea id="output" readonly></textarea></label>` +
    `<div class="actions"><button class="button" id="copy">${t('copy')}</button><span id="status" class="status" role="status"></span></div>`,
  );
  const output = document.querySelector('#output');
  const status = document.querySelector('#status');

  root.addEventListener('click', async event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action) output.value = transform(val('input'), action, locale);
    if (event.target.closest('#copy')) {
      try {
        await navigator.clipboard.writeText(output.value);
        status.textContent = t('copied');
      } catch {
        status.textContent = t('copyFailed');
      }
    }
  });
}
