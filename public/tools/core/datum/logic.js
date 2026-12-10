// Datum: rozdíl mezi dvěma daty a posun data o zadaný počet dní. Čisté funkce bez DOM a bez
// hodin. Data jsou kalendářní dny ve tvaru YYYY-MM-DD; počítá se v UTC v poledne, takže
// přechod na letní a zimní čas (den o 23 nebo 25 hodinách) výsledek neovlivní.

const DAY = 86400000;

/** Kalendářní den YYYY-MM-DD → ms (UTC poledne), nebo null pro neplatné datum (např. 2025-02-29). */
export function parseDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(12, 0, 0, 0);
  const valid = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? date.getTime() : null;
}

/** ms → YYYY-MM-DD (jen roky 0000–9999, jinak null). */
export function formatDate(ms) {
  if (!Number.isFinite(ms)) return null;
  const date = new Date(ms);
  const year = date.getUTCFullYear();
  if (!(year >= 0 && year <= 9999)) return null;
  const pad = (n, width = 2) => String(n).padStart(width, '0');
  return `${pad(year, 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Počet dní z prvního data do druhého (záporný, když je druhé dřív), nebo null. */
export function diffDays(start, end) {
  const a = parseDate(start);
  const b = parseDate(end);
  if (a === null || b === null) return null;
  return Math.round((b - a) / DAY);
}

/**
 * Datum posunuté o počet dní. Desetinný posun se zaokrouhlí jako dřív (Math.round: 0,5 → 1,
 * −0,5 → 0, −1,5 → −1). Null, když datum nebo výsledek není platný.
 */
export function addDays(iso, days) {
  const start = parseDate(iso);
  const shift = Number(days);
  if (start === null || !Number.isFinite(shift)) return null;
  return formatDate(start + Math.round(shift) * DAY);
}

/**
 * @param {{ start: string, end: string, shift: number }} input
 * @returns {{ days: number, relation: 'before' | 'same' | 'after', shifted: string | null } | null}
 *   days = rozdíl se znaménkem, relation = kde leží druhé datum vůči prvnímu; null bez platných dat
 */
export function calculate({ start, end, shift }) {
  const days = diffDays(start, end);
  if (days === null) return null;
  const relation = days < 0 ? 'before' : days === 0 ? 'same' : 'after';
  return { days, relation, shifted: addDays(start, shift) };
}
