// Bluetooth LE: názvy standardních služeb GATT a čtení standardních hodnot z bajtů.
// Čisté funkce bez DOM a bez navigator.bluetooth: hodnotu charakteristiky (DataView) převede
// rozhraní na pole bajtů [0–255]. Názvy služeb pro uživatele jsou v texts.json ("service.<klíč>").
// Nalezená zařízení ani jejich údaje se nikam neukládají.

// Standardní služby GATT (Bluetooth SIG, Assigned Numbers), 16bitové UUID → klíč textu
export const SERVICES = {
  0x1800: 'genericAccess',
  0x1801: 'genericAttribute',
  0x1802: 'immediateAlert',
  0x1803: 'linkLoss',
  0x1804: 'txPower',
  0x1805: 'currentTime',
  0x1808: 'glucose',
  0x1809: 'healthThermometer',
  0x180A: 'deviceInformation',
  0x180D: 'heartRate',
  0x180F: 'battery',
  0x1810: 'bloodPressure',
  0x1814: 'runningSpeed',
  0x1816: 'cyclingSpeed',
  0x1818: 'cyclingPower',
  0x181A: 'environmentalSensing',
  0x181C: 'userData',
  0x181D: 'weightScale',
  0x1826: 'fitnessMachine',
};

// Charakteristiky služby Informace o zařízení (texty UTF-8) → klíč textu ("info.<klíč>")
export const DEVICE_INFO = {
  0x2A29: 'manufacturer',
  0x2A24: 'model',
  0x2A26: 'firmware',
  0x2A27: 'hardware',
  0x2A28: 'software',
};

const BATTERY_SERVICE = 0x180F, BATTERY_LEVEL = 0x2A19;
const INFO_SERVICE = 0x180A;
const HEART_RATE_SERVICE = 0x180D, HEART_RATE_MEASUREMENT = 0x2A37;

// Základní UUID Bluetooth: 16bitové UUID xxxx = 0000xxxx-0000-1000-8000-00805f9b34fb
const BASE_UUID = /^0000([0-9a-f]{4})-0000-1000-8000-00805f9b34fb$/;

/**
 * 16bitové UUID jako číslo: z čísla (0–0xFFFF), z textu "0x180f" / "180f"
 * nebo z plného 128bitového UUID na základním UUID. Vlastní UUID výrobců → null.
 */
export function shortUuid(uuid) {
  if (typeof uuid === 'number') return Number.isInteger(uuid) && uuid >= 0 && uuid <= 0xFFFF ? uuid : null;
  if (typeof uuid !== 'string') return null;
  const text = uuid.trim().toLowerCase();
  const short = /^(?:0x)?([0-9a-f]{4})$/.exec(text) || BASE_UUID.exec(text);
  return short ? parseInt(short[1], 16) : null;
}

/** 16bitové UUID pro zobrazení: 0x180F */
export function hex16(n) {
  return `0x${n.toString(16).toUpperCase().padStart(4, '0')}`;
}

/** Klíč názvu standardní služby, neznámá služba → null */
export function serviceKey(uuid) {
  return SERVICES[shortUuid(uuid)] ?? null;
}

/** Služby, o které stránka žádá při výběru zařízení (Obecný přístup a atributy prohlížeč nepovolí) */
export function optionalServices() {
  return Object.keys(SERVICES).map(Number).filter(n => n > 0x1801).sort((a, b) => a - b);
}

/**
 * Co s charakteristikou dělat: baterie, údaj o zařízení (s klíčem textu), tep, nebo jen vypsat.
 * @returns {{ kind: 'battery' } | { kind: 'info', key: string } | { kind: 'heartRate' } | { kind: 'other' }}
 */
export function classify(serviceUuid, characteristicUuid) {
  const service = shortUuid(serviceUuid), id = shortUuid(characteristicUuid);
  if (service === BATTERY_SERVICE && id === BATTERY_LEVEL) return { kind: 'battery' };
  if (service === INFO_SERVICE && DEVICE_INFO[id]) return { kind: 'info', key: DEVICE_INFO[id] };
  if (service === HEART_RATE_SERVICE && id === HEART_RATE_MEASUREMENT) return { kind: 'heartRate' };
  return { kind: 'other' };
}

/** Úroveň baterie v % (charakteristika 0x2A19, 1 bajt 0–100); prázdná nebo neplatná → null */
export function parseBatteryLevel(bytes) {
  if (!bytes?.length) return null;
  return bytes[0] <= 100 ? bytes[0] : null;
}

/** Text UTF-8 (název, výrobce, model…) bez koncových nulových bajtů */
export function parseText(bytes) {
  return new TextDecoder().decode(Uint8Array.from(bytes || [])).replace(/\0+$/, '');
}

const uint16 = (bytes, at) => bytes[at] | (bytes[at + 1] << 8);

/**
 * Měření tepu (charakteristika 0x2A37). Příznaky v prvním bajtu: bit 0 = tep na 2 bajtech,
 * bity 1–2 = kontakt senzoru s kůží, bit 3 = vydaná energie (kJ), bit 4 = intervaly RR (1/1024 s).
 * @returns {{ bpm: number, contact: boolean | null, energy: number | null, rr: number[] } | null}
 *   contact null = senzor kontakt nehlásí, rr v milisekundách; zkrácená data → null
 */
export function parseHeartRate(bytes) {
  if (!bytes || bytes.length < 2) return null;
  const flags = bytes[0], wide = flags & 0x01;
  if (wide && bytes.length < 3) return null;
  const bpm = wide ? uint16(bytes, 1) : bytes[1];
  let at = wide ? 3 : 2;
  const contact = flags & 0x04 ? Boolean(flags & 0x02) : null;
  let energy = null;
  if (flags & 0x08) {
    if (bytes.length < at + 2) return null;
    energy = uint16(bytes, at);
    at += 2;
  }
  const rr = [];
  if (flags & 0x10) for (; at + 1 < bytes.length; at += 2) rr.push(uint16(bytes, at) * 1000 / 1024);
  return { bpm, contact, energy, rr };
}

/** Vlastnosti charakteristiky, které se zobrazují (čtení, zápis, odběr), v tomto pořadí */
export function propertyList(properties) {
  return ['read', 'write', 'notify'].filter(name => properties?.[name]);
}
