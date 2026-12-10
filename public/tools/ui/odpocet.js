// odpocet: uživatelské rozhraní nástroje (výpočty postupně do core/odpocet/logic.js)
import { root, val, out, field, panel, result, updateOnInput } from '../kit.js';

export default function countdown() {
  const tomorrow=new Date(Date.now()+86400000);root.innerHTML=panel(`<div class="grid">${field('target','Datum',tomorrow.toISOString().slice(0,10),'date')}${field('time','Čas','12:00','time')}</div>${result()}`);
  const update=()=>{let target=new Date(`${val('target')}T${val('time')}:00`).getTime(),seconds=Math.max(0,Math.floor((target-Date.now())/1000));if(!Number.isFinite(seconds))return out('Vyberte datum a čas.');let d=Math.floor(seconds/86400),h=Math.floor(seconds%86400/3600),m=Math.floor(seconds%3600/60),s=seconds%60;out(`${d} d ${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`);};updateOnInput(update);setInterval(update,1000);
}
