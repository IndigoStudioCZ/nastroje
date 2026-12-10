// upravy-obrazku: uživatelské rozhraní nástroje (výpočty postupně do core/upravy-obrazku/logic.js)
import { root, nf, num, val, out, row, field, select, panel, result } from '../kit.js';

export default function imageEditor() {
  const range = (id, label) => `<label class="field"><span>${label} <output id="${id}-value">100 %</output></span><input id="${id}" type="range" min="0" max="200" value="100"></label>`;
  root.innerHTML=panel(`<label class="field"><span>Vyberte obrázek</span><input id="file" type="file" accept="image/*"></label><div id="editor" hidden><div class="actions"><button class="button secondary" data-turn="270">Otočit doleva</button><button class="button secondary" data-turn="90">Otočit doprava</button><button class="button secondary" data-flip="x">Převrátit vodorovně</button><button class="button secondary" data-flip="y">Převrátit svisle</button></div><div class="grid three" style="margin-top:1.2rem">${select('crop','Ořez',[['0','Bez ořezu'],['1','1 : 1'],['1.3333','4 : 3'],['1.5','3 : 2'],['1.7778','16 : 9'],['0.5625','9 : 16']])}${field('width','Šířka (px)','','number','min="1" max="16000" step="1"')}${field('height','Výška (px)','','number','min="1" max="16000" step="1"')}</div><div class="grid three" style="margin-top:1rem">${range('brightness','Jas')}${range('contrast','Kontrast')}${range('saturation','Sytost')}</div><div class="actions"><label><input id="grayscale" type="checkbox"> Černobílý</label><label><input id="sepia" type="checkbox"> Sépie</label></div><div class="grid" style="margin-top:1rem">${select('format','Uložit jako',[['image/jpeg','JPEG'],['image/png','PNG'],['image/webp','WebP']])}${field('quality','Kvalita (%)',90,'number','min="10" max="100"')}</div><canvas id="canvas" class="preview" aria-label="Náhled upraveného obrázku"></canvas><div class="actions"><button id="download" class="button">Stáhnout obrázek</button><button id="reset" class="button secondary">Vrátit změny</button><span id="status" class="status" role="status"></span></div></div>${result()}<p class="hint">Obrázek se upravuje jen ve vašem prohlížeči a nikam se neodesílá.</p>`);
  let img, name = 'obrazek', turn = 0, flipX = false, flipY = false, size = null;
  const $ = id => document.getElementById(id);
  // Výřez ve zdrojových souřadnicích; poměr stran platí pro výsledek, proto se u otočení na výšku obrací.
  const geometry = () => {
    const sw = img.naturalWidth, sh = img.naturalHeight, sideways = turn % 180 !== 0, ratio = Number(val('crop'));
    let cw = sw, ch = sh;
    if (ratio) { const r = sideways ? 1 / ratio : ratio; if (sw / sh > r) cw = Math.round(sh * r); else ch = Math.round(sw / r); }
    return { cx: (sw - cw) / 2, cy: (sh - ch) / 2, cw, ch, sideways, ow: sideways ? ch : cw, oh: sideways ? cw : ch };
  };
  const draw = (canvas, scale) => {
    const g = geometry(), [w, h] = size.map(n => Math.max(1, Math.round(n * scale))), ctx = canvas.getContext('2d');
    canvas.width = w; canvas.height = h;
    if (val('format') === 'image/jpeg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
    ctx.filter = `brightness(${val('brightness')}%) contrast(${val('contrast')}%) saturate(${val('saturation')}%)${$('grayscale').checked ? ' grayscale(1)' : ''}${$('sepia').checked ? ' sepia(1)' : ''}`;
    ctx.translate(w / 2, h / 2); ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1); ctx.rotate(turn * Math.PI / 180);
    const [dw, dh] = g.sideways ? [h, w] : [w, h];
    ctx.drawImage(img, g.cx, g.cy, g.cw, g.ch, -dw / 2, -dh / 2, dw, dh);
  };
  const resize = () => { const g = geometry(); size = [g.ow, g.oh]; $('width').value = g.ow; $('height').value = g.oh; };
  const update = () => {
    if (!img) return;
    ['brightness', 'contrast', 'saturation'].forEach(id => { $(`${id}-value`).textContent = `${val(id)} %`; });
    $('quality').disabled = val('format') === 'image/png';
    draw($('canvas'), Math.min(1, 1000 / Math.max(...size)));
    out(`${size[0]} × ${size[1]} px`, row('Původní rozměry', `${img.naturalWidth} × ${img.naturalHeight} px`));
  };
  const reset = () => { turn = 0; flipX = flipY = false; ['brightness', 'contrast', 'saturation'].forEach(id => { $(id).value = 100; }); $('crop').value = '0'; $('grayscale').checked = $('sepia').checked = false; resize(); update(); };
  $('file').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    const url = URL.createObjectURL(file), next = new Image(); next.src = url;
    try { await next.decode(); img = next; name = file.name.replace(/\.[^.]+$/, '') || 'obrazek'; $('editor').hidden = false; $('status').textContent = ''; reset(); }
    catch { out('Obrázek nelze přečíst.'); }
  };
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-turn],[data-flip]'); if (!b || !img) return;
    if (b.dataset.turn) { turn = (turn + Number(b.dataset.turn)) % 360; resize(); }
    else if ((b.dataset.flip === 'x') !== (turn % 180 !== 0)) flipX = !flipX; else flipY = !flipY;
    update();
  });
  root.addEventListener('input', e => {
    if (!img) return;
    const g = geometry(), ratio = g.ow / g.oh;
    if (e.target.id === 'width') { size = [Math.max(1, num('width')), Math.max(1, Math.round(num('width') / ratio))]; $('height').value = size[1]; }
    else if (e.target.id === 'height') { size = [Math.max(1, Math.round(num('height') * ratio)), Math.max(1, num('height'))]; $('width').value = size[0]; }
    update();
  });
  root.addEventListener('change', e => { if (e.target.id === 'crop') resize(); if (img && e.target.id !== 'file') update(); });
  $('reset').onclick = reset;
  $('download').onclick = () => {
    const canvas = document.createElement('canvas'), type = val('format'), ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[type];
    draw(canvas, 1);
    canvas.toBlob(blob => {
      if (!blob) { $('status').textContent = 'Obrázek se nepodařilo uložit.'; return; }
      const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = `${name}-upraveno.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      $('status').textContent = blob.type === type ? `Uloženo, ${nf.format(blob.size / 1024)} kB.` : `Prohlížeč formát nepodporuje, uloženo jako PNG (${nf.format(blob.size / 1024)} kB).`;
    }, type, Math.min(1, Math.max(.1, num('quality') / 100)));
  };
}
