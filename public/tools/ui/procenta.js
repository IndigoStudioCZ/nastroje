// procenta: uživatelské rozhraní nástroje (výpočty postupně do core/procenta/logic.js)
import { root, nf, num, out, field, panel, result, updateOnInput } from '../kit.js';

export default function percentages() {
  root.innerHTML = panel(`<div class="tabs"><button class="active" aria-pressed="true" data-mode="part">Kolik je % z čísla</button><button aria-pressed="false" data-mode="share">Jaký je podíl</button><button aria-pressed="false" data-mode="change">Procentní změna</button></div><div class="grid">${field('a','První hodnota',20)}${field('b','Druhá hodnota',150)}</div>${result()}`);
  let mode = 'part';
  const update = () => { const a=num('a'),b=num('b'); const n=mode==='part'?b*a/100:mode==='share'?(b?100*a/b:NaN):(a?100*(b-a)/a:NaN); out(Number.isFinite(n) ? `${nf.format(n)}${mode==='part'?'':' %'}` : 'Nelze dělit nulou.'); };
  root.addEventListener('click', e => { if (!e.target.dataset.mode) return; mode=e.target.dataset.mode; root.querySelectorAll('[data-mode]').forEach(b => { const active=b.dataset.mode===mode; b.classList.toggle('active',active); b.setAttribute('aria-pressed',String(active)); }); const labels={part:['Procenta (%)','Základ'],share:['Část','Celek'],change:['Původní hodnota','Nová hodnota']}; document.querySelectorAll('.field span').forEach((s,i)=>s.textContent=labels[mode][i]); update(); });
  updateOnInput(update);
}
