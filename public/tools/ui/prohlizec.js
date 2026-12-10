// Prohlížeč a zařízení: rozhraní nástroje. Údaje sbírá z navigator, screen a matchMedia,
// přehled skládá core/prohlizec/logic.js, texty jsou v core/prohlizec/texts.json (cs, en, vi).
// Nic se neukládá ani neodesílá.
import { root, nf, row, escapeHtml, texts, embedded } from '../kit.js';
import { describe } from '../core/prohlizec/logic.js';

// Název grafické karty z WebGL; nedostupné WebGL = neuvedeno
function gpuName() {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return null;
    const name = gl.getParameter(gl.RENDERER);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch {
    return null;
  }
}

// Schopnosti zařízení jako prostý objekt pro describe()
async function capabilities() {
  const nav = navigator;
  const media = query => matchMedia(query).matches;
  const battery = await nav.getBattery?.().then(b => ({ level: b.level, charging: b.charging })).catch(() => null);
  const estimate = await nav.storage?.estimate?.().catch(() => null);
  return {
    brands: nav.userAgentData?.brands ?? null,
    platform: nav.userAgentData?.platform || nav.platform || null,
    languages: nav.languages?.length ? [...nav.languages] : [nav.language],
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    cookieEnabled: nav.cookieEnabled,
    onLine: nav.onLine,
    userAgent: nav.userAgent,
    screen: { width: screen.width, height: screen.height, colorDepth: screen.colorDepth, orientation: screen.orientation?.type ?? null },
    pixelRatio: devicePixelRatio,
    viewport: { width: innerWidth, height: innerHeight },
    darkMode: media('(prefers-color-scheme: dark)'),
    reducedMotion: media('(prefers-reduced-motion: reduce)'),
    coarsePointer: media('(pointer: coarse)'),
    maxTouchPoints: nav.maxTouchPoints ?? 0,
    hardwareConcurrency: nav.hardwareConcurrency,
    deviceMemory: nav.deviceMemory,
    gpu: gpuName(),
    connection: nav.connection ? { effectiveType: nav.connection.effectiveType, downlink: nav.connection.downlink, rtt: nav.connection.rtt } : null,
    battery,
    storageQuota: estimate?.quota ?? null,
    features: {
      bluetooth: 'bluetooth' in nav,
      usb: 'usb' in nav,
      serial: 'serial' in nav,
      hid: 'hid' in nav,
      nfc: 'NDEFReader' in window,
      midi: 'requestMIDIAccess' in nav,
      gamepads: 'getGamepads' in nav,
      vibration: 'vibrate' in nav,
      share: 'share' in nav,
      clipboard: Boolean(nav.clipboard),
      notifications: 'Notification' in window,
      geolocation: 'geolocation' in nav,
      camera: Boolean(nav.mediaDevices?.getUserMedia),
      speechRecognition: 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window,
      speechSynthesis: 'speechSynthesis' in window,
      webauthn: 'PublicKeyCredential' in window,
      payments: 'PaymentRequest' in window,
      wakeLock: 'wakeLock' in nav,
      fileSystem: 'showOpenFilePicker' in window,
      eyeDropper: 'EyeDropper' in window,
      webgpu: 'gpu' in nav,
      wasm: typeof WebAssembly === 'object',
      serviceWorker: 'serviceWorker' in nav,
      containerQueries: CSS.supports('container-type: inline-size'),
    },
  };
}

export default async function deviceInfo() {
  const [t, caps] = await Promise.all([texts('prohlizec'), capabilities()]);

  // Hodnota řádku jako text; rozměry v pixelech bez oddělovače tisíců (1920 × 1080 px)
  const format = value => {
    if (value === null || value === undefined) return t('value.unknown');
    if (typeof value === 'boolean') return t(value ? 'value.yes' : 'value.no');
    if (typeof value === 'number') return nf.format(value);
    if (typeof value === 'string') return value;
    const { text, ...vars } = value;
    const shown = Object.fromEntries(Object.entries(vars).map(([key, v]) => [
      key,
      typeof v !== 'number' ? v : key === 'width' || key === 'height' ? String(v) : nf.format(v),
    ]));
    return t(`value.${text}`, shown);
  };
  const sections = describe(caps).map(section => ({
    heading: t(`section.${section.id}`),
    rows: section.rows.map(([key, value]) => [t(`row.${key}`), format(value)]),
  }));

  // V náhledu na rozcestníku je rozbalená jen první sekce, aby karta nebyla příliš vysoká.
  const panels = sections.map(({ heading, rows }, i) =>
    `<details class="panel"${embedded && i ? '' : ' open'}>` +
      `<summary><h2>${escapeHtml(heading)}</h2></summary>` +
      `<div class="breakdown${rows.length > 12 ? ' columns' : ''}">${rows.map(([name, value]) => row(escapeHtml(name), escapeHtml(value))).join('')}</div>` +
    `</details>`,
  );
  const canVibrate = 'vibrate' in navigator;
  root.innerHTML = panels.join('') +
    `<div class="actions">` +
      `<button id="copy" class="button">${t('copy')}</button>` +
      (canVibrate ? `<button id="vibrate" class="button secondary">${t('vibrate')}</button>` : '') +
      `<span id="status" class="status" role="status"></span>` +
    `</div>` +
    `<p class="note">${t('note')}</p>`;

  const status = document.querySelector('#status');
  document.querySelector('#copy').addEventListener('click', async () => {
    const text = sections.map(({ heading, rows }) => `${heading}\n${rows.map(([name, value]) => `${name}: ${value}`).join('\n')}`).join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = t('copied');
    } catch {
      status.textContent = t('copyFailed');
    }
  });
  document.querySelector('#vibrate')?.addEventListener('click', () => navigator.vibrate(200));
}
