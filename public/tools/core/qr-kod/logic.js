// QR kód: kontrola textu před kódováním a rozvržení modulů na plátno. Samotné kódování
// (Reed–Solomon, masky) dělá knihovna třetí strany (/tools/qr.js), tady zůstává jen to, co
// musí platit stejně na webu i v nativních implementacích (testovací příklady ve vectors.json).
//
// Obsah QR kódu je text beze změny v UTF-8 (bajtový režim, bez BOM). Kapacita je proto
// v bajtech, ne ve znacích: česká písmena mají 2 bajty, emoji 4.

/** Největší počet bajtů v bajtovém režimu pro verzi 40 podle úrovně opravy chyb. */
export const CAPACITY = { L: 2953, M: 2331, Q: 1663, H: 1273 };

/** Délka textu v bajtech UTF-8 (neplatná samotná náhradní polovina = 3 bajty, jako U+FFFD). */
export function utf8Length(text) {
  let bytes = 0;
  for (const char of text) {
    const code = char.codePointAt(0);
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/**
 * @param {string} text
 * @param {'L' | 'M' | 'Q' | 'H'} [level] úroveň opravy chyb, web používá M
 * @returns {{ status: 'empty' | 'ok' | 'too-long', bytes: number, capacity: number }}
 */
export function validate(text, level = 'M') {
  const bytes = utf8Length(text);
  const capacity = CAPACITY[level];
  return { status: bytes === 0 ? 'empty' : bytes > capacity ? 'too-long' : 'ok', bytes, capacity };
}

/**
 * Rozvržení na čtvercové plátno: celé pixely na modul, kolem tichá zóna (4 moduly podle normy),
 * kód uprostřed.
 * @param {number} modules počet modulů na stranu (21 pro verzi 1 … 177 pro verzi 40)
 * @param {number} size strana plátna v px
 * @returns {{ cell: number, offset: number, size: number }} modul v px, odsazení kódu, strana kódu v px
 */
export function layout(modules, size, quietZone = 4) {
  const cell = Math.floor(size / (modules + 2 * quietZone));
  const codeSize = cell * modules;
  return { cell, offset: Math.floor((size - codeSize) / 2), size: codeSize };
}

// Obsah s tajemstvím se neukládá ani nedává do adresy: heslo k Wi-Fi (WIFI:…;P:heslo;)
// a klíč dvoufázového ověření (otpauth://…?secret=…).
export function isSecret(text) {
  const value = String(text || '').trim();
  return /^WIFI:/i.test(value) && /(^|;)P:[^;]/i.test(value.slice(5)) || /^otpauth:\/\//i.test(value);
}
