// Počítadlo slov: čisté funkce bez DOM. Stejné výsledky na webu i v nativních implementacích
// hlídají testovací příklady ve vectors.json.
//
// Definice (nativní implementace je musí dodržet):
// - bílé znaky = \s v JavaScriptu s příznakem u (mezera, tabulátor, konce řádků, nezlomitelná
//   mezera U+00A0, U+1680, U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000, U+FEFF),
// - slovo = úsek mezi bílými znaky (i samotné emoji nebo pomlčka),
// - znak = kódový bod Unicode, ne grafém: emoji s odstínem pleti jsou dva znaky,
// - věta = skupina . ! ? před bílým znakem nebo na konci textu; jde o odhad, zkratky („např.“)
//   se počítají jako konec věty, desetinná tečka („3.50“) ne.

const WHITESPACE = /\s/gu;
const SENTENCE_END = /[.!?]+(?=\s|$)/gu;

/** Rychlost čtení ve slovech za minutu. */
export const WORDS_PER_MINUTE = 220;

/** Doba čtení v celých minutách, zaokrouhleno nahoru, nejméně 1. */
export function readingMinutes(words) {
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/**
 * @param {string} text
 * @returns {{ words: number, characters: number, charactersNoSpaces: number, sentences: number, readingMinutes: number }}
 */
export function count(text) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/u).length : 0;
  return {
    words,
    characters: [...text].length,
    charactersNoSpaces: [...text.replace(WHITESPACE, '')].length,
    sentences: (text.match(SENTENCE_END) || []).length,
    readingMinutes: readingMinutes(words),
  };
}
