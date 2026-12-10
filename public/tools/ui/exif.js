// exif: uživatelské rozhraní nástroje (výpočty postupně do core/exif/logic.js)
import { root, title, description, nf, val, out, row, field, panel, result, escapeHtml } from '../kit.js';

const EXIF_LABELS = {
  ifd0: { 0x010E:'Popis', 0x010F:'Výrobce', 0x0110:'Model', 0x0112:'Orientace', 0x0131:'Software', 0x0132:'Datum změny', 0x013B:'Autor', 0x8298:'Autorská práva' },
  exif: { 0x9003:'Datum pořízení', 0x9004:'Datum digitalizace', 0x9010:'Časový posun', 0x829A:'Expozice', 0x829D:'Clona', 0x8827:'ISO', 0x920A:'Ohnisková vzdálenost', 0xA405:'Ohnisko pro 35 mm', 0x9204:'Korekce expozice', 0x9209:'Blesk', 0xA433:'Výrobce objektivu', 0xA434:'Objektiv', 0xA430:'Vlastník fotoaparátu', 0xA431:'Sériové číslo', 0xA002:'Šířka', 0xA003:'Výška', 0x9286:'Komentář' },
  gps: { 0x0006:'Nadmořská výška', 0x001D:'Datum GPS' },
};

const ORIENTATION = { 1:'Normální', 2:'Zrcadlově', 3:'Otočeno o 180°', 4:'Zrcadlově, otočeno o 180°', 5:'Zrcadlově, otočeno o 90°', 6:'Otočeno o 90° doprava', 7:'Zrcadlově, otočeno o 270°', 8:'Otočeno o 90° doleva' };

