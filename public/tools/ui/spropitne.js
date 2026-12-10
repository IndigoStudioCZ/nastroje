// spropitne: uživatelské rozhraní nástroje (výpočty postupně do core/spropitne/logic.js)
import { root, money, num, out, row, field, panel, result, updateOnInput } from '../kit.js';

export default function tip() {
  root.innerHTML=panel(`<div class="grid three">${field('bill','Účet',850)}${field('percent','Spropitné (%)',10)}${field('people','Počet osob',2,'number','min="1" step="1"')}</div>${result()}`);
  updateOnInput(()=>{let b=num('bill'),p=num('percent'),people=Math.max(1,Math.floor(num('people')));out(money((b+b*p/100)/people),row('Spropitné celkem',money(b*p/100))+row('Celkem k úhradě',money(b+b*p/100))+row('Na osobu',money((b+b*p/100)/people)));});
}
