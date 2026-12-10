// Převody měn podle referenčních kurzů ECB. Kurz = kolik jednotek měny dostanete za 1 EUR
// (tak je ECB vydává), převod mezi dvěma měnami jde přes euro. Čisté funkce bez DOM a sítě:
// kurzy dodá volající (Worker /api/kurzy, uložená kopie v zařízení), testy ve vectors.json.

// Měny, které nástroj nabízí, v pořadí nabídky (kurz musí být v datech ECB, jinak se nenabízí).
export const CURRENCIES = ['CZK', 'EUR', 'USD', 'GBP', 'PLN', 'CHF', 'HUF', 'JPY', 'SEK', 'NOK', 'DKK'];

const DAY = 86400000;
const dayNumber = iso => Math.round(Date.parse(`${iso}T12:00:00Z`) / DAY);

/**
 * @param {{ amount: number, from: string, to: string, rates: Record<string, number> }} input
 * @returns {{ value: number, rate: number } | null} null, když kurz jedné z měn chybí
 */
export function convert({ amount, from, to, rates }) {
  const a = rates?.[from], b = rates?.[to];
  if (!(a > 0) || !(b > 0)) return null;
  return { value: amount / a * b, rate: b / a };
}

/** Stáří kurzů ve dnech (data jako YYYY-MM-DD). */
export function ratesAge({ date, today }) {
  return dayNumber(today) - dayNumber(date);
}

// ECB vydává kurzy v pracovní dny kolem 16:00; nejdelší mezera (Velikonoce, Vánoce) je pět dní.
export const MAX_AGE_DAYS = 5;

/** Kurzy starší než nejdelší běžná mezera mezi vydáními. */
export function isStale({ date, today, maxDays = MAX_AGE_DAYS }) {
  return ratesAge({ date, today }) > maxDays;
}
