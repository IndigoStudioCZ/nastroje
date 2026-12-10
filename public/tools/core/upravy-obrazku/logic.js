// Úpravy obrázku: geometrie otočení, ořezu a změny velikosti, filtr a kvalita uložení.
// Čisté funkce bez DOM a bez plátna; kreslení na canvas a dekódování obrázku dělá rozhraní.
//
// Otočení `turn` je 0, 90, 180 nebo 270 stupňů po směru hodin. Ořez je na střed obrázku
// v poměru stran `ratio` (šířka / výška výsledku, 0 = bez ořezu); poměr platí pro výsledek,
// proto se u otočení na výšku převrací.

// Formáty uložení: typ pro canvas.toBlob a přípona souboru
export const OUTPUT_FORMATS = {
  jpeg: { type: 'image/jpeg', extension: 'jpg' },
  png: { type: 'image/png', extension: 'png' },
  webp: { type: 'image/webp', extension: 'webp' },
};

/** Nové otočení po otočení o `delta` stupňů (záporné = proti směru hodin), vždy 0–359. */
export function rotate(turn, delta) {
  return (((turn + delta) % 360) + 360) % 360;
}

/** Otočení o 90 nebo 270 stupňů prohodí šířku a výšku. */
export const isSideways = turn => turn % 180 !== 0;

/**
 * Výřez ve zdrojových souřadnicích a rozměry výsledku:
 * { cx, cy, cw, ch } = výřez ze zdroje, { ow, oh } = rozměry po otočení, sideways = na výšku.
 * Výřez vždy leží uvnitř obrázku a má aspoň 1 × 1 px.
 */
export function cropArea({ width, height, turn = 0, ratio = 0 }) {
  const sideways = isSideways(turn);
  let cw = width, ch = height;
  if (ratio > 0 && Number.isFinite(ratio)) {
    const target = sideways ? 1 / ratio : ratio;
    if (width / height > target) cw = Math.round(height * target);
    else ch = Math.round(width / target);
  }
  cw = Math.min(width, Math.max(1, cw));
  ch = Math.min(height, Math.max(1, ch));
  return { cx: (width - cw) / 2, cy: (height - ch) / 2, cw, ch, sideways, ow: sideways ? ch : cw, oh: sideways ? cw : ch };
}

/**
 * Velikost výsledku se zamčeným poměrem stran: uživatel změnil šířku (`edited` = 'width')
 * nebo výšku ('height') na `value`, druhý rozměr se dopočítá. Nejméně 1 px.
 */
export function lockAspect({ ow, oh }, edited, value) {
  const ratio = ow / oh;
  if (edited === 'width') return [Math.max(1, value), Math.max(1, Math.round(value / ratio))];
  return [Math.max(1, Math.round(value * ratio)), Math.max(1, value)];
}

/** Zmenšení náhledu, aby delší strana měla nejvýš `max` px (nikdy nezvětšuje). */
export function previewScale(size, max = 1000) {
  return Math.min(1, max / Math.max(...size));
}

/** Rozměry plátna v celých pixelech po zmenšení, aspoň 1 × 1 px. */
export function canvasSize(size, scale = 1) {
  return size.map(n => Math.max(1, Math.round(n * scale)));
}

/**
 * Které převrácení se přepne: tlačítko „vodorovně“ ('x') u obrázku otočeného na výšku
 * převrací zdroj svisle, aby výsledek odpovídal tomu, co uživatel vidí.
 */
export function flipAxis(axis, turn) {
  return (axis === 'x') !== isSideways(turn) ? 'x' : 'y';
}

/** Filtr pro canvas (CSS filter) z jasu, kontrastu a sytosti v procentech. */
export function cssFilter({ brightness = 100, contrast = 100, saturation = 100, grayscale = false, sepia = false }) {
  return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)${grayscale ? ' grayscale(1)' : ''}${sepia ? ' sepia(1)' : ''}`;
}

/** Kvalita pro canvas.toBlob (0,1–1) z procent. */
export function qualityFactor(percent) {
  return Math.min(1, Math.max(0.1, percent / 100));
}
