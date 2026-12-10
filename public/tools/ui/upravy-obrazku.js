// Úpravy obrázku: rozhraní nástroje. Geometrie (otočení, ořez, velikost), filtr a kvalita jsou
// v core/upravy-obrazku/logic.js, texty v core/upravy-obrazku/texts.json (cs, en, vi).
// Kreslí se na canvas v prohlížeči. Pamatuje si jen formát a kvalitu uložení, obrázek nikdy.
import { root, nf, num, val, out, row, field, select, panel, result, toolState, memoryNote, texts } from '../kit.js';
import { OUTPUT_FORMATS, rotate, cropArea, lockAspect, previewScale, canvasSize, flipAxis, cssFilter, qualityFactor } from '../core/upravy-obrazku/logic.js';

// Poměry stran ořezu (šířka / výška výsledku); 0 = bez ořezu
const RATIOS = [['1', '1 : 1'], ['1.3333', '4 : 3'], ['1.5', '3 : 2'], ['1.7778', '16 : 9'], ['0.5625', '9 : 16']];
const ADJUSTMENTS = ['brightness', 'contrast', 'saturation'];

export default async function imageEditor() {
  const [{ state, save }, t] = await Promise.all([toolState('upravy-obrazku'), texts('upravy-obrazku')]);
  const range = id => `<label class="field" for="${id}"><span>${t(id)} <output id="${id}-value" for="${id}">${t('percent', { n: 100 })}</output></span><input id="${id}" type="range" min="0" max="200" value="100"></label>`;
  const checkbox = id => `<label><input id="${id}" type="checkbox"> ${t(id)}</label>`;

  root.innerHTML = panel(
    `<label class="field"><span>${t('file')}</span><input id="file" type="file" accept="image/*"></label>` +
    '<div id="editor" hidden>' +
    `<div class="actions"><button class="button secondary" data-turn="270">${t('rotateLeft')}</button><button class="button secondary" data-turn="90">${t('rotateRight')}</button>` +
    `<button class="button secondary" data-flip="x">${t('flipX')}</button><button class="button secondary" data-flip="y">${t('flipY')}</button></div>` +
    `<div class="grid three" style="margin-top:1.2rem">${select('crop', t('crop'), [['0', t('noCrop')], ...RATIOS])}` +
    `${field('width', t('width'), '', 'number', 'min="1" max="16000" step="1"')}${field('height', t('height'), '', 'number', 'min="1" max="16000" step="1"')}</div>` +
    `<div class="grid three" style="margin-top:1rem">${ADJUSTMENTS.map(range).join('')}</div>` +
    `<div class="actions">${checkbox('grayscale')}${checkbox('sepia')}</div>` +
    `<div class="grid" style="margin-top:1rem">${select('format', t('format'), [['jpeg', 'JPEG'], ['png', 'PNG'], ['webp', 'WebP']])}${field('quality', t('quality'), state.quality, 'number', 'min="10" max="100"')}</div>` +
    `<canvas id="canvas" class="preview" role="img" aria-label="${t('preview')}"></canvas>` +
    `<div class="actions"><button id="download" class="button">${t('download')}</button><button id="reset" class="button secondary">${t('reset')}</button><span id="status" class="status" role="status"></span></div>` +
    `</div>${result()}<p class="hint">${t('hint')}</p>`,
  );

  const $ = id => document.getElementById(id);
  $('format').value = state.format;
  // úpravy platí jen pro otevřený obrázek a neukládají se
  let image, name = t('fileName'), turn = 0, flipX = false, flipY = false, size = null;
  const area = () => cropArea({ width: image.naturalWidth, height: image.naturalHeight, turn, ratio: Number(val('crop')) });
  const format = () => OUTPUT_FORMATS[val('format')] || OUTPUT_FORMATS.jpeg;

  const draw = (canvas, scale) => {
    const crop = area();
    const [width, height] = canvasSize(size, scale);
    const context = canvas.getContext('2d');
    canvas.width = width;
    canvas.height = height;
    // JPEG nemá průhlednost: průhledná místa budou bílá, ne černá
    if (val('format') === 'jpeg') {
      context.fillStyle = '#fff';
      context.fillRect(0, 0, width, height);
    }
    context.filter = cssFilter({
      brightness: val('brightness'),
      contrast: val('contrast'),
      saturation: val('saturation'),
      grayscale: $('grayscale').checked,
      sepia: $('sepia').checked,
    });
    context.translate(width / 2, height / 2);
    context.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    context.rotate(turn * Math.PI / 180);
    const [drawWidth, drawHeight] = crop.sideways ? [height, width] : [width, height];
    context.drawImage(image, crop.cx, crop.cy, crop.cw, crop.ch, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  };
  // rozměry výsledku podle ořezu a otočení
  const resize = () => {
    const crop = area();
    size = [crop.ow, crop.oh];
    $('width').value = crop.ow;
    $('height').value = crop.oh;
  };
  const update = () => {
    if (!image) return;
    ADJUSTMENTS.forEach(id => { $(`${id}-value`).textContent = t('percent', { n: val(id) }); });
    $('quality').disabled = val('format') === 'png';
    draw($('canvas'), previewScale(size));
    out(t('size', { width: size[0], height: size[1] }), row(t('original'), t('size', { width: image.naturalWidth, height: image.naturalHeight })));
  };
  const reset = () => {
    turn = 0;
    flipX = flipY = false;
    ADJUSTMENTS.forEach(id => { $(id).value = 100; });
    $('crop').value = '0';
    $('grayscale').checked = $('sepia').checked = false;
    resize();
    update();
  };

  $('file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const next = new Image();
    next.src = url;
    try {
      await next.decode();
      image = next;
      name = file.name.replace(/\.[^.]+$/, '') || t('fileName');
      $('editor').hidden = false;
      $('status').textContent = '';
      reset();
    } catch {
      out(t('unreadable'));
    }
  });
  root.addEventListener('click', event => {
    const button = event.target.closest('[data-turn],[data-flip]');
    if (!button || !image) return;
    if (button.dataset.turn) {
      turn = rotate(turn, Number(button.dataset.turn));
      resize();
    } else if (flipAxis(button.dataset.flip, turn) === 'x') {
      flipX = !flipX;
    } else {
      flipY = !flipY;
    }
    update();
  });
  root.addEventListener('input', event => {
    if (!image) return;
    const edited = event.target.id;
    if (edited === 'width' || edited === 'height') {
      size = lockAspect(area(), edited, num(edited));
      $(edited === 'width' ? 'height' : 'width').value = size[edited === 'width' ? 1 : 0];
    }
    update();
  });
  root.addEventListener('change', event => {
    const changed = event.target.id;
    if (changed === 'format' || changed === 'quality') {
      state.format = val('format');
      state.quality = num('quality');
      save(state);
    }
    if (changed === 'crop') resize();
    if (image && changed !== 'file') update();
  });
  $('reset').addEventListener('click', reset);
  $('download').addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    const { type, extension } = format();
    draw(canvas, 1);
    canvas.toBlob(blob => {
      if (!blob) {
        $('status').textContent = t('saveFailed');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${name}-${t('suffix')}.${extension}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const kilobytes = nf.format(blob.size / 1024);
      $('status').textContent = blob.type === type ? t('saved', { size: kilobytes }) : t('savedPng', { size: kilobytes });
    }, type, qualityFactor(num('quality')));
  });

  memoryNote('nastroje:upravy-obrazku');
}
