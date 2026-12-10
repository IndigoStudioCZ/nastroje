// Stopky jako stav a akce bez DOM a bez hodin: čas `now` (ms od 1970) dodá volající. Běžící
// stopky jsou okamžik spuštění (startedAt) plus čas naměřený před poslední pauzou, takže stav
// jde uložit a obnovit po zavření stránky a systém ho umí zobrazovat sám (widget, hodinky).
//
// Stav: { elapsedMs, startedAt, laps } — startedAt je null, když stopky stojí; laps jsou
// celkové časy v okamžiku mezičasu (ms), od prvního.

/** @typedef {{ elapsedMs: number, startedAt: number | null, laps: number[] }} StopwatchState */

/** @returns {StopwatchState} */
export function create() {
  return { elapsedMs: 0, startedAt: null, laps: [] };
}

export const isRunning = state => state.startedAt !== null;

/** Naměřený čas v ms (posun hodin dozadu nikdy nedá méně než před spuštěním). */
export function elapsed(state, now) {
  return isRunning(state) ? state.elapsedMs + Math.max(0, now - state.startedAt) : state.elapsedMs;
}

/**
 * @param {StopwatchState} state
 * @param {{ type: 'start' | 'pause' | 'toggle' | 'lap', now: number } | { type: 'reset' }} action
 * @returns {StopwatchState}
 */
export function reduce(state, action) {
  switch (action.type) {
    case 'start':
      return isRunning(state) ? state : { ...state, startedAt: action.now };
    case 'pause':
      return isRunning(state) ? { ...state, elapsedMs: elapsed(state, action.now), startedAt: null } : state;
    case 'toggle':
      return reduce(state, { type: isRunning(state) ? 'pause' : 'start', now: action.now });
    // mezičas jen za běhu, jako dřív
    case 'lap':
      return isRunning(state) ? { ...state, laps: [...state.laps, elapsed(state, action.now)] } : state;
    case 'reset':
      return create();
    default:
      return state;
  }
}

/** Zobrazení mm:ss.cc (setiny dolů, minuty i nad 99). */
export function display(ms) {
  const total = Math.max(0, Math.floor(ms));
  const centis = Math.floor(total / 10) % 100;
  const seconds = Math.floor(total / 1000) % 60;
  const minutes = Math.floor(total / 60000);
  const pad = n => String(n).padStart(2, '0');
  return `${pad(minutes)}:${pad(seconds)}.${pad(centis)}`;
}
