// prevody-jednotek: uživatelské rozhraní nástroje (výpočty postupně do core/prevody-jednotek/logic.js)
import { root, nf, num, out, field, select, panel, result } from '../kit.js';

const units = {
  'Délka': [['mm',.001],['cm',.01],['m',1],['km',1000],['in',.0254],['ft',.3048],['mi',1609.344]],
  'Hmotnost': [['mg',.000001],['g',.001],['kg',1],['t',1000],['lb',.45359237]],
  'Plocha': [['cm²',.0001],['m²',1],['km²',1000000],['ha',10000],['ft²',.09290304]],
  'Objem': [['ml',.001],['l',1],['m³',1000],['gal (US)',3.785411784]],
  'Rychlost': [['m/s',1],['km/h',1/3.6],['mph',.44704]],
  'Teplota': [['°C',0],['°F',1],['K',2]],
};

export default function unitConverter() {
  root.innerHTML=panel(`<div class="grid">${select('kind','Veličina',Object.keys(units).map(x=>[x,x]))}${field('amount','Hodnota',1)}</div><div class="grid" style="margin-top:1rem"><label class="field"><span>Z jednotky</span><select id="from"></select></label><label class="field"><span>Na jednotku</span><select id="to"></select></label></div>${result()}`);
  const kind=document.querySelector('#kind'),from=document.querySelector('#from'),to=document.querySelector('#to');
  const fill=()=>{let opts=units[kind.value].map(([u])=>`<option>${u}</option>`).join('');from.innerHTML=opts;to.innerHTML=opts;to.selectedIndex=1;update();};
  const update=()=>{let list=units[kind.value],a=list[from.selectedIndex],b=list[to.selectedIndex],v=num('amount');if(!a||!b)return;let r;if(kind.value==='Teplota'){let c=from.selectedIndex===0?v:from.selectedIndex===1?(v-32)*5/9:v-273.15;r=to.selectedIndex===0?c:to.selectedIndex===1?c*9/5+32:c+273.15;}else r=v*a[1]/b[1];out(`${nf.format(r)} ${b[0]}`);};
  kind.addEventListener('change',fill);root.addEventListener('input',update);root.addEventListener('change',update);fill();
}
