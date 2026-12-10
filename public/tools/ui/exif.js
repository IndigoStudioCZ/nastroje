// EXIF fotografií: rozhraní nástroje. Čtení a zápis EXIF nad bajty je v core/exif/logic.js,
// texty a názvy položek v core/exif/texts.json (cs, en, vi). Fotografie se čte jen v zařízení,
// úpravy se stáhnou jako nová kopie a nic se neukládá (ani EXIF, ani poloha).
import { root, nf, val, out, row, field, panel, result, escapeHtml, texts } from '../kit.js';
import { isJpeg, readExif, entryValue, describeEntry, gpsPosition, toDateTimeLocal, editJpeg, stripJpeg, tagHex, POINTER_TAGS, TEXT_FIELDS } from '../core/exif/logic.js';

// Položky, které se ukazují v přehledu (vzestupně podle značky); jejich názvy jsou v texts.json
const SUMMARY = {
  ifd0: [0x010E, 0x010F, 0x0110, 0x0112, 0x0131, 0x0132, 0x013B, 0x8298],
  exif: [0x829A, 0x829D, 0x8827, 0x9003, 0x9004, 0x9010, 0x9204, 0x9209, 0x920A, 0x9286, 0xA002, 0xA003, 0xA405, 0xA430, 0xA431, 0xA433, 0xA434],
  gps: [0x0006, 0x001D],
};
const ALL_GROUPS = ['ifd0', 'exif', 'gps', 'interop', 'ifd1'];
// Pole formuláře: id prvku → klíč úpravy v logice (TEXT_FIELDS)
const INPUTS = { artist: 'artist', copyright: 'copyright', make: 'make', model: 'model', 'exif-description': 'description' };

export default async function exifTool() {
  const t = await texts('exif');
  const text = id => field(id, t(id), '', 'text');

  root.innerHTML = panel(
    `<label class="field"><span>${t('file')}</span><input id="file" type="file" accept="image/jpeg"></label>` +
    '<div id="exif-form" hidden>' +
    `<div class="grid" style="margin-top:1rem">${text('artist')}${text('copyright')}</div>` +
    `<div class="grid three" style="margin-top:1rem">${field('taken', t('taken'), '', 'datetime-local', 'step="1"')}${text('make')}${text('model')}</div>` +
    `<label class="field" style="margin-top:1rem"><span>${t('description')}</span><input id="exif-description" type="text"></label>` +
    `<div class="actions"><label><input id="drop-gps" type="checkbox"> ${t('dropGps')}</label></div>` +
    `<div class="actions"><button id="save" class="button">${t('save')}</button><button id="strip" class="button secondary">${t('strip')}</button></div>` +
    '</div>' +
    `<p id="status" class="status" role="status"></p>${result()}<p class="hint">${t('hint')}</p>`,
  );

  const status = document.querySelector('#status');
  const form = document.querySelector('#exif-form');
  const dropGps = document.querySelector('#drop-gps');
  let bytes, meta, name = t('fileName');

  // důvod chyby: naše kódy mají vlastní text, ostatní chyby svou zprávu
  const reason = error => (error.code ? t(error.code) : error.message);
  const label = (group, tag) => {
    const key = `tag.${group}.${tagHex(tag).slice(2)}`;
    const found = t(key);
    return found === key ? null : found;
  };
  // hodnota položky v jazyce stránky
  const format = (group, tag, entry) => {
    const { kind, value } = describeEntry(group, tag, entry, meta.little);
    switch (kind) {
      case 'seconds': return t('seconds', { n: nf.format(value) });
      case 'fraction': return t('fraction', { n: value });
      case 'aperture': return t('aperture', { n: nf.format(value) });
      case 'mm': return t('mm', { n: nf.format(value) });
      case 'ev': return t('ev', { n: nf.format(value) });
      case 'flash': return t(value ? 'flashOn' : 'flashOff');
      case 'px': return t('px', { n: value });
      case 'meters': return t('meters', { n: nf.format(value) });
      case 'orientation': return value >= 1 && value <= 8 ? t(`orientation.${value}`) : String(value);
      case 'date': return t('date', value) + value.rest;
      case 'bytes': return t('bytes', { n: nf.format(value) });
      case 'numbers': return value.map(n => nf.format(n)).join(', ');
      default: return value;
    }
  };

  const show = () => {
    form.hidden = false;
    for (const [id, key] of Object.entries(INPUTS)) {
      const [group, tag] = TEXT_FIELDS[key];
      document.getElementById(id).value = meta[group].has(tag) ? entryValue(meta[group].get(tag), meta.little) : '';
    }
    const taken = meta.exif.get(0x9003);
    document.querySelector('#taken').value = taken ? toDateTimeLocal(entryValue(taken, meta.little)) : '';
    dropGps.checked = false;
    dropGps.disabled = !meta.gps.size;

    const place = gpsPosition(meta);
    let rows = place
      ? row(t('position'), `<a href="https://www.openstreetmap.org/?mlat=${place[0]}&amp;mlon=${place[1]}#map=16/${place[0]}/${place[1]}" target="_blank" rel="noopener">${place.join(', ')}</a>`)
      : '';
    for (const [group, tags] of Object.entries(SUMMARY)) {
      for (const tag of tags) {
        const entry = meta[group].get(tag);
        if (entry) rows += row(label(group, tag), escapeHtml(format(group, tag, entry)));
      }
    }
    let all = '', count = 0;
    for (const group of ALL_GROUPS) {
      for (const [tag, entry] of meta[group]) {
        if (POINTER_TAGS.includes(tag)) continue;
        count++;
        all += row(`${t(`group.${group}`)} · ${escapeHtml(label(group, tag) || tagHex(tag))}`, escapeHtml(format(group, tag, entry)));
      }
    }
    out(escapeHtml(name), count
      ? `${rows}<details><summary>${t('all', { count })}</summary><div class="breakdown">${all}</div></details>`
      : row('EXIF', t('noExif')));
  };
  const download = (data, suffix) => {
    const url = URL.createObjectURL(new Blob([data], { type: 'image/jpeg' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${name.replace(/\.jpe?g$/i, '')}-${suffix}.jpg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  // nová kopie se hned načte zpět, takže přehled ukazuje, co je ve staženém souboru
  const apply = (next, suffix, message) => {
    bytes = next;
    meta = readExif(bytes);
    show();
    download(bytes, suffix);
    status.textContent = message;
  };

  document.querySelector('#file').addEventListener('change', async event => {
    const file = event.target.files[0];
    if (!file) return;
    name = file.name;
    status.textContent = '';
    try {
      bytes = new Uint8Array(await file.arrayBuffer());
      if (!isJpeg(bytes)) throw Object.assign(new Error('jpegOnly'), { code: 'jpegOnly' });
      meta = readExif(bytes);
      show();
    } catch (error) {
      form.hidden = true;
      out(t('unreadable'), row(t('reason'), escapeHtml(reason(error))));
    }
  });
  document.querySelector('#save').addEventListener('click', () => {
    try {
      const edits = { taken: val('taken'), dropGps: dropGps.checked };
      for (const [id, key] of Object.entries(INPUTS)) edits[key] = val(id);
      apply(editJpeg(bytes, meta, edits), t('suffixEdited'), t('saved'));
    } catch (error) {
      status.textContent = t('saveFailed', { reason: reason(error) });
    }
  });
  document.querySelector('#strip').addEventListener('click', () => {
    apply(stripJpeg(bytes), t('suffixStripped'), t('stripped'));
  });
}
