// trojclenka: uživatelské rozhraní nástroje (výpočty postupně do core/trojclenka/logic.js)
import { root, nf, num, out, field, panel, result, updateOnInput } from '../kit.js';

export default function ruleOfThree() {
  root.innerHTML = panel(`<div class="tabs"><button data-mode="direct" class="active" aria-pressed="true">Přímá úměra</button><button data-mode="inverse" aria-pressed="false">Nepřímá úměra</button></div><div class="grid three">${field('a','A odpovídá',2)}${field('b','B',6)}${field('c','C odpovídá',5)}</div><p class="hint">Když A odpovídá B, kolik odpovídá C?</p>${result()}`);
  let inverse=false;
  const update=()=>{let denominator=inverse?num('c'):num('a');out(denominator?nf.format(inverse?num('a')*num('b')/denominator:num('c')*num('b')/denominator):'Zadejte nenulovou hodnotu.');};
  root.addEventListener('click',e=>{if(!e.target.dataset.mode)return;inverse=e.target.dataset.mode==='inverse';root.querySelectorAll('[data-mode]').forEach(b=>{const active=b===e.target;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});update();});
  updateOnInput(update);
}
