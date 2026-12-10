// Splátky: anuitní (stejná měsíční) splátka úvěru se stálou sazbou, bez poplatků a pojištění.
// Čistá funkce bez DOM, testovací příklady ve vectors.json. Výsledky se nezaokrouhlují.

/**
 * @param {{ principal: number, rate: number, years: number }} input výše úvěru, roční úrok v procentech, doba v letech
 * @returns {{ months: number, payment: number, total: number, interest: number } | null}
 *   počet splátek, měsíční splátka, celkem zaplaceno, úroky celkem; null, když vyjde méně než jedna splátka
 */
export function loanPayment({ principal, rate, years }) {
  const r = rate / 1200;
  // počet měsíčních splátek se zaokrouhluje na celé měsíce
  const months = Math.round(years * 12);
  if (months < 1) return null;
  // bez úroku se jistina jen dělí, jinak anuitní vzorec P × r / (1 − (1 + r)^−n)
  const payment = r ? principal * r / (1 - Math.pow(1 + r, -months)) : principal / months;
  const total = payment * months;
  return { months, payment, total, interest: total - principal };
}
