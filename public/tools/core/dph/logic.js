// DPH: přičtení a odečtení daně. Čistá funkce bez DOM; stejné výsledky na webu i v nativních
// implementacích hlídají testovací příklady ve vectors.json. Sazby jsou referenční data
// (/tools/data/cz-dph.json), ne součást logiky. Výsledky se nezaokrouhlují, to dělá zobrazení.

/**
 * @param {{ amount: number, rate: number, mode: 'add' | 'remove' }} input
 * @returns {{ base: number, vat: number, total: number }}
 */
export function calculate({ amount, rate, mode }) {
  const factor = 1 + rate / 100;
  const base = mode === 'remove' ? amount / factor : amount;
  const total = mode === 'remove' ? amount : amount * factor;
  return { base, vat: total - base, total };
}
