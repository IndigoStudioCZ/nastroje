// Sdílené prvky stránek nástrojů: pole, výsledek, formátování, uložený stav a deep linky.
import { coerce, defaults, fromParams, toParams } from './core/manifest.js';

export const slug = document.body.dataset.tool;
export const root = document.querySelector('#tool');
export const title = document.querySelector('#title');
export const description = document.querySelector('#description');
export const nf = new Intl.NumberFormat('cs-CZ', { maximumFractionDigits: 2 });
export const money = n => `${nf.format(n)} Kč`;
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
  note.innerHTML = `Zadání si pamatuje jen tento prohlížeč a nikam se neposílá. <a href="${location.pathname}" data-forget>Zapomenout</a>`;
  note.querySelector('[data-forget]').addEventListener('click', () => { keys.forEach(key => { try { localStorage.removeItem(key); } catch {} }); });
  root.append(note);
}
