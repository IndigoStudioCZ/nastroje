// datum: uživatelské rozhraní nástroje (výpočty postupně do core/datum/logic.js)
import { root, num, val, out, row, field, panel, result, updateOnInput, today } from '../kit.js';

export default function dateTool() {
  root.innerHTML=panel(`<div class="grid">${field('start','První datum',today(),'date')}${field('end','Druhé datum',today(),'date')}${field('shift','Posun prvního data (dny)',30)}</div>${result()}`);
  updateOnInput(()=>{let a=Date.parse(val('start')+'T12:00:00Z'),b=Date.parse(val('end')+'T12:00:00Z');if(!Number.isFinite(a)||!Number.isFinite(b))return out('Vyberte obě data.');let diff=Math.round((b-a)/86400000),shifted=new Date(a+num('shift')*86400000);out(`${Math.abs(diff)} dní`,row('Rozdíl',diff<0?'Druhé datum je dříve':diff===0?'Stejný den':'Druhé datum je později')+row('Posunuté datum',new Intl.DateTimeFormat('cs-CZ',{dateStyle:'long',timeZone:'UTC'}).format(shifted)));});
}
