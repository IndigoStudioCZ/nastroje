// Metadata souboru: základní údaje z hodnot, které o souboru dá prohlížeč nebo systém
// (název, typ MIME, velikost v bajtech, čas poslední změny v ms, rozměry obrázku).
// Čisté funkce bez DOM; čtení souboru a dekódování obrázku dělá rozhraní.
// Formát čísel a dat podle jazyka dodá zobrazení.

/** Velikost v kilobajtech (1 kB = 1024 B), nezaokrouhleně; záporná a neplatná velikost = 0. */
export function sizeInKilobytes(bytes) {
  const size = Number(bytes);
  return Number.isFinite(size) && size > 0 ? size / 1024 : 0;
}

/** Typ MIME, nebo null, když ho prohlížeč nezná (prázdný řetězec). */
export function mimeType(type) {
  const value = String(type ?? '').trim().toLowerCase();
  return value || null;
}

/** Obrázek, u kterého má smysl zjišťovat rozměry. */
export const isImage = type => (mimeType(type) ?? '').startsWith('image/');

/** Rozměry v pixelech, nebo null, když obrázek nejde přečíst (nulové nebo neplatné rozměry). */
export function dimensions(width, height) {
  const valid = value => Number.isInteger(value) && value > 0;
  return valid(width) && valid(height) ? { width, height } : null;
}

/**
 * Údaje k zobrazení: { name, type, isImage, sizeKb, size, lastModified }.
 * type je null u neznámého typu, lastModified je null, když čas chybí.
 */
export function describeFile({ name = '', type = '', size = 0, lastModified = null }) {
  return {
    name: String(name),
    type: mimeType(type),
    isImage: isImage(type),
    size: Math.max(0, Number(size) || 0),
    sizeKb: sizeInKilobytes(size),
    lastModified: Number.isFinite(lastModified) ? lastModified : null,
  };
}
