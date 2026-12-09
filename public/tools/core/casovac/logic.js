// Časovač jako stav a akce bez DOM a bez hodin: čas `now` (ms) dodá volající. Díky tomu stav
// jde uložit, obnovit po zavření stránky a předat widgetu nebo hodinkám: běžící časovač je jen
// okamžik konce (endsAt), systém ho umí odpočítávat sám (Live Activity, komplikace).
//
// Stav: { durationMs, remainingMs, endsAt } — endsAt je null, když časovač neběží.

/** @typedef {{ durationMs: number, remainingMs: number, endsAt: number | null }} TimerState */

/** Délka z minut a sekund v ms (záporné a neplatné hodnoty = 0). */
export function durationFrom({ minutes, seconds }) {
  const total = (Number(minutes) || 0) * 60 + (Number(seconds) || 0);
  return Math.max(0, Math.round(total * 1000));
}

/** @returns {TimerState} */
export function create(durationMs) {
  return { durationMs, remainingMs: durationMs, endsAt: null };
}

export const isRunning = state => state.endsAt !== null;

/** Zbývající čas v ms. */
export function remaining(state, now) {
  return isRunning(state) ? Math.max(0, state.endsAt - now) : state.remainingMs;
}

/**
 * @param {TimerState} state
 * @param {{ type: 'set', durationMs: number } | { type: 'start' | 'pause' | 'toggle' | 'tick', now: number } | { type: 'reset' }} action
 * @returns {TimerState}
 */
export function reduce(state, action) {
  switch (action.type) {
    // nová délka platí jen pro časovač, který neběží
    case 'set':
      return isRunning(state) ? state : create(action.durationMs);
    case 'start': {
      if (isRunning(state)) return state;
      // doběhlý časovač začne znovu od nastavené délky
      const left = state.remainingMs > 0 ? state.remainingMs : state.durationMs;
      if (left <= 0) return state;
      return { ...state, remainingMs: left, endsAt: action.now + left };
    }
    case 'pause':
      return isRunning(state) ? { ...state, remainingMs: remaining(state, action.now), endsAt: null } : state;
    case 'toggle':
      return reduce(state, { type: isRunning(state) ? 'pause' : 'start', now: action.now });
    // doběhnutí: běžící časovač, jehož konec už nastal, se zastaví na nule
    case 'tick':
      return isRunning(state) && state.endsAt <= action.now ? { ...state, remainingMs: 0, endsAt: null } : state;
    case 'reset':
      return create(state.durationMs);
    default:
      return state;
  }
}

/** Zobrazení mm:ss, sekundy se zaokrouhlují nahoru (00:01 svítí až do konce). */
export function display(ms) {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
