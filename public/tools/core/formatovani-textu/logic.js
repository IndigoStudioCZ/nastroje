// Formátování textu: čisté funkce bez DOM. Velikost písmen se řídí jazykem (locale), který
// dodá volající, například 'cs-CZ' (jinak se chová třeba turečtina: i → İ). Stejné výsledky
// na webu i v nativních implementacích hlídají testovací příklady ve vectors.json.

/** VELKÁ PÍSMENA */
export function upper(text, locale) {
  return text.toLocaleUpperCase(locale);
}

/** malá písmena */
export function lower(text, locale) {
  return text.toLocaleLowerCase(locale);
}

/**
 * Začátky Slov: vše malými písmeny, velké jen písmeno na začátku textu nebo po bílém znaku.
 * Slovo, které nezačíná písmenem („(praha“), zůstane malé, stejně jako část za spojovníkem.
 */
export function titleCase(text, locale) {
  return lower(text, locale).replace(/(^|\s)(\p{L})/gu, (match, space, letter) => space + letter.toLocaleUpperCase(locale));
}

/**
 * Odstranit nadbytečné mezery: řady mezer a tabulátorů → jedna mezera, žádné mezery na začátku
 * a konci řádků, ořez celého textu. Prázdné řádky uprostřed zůstanou.
 */
export function collapseSpaces(text) {
  return text.replace(/[\t ]+/g, ' ').replace(/ *\n */g, '\n').trim();
}

/** Odstranit prázdné řádky: zahodí řádky, které jsou prázdné nebo jen z bílých znaků. */
export function removeEmptyLines(text) {
  return text.split('\n').filter(line => line.trim()).join('\n');
}

const ACTIONS = { upper, lower, title: titleCase, trim: collapseSpaces, lines: removeEmptyLines };

/** Názvy akcí v pořadí tlačítek. */
export const ACTION_IDS = Object.keys(ACTIONS);

/**
 * @param {string} text
 * @param {'upper' | 'lower' | 'title' | 'trim' | 'lines'} action
 * @param {string} locale
 * @returns {string} upravený text; neznámá akce text vrátí beze změny
 */
export function transform(text, action, locale) {
  return Object.hasOwn(ACTIONS, action) ? ACTIONS[action](text, locale) : text;
}
