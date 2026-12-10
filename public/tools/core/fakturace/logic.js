// Fakturace: součty jednoduché faktury s jednou položkou a datum splatnosti. Čisté funkce bez DOM
// a bez hodin (dnešní datum dodá volající), testovací příklady ve vectors.json.
// Částky se nezaokrouhlují, to dělá zobrazení.

/**
 * @param {{ price: number, quantity: number, vatRate: number }} input cena za položku, počet, sazba DPH v procentech
 * @returns {{ base: number, vat: number, total: number }} základ, DPH a celkem k úhradě
 */
export function invoiceTotals({ price, quantity, vatRate }) {
  const base = price * quantity;
  const vat = base * vatRate / 100;
  return { base, vat, total: base + vat };
}

/**
 * Datum o daný počet dní později (výchozí splatnost = vystavení + 14 dní). Počítá v kalendářních
 * dnech bez časového pásma, takže nezáleží na letním čase ani na tom, kde zařízení je.
 * @param {string} date datum ve tvaru RRRR-MM-DD
 * @param {number} days počet dní (i záporný)
 * @returns {string} RRRR-MM-DD, nebo prázdný text pro neplatné datum
 */
export function addDays(date, days) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return '';
  const [year, month, day] = match.slice(1).map(Number);
  const start = new Date(Date.UTC(year, month - 1, day));
  if (start.getUTCMonth() !== month - 1 || start.getUTCDate() !== day) return '';
  return new Date(start.getTime() + days * 86400000).toISOString().slice(0, 10);
}
