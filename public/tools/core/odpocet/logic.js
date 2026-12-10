// Odpočet do zvoleného dne a času. Čisté funkce bez DOM a bez hodin: čas `now` (ms od 1970)
// i časové pásmo dodá volající. Běžící odpočet je jen okamžik cíle (targetAt), takže přežije
// zavření stránky a systém ho umí odpočítávat sám (widget, hodinky), jako časovač.
//
// Místní datum a čas se na okamžik převádí podle pásma IANA (Europe/Prague…) jako v prohlížeči:
// čas, který při přechodu na letní čas neexistuje (29. 3. 2026 02:30), se posune o hodinu dopředu
// (03:30 letního času); čas, který při přechodu na zimní čas nastane dvakrát (25. 10. 2026 02:30),
// platí v prvním výskytu (letní čas).

const formatters = new Map();
function formatter(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(timeZone, new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23',
      year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    }));
  }
  return formatters.get(timeZone);
}

/** Posun pásma vůči UTC v ms v daném okamžiku (Praha v zimě +3 600 000). */
export function zoneOffset(instant, timeZone) {
  const parts = Object.fromEntries(formatter(timeZone).formatToParts(new Date(instant)).map(part => [part.type, part.value]));
  const wall = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
  return wall - Math.floor(instant / 1000) * 1000;
}

/**
 * Místní datum YYYY-MM-DD a čas HH:MM v pásmu → okamžik v ms, nebo null pro neplatný vstup.
 * @param {string} date
 * @param {string} time
 * @param {string} timeZone  IANA, např. Europe/Prague
 */
export function targetInstant(date, time, timeZone) {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
  const t = /^(\d{2}):(\d{2})$/.exec(String(time));
  if (!d || !t) return null;
  const [year, month, day, hour, minute] = [d[1], d[2], d[3], t[1], t[2]].map(Number);
  if (hour > 23 || minute > 59) return null;
  const stamp = new Date(0);
  stamp.setUTCFullYear(year, month - 1, day);
  stamp.setUTCHours(hour, minute, 0, 0);
  // neexistující den (31. 4., 29. 2. mimo přestupný rok) by se přelil do dalšího měsíce
  if (stamp.getUTCFullYear() !== year || stamp.getUTCMonth() !== month - 1 || stamp.getUTCDate() !== day) return null;
  const wall = stamp.getTime();
  // kandidáti podle posunu den před a den po; platí ten, jehož posun v okamžiku sedí, a z nich dřívější
  const before = zoneOffset(wall - 86400000, timeZone);
  const after = zoneOffset(wall + 86400000, timeZone);
  const valid = [...new Set([before, after])].map(offset => wall - offset).filter(instant => wall - zoneOffset(instant, timeZone) === instant);
  // žádný kandidát = čas spadl do mezery při přechodu na letní čas: platí posun před přechodem
  return valid.length ? Math.min(...valid) : wall - before;
}

/**
 * Zbývající čas do cíle, celé sekundy dolů; po cíli nula.
 * @returns {{ totalSeconds: number, days: number, hours: number, minutes: number, seconds: number, done: boolean } | null}
 */
export function countdown(targetAt, now) {
  if (!Number.isFinite(targetAt) || !Number.isFinite(now)) return null;
  const totalSeconds = Math.max(0, Math.floor((targetAt - now) / 1000));
  return {
    totalSeconds,
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    done: targetAt <= now,
  };
}

/** Hodiny, minuty a sekundy pod jeden den jako HH:MM:SS. */
export function clock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds)) % 86400;
  const pad = n => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}
