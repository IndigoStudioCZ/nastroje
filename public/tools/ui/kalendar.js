// kalendar: uživatelské rozhraní nástroje (výpočty postupně do core/kalendar/logic.js)
import { root, panel, today } from '../kit.js';

export default function calendar() {
  let date=new Date();date.setDate(1);
  root.innerHTML=panel('<div class="actions" style="justify-content:space-between;margin:0 0 1rem"><button class="button secondary" id="prev" aria-label="Předchozí měsíc">←</button><h2 id="month" style="margin:0"></h2><button class="button secondary" id="next" aria-label="Následující měsíc">→</button></div><div id="calendar" class="calendar"></div>');
  const draw=()=>{let y=date.getFullYear(),m=date.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate(),now=new Date();document.querySelector('#month').textContent=new Intl.DateTimeFormat('cs-CZ',{month:'long',year:'numeric'}).format(date);document.querySelector('#calendar').innerHTML=['Po','Út','St','Čt','Pá','So','Ne'].map(d=>`<span class="weekday">${d}</span>`).join('')+Array.from({length:first},()=>'<span></span>').join('')+Array.from({length:days},(_,i)=>`<span class="${now.getFullYear()===y&&now.getMonth()===m&&now.getDate()===i+1?'today':''}">${i+1}</span>`).join('');};document.querySelector('#prev').onclick=()=>{date.setMonth(date.getMonth()-1);draw();};document.querySelector('#next').onclick=()=>{date.setMonth(date.getMonth()+1);draw();};draw();
}
