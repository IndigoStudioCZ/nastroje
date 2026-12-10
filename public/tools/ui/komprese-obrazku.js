// Komprese obrázku: rozhraní nástroje. Rozměry, kvalita a úspora jsou
// v core/komprese-obrazku/logic.js, zakódování do JPEG dělá prohlížeč (canvas.toBlob),
// texty v core/komprese-obrazku/texts.json (cs, en, vi). Pamatují se jen volby
// (?strana=…&kvalita=…), obrázek nikdy: zůstává v prohlížeči a nikam se neposílá.
import { root, nf, num, out, row, field, panel, result, toolState, memoryNote, texts } from '../kit.js';
import { plan, savings, clampSide, clampQuality } from '../core/komprese-obrazku/logic.js';

export default async function compressImage() {
  const [{ state, save }, t] = await Promise.all([toolState('komprese-obrazku'), texts('komprese-obrazku')]);

  root.innerHTML = panel(
    `<label class="field"><span>${t('file')}</span><input id="file" type="file" accept="image/*"></label>` +
    `<div class="grid" style="margin-top:1rem">${field('max', t('maxSide'), state.maxSide, 'number', 'min="100" max="8000"')}${field('quality', t('quality'), state.quality, 'number', 'min="10" max="100"')}</div>` +
    `<div class="actions"><button id="compress" class="button">${t('compress')}</button><a id="download" class="button secondary" hidden download="${t('fileName')}">${t('download')}</a></div>` +
    `${result()}<p class="hint">${t('hint')}</p>`,
  );

  // volby se uloží v platném rozsahu (prázdné pole = nejmenší hodnota, stejně jako při zmenšení)
  root.addEventListener('input', event => {
    if (event.target.id !== 'max' && event.target.id !== 'quality') return;
    state.maxSide = clampSide(num('max'));
    state.quality = clampQuality(num('quality'));
    save(state);
  });

  let objectUrl;
  document.querySelector('#compress').onclick = async () => {
    const file = document.querySelector('#file').files[0];
    if (!file) return out(t('noFile'));
    const source = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = source;
      await img.decode();
      const target = plan({ width: img.naturalWidth, height: img.naturalHeight, maxSide: num('max'), quality: num('quality') });
      const canvas = document.createElement('canvas');
      canvas.width = target.width;
      canvas.height = target.height;
      const ctx = canvas.getContext('2d');
      // JPEG nemá průhlednost: pozadí bílé
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, target.width, target.height);
      ctx.drawImage(img, 0, 0, target.width, target.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', target.quality));
      if (!blob) throw Error('toBlob');
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      const link = document.querySelector('#download');
      link.href = objectUrl;
      link.hidden = false;
      const size = savings({ before: file.size, after: blob.size });
      out(
        t('kilobytes', { value: nf.format(size.afterKB) }),
        row(t('dimensions'), t('dimensionsValue', { width: target.width, height: target.height })) +
        row(t('before'), t('kilobytes', { value: nf.format(size.beforeKB) })) +
        row(t('change'), t('percent', { value: nf.format(size.percent) })),
      );
    } catch {
      out(t('failed'));
    } finally {
      URL.revokeObjectURL(source);
    }
  };
  memoryNote('nastroje:komprese-obrazku');
}