export default async function exifTool() {
  root.innerHTML=panel(`<label class="field"><span>Vyberte fotografii JPEG</span><input id="file" type="file" accept="image/jpeg"></label><div id="exif-form" hidden><div class="grid" style="margin-top:1rem">${field('artist','Autor','','text')}${field('copyright','Autorská práva','','text')}</div><div class="grid three" style="margin-top:1rem">${field('taken','Datum pořízení','','datetime-local','step="1"')}${field('make','Výrobce','','text')}${field('model','Model','','text')}</div><label class="field" style="margin-top:1rem"><span>Popis</span><input id="exif-description" type="text"></label><div class="actions"><label><input id="drop-gps" type="checkbox"> Odstranit polohu GPS</label></div><div class="actions"><button id="save" class="button">Uložit upravenou kopii</button><button id="strip" class="button secondary">Uložit kopii bez metadat</button></div></div><p id="status" class="status" role="status"></p>${result()}<p class="hint">Fotografie zůstává ve vašem zařízení. Úpravy se uloží jako nová kopie souboru.</p>`);
  const { isJpeg, readExif, entryValue, setText, encodeExifSegment, rebuildJpeg } = await import('../exif.js');
  const inputs = { artist:['ifd0',0x013B], copyright:['ifd0',0x8298], make:['ifd0',0x010F], model:['ifd0',0x0110], 'exif-description':['ifd0',0x010E] };
  const status = document.querySelector('#status');
  let bytes, meta, name = 'fotografie';
  const describe = (group, tag, entry) => {
    const v = entryValue(entry, meta.little), rational = entry.type === 5 || entry.type === 10, n = rational && entry.count === 1 ? (v[1] ? v[0] / v[1] : 0) : v;
    if (group === 'exif' && tag === 0x829A) return n >= 1 || !n ? `${nf.format(n)} s` : `1/${Math.round(1 / n)} s`;
    if (group === 'exif' && tag === 0x829D) return `f/${nf.format(n)}`;
    if (group === 'exif' && (tag === 0x920A || tag === 0xA405)) return `${nf.format(n)} mm`;
    if (group === 'exif' && tag === 0x9204) return `${nf.format(n)} EV`;
    if (group === 'exif' && tag === 0x9209) return n & 1 ? 'Použit' : 'Nepoužit';
    if (group === 'exif' && (tag === 0xA002 || tag === 0xA003)) return `${n} px`;
    if (group === 'exif' && tag === 0x9286 && v instanceof Uint8Array) return new TextDecoder(String.fromCharCode(...v.subarray(0, 7)) === 'UNICODE' ? (meta.little ? 'utf-16le' : 'utf-16be') : 'utf-8').decode(v.subarray(8)).replace(/\0+$/, '').trim();
    if (group === 'ifd0' && tag === 0x0112) return ORIENTATION[n] || String(n);
    if (group === 'gps' && tag === 0x0006) return `${nf.format(n)} m`;
    if (typeof n === 'string') return n.replace(/^(\d{4}):(\d{2}):(\d{2})/, '$3. $2. $1');
    if (n instanceof Uint8Array) return n.every(b => b === 0 || (b >= 32 && b < 127)) ? String.fromCharCode(...n.filter(Boolean)) : `${nf.format(n.length)} B`;
    if (rational) return (entry.count === 1 ? [v] : v).map(([a, b]) => nf.format(b ? a / b : 0)).join(', ');
    return [].concat(n).join(', ');
  };
  const position = () => {
    const part = (tag, refTag, negative) => { const e = meta.gps.get(tag); if (!e || e.type !== 5 || e.count !== 3) return null; const [d, m, s] = entryValue(e, meta.little).map(([a, b]) => b ? a / b : 0), ref = meta.gps.has(refTag) ? entryValue(meta.gps.get(refTag), meta.little) : ''; return (ref === negative ? -1 : 1) * (d + m / 60 + s / 3600); };
    const lat = part(2, 1, 'S'), lon = part(4, 3, 'W');
    return lat === null || lon === null ? null : [lat.toFixed(6), lon.toFixed(6)];
  };
  const show = () => {
    document.querySelector('#exif-form').hidden = false;
    for (const [id, [group, tag]] of Object.entries(inputs)) document.getElementById(id).value = meta[group].has(tag) ? entryValue(meta[group].get(tag), meta.little) : '';
    const taken = meta.exif.get(0x9003);
    document.querySelector('#taken').value = taken ? entryValue(taken, meta.little).replace(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}:\d{2}:\d{2}).*/, '$1-$2-$3T$4') : '';
    const gps = document.querySelector('#drop-gps'), place = position();
    gps.checked = false; gps.disabled = !meta.gps.size;
    let rows = place ? row('Poloha', `<a href="https://www.openstreetmap.org/?mlat=${place[0]}&amp;mlon=${place[1]}#map=16/${place[0]}/${place[1]}" target="_blank" rel="noopener">${place.join(', ')}</a>`) : '', all = '', count = 0;
    for (const group of ['ifd0', 'exif', 'gps']) for (const [tag, label] of Object.entries(EXIF_LABELS[group])) { const e = meta[group].get(Number(tag)); if (e) rows += row(label, escapeHtml(describe(group, Number(tag), e))); }
    for (const [group, title] of [['ifd0','Snímek'],['exif','EXIF'],['gps','GPS'],['interop','Kompatibilita'],['ifd1','Náhled']]) for (const [tag, e] of meta[group]) { if ([0x8769, 0x8825, 0xA005].includes(tag)) continue; count++; all += row(`${title} · ${escapeHtml(EXIF_LABELS[group]?.[tag] || `0x${tag.toString(16).toUpperCase().padStart(4, '0')}`)}`, escapeHtml(describe(group, tag, e))); }
    out(escapeHtml(name), count ? `${rows}<details><summary>Všechny údaje (${count})</summary><div class="breakdown">${all}</div></details>` : row('EXIF', 'Fotografie neobsahuje údaje EXIF.'));
  };
  const download = (data, suffix) => { const url = URL.createObjectURL(new Blob([data], { type: 'image/jpeg' })), a = document.createElement('a'); a.href = url; a.download = `${name.replace(/\.jpe?g$/i, '')}-${suffix}.jpg`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
  const apply = (next, suffix, message) => { bytes = next; meta = readExif(bytes); show(); download(bytes, suffix); status.textContent = message; };
  document.querySelector('#file').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    name = file.name; status.textContent = '';
    try { bytes = new Uint8Array(await file.arrayBuffer()); if (!isJpeg(bytes)) throw Error('Úpravy EXIF podporujeme u fotografií JPEG.'); meta = readExif(bytes); show(); }
    catch (error) { document.querySelector('#exif-form').hidden = true; out('Soubor nelze přečíst.', row('Důvod', escapeHtml(error.message))); }
  };
  document.querySelector('#save').onclick = () => {
    try {
      for (const [id, [group, tag]] of Object.entries(inputs)) setText(meta[group], tag, val(id).trim());
      const taken = val('taken').replace('T', ' ').replaceAll('-', ':');
      setText(meta.exif, 0x9003, taken && (taken.length === 16 ? `${taken}:00` : taken));
      if (meta.exif.has(0x9004) && taken) setText(meta.exif, 0x9004, meta.exif.has(0x9003) ? entryValue(meta.exif.get(0x9003), meta.little) : '');
      const dropGps = document.querySelector('#drop-gps').checked;
      if (dropGps) meta.gps.clear();
      apply(rebuildJpeg(bytes, { exif: encodeExifSegment(meta), dropXmp: dropGps && /GPS(Latitude|Longitude)/.test(meta.xmp) }), 'upraveno', 'Upravená kopie je uložená ve stažených souborech.');
    } catch (error) { status.textContent = `Uložení se nezdařilo: ${error.message}`; }
  };
  document.querySelector('#strip').onclick = () => apply(rebuildJpeg(bytes, { stripAll: true }), 'bez-metadat', 'Kopie bez metadat je uložená ve stažených souborech.');
}
