// pracovni-dny: uživatelské rozhraní nástroje (výpočty postupně do core/pracovni-dny/logic.js)
import { root, nf, val, out, field, panel, result, updateOnInput, today } from '../kit.js';

function easter(year) {let a=year%19,b=Math.floor(year/100),c=year%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k+7)%7,m=Math.floor((a+11*h+22*l)/451),month=Math.floor((h+l-7*m+114)/31),day=(h+l-7*m+114)%31+1;return new Date(Date.UTC(year,month-1,day));}

function czHolidays(year) {let fixed=['01-01','05-01','05-08','07-05','07-06','09-28','10-28','11-17','12-24','12-25','12-26'].map(x=>`${year}-${x}`),e=easter(year);return new Set([...fixed,new Date(e.getTime()-2*86400000).toISOString().slice(0,10),new Date(e.getTime()+86400000).toISOString().slice(0,10)]);}

export default function workdays() {
  root.innerHTML=panel(`<div class="grid">${field('start','Od',today(),'date')}${field('end','Do',today(),'date')}</div><label class="field" style="margin-top:1rem"><span><input id="holidays" type="checkbox" checked style="width:auto;min-height:0"> Odečíst české státní svátky</span></label>${result()}`)+'<p class="note">Počítá oba zadané dny. České státní svátky zahrnují Velký pátek a Velikonoční pondělí.</p>';
  updateOnInput(()=>{let start=Date.parse(val('start')+'T12:00:00Z'),end=Date.parse(val('end')+'T12:00:00Z');if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)return out('Vyberte platné pořadí dat.');if((end-start)/86400000>36525)return out('Rozsah je příliš dlouhý.');let count=0,holidays=new Map();for(let t=start;t<=end;t+=86400000){let d=new Date(t),weekday=d.getUTCDay();if(weekday===0||weekday===6)continue;let year=d.getUTCFullYear();if(!holidays.has(year))holidays.set(year,czHolidays(year));if(document.querySelector('#holidays').checked&&holidays.get(year).has(d.toISOString().slice(0,10)))continue;count++;}out(`${nf.format(count)} ${count===1?'pracovní den':count>=2&&count<=4?'pracovní dny':'pracovních dnů'}`);});
}
