// Spropitné: kolik přidat k účtu a kolik zaplatí každý. Čistá funkce bez DOM,
// výsledky se nezaokrouhlují (to dělá zobrazení), příklady ve vectors.json.

/**
 * @param {{ bill: number, percent: number, people: number }} input
 *   people se zaokrouhlí dolů na celé osoby, nejméně 1 (prázdné nebo neplatné pole = 1)
 * @returns {{ tip: number, total: number, perPerson: number }}
 */
export function split({ bill, percent, people }) {
  const count = Math.max(1, Math.floor(people) || 0);
  const tip = bill * percent / 100;
  const total = bill + tip;
  return { tip, total, perPerson: total / count };
}
