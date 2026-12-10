// splatky: uživatelské rozhraní nástroje (výpočty postupně do core/splatky/logic.js)
import { root, money, num, out, row, field, panel, result, updateOnInput } from '../kit.js';

export default function payments() {
  root.innerHTML=panel(`<div class="grid three">${field('principal','Výše úvěru',1000000)}${field('rate','Roční úrok (%)',5)}${field('years','Doba splácení (roky)',10)}</div>${result()}`)+'<p class="note">Anuitní splácení se stálou sazbou; bez poplatků a pojištění. Skutečná nabídka banky se může lišit.</p>';
  updateOnInput(()=>{let p=num('principal'),r=num('rate')/1200,n=Math.round(num('years')*12);if(n<1)return out('Zadejte dobu splácení.');let payment=r?p*r/(1-Math.pow(1+r,-n)):p/n;out(money(payment),row('Celkem zaplatíte',money(payment*n))+row('Úroky celkem',money(payment*n-p)));});
}
