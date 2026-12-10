// Generátor hesel: čisté funkce bez DOM. Náhoda se do logiky vkládá zvenku: web předá
// crypto.getRandomValues přes fromUint32 (rovnoměrně, bez zkreslení modulem), testy a nativní
// implementace pevnou posloupnost čísel. Stejné výsledky hlídají příklady ve vectors.json.

// Písmena bez snadno zaměnitelných i, l, o, I, L, O; číslice bez 0 a 1.
export const LETTERS = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ';
export const DIGITS = '23456789';
export const SYMBOLS = '!@#$%&*-_+=';
export const LIMITS = { length: [8, 128], count: [1, 10] };

const clamp = (value, [min, max]) => Math.min(max, Math.max(min, Math.floor(Number(value) || 0)));

/**
 * Volby v povoleném rozsahu: délka 8–128, počet 1–10 (celá čísla, prázdné = nejmenší hodnota).
 * symbols a digits mohou být true/false nebo 1/0 (tak je nese manifest a adresa).
 * @returns {{ length: number, count: number, symbols: boolean, digits: boolean }}
 */
export function normalize({ length, count, symbols, digits }) {
  return { length: clamp(length, LIMITS.length), count: clamp(count, LIMITS.count), symbols: Boolean(symbols), digits: Boolean(digits) };
}

/** Znaky, ze kterých se heslo skládá: písmena vždy, pak číslice a speciální znaky podle voleb. */
export function alphabet({ symbols, digits }) {
  return LETTERS + (digits ? DIGITS : '') + (symbols ? SYMBOLS : '');
}

/**
 * Náhodné celé číslo 0 … n−1 z 32bitových náhodných čísel. Čísla nad posledním celým násobkem n
 * se zahodí (rejection sampling), takže žádný znak abecedy nemá vyšší šanci.
 * @param {() => number} nextUint32 zdroj čísel 0 … 2^32−1, na webu crypto.getRandomValues
 * @returns {(n: number) => number}
 */
export function fromUint32(nextUint32) {
  return n => {
    const limit = 2 ** 32 - (2 ** 32 % n);
    let value;
    do value = nextUint32(); while (value >= limit);
    return value % n;
  };
}

/**
 * @param {{ length: number, count: number, symbols: boolean | number, digits: boolean | number }} options
 * @param {(n: number) => number} randomInt náhodné celé číslo 0 … n−1
 * @returns {string[]} hesla
 */
export function generate(options, randomInt) {
  const { length, count, symbols, digits } = normalize(options);
  const chars = alphabet({ symbols, digits });
  return Array.from({ length: count }, () => Array.from({ length }, () => chars[randomInt(chars.length)]).join(''));
}

/**
 * Pro testovací příklady: generate s pevnou posloupností 32bitových čísel (dokola) místo náhody,
 * včetně zahazování čísel nad hranicí jako ve fromUint32.
 */
export function generateFrom(options, uint32s) {
  let index = 0;
  return generate(options, fromUint32(() => uint32s[index++ % uint32s.length]));
}
