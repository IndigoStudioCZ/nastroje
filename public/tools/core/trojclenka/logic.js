// Trojčlenka: když A odpovídá B, kolik odpovídá C? Čistá funkce bez DOM, příklady ve vectors.json.
// Přímá úměra: x = C · B / A (dvakrát víc A, dvakrát víc B).
// Nepřímá úměra: x = A · B / C (dvakrát víc pracovníků, poloviční čas).

/**
 * @param {{ a: number, b: number, c: number, inverse: boolean }} input
 * @returns {number | null} null, když je dělitel (A u přímé, C u nepřímé úměry) nula
 */
export function solve({ a, b, c, inverse }) {
  const denominator = inverse ? c : a;
  if (!denominator) return null;
  return inverse ? a * b / denominator : c * b / denominator;
}
