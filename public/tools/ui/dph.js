// dph: uživatelské rozhraní nástroje (výpočty postupně do core/dph/logic.js)
import { root, money, num, out, row, field, select, panel, result, updateOnInput, escapeHtml, loadJson, toolState, memoryNote } from '../kit.js';
import { calculate as vatCalculate } from '../core/dph/logic.js';

export default async function vat() {
  const [{ state, save }, data] = await Promise.all([toolState('dph'), loadJson('/tools/data/cz-dph.json')]);
  if (!data.rates.some(r => r.value === state.rate)) state.rate = data.rates[0].value;
  const modes = [['add', 'Přičíst DPH'], ['remove', 'Odečíst DPH']];
  const validFrom = new Intl.DateTimeFormat('cs-CZ', { dateStyle: 'long' }).format(new Date(`${data.validFrom}T12:00:00`));
  root.innerHTML=panel(`<div class="grid">${field('amount','Částka',state.amount)}${select('rate','Sazba DPH',data.rates.map(r=>[r.value,r.label]))}</div><div class="tabs" style="margin-top:1.2rem">${modes.map(([m,t])=>`<button data-mode="${m}" class="${state.mode===m?'active':''}" aria-pressed="${state.mode===m}">${t}</button>`).join('')}</div>${result()}`)+`<p class="note">Sazby pro ČR platné od ${validFrom}. Ověřte, která sazba se vztahuje k vašemu zboží nebo službě. <a href="${escapeHtml(data.source)}">Zdroj: Finanční správa</a>.</p>`;
  document.querySelector('#rate').value=String(state.rate);
  const update=()=>{state.amount=num('amount');state.rate=num('rate');const {base,vat,total}=vatCalculate(state);out(money(state.mode==='add'?total:base),row('Základ',money(base))+row('DPH',money(vat))+row('Celkem s DPH',money(total)));save(state);};
  root.addEventListener('click',e=>{if(!e.target.dataset.mode)return;state.mode=e.target.dataset.mode;root.querySelectorAll('[data-mode]').forEach(b=>{const active=b===e.target;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});update();});updateOnInput(update);
  memoryNote('nastroje:dph');
}
