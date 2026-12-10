// Barvy: převody HEX, RGB a HSL a světlejší a tmavší odstíny. Čisté funkce bez DOM; stejné
// výsledky na webu i v nativních implementacích hlídají testovací příklady ve vectors.json.
// Barva v HEX je vždy „#RRGGBB“ velkými písmeny, RGB je [r, g, b] v rozsahu 0–255,
// HSL je [odstín 0–359 °, sytost 0–100 %, světlost 0–100 %] zaokrouhlené na celá čísla.

/**
 * Kód barvy z textu: „#2a018a“, „2A018A“, krátce „#fff“. Mezery okolo nevadí.
 * @param {string} text
 * @returns {string | null} „#RRGGBB“, nebo null, když to není kód barvy
 */
export function normalizeHex(text) {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(text ?? '').trim());
  if (!match) return null;
  const digits = match[1].length === 3 ? match[1].replace(/./g, c => c + c) : match[1];
  return `#${digits.toUpperCase()}`;
}

/**
 * @param {string} hex
 * @returns {[number, number, number] | null}
 */
export function hexRgb(hex) {
  const normalized = normalizeHex(hex);
  if (!normalized) return null;
  return [1, 3, 5].map(i => parseInt(normalized.slice(i, i + 2), 16));
}

/**
 * Složky mimo 0–255 se ořežou, desetinná čísla zaokrouhlí.
 * @param {[number, number, number]} rgb
 * @returns {string} „#RRGGBB“
 */
export function rgbHex(rgb) {
  const channel = value => Math.min(255, Math.max(0, Math.round(value))).toString(16).padStart(2, '0');
  return `#${rgb.map(channel).join('')}`.toUpperCase();
}

/**
 * @param {[number, number, number]} rgb
 * @returns {[number, number, number]} [h, s, l]; šedá má odstín i sytost 0
 */
export function hsl(rgb) {
  const [r, g, b] = rgb.map(x => x / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  // 359,6 ° se zaokrouhlí na 360 °, což je zase 0 °
  return [Math.round(h) % 360, Math.round(s * 100), Math.round(l * 100)];
}

/**
 * @param {[number, number, number]} value [h ve stupních, s v %, l v %]
 * @returns {[number, number, number]} rgb zaokrouhlené na celá čísla
 */
export function hslRgb([h, s, l]) {
  const hue = ((h % 360) + 360) % 360;
  const saturation = Math.min(100, Math.max(0, s)) / 100;
  const lightness = Math.min(100, Math.max(0, l)) / 100;
  const c = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - c / 2;
  const [r, g, b] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x];
  return [r, g, b].map(v => Math.round((v + m) * 255));
}

/**
 * Smíchá dvě barvy: weight 0 = jen první, 1 = jen druhá.
 * @returns {string | null} „#RRGGBB“, nebo null, když jedna z barev není kód barvy
 */
export function mix(hex, other, weight) {
  const a = hexRgb(hex);
  const b = hexRgb(other);
  if (!a || !b) return null;
  return rgbHex(a.map((value, i) => value + (b[i] - value) * weight));
}

/**
 * Odstíny barvy: světlejší (příměs bílé) a tmavší (příměs černé) v rovnoměrných krocích,
 * krok i z count má podíl i / (count + 1), takže ani první, ani poslední není čistě bílá nebo černá.
 * @returns {{ tints: string[], shades: string[] } | null} od nejbližšího k původní barvě
 */
export function shades(hex, count = 4) {
  if (!normalizeHex(hex)) return null;
  const steps = Array.from({ length: Math.max(0, Math.floor(count)) }, (_, i) => (i + 1) / (Math.floor(count) + 1));
  return {
    tints: steps.map(weight => mix(hex, '#FFFFFF', weight)),
    shades: steps.map(weight => mix(hex, '#000000', weight)),
  };
}

/**
 * Všechny zápisy jedné barvy (akce nástroje).
 * @param {{ color: string }} input
 * @returns {{ hex: string, rgb: number[], hsl: number[] } | null}
 */
export function describe({ color }) {
  const hex = normalizeHex(color);
  if (!hex) return null;
  const rgb = hexRgb(hex);
  return { hex, rgb, hsl: hsl(rgb) };
}
