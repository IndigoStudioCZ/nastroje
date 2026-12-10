// Přehled nástrojů: lišta s kartami a výška náhledů.
import { root } from '../kit.js';

const TOOL_ORIGIN = /^https:\/\/[a-z0-9-]+\.indigostudio\.cz$/;

export default function showCatalog() {
  addEventListener('message', e => {
    if (!TOOL_ORIGIN.test(e.origin) || e.data?.type !== 'tool-height' || !Number.isFinite(e.data.height)) return;
    const frame = [...root.querySelectorAll('iframe')].find(f => f.contentWindow === e.source);
    if (frame) frame.style.height = `${e.data.height}px`;
  });
  // Lišta zvýrazní kartu v polovině okna; tažením po liště se rychle listuje (i prstem).
  const rail = document.querySelector('.rail');
  if (!rail) return;
  const links = [...rail.querySelectorAll('a')], cards = links.map(a => document.getElementById(a.hash.slice(1))), visible = new Set();
  let current = null, scrubbing = false;
  const mark = link => { if (!link || link === current) return; current?.removeAttribute('aria-current'); current = link; link.setAttribute('aria-current', 'location'); };
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => e.isIntersecting ? visible.add(e.target) : visible.delete(e.target));
    if (!scrubbing) mark(links[cards.findIndex(c => visible.has(c))]);
  }, { rootMargin: '-35% 0px -60% 0px' });
  cards.forEach(card => spy.observe(card));
  const jump = (y, force) => {
    const link = links.reduce((best, a) => { const r = a.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - y); return d < best.d ? { a, d } : best; }, { d: Infinity }).a;
    if (link === current && !force) return;
    mark(link);
    cards[links.indexOf(link)].scrollIntoView({ block: 'start', behavior: 'instant' });
  };
  const end = () => { if (!scrubbing) return; scrubbing = false; rail.classList.remove('scrubbing'); if (current) history.replaceState(null, '', current.hash); };
  rail.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); scrubbing = true; rail.setPointerCapture(e.pointerId); rail.classList.add('scrubbing'); jump(e.clientY, true); });
  rail.addEventListener('pointermove', e => { if (scrubbing) jump(e.clientY); });
  rail.addEventListener('pointerup', end);
  rail.addEventListener('pointercancel', end);
}
