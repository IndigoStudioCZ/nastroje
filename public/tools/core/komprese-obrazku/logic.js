// Komprese obrázku: cílové rozměry, kvalita JPEG a úspora velikosti. Čisté funkce bez DOM;
// samotné zakódování do JPEG dělá rozhraní (na webu canvas.toBlob), nativně systémový kodér.

// Meze voleb, stejné jako v manifestu a v polích formuláře
export const LIMITS = { maxSide: [100, 8000], quality: [10, 100] };

const clamp = (value, [min, max]) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));

/**
 * Nejdelší strana v povoleném rozsahu 100–8000 px (prázdné pole = 0 → 100).
 * @param {number} value
 */
export function clampSide(value) {
  return clamp(value, LIMITS.maxSide);
}

/**
 * Kvalita v procentech v povoleném rozsahu 10–100 % (prázdné pole = 0 → 10).
 * @param {number} percent
 */
export function clampQuality(percent) {
  return clamp(percent, LIMITS.quality);
}

/**
 * Kvalita JPEG z procent (10–100 %) jako číslo 0,1–1 pro kodér.
 * @param {number} percent
 */
export function jpegQuality(percent) {
  return clampQuality(percent) / 100;
}

/**
 * Akce nástroje: rozměry a kvalita výsledného JPEG. Obrázek se jen zmenšuje, nikdy nezvětšuje;
 * rozměry se zaokrouhlí na celé pixely, nejméně 1 × 1.
 * @param {{ width: number, height: number, maxSide: number, quality: number }} input
 *   width a height jsou rozměry původního obrázku, quality v procentech
 * @returns {{ width: number, height: number, quality: number }}
 */
export function plan({ width, height, maxSide, quality }) {
  const scale = Math.min(1, clampSide(maxSide) / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
    quality: jpegQuality(quality),
  };
}

/**
 * Akce nástroje: velikost před a po v kB (1 kB = 1024 B) a změna v procentech
 * (kladná = úspora, záporná = výsledek je větší než původní soubor).
 * @param {{ before: number, after: number }} input velikosti v bajtech
 * @returns {{ beforeKB: number, afterKB: number, percent: number }}
 */
export function savings({ before, after }) {
  return { beforeKB: before / 1024, afterKB: after / 1024, percent: before > 0 ? (1 - after / before) * 100 : 0 };
}
