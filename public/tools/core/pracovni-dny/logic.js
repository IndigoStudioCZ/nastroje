// Pracovní dny: počet dní od pondělí do pátku mezi dvěma daty (oba dny se počítají), volitelně
// bez českých státních svátků. Čisté funkce bez DOM a bez hodin. Svátky jsou referenční data
// (/tools/data/cz-svatky.json): pevná data a svátky odvozené od Velikonoc, jejichž datum se
// počítá zde. Data jsou kalendářní dny YYYY-MM-DD, počítá se v UTC v poledne (přechod na letní
// čas výsledek neovlivní).

const DAY = 86400000;
/** Nejdelší rozsah (dny mezi daty), stejně jako dřív: zhruba sto let. */
export const MAX_RANGE_DAYS = 36525;

const pad = (n, width = 2) => String(n).padStart(width, '0');

function parseDate(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(12, 0, 0, 0);
  const valid = date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return valid ? date.getTime() : null;
}

function formatDate(ms) {
  const date = new Date(ms);
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Velikonoční neděle v gregoriánském kalendáři (anonymní algoritmus, Meeus/Jones/Butcher). */
export function easter(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

/**
 * Svátky jednoho roku podle referenčních dat, seřazené.
 * @param {number} year
 * @param {{ fixed: { date: string }[], moveable: { from: 'easter', offset: number }[] }} data
 * @returns {string[]} data YYYY-MM-DD
 */
export function holidays(year, data) {
  const fixed = data.fixed.map(holiday => `${pad(year, 4)}-${holiday.date}`);
  const sunday = parseDate(easter(year));
  const moveable = data.moveable
    .filter(holiday => holiday.from === 'easter')
    .map(holiday => formatDate(sunday + holiday.offset * DAY));
  return [...new Set([...fixed, ...moveable])].sort();
}

/**
 * @param {{ start: string, end: string, holidays: boolean | number }} input  holidays = odečíst svátky
 * @param {object} data  referenční data svátků (cz-svatky.json)
 * @returns {{ count: number } | { error: 'order' | 'range' }}
 *   order = chybí datum nebo je konec před začátkem, range = rozsah delší než MAX_RANGE_DAYS
 */
export function workingDays({ start, end, holidays: skipHolidays }, data) {
  const from = parseDate(start);
  const to = parseDate(end);
  if (from === null || to === null || to < from) return { error: 'order' };
  if ((to - from) / DAY > MAX_RANGE_DAYS) return { error: 'range' };
  const byYear = new Map();
  let count = 0;
  for (let t = from; t <= to; t += DAY) {
    const date = new Date(t);
    const weekday = date.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    if (skipHolidays) {
      const year = date.getUTCFullYear();
      if (!byYear.has(year)) byYear.set(year, new Set(holidays(year, data)));
      if (byYear.get(year).has(formatDate(t))) continue;
    }
    count++;
  }
  return { count };
}
