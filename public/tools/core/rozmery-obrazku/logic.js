// Rozměry obrázku: poměr stran, megapixely, orientace a přepočet rozměrů se zachováním poměru.
// Čisté funkce bez DOM; rozměry obrázku zjistí rozhraní (na webu dekódováním v prohlížeči).

/** Největší společný dělitel dvou nezáporných celých čísel. */
export function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

/**
 * Poměr stran v nejmenších celých číslech, 1920 × 1080 → [16, 9].
 * @returns {[number, number] | null} null pro nulové nebo neplatné rozměry
 */
export function aspectRatio(width, height) {
  if (!valid(width) || !valid(height)) return null;
  const d = gcd(width, height);
  return [width / d, height / d];
}

/** Počet megapixelů (milionů pixelů), nezaokrouhleně. */
export function megapixels(width, height) {
  return (width * height) / 1e6;
}

/** @returns {'landscape' | 'portrait' | 'square'} na šířku, na výšku, čtverec */
export function orientation(width, height) {
  return width > height ? 'landscape' : width < height ? 'portrait' : 'square';
}

/**
 * Akce nástroje: údaje o obrázku z jeho rozměrů a velikosti souboru.
 * @param {{ width: number, height: number, bytes: number }} input
 * @returns {{ ratio: [number, number], megapixels: number, orientation: string, kilobytes: number } | null}
 */
export function describe({ width, height, bytes }) {
  const ratio = aspectRatio(width, height);
  if (!ratio) return null;
  return { ratio, megapixels: megapixels(width, height), orientation: orientation(width, height), kilobytes: bytes / 1024 };
}

/**
 * Nové rozměry se stejným poměrem stran: zadejte cílovou šířku, nebo výšku (šířka má přednost).
 * Druhý rozměr se zaokrouhlí na celé pixely, nejméně 1.
 * @param {{ width: number, height: number, targetWidth?: number, targetHeight?: number }} input
 * @returns {{ width: number, height: number } | null}
 */
export function scaleTo({ width, height, targetWidth, targetHeight }) {
  if (!valid(width) || !valid(height)) return null;
  if (valid(targetWidth)) return { width: targetWidth, height: Math.max(1, Math.round((height * targetWidth) / width)) };
  if (valid(targetHeight)) return { width: Math.max(1, Math.round((width * targetHeight) / height)), height: targetHeight };
  return null;
}

// rozměr = kladné celé číslo
function valid(value) {
  return Number.isInteger(value) && value > 0;
}
