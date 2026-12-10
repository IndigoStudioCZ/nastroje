// hodinova-sazba: uživatelské rozhraní nástroje (výpočty postupně do core/hodinova-sazba/logic.js)
import { root, money, num, out, field, panel, result, updateOnInput } from '../kit.js';

export default function hourlyRate() {
  root.innerHTML=panel(`<div class="grid three">${field('target','Měsíční cíl po nákladech',60000)}${field('costs','Měsíční náklady a rezerva',15000)}${field('hours','Fakturovatelné hodiny',100)}</div>${result()}`)+'<p class="note">Výsledek je orientační sazba bez DPH. Daně a odvody zahrňte do položky náklady a rezerva.</p>';
  updateOnInput(()=>out(num('hours')>0?`${money((num('target')+num('costs'))/num('hours'))} / hod`:'Zadejte počet hodin.'));
}
