// Metadata souboru: rozhraní nástroje. Údaje o souboru skládá core/metadata/logic.js,
// texty jsou v core/metadata/texts.json (cs, en, vi). Soubor se čte jen v zařízení a nic se neukládá.
import { root, nf, locale, out, row, panel, result, escapeHtml, texts } from '../kit.js';
import { describeFile, dimensions } from '../core/metadata/logic.js';

// Rozměry obrázku z dekódovaného souboru, null když ho prohlížeč nepřečte
async function imageSize(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return dimensions(image.naturalWidth, image.naturalHeight);
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default async function metadata() {
  const t = await texts('metadata');
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });

  root.innerHTML = panel(
    `<label class="field"><span>${t('file')}</span><input id="file" type="file"></label>${result()}` +
    `<p class="hint">${t('hint')}</p>`,
  );

  document.querySelector('#file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    const info = describeFile(file);
    let detail = row(t('type'), escapeHtml(info.type || t('unknown')))
      + row(t('size'), t('sizeValue', { n: nf.format(info.sizeKb) }))
      + row(t('modified'), dateTime.format(info.lastModified ?? Date.now()));
    if (info.isImage) {
      const size = await imageSize(file);
      if (size) detail += row(t('dimensions'), t('dimensionsValue', size));
    }
    out(escapeHtml(info.name), detail);
  });
}
