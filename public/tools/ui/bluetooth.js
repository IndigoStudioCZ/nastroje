// bluetooth: uživatelské rozhraní nástroje (výpočty postupně do core/bluetooth/logic.js)
import { root, out, row, panel, result, escapeHtml } from '../kit.js';

const BLE_SERVICES = { 0x1800:'Obecný přístup', 0x1801:'Obecné atributy', 0x1802:'Okamžité upozornění', 0x1803:'Ztráta spojení', 0x1804:'Vysílací výkon', 0x1805:'Aktuální čas', 0x1808:'Glukóza', 0x1809:'Teploměr', 0x180A:'Informace o zařízení', 0x180D:'Tepová frekvence', 0x180F:'Baterie', 0x1810:'Krevní tlak', 0x1814:'Běh', 0x1816:'Cyklistika, rychlost a kadence', 0x1818:'Cyklistika, výkon', 0x181A:'Senzory prostředí', 0x181C:'Uživatelská data', 0x181D:'Váha', 0x1826:'Fitness stroj' };

const BLE_INFO = { 0x2A29:'Výrobce', 0x2A24:'Model', 0x2A26:'Firmware', 0x2A27:'Hardware', 0x2A28:'Software' };

export default async function bluetooth() {
  root.innerHTML=panel(`<p id="ble-support" class="hint" style="margin-top:0"></p><div class="actions"><button id="scan" class="button">Vyhledat zařízení</button><button id="disconnect" class="button secondary" hidden>Odpojit</button></div>${result()}`)+'<p class="note">Web Bluetooth funguje v Chrome a Edge na počítači a v Chrome na Androidu, Safari ani Firefox jej nepodporují. Zařízení vybíráte sami v okně prohlížeče. Stránka čte jen standardní služby (baterie, informace o zařízení, tep a další) a nic neodesílá.</p>';
  const support = document.querySelector('#ble-support'), scan = document.querySelector('#scan'), disconnect = document.querySelector('#disconnect');
  const short = uuid => /^0000[0-9a-f]{4}-0000-1000-8000-00805f9b34fb$/.test(uuid) ? parseInt(uuid.slice(4, 8), 16) : null;
  const hex = n => `0x${n.toString(16).toUpperCase().padStart(4, '0')}`;
  if (!navigator.bluetooth) { support.textContent = 'Tento prohlížeč Web Bluetooth nepodporuje.'; scan.disabled = true; return; }
  const available = await navigator.bluetooth.getAvailability?.().catch(() => true) ?? true;
  support.textContent = available ? 'Bluetooth je k dispozici. Zapněte na zařízení párovací nebo vysílací režim a vyhledejte ho.' : 'Bluetooth je vypnutý nebo zařízení nemá adaptér.';
  let device;
  const rows = new Map(), render = () => out(escapeHtml(device.name || 'Zařízení bez názvu'), [...rows.values()].join(''));
  disconnect.onclick = () => device?.gatt.connected && device.gatt.disconnect();
  scan.onclick = async () => {
    try { device = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: Object.keys(BLE_SERVICES).map(Number).filter(n => n > 0x1801) }); }
    catch (error) { if (error.name !== 'NotFoundError') out('Hledání se nezdařilo.', row('Důvod', escapeHtml(error.message))); return; }
    rows.clear(); rows.set('state', row('Stav', 'Připojuji…')); render();
    device.addEventListener('gattserverdisconnected', () => { rows.set('state', row('Stav', 'Odpojeno')); disconnect.hidden = true; render(); });
    try {
      const server = await device.gatt.connect();
      rows.set('state', row('Stav', 'Připojeno')); disconnect.hidden = false; render();
      const services = await server.getPrimaryServices().catch(() => []);
      rows.set('services', row('Dostupné služby', services.length ? services.map(s => escapeHtml(BLE_SERVICES[short(s.uuid)] || s.uuid)).join(', ') : 'Žádná ze standardních služeb')); render();
      for (const service of services) {
        const id = short(service.uuid), characteristics = await service.getCharacteristics().catch(() => []);
        for (const c of characteristics) {
          const cid = short(c.uuid);
          try {
            if (id === 0x180F && cid === 0x2A19) rows.set('battery', row('Baterie', `${(await c.readValue()).getUint8(0)} %`));
            else if (id === 0x180A && BLE_INFO[cid]) rows.set(cid, row(BLE_INFO[cid], escapeHtml(new TextDecoder().decode(await c.readValue()).replace(/\0+$/, ''))));
            else if (id === 0x180D && cid === 0x2A37) { c.addEventListener('characteristicvaluechanged', e => { const v = e.target.value, bpm = v.getUint8(0) & 1 ? v.getUint16(1, true) : v.getUint8(1); rows.set('hr', row('Tep', `${bpm} tepů/min`)); render(); }); await c.startNotifications(); rows.set('hr', row('Tep', 'Čekám na měření…')); }
            else rows.set(c.uuid, row(`${escapeHtml(BLE_SERVICES[id] || hex(id ?? 0))} · ${cid === null ? escapeHtml(c.uuid) : hex(cid)}`, Object.entries({ read: 'čtení', write: 'zápis', notify: 'odběr' }).filter(([p]) => c.properties[p]).map(([, t]) => t).join(', ') || 'jen informace'));
          } catch {}
          render();
        }
      }
    } catch (error) { rows.set('state', row('Stav', `Spojení se nezdařilo: ${escapeHtml(error.message)}`)); render(); }
  };
}
