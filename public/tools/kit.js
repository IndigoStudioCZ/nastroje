// Sdílené prvky stránek nástrojů: pole, výsledek, formátování, uložený stav a deep linky.
import { coerce, defaults, fromParams, toParams } from './core/manifest.js';

export const slug = document.body.dataset.tool;
export const root = document.querySelector('#tool');
export const title = document.querySelector('#title');
export const description = document.querySelector('#description');
// Jazyk stránky (cs, en, vi) určuje Worker podle adresy (/en/, /vi/), formáty čísel a dat podle něj.
export const lang = ['en', 'vi'].includes(document.documentElement.lang) ? document.documentElement.lang : 'cs';
export const locale = { cs: 'cs-CZ', en: 'en-US', vi: 'vi-VN' }[lang];
export const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
// koruny: česky „1 210 Kč“, v ostatních jazycích podle zvyklostí jazyka (CZK 1,210 / 1.210 CZK)
export const money = n => lang === 'cs' ? `${nf.format(n)} Kč` : new Intl.NumberFormat(locale, { style: 'currency', currency: 'CZK', currencyDisplay: 'code', minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n);
export const num = id => Number(document.getElementById(id)?.value || 0);
export const val = id => document.getElementById(id)?.value || '';
export const out = (value, detail = '') => { const e = document.querySelector('#result'); if (e) e.innerHTML = `<strong>${value}</strong>${detail ? `<div class="breakdown">${detail}</div>` : ''}`; };
export const row = (name, value) => `<div><span>${name}</span><b>${value}</b></div>`;
export const field = (id, label, value = '', type = 'number', extra = '') => `<label class="field"><span>${label}</span><input id="${id}" type="${type}" value="${value}" ${extra}></label>`;
export const select = (id, label, values) => `<label class="field"><span>${label}</span><select id="${id}">${values.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>`;
export const panel = content => `<section class="panel">${content}</section>`;
export const result = () => '<div id="result" class="result" role="status"></div>';
export const updateOnInput = fn => { root.addEventListener('input', fn); root.addEventListener('change', fn); fn(); };
export const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[c]);
export const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
// ----- Stav, deep linky, aplikace a měření (prototyp etapy 1, PRD Indigo Tools 0.3) -----
// Nástroje s manifestem (public/tools/core/<slug>/manifest.json) si pamatují vstupy v zařízení
// a nesou je v adrese (?castka=1000&sazba=21): výchozí hodnoty ← uložené ← z odkazu.
export const embedded = document.body.classList.contains('embed');
export const storage = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} },
};
export const loadJson = async url => { const response = await fetch(url); if (!response.ok) throw Error(url); return response.json(); };
export async function toolState(id) {
  const manifest = await loadJson(`/tools/core/${id}/manifest.json`);
  const key = `nastroje:${id}`, persist = manifest.state?.persist && !manifest.state?.sensitive;
  const state = { ...defaults(manifest), ...(persist ? coerce(manifest, storage.get(key) || {}) : {}), ...fromParams(manifest, new URLSearchParams(location.search)) };
  // do zařízení se ukládá až po prvním zásahu uživatele, samotné otevření stránky nic neuloží
  let touched = false;
  const touch = () => { touched = true; };
  root.addEventListener('input', touch, true);
  root.addEventListener('click', touch, true);
  const save = values => {
    const clean = coerce(manifest, values);
    if (persist && touched) storage.set(key, clean);
    if (embedded) return;
    const query = toParams(manifest, clean).toString();
    history.replaceState(history.state, '', `${location.pathname}${query ? `?${query}` : ''}${location.hash}`);
  };
  if (!embedded) save(state);
  return { manifest, state, save };
}
// Pod nástrojem s pamětí: co si zařízení pamatuje a jak to smazat (uživatel ovládá svá data, PRD kap. 6).
export function memoryNote(...keys) {
  if (embedded) return;
  const note = document.createElement('p');
  note.className = 'hint';
  note.innerHTML = `${common('memory')} <a href="${location.pathname}" data-forget>${common('forget')}</a>`;
  note.querySelector('[data-forget]').addEventListener('click', () => { keys.forEach(key => { try { localStorage.removeItem(key); } catch {} }); });
  root.append(note);
}

// ----- Překlady -----
// Společné texty stránek nástrojů. Texty jednoho nástroje jsou v core/<slug>/texts.json
// ve tvaru { "cs": { "klíč": "text" }, "en": {…}, "vi": {…} }; chybějící překlad spadne na češtinu.
const COMMON = {
  cs: { failed: 'Nástroj se nepodařilo spustit. Obnovte prosím stránku.', memory: 'Zadání si pamatuje jen tento prohlížeč a nikam se neposílá.', forget: 'Zapomenout' },
  en: { failed: 'The tool could not start. Please reload the page.', memory: 'Your input is remembered only in this browser and is never sent anywhere.', forget: 'Forget' },
  vi: { failed: 'Không thể khởi động công cụ. Quý khách vui lòng tải lại trang.', memory: 'Dữ liệu nhập chỉ được lưu trong trình duyệt này và không được gửi đi đâu.', forget: 'Xóa' },
};
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? vars[key] : match));
export const common = (key, vars = {}) => fill(COMMON[lang][key] ?? COMMON.cs[key] ?? key, vars);

// t = await texts(<slug>); t('add') → text v jazyce stránky; t('count', { n: 3 }) doplní {n}.
export async function texts(id) {
  const all = await loadJson(`/tools/core/${id}/texts.json`);
  const own = all[lang] || {}, base = all.cs || {};
  const t = (key, vars = {}) => fill(own[key] ?? base[key] ?? key, vars);
  // Tvar podle čísla: t.plural('days', 5) → klíč days_one / days_few / days_many / days_other
  // (kategorie Intl.PluralRules jazyka stránky), {n} je číslo naformátované pro jazyk.
  const rules = new Intl.PluralRules(locale);
  t.plural = (key, n, vars = {}) => t(`${key}_${rules.select(n)}`, { n: nf.format(n), ...vars });
  return t;
}
