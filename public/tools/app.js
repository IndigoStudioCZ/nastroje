// Stránka nástroje nebo přehledu: načte rozhraní nástroje z ui/<slug>.js (každý nástroj zvlášť,
// aby se nenačítal kód ostatních) a stará se o náhled v přehledu, instalaci a měření.
import { slug, root, embedded, panel, lang, common } from './kit.js';

// Náhled v iframe hlásí rozcestníku výšku obsahu, karta pak roste bez posuvníku.
const HUB_ORIGIN = 'https://nastroje.indigostudio.cz';
const TOOL_PAGE = embedded && parent !== window;
if (TOOL_PAGE) {
  const page = document.querySelector('.page');
  new ResizeObserver(() => parent.postMessage({ type: 'tool-height', height: Math.ceil(page.getBoundingClientRect().height) }, HUB_ORIGIN)).observe(page);
}

// Instalace jako aplikace: stránky s manifestem (přehled a nástroje s PWA) registrují service worker.
if (!embedded && 'serviceWorker' in navigator && document.querySelector('link[rel="manifest"]')) {
  // service worker si předem uloží stránky v jazyce, ve kterém se aplikace používá
  addEventListener('load', () => navigator.serviceWorker.register(`/sw.js?lang=${lang}`).catch(() => {}));
}

// Měření bez cookies a identifikátoru (src/mereni.js): jen „nástroj se použil“ a „otevřeno jako aplikace“.
// Co do nástroje zadáte, se nikam neposílá. GPC, Do Not Track a volba „Neměřit mě“ se respektují.
const measuring = slug !== 'nastroje' && !(navigator.globalPrivacyControl || navigator.doNotTrack === '1' || /(?:^|;\s*)mereni=ne(?:;|$)/.test(document.cookie));
const beacon = events => { if (!measuring) return; try { navigator.sendBeacon('/api/mereni', JSON.stringify({ p: location.pathname, e: events })); } catch {} };
const context = embedded ? 'nahled' : matchMedia('(display-mode: standalone)').matches || navigator.standalone ? 'aplikace' : 'stranka';
if (context === 'aplikace') beacon([{ t: 'app' }]);
let used = false;
const markUse = () => { if (used) return; used = true; beacon([{ t: 'use', k: context }]); };
root.addEventListener('input', markUse, true);
root.addEventListener('click', e => { if (e.target.closest('button, select, a, input')) markUse(); }, true);

// Volba jazyka z přepínače platí pro všechny nástroje i web studia (cookie lang pro celou doménu
// indigostudio.cz). Technicky nezbytná cookie = uživatelem zvolené nastavení, bez souhlasu.
document.addEventListener('click', e => {
  const link = e.target instanceof Element ? e.target.closest('.lang-switch a[hreflang]') : null;
  if (!link) return;
  const domain = location.hostname.endsWith('indigostudio.cz') ? '; Domain=indigostudio.cz' : '';
  document.cookie = `lang=${link.getAttribute('hreflang')}; Path=/; Max-Age=31536000; SameSite=Lax${domain}${location.protocol === 'https:' ? '; Secure' : ''}`;
});

const fail = error => { console.error(error); root.dataset.failed = ''; root.innerHTML = panel(`<p>${common('failed')}</p>`); };
import(`./ui/${slug}.js`).then(module => module.default()).catch(fail);
