// Kalendář: mřížka jednoho měsíce. Čisté funkce bez DOM a bez hodin: dnešní den dodá volající.
// Měsíc je text YYYY-MM, dny v týdnu jako v JavaScriptu (0 = neděle … 6 = sobota).
// Počítá se v UTC v poledne, takže časové pásmo ani přechod na letní čas mřížku neposune.

/** YYYY-MM → { year, month } (month 1–12), nebo null. */
export function parseMonth(value) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return month >= 1 && month <= 12 ? { year, month } : null;
}

const pad = (n, width = 2) => String(n).padStart(width, '0');
const utcNoon = (year, month, day) => {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(12, 0, 0, 0);
  return date;
};

/** Měsíc posunutý o delta měsíců (záporné dozadu): shiftMonth('2026-12', 1) = '2027-01'. */
export function shiftMonth(value, delta) {
  const parsed = parseMonth(value);
  if (!parsed) return null;
  const index = parsed.year * 12 + parsed.month - 1 + Math.trunc(Number(delta) || 0);
  const year = Math.floor(index / 12);
  if (year < 0 || year > 9999) return null;
  return `${pad(year, 4)}-${pad(index - year * 12 + 1)}`;
}

/** Měsíc, do kterého patří den YYYY-MM-DD. */
export const monthOf = iso => (/^\d{4}-\d{2}-\d{2}$/.test(String(iso)) ? String(iso).slice(0, 7) : null);

/** Pořadí dnů v týdnu v záhlaví podle prvního dne týdne (1 = pondělí, 0 = neděle). */
export function weekdayOrder(weekStart) {
  return Array.from({ length: 7 }, (_, i) => (weekStart + i) % 7);
}

/**
 * @param {{ month: string, today?: string, weekStart: number }} input
 * @returns {{ offset: number, days: number, today: number | null } | null}
 *   offset = prázdná pole před prvním dnem, days = počet dní v měsíci,
 *   today = číslo dnešního dne, když dnešek leží v zobrazeném měsíci
 */
export function monthGrid({ month, today = null, weekStart = 1 }) {
  const parsed = parseMonth(month);
  if (!parsed) return null;
  const first = utcNoon(parsed.year, parsed.month, 1).getUTCDay();
  // nultý den dalšího měsíce = poslední den tohoto (přestupné roky řeší kalendář sám)
  const days = utcNoon(parsed.year, parsed.month + 1, 0).getUTCDate();
  const todayDay = monthOf(today) === month ? Number(String(today).slice(8, 10)) : null;
  return { offset: (first - weekStart + 7) % 7, days, today: todayDay };
}
