// Kontrast: relativní jas, kontrastní poměr a úrovně WCAG 2.2 (1.4.3 AA, 1.4.6 AAA).
// Čisté funkce bez DOM. Poměr se pro hodnocení nezaokrouhluje: 4,499 : 1 úroveň AA nesplňuje,
// i když se zobrazí jako 4,50 : 1 (tak to WCAG vyžaduje).
import { hexRgb } from '../barvy/logic.js';

// Hranice WCAG 2.2: běžný text AA 4,5, velký text AA 3, běžný text AAA 7, velký text AAA 4,5
export const THRESHOLDS = { normalAA: 4.5, largeAA: 3, normalAAA: 7, largeAAA: 4.5 };

/**
 * Relativní jas barvy podle WCAG (sRGB), 0 = černá, 1 = bílá.
 * @param {string} hex „#RRGGBB“ nebo „#RGB“
 * @returns {number | null} null, když to není kód barvy
 */
export function luminance(hex) {
  const rgb = hexRgb(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map(x => {
    const v = x / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Kontrastní poměr dvou barev, 1 až 21; na pořadí barev nezáleží.
 * @returns {number | null}
 */
export function contrastRatio(foreground, background) {
  const a = luminance(foreground);
  const b = luminance(background);
  if (a === null || b === null) return null;
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * Které úrovně WCAG poměr splňuje.
 * @param {number} ratio
 * @returns {{ normalAA: boolean, largeAA: boolean, normalAAA: boolean, largeAAA: boolean }}
 */
export function wcag(ratio) {
  return Object.fromEntries(Object.entries(THRESHOLDS).map(([level, minimum]) => [level, ratio >= minimum]));
}

/**
 * Akce nástroje: poměr a úrovně pro barvu textu na barvě pozadí.
 * @param {{ foreground: string, background: string }} input
 * @returns {{ ratio: number, normalAA: boolean, largeAA: boolean, normalAAA: boolean, largeAAA: boolean } | null}
 */
export function check({ foreground, background }) {
  const ratio = contrastRatio(foreground, background);
  return ratio === null ? null : { ratio, ...wcag(ratio) };
}

/**
 * Barva popisku na ploše dané barvy (vzorník): tmavá na světlé, bílá na tmavé.
 * @returns {'#111' | '#fff' | null}
 */
export function readableText(background) {
  const value = luminance(background);
  if (value === null) return null;
  return value > 0.45 ? '#111' : '#fff';
}
