// Barvy: rozhraní nástroje. Převody jsou v core/barvy/logic.js, barva popisku vzorníku
// v core/kontrast/logic.js, texty v core/barvy/texts.json (cs, en, vi).
// Barva se pamatuje v zařízení a nese v odkazu (?barva=2a018a).
import { root, val, out, row, field, panel, result, toolState, memoryNote, texts } from '../kit.js';
import { describe, normalizeHex } from '../core/barvy/logic.js';
import { readableText } from '../core/kontrast/logic.js';

// textové pole bere jen celý šestimístný kód s mřížkou (stejně jako dosud)
const FULL_HEX = /^#[0-9a-f]{6}$/i;

export default async function colors() {
  const [{ state, save }, t] = await Promise.all([toolState('barvy'), texts('barvy')]);
  const initial = normalizeHex(state.color) || '#2A018A';

  root.innerHTML = panel(
    `<div class="grid">${field('color', t('pick'), initial.toLowerCase(), 'color')}${field('hex', t('hex'), initial, 'text')}</div>` +
    `<div id="swatch" class="swatch" style="margin-top:1.2rem"></div>${result()}`,
  );
  const swatch = document.querySelector('#swatch');

  const update = source => {
    const typed = val(source).trim();
    const color = FULL_HEX.test(typed) ? describe({ color: typed }) : null;
    if (!color) return out(t('invalid'));
    // druhé pole převezme zadanou hodnotu
    document.querySelector(source === 'color' ? '#hex' : '#color').value = typed;
    const [h, s, l] = color.hsl;
    swatch.style.backgroundColor = color.hex;
    swatch.style.color = readableText(color.hex);
    swatch.textContent = color.hex;
    out(color.hex, row(t('rgb'), color.rgb.join(', ')) + row(t('hsl'), t('hslValue', { h, s, l })));
    state.color = color.hex.slice(1).toLowerCase();
    save(state);
  };

  root.addEventListener('input', event => {
    if (event.target.id === 'color' || event.target.id === 'hex') update(event.target.id);
  });
  update('color');
  memoryNote('nastroje:barvy');
}
