// uroky: uživatelské rozhraní nástroje (výpočty postupně do core/uroky/logic.js)
import { root, money, num, val, out, row, field, select, panel, result, updateOnInput } from '../kit.js';

export default function interest() {
  root.innerHTML=panel(`<div class="grid">${field('principal','Počáteční částka',100000)}${field('rate','Roční úrok (%)',5)}${field('years','Počet let',5)}${select('kind','Typ úročení',[['compound','Složené'],['simple','Jednoduché']])}</div>${result()}`);
  updateOnInput(()=>{let p=num('principal'),r=num('rate')/100,y=num('years'),total=val('kind')==='compound'?p*Math.pow(1+r,y):p*(1+r*y);out(Number.isFinite(total)?money(total):'Neplatný výpočet',row('Získaný úrok',money(total-p)));});
}
