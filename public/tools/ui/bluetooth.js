// Bluetooth: rozhraní nástroje (Web Bluetooth). Názvy služeb a čtení hodnot z bajtů jsou
// v core/bluetooth/logic.js, texty v core/bluetooth/texts.json (cs, en, vi).
// Nalezené zařízení ani jeho údaje se neukládají ani neodesílají.
import { root, out, row, panel, result, escapeHtml, texts } from '../kit.js';
import {
  shortUuid, hex16, serviceKey, optionalServices, classify,
  parseBatteryLevel, parseText, parseHeartRate, propertyList,
} from '../core/bluetooth/logic.js';

// Hodnota charakteristiky (DataView) jako pole bajtů pro logic.js
const bytesOf = view => [...new Uint8Array(view.buffer, view.byteOffset, view.byteLength)];

export default async function bluetooth() {
  const t = await texts('bluetooth');
  root.innerHTML = panel(
    `<p id="ble-support" class="hint" style="margin-top:0"></p>` +
    `<div class="actions">` +
      `<button id="scan" class="button">${t('scan')}</button>` +
      `<button id="disconnect" class="button secondary" hidden>${t('disconnect')}</button>` +
    `</div>${result()}`,
  ) + `<p class="note">${t('note')}</p>`;

  const support = document.querySelector('#ble-support');
  const scan = document.querySelector('#scan');
  const disconnect = document.querySelector('#disconnect');
  if (!navigator.bluetooth) {
    support.textContent = t('unsupported');
    scan.disabled = true;
    return;
  }
  const available = await navigator.bluetooth.getAvailability?.().catch(() => true) ?? true;
  support.textContent = t(available ? 'available' : 'unavailable');

  // Název služby pro uživatele: standardní přeložená, ostatní jako UUID
  const serviceName = uuid => {
    const key = serviceKey(uuid);
    return key ? t(`service.${key}`) : uuid;
  };

  let device;
  const rows = new Map();
  const render = () => out(escapeHtml(device.name || t('unnamed')), [...rows.values()].join(''));
  const setState = text => rows.set('state', row(t('state'), text));

  disconnect.addEventListener('click', () => device?.gatt.connected && device.gatt.disconnect());

  // Jedna charakteristika: baterie, údaj o zařízení, živý tep, nebo jen co umí
  async function readCharacteristic(service, characteristic) {
    const kind = classify(service.uuid, characteristic.uuid);
    if (kind.kind === 'battery') {
      const level = parseBatteryLevel(bytesOf(await characteristic.readValue()));
      if (level !== null) rows.set('battery', row(t('battery'), t('batteryValue', { percent: level })));
    } else if (kind.kind === 'info') {
      const text = parseText(bytesOf(await characteristic.readValue()));
      rows.set(kind.key, row(t(`info.${kind.key}`), escapeHtml(text)));
    } else if (kind.kind === 'heartRate') {
      characteristic.addEventListener('characteristicvaluechanged', event => {
        const measurement = parseHeartRate(bytesOf(event.target.value));
        if (!measurement) return;
        rows.set('hr', row(t('heartRate'), t('heartRateValue', { bpm: measurement.bpm })));
        render();
      });
      await characteristic.startNotifications();
      rows.set('hr', row(t('heartRate'), t('waiting')));
    } else {
      const serviceId = shortUuid(service.uuid), id = shortUuid(characteristic.uuid);
      const label = `${escapeHtml(serviceKey(service.uuid) ? serviceName(service.uuid) : hex16(serviceId ?? 0))} · ${id === null ? escapeHtml(characteristic.uuid) : hex16(id)}`;
      const properties = propertyList(characteristic.properties).map(name => t(name)).join(', ');
      rows.set(characteristic.uuid, row(label, properties || t('infoOnly')));
    }
  }

  scan.addEventListener('click', async () => {
    try {
      device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: optionalServices() });
    } catch (error) {
      if (error.name !== 'NotFoundError') out(t('scanFailed'), row(t('reason'), escapeHtml(error.message)));
      return;
    }
    rows.clear();
    setState(t('connecting'));
    render();
    device.addEventListener('gattserverdisconnected', () => {
      setState(t('disconnected'));
      disconnect.hidden = true;
      render();
    });
    try {
      const server = await device.gatt.connect();
      setState(t('connected'));
      disconnect.hidden = false;
      render();
      const services = await server.getPrimaryServices().catch(() => []);
      rows.set('services', row(t('services'), services.length ? services.map(s => escapeHtml(serviceName(s.uuid))).join(', ') : t('noServices')));
      render();
      for (const service of services) {
        const characteristics = await service.getCharacteristics().catch(() => []);
        for (const characteristic of characteristics) {
          try {
            await readCharacteristic(service, characteristic);
          } catch {}
          render();
        }
      }
    } catch (error) {
      setState(t('connectFailed', { reason: escapeHtml(error.message) }));
      render();
    }
  });
}
