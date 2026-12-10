// Klakson: definice klaksonů a výpočty bez zvuku. Syntéza (Web Audio) je v rozhraní,
// tady jsou jen čísla: parametry hlasů, plán tónů a převod ladění a hlasitosti.
// Názvy a popisky klaksonů pro uživatele jsou v texts.json ("<id>" a "<id>Hint").
//
// Parametry hlasu: wave (tvar vlny oscilátoru), tones (Hz), filterType a cutoff (Hz), q,
// drive (zkreslení), attack a release (s), rise (o kolik níž tón začíná), fall (kam spadne
// po puštění), wobble (chvění v centech).
// hold: zní, dokud je tlačítko stisknuté; notes: [začátek, délka, tóny?] se přehrají celé;
// synth: vlastní syntéza v rozhraní (klaxon, houkačka, zvonec) s daty v definici.

const CAR_HORN = { wave: 'square', tones: [415, 523], cutoff: 3200, q: 1.5, drive: 3, attack: 0.012, release: 0.05 };

const TRAIN_HORN = { wave: 'sawtooth', cutoff: 2800, q: 0.8, drive: 1.5, attack: 0.18, release: 0.35, rise: 0.04, wobble: 5 };

// La Cucaracha: dvakrát pět not, podruhé s delší poslední notou
const CUCARACHA = [0, 1.3].flatMap(t => [
  [t, 0.1, [392]],
  [t + 0.14, 0.1, [392]],
  [t + 0.28, 0.1, [392]],
  [t + 0.42, 0.32, [523.3]],
  [t + 0.8, t ? 0.45 : 0.3, [659.3]],
]);

export const HORNS = [
  { id: 'car', hold: true, ...CAR_HORN },
  { id: 'lock', ...CAR_HORN, notes: [[0, 0.06], [0.15, 0.06]] },
  { id: 'scooter', hold: true, wave: 'square', tones: [587], filterType: 'bandpass', cutoff: 2400, q: 3, drive: 4, attack: 0.01, release: 0.04 },
  { id: 'truck', hold: true, wave: 'sawtooth', tones: [185, 233, 277], cutoff: 2200, q: 2, drive: 2.5, attack: 0.08, release: 0.15, rise: 0.06, wobble: 8 },
  { id: 'usTrain', hold: true, ...TRAIN_HORN, tones: [311.1, 370, 415.3, 493.9, 622.3] },
  { id: 'euTrain', ...TRAIN_HORN, attack: 0.08, release: 0.25, notes: [[0, 0.5, [415.3]], [0.62, 0.75, [329.6]]] },
  { id: 'ship', hold: true, wave: 'sawtooth', tones: [87, 174], cutoff: 900, q: 1.2, drive: 2, attack: 0.45, release: 0.9, rise: 0.08, fall: 0.8, wobble: 4 },
  { id: 'airHorn', hold: true, wave: 'sawtooth', tones: [440, 444], cutoff: 6000, drive: 6, attack: 0.03, release: 0.08, rise: 0.03, wobble: 12 },
  // Klaxon: membránu roztáčí motor, tón proto stoupá („aú“) a na konci spadne („ga“).
  // sweep a band: [čas, Hz, způsob] — set = skok, exp = exponenciálně, linear = lineárně.
  {
    id: 'klaxon', synth: 'sweep', length: 0.85,
    wave: 'sawtooth', tones: [110], filterType: 'bandpass', cutoff: 1200, q: 2.5, drive: 5, attack: 0.04, release: 0.12,
    sweep: [[0, 110, 'set'], [0.38, 330, 'exp'], [0.62, 330, 'set'], [0.9, 165, 'exp']],
    band: [[0, 1400, 'set'], [0.45, 650, 'linear'], [0.85, 1000, 'linear']],
  },
  {
    id: 'bulb', synth: 'sweep', length: 0.22,
    wave: 'sawtooth', tones: [360], filterType: 'bandpass', cutoff: 1300, q: 4, drive: 6, attack: 0.02, release: 0.06,
    sweep: [[0, 360, 'set'], [0.24, 290, 'exp']],
    band: [[0, 1500, 'set'], [0.24, 900, 'linear']],
  },
  { id: 'cucaracha', wave: 'square', cutoff: 3500, drive: 2, attack: 0.01, release: 0.04, notes: CUCARACHA },
  // Zvonec: nesouzvučné alikvóty kovu [násobek základního tónu, hlasitost, doznění v s], každý doznívá jinak rychle.
  {
    id: 'tram', synth: 'bell', base: 1180, strikes: [0, 0.24],
    partials: [[1, 0.45, 1.4], [2.76, 0.25, 0.7], [5.4, 0.12, 0.35], [8.93, 0.06, 0.2]],
  },
];

/** Definice klaksonu podle id, neznámé id → null */
export function horn(id) {
  return HORNS.find(item => item.id === id) ?? null;
}

/** Id klaksonů v pořadí tlačítek */
export function hornIds() {
  return HORNS.map(item => item.id);
}

/** Násobek frekvence pro posun o daný počet půltónů (rovnoměrné ladění): 12 = oktáva výš = 2 */
export function pitchFactor(semitones) {
  return 2 ** (semitones / 12);
}

/** Zesílení z hlasitosti 0–100 %: kvadraticky, aby posuvník odpovídal vnímání hlasitosti */
export function volumeGain(percent) {
  return (percent / 100) ** 2;
}

/** Hlasitost ozvěny (zpožděné kopie): zapnutá = 0,5 */
export function echoGain(on) {
  return on ? 0.5 : 0;
}

/** Ladění pro zobrazení: znaménko (+, − nebo nic) a počet půltónů bez znaménka */
export function pitchParts(semitones) {
  return { sign: semitones > 0 ? '+' : semitones < 0 ? '−' : '', semitones: Math.abs(semitones) };
}

/**
 * Plán tónů klaksonu: [{ start, duration, frequencies }] v sekundách od stisku a Hz po posunu ladění.
 * Klakson, který zní po dobu držení, má duration null. Zvonec má jeden záznam na každý alikvót
 * každého úderu (duration = doznění). Neznámé id → prázdný plán.
 */
export function schedule(id, semitones = 0) {
  const item = horn(id);
  if (!item) return [];
  const factor = pitchFactor(semitones);
  const pitched = tones => tones.map(frequency => frequency * factor);
  if (item.synth === 'bell') {
    return item.strikes.flatMap(start => item.partials.map(([ratio, , decay]) => ({
      start, duration: decay, frequencies: [item.base * ratio * factor],
    })));
  }
  if (item.synth === 'sweep') return [{ start: 0, duration: item.length, frequencies: pitched(item.tones) }];
  if (item.notes) {
    return item.notes.map(([start, duration, tones]) => ({ start, duration, frequencies: pitched(tones || item.tones) }));
  }
  return [{ start: 0, duration: null, frequencies: pitched(item.tones) }];
}
