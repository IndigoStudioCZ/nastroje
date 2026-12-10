// Převody jednotek: délka, hmotnost, plocha, objem, rychlost a teplota. Čisté funkce bez DOM;
// stejné výsledky na webu i v nativních implementacích hlídají příklady ve vectors.json.
// Koeficienty jsou fyzika (definice jednotek), ne referenční data, proto zůstávají tady.
// Výsledky se nezaokrouhlují, to dělá zobrazení.

/**
 * Veličiny a jejich jednotky v pořadí, v jakém je nabízí rozhraní. Koeficient = kolik základních
 * jednotek (m, kg, m², l, m/s) je jedna jednotka. Teplota koeficient nemá, převádí se přes °C.
 */
export const UNITS = {
  length: [['mm', 0.001], ['cm', 0.01], ['m', 1], ['km', 1000], ['in', 0.0254], ['ft', 0.3048], ['mi', 1609.344]],
  mass: [['mg', 0.000001], ['g', 0.001], ['kg', 1], ['t', 1000], ['lb', 0.45359237]],
  area: [['cm2', 0.0001], ['m2', 1], ['km2', 1000000], ['ha', 10000], ['ft2', 0.09290304]],
  volume: [['ml', 0.001], ['l', 1], ['m3', 1000], ['gal', 3.785411784]],
  speed: [['mps', 1], ['kmh', 1 / 3.6], ['mph', 0.44704]],
  temperature: [['C', null], ['F', null], ['K', null]],
};

export const KINDS = Object.keys(UNITS);

// Teplota: z jednotky na °C a zpět
const TO_CELSIUS = { C: v => v, F: v => (v - 32) * 5 / 9, K: v => v - 273.15 };
const FROM_CELSIUS = { C: c => c, F: c => c * 9 / 5 + 32, K: c => c + 273.15 };

/** Jednotky veličiny (id v pořadí rozhraní), prázdné pole pro neznámou veličinu. */
export function unitsOf(kind) {
  return (UNITS[kind] || []).map(([id]) => id);
}

/**
 * @param {{ kind: string, value: number, from: string, to: string }} input
 * @returns {number | null} null, když veličina nebo jednotka neexistuje
 */
export function convert({ kind, value, from, to }) {
  const list = UNITS[kind];
  const a = list?.find(([id]) => id === from), b = list?.find(([id]) => id === to);
  if (!a || !b) return null;
  if (kind === 'temperature') return FROM_CELSIUS[to](TO_CELSIUS[from](value));
  return value * a[1] / b[1];
}
