// Časová pásma: čas ve městě v daném okamžiku a převod místního času (výchozí Praha) do jiného
// pásma. Čisté funkce bez DOM a bez hodin: okamžik `now` (ms od 1970) dodá volající. Pravidla
// pásem (letní čas) bere z databáze pásem prostředí (Intl, v nativních aplikacích systémová),
// výsledky hlídají příklady ve vectors.json s pevným okamžikem.

/** Města v pořadí nabídky: id pásma IANA. Názvy měst jsou v texts.json (city.<id>). */
export const ZONES = ['Europe/Prague', 'Europe/London', 'America/New_York', 'America/Los_Angeles', 'Asia/Tokyo', 'Asia/Dubai', 'Australia/Sydney', 'UTC'];

/** Pásmo, ve kterém se zadává místní čas („Čas v Praze“). */
export const HOME_ZONE = 'Europe/Prague';

const MINUTE = 60000;
const DAY = 86400000;
const pad = n => String(n).padStart(2, '0');

// Místní datum a čas v pásmu jako čísla (hodiny 0–23)
const formatters = new Map();
function parts(zone, instant) {
  if (!formatters.has(zone)) {
    formatters.set(zone, new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  }
  const values = {};
  for (const part of formatters.get(zone).formatToParts(new Date(instant))) values[part.type] = Number(part.value);
  return values;
}

/** Posun pásma proti UTC v minutách v daném okamžiku (Praha v zimě 60, v létě 120). */
export function zoneOffset({ zone, now }) {
  const p = parts(zone, now);
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((wall - Math.floor(now / 1000) * 1000) / MINUTE);
}

/**
 * Čas ve městě v okamžiku `now`.
 * @param {{ zone: string, now: number }} input
 * @returns {{ date: string, time: string, offset: number }} datum YYYY-MM-DD, čas HH:MM:SS, posun v minutách
 */
export function clock({ zone, now }) {
  const p = parts(zone, now);
  return { date: `${p.year}-${pad(p.month)}-${pad(p.day)}`, time: `${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}`, offset: zoneOffset({ zone, now }) };
}

/**
 * Okamžik (ms od 1970), kdy je v pásmu daný místní čas. Při přechodu na letní čas neexistující
 * hodina (v Praze 2:00–2:59) se posune dopředu o hodinu, při přechodu na zimní čas se dvakrát
 * opakovaná hodina bere ta první (letní). Stejně jako Temporal s volbou „compatible“.
 * @returns {number | null} null pro neplatné datum nebo čas
 */
export function toInstant({ date, time, zone }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}(:\d{2})?$/.test(time || '')) return null;
  const iso = `${date}T${time.length === 5 ? `${time}:00` : time}`;
  const asUtc = Date.parse(`${iso}Z`);
  // jen skutečná data a časy (ne 30. 2. ani 24:00, které by Date.parse přetočil dál)
  if (!Number.isFinite(asUtc) || new Date(asUtc).toISOString().slice(0, 19) !== iso) return null;
  // posun den před a den po: kolem jednoho přechodu jsou nejvýš dva různé
  const before = zoneOffset({ zone, now: asUtc - DAY }), after = zoneOffset({ zone, now: asUtc + DAY });
  const candidates = [...new Set([before, after])]
    .map(offset => asUtc - offset * MINUTE)
    .filter(instant => asUtc - zoneOffset({ zone, now: instant }) * MINUTE === instant);
  if (candidates.length) return Math.min(...candidates);
  // místní čas v mezeře letního času: posun platný před přechodem ho přenese za mezeru
  return asUtc - before * MINUTE;
}

/**
 * Místní čas v pásmu `from` převedený do pásma `to`.
 * @param {{ date: string, time: string, from?: string, to: string }} input
 * @returns {{ instant: number, date: string, time: string, offset: number } | null}
 */
export function convert({ date, time, from = HOME_ZONE, to }) {
  const instant = toInstant({ date, time, zone: from });
  if (instant === null) return null;
  return { instant, ...clock({ zone: to, now: instant }) };
}
