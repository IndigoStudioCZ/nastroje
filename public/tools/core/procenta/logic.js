// Procenta: tři běžné výpočty. Čisté funkce bez DOM; výsledky se nezaokrouhlují (to dělá
// zobrazení) a místo nekonečna nebo NaN (dělení nulou) vracejí null. Příklady ve vectors.json.

const finite = n => (Number.isFinite(n) ? n : null);

/** Kolik je `percent` % z `base` (20 % ze 150 = 30). */
export function percentOf(percent, base) {
  return finite(base * percent / 100);
}

/** Kolik procent je `part` z `whole` (30 ze 150 = 20 %); null pro celek 0. */
export function share(part, whole) {
  return whole ? finite(100 * part / whole) : null;
}

/** Procentní změna z `from` na `to` (100 → 150 = 50 %); null pro výchozí hodnotu 0. */
export function change(from, to) {
  return from ? finite(100 * (to - from) / from) : null;
}

/**
 * Výpočet podle režimu, a a b jsou dvě pole formuláře.
 * @param {{ mode: 'part' | 'share' | 'change', a: number, b: number }} input
 *   part: a = procenta, b = základ; share: a = část, b = celek; change: a = původní, b = nová hodnota
 * @returns {number | null} share a change jsou v procentech, part v jednotkách základu
 */
export function calculate({ mode, a, b }) {
  if (mode === 'share') return share(a, b);
  if (mode === 'change') return change(a, b);
  return percentOf(a, b);
}
