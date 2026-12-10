// Prohlížeč a zařízení: z prostého objektu schopností (sbírá ho rozhraní z navigator, screen,
// matchMedia…) skládá přehled v sekcích. Čisté funkce bez DOM a bez navigator, takže stejný
// přehled jde poskládat i v nativní aplikaci z údajů systému.
//
// Řádek přehledu je [klíč, hodnota]. Klíč je text popisku (texts.json: "row.<klíč>"),
// hodnota je jedno z:
//   null              → neuvedeno (prohlížeč údaj nezná),
//   true / false      → ano / ne,
//   číslo             → číslo (formátuje rozhraní podle jazyka),
//   text              → text ze zařízení beze změny (user agent, časové pásmo…),
//   { text, …hodnoty } → text "value.<text>" z texts.json s doplněnými hodnotami.

// Podporované funkce v pořadí, v jakém se zobrazují
export const FEATURES = [
  'bluetooth', 'usb', 'serial', 'hid', 'nfc', 'midi', 'gamepads', 'vibration', 'share', 'clipboard',
  'notifications', 'geolocation', 'camera', 'speechRecognition', 'speechSynthesis', 'webauthn',
  'payments', 'wakeLock', 'fileSystem', 'eyeDropper', 'webgpu', 'wasm', 'serviceWorker', 'containerQueries',
];

const known = value => value !== undefined && value !== null && value !== '';
const finite = value => typeof value === 'number' && Number.isFinite(value);

/** Značky prohlížeče z userAgentData.brands bez zástupných „Not A Brand“; nic → null. */
export function browserBrands(brands) {
  if (!Array.isArray(brands)) return null;
  const list = brands
    .filter(item => item && item.brand && !/not.a.brand/i.test(item.brand))
    .map(item => `${item.brand} ${item.version}`);
  return list.length ? list.join(', ') : null;
}

/** Stav baterie z { level 0–1, charging }; neznámý → null. */
export function batteryValue(battery) {
  if (!battery || !finite(battery.level)) return null;
  return { text: battery.charging ? 'batteryCharging' : 'battery', percent: Math.round(battery.level * 100) };
}

/** Místo pro weby (quota v bajtech) v GB (1 GB = 1024³ B); neznámé → null. */
export function storageValue(quota) {
  if (!finite(quota)) return null;
  return { text: 'gigabytes', gb: quota / 1024 ** 3 };
}

/** Připojení z navigator.connection { effectiveType, downlink, rtt }; neznámé → null. */
export function connectionValue(connection) {
  if (!connection) return null;
  return { text: 'connection', type: connection.effectiveType || '?', downlink: connection.downlink ?? 0, rtt: connection.rtt ?? 0 };
}

const size = (width, height) => (finite(width) && finite(height) ? { text: 'pixels', width, height } : null);

/**
 * Přehled zařízení po sekcích.
 * @param {object} caps schopnosti: brands, platform, languages, timeZone, cookieEnabled, onLine, userAgent,
 *   screen { width, height, colorDepth, orientation }, pixelRatio, viewport { width, height }, darkMode,
 *   reducedMotion, coarsePointer, maxTouchPoints, hardwareConcurrency, deviceMemory, gpu, connection,
 *   battery { level, charging }, storageQuota, features { <název>: boolean }
 * @returns {{ id: string, rows: [string, any][] }[]}
 */
export function describe(caps = {}) {
  const screen = caps.screen || {};
  const viewport = caps.viewport || {};
  const languages = Array.isArray(caps.languages) ? caps.languages.filter(known) : [];
  const features = caps.features || {};
  return [
    {
      id: 'browser',
      rows: [
        ['browser', browserBrands(caps.brands)],
        ['system', known(caps.platform) ? caps.platform : null],
        ['languages', languages.length ? languages.join(', ') : null],
        ['timeZone', known(caps.timeZone) ? caps.timeZone : null],
        ['cookies', Boolean(caps.cookieEnabled)],
        ['online', Boolean(caps.onLine)],
        ['userAgent', known(caps.userAgent) ? caps.userAgent : null],
      ],
    },
    {
      id: 'screen',
      rows: [
        ['resolution', size(screen.width, screen.height)],
        ['pixelRatio', finite(caps.pixelRatio) ? { text: 'ratio', ratio: caps.pixelRatio } : null],
        ['viewport', size(viewport.width, viewport.height)],
        ['colorDepth', finite(screen.colorDepth) ? { text: 'bits', bits: screen.colorDepth } : null],
        // bez údaje o orientaci se bere na šířku (stejně jako dřív)
        ['orientation', { text: String(screen.orientation || '').startsWith('portrait') ? 'portrait' : 'landscape' }],
        ['colorScheme', { text: caps.darkMode ? 'dark' : 'light' }],
        ['reducedMotion', Boolean(caps.reducedMotion)],
        ['pointer', { text: caps.coarsePointer ? 'touch' : 'mouse' }],
        ['touchPoints', finite(caps.maxTouchPoints) ? caps.maxTouchPoints : 0],
      ],
    },
    {
      id: 'device',
      rows: [
        ['cpuThreads', finite(caps.hardwareConcurrency) && caps.hardwareConcurrency > 0 ? caps.hardwareConcurrency : null],
        // deviceMemory je dolní odhad zaokrouhlený prohlížečem, proto „alespoň“
        ['memory', finite(caps.deviceMemory) && caps.deviceMemory > 0 ? { text: 'memory', gb: caps.deviceMemory } : null],
        ['gpu', known(caps.gpu) ? caps.gpu : null],
        ['connection', connectionValue(caps.connection)],
        ['battery', batteryValue(caps.battery)],
        ['storage', storageValue(caps.storageQuota)],
      ],
    },
    {
      id: 'features',
      rows: FEATURES.map(name => [name, Boolean(features[name])]),
    },
  ];
}
