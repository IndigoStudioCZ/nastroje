// Úroky: jednoduché a složené (roční připisování) úročení. Čistá funkce bez DOM,
// testovací příklady ve vectors.json. Výsledky se nezaokrouhlují, to dělá zobrazení.

/**
 * @param {{ principal: number, rate: number, years: number, kind: 'compound' | 'simple' }} input
 *   počáteční částka, roční úrok v procentech, počet let (i desetinný), typ úročení
 * @returns {{ total: number, interest: number } | null} konečná částka a získaný úrok;
 *   null, když výpočet nedává konečné číslo (např. složené úročení se sazbou −100 % a méně)
 */
export function interest({ principal, rate, years, kind }) {
  const r = rate / 100;
  const total = kind === 'compound' ? principal * Math.pow(1 + r, years) : principal * (1 + r * years);
  if (!Number.isFinite(total)) return null;
  return { total, interest: total - principal };
}
