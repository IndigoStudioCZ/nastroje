// Hodinová sazba: kolik účtovat za hodinu, aby po nákladech zbyl měsíční cíl. Čistá funkce bez DOM,
// testovací příklady ve vectors.json. Výsledek se nezaokrouhluje, to dělá zobrazení.

/**
 * @param {{ target: number, costs: number, hours: number }} input měsíční cíl, náklady a rezerva, fakturovatelné hodiny
 * @returns {{ rate: number | null }} sazba bez DPH za hodinu; null, když hodin není víc než nula
 */
export function hourlyRate({ target, costs, hours }) {
  if (!(hours > 0)) return { rate: null };
  return { rate: (target + costs) / hours };
}
