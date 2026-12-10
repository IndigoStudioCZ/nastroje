// Rozměry obrázku: rozhraní nástroje. Výpočty (poměr stran, velikost) jsou
// v core/rozmery-obrazku/logic.js, texty v core/rozmery-obrazku/texts.json (cs, en, vi).
// Obrázek se jen přečte v prohlížeči: nic se neukládá ani neposílá, stav ani odkaz nenese.
import { root, nf, out, row, panel, result, escapeHtml, texts } from '../kit.js';
import { describe } from '../core/rozmery-obrazku/logic.js';

export default async function imageDimensions() {
  const t = await texts('rozmery-obrazku');

  root.innerHTML = panel(
    `<label class="field"><span>${t('file')}</span><input id="file" type="file" accept="image/*"></label>` +
    `<div id="preview-slot"></div>${result()}<p class="hint">${t('hint')}</p>`,
  );

  let currentUrl;
  document.querySelector('#file').onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    if (currentUrl) URL.revokeObjectURL(currentUrl);
    currentUrl = URL.createObjectURL(file);
    const img = new Image();
    img.className = 'preview';
    img.alt = t('previewAlt');
    img.src = currentUrl;
    document.querySelector('#preview-slot').replaceChildren(img);
    try {
      await img.decode();
      const width = img.naturalWidth;
      const height = img.naturalHeight;
      const info = describe({ width, height, bytes: file.size });
      if (!info) throw Error('rozměry');
      out(
        t('dimensions', { width, height }),
        row(t('ratio'), info.ratio.join(':')) +
        row(t('size'), t('kilobytes', { value: nf.format(info.kilobytes) })) +
        row(t('type'), escapeHtml(file.type || t('unknownType'))),
      );
    } catch {
      out(t('unreadable'));
    }
  };
}
