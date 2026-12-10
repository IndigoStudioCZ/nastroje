// velikosti-obleceni: uživatelské rozhraní nástroje (výpočty postupně do core/velikosti-obleceni/logic.js)
import { root, val, out, row, select, panel, result, updateOnInput } from '../kit.js';

export default function clothing() {
  const sizes={damske:[['XS','EU 32–34','UK 4–6','US 0–2'],['S','EU 36–38','UK 8–10','US 4–6'],['M','EU 40–42','UK 12–14','US 8–10'],['L','EU 44–46','UK 16–18','US 12–14'],['XL','EU 48–50','UK 20–22','US 16–18']],panske:[['XS','EU 44','UK/US 34'],['S','EU 46–48','UK/US 36–38'],['M','EU 50–52','UK/US 40–42'],['L','EU 54–56','UK/US 44–46'],['XL','EU 58–60','UK/US 48–50']]};
  root.innerHTML=panel(`<div class="grid">${select('kind','Oblečení',[['damske','Dámské'],['panske','Pánské']])}${select('size','Velikost',sizes.damske.map(x=>[x[0],x[0]]))}</div>${result()}`)+'<p class="note">Velikosti se mezi značkami liší. Před nákupem zkontrolujte tabulku konkrétního výrobce.</p>';
  const update=()=>{let data=sizes[val('kind')],v=val('size');if(!data.some(x=>x[0]===v)){document.querySelector('#size').innerHTML=data.map(x=>`<option>${x[0]}</option>`).join('');v=val('size');}out(v,data.find(x=>x[0]===v).slice(1).map(x=>row(x.split(' ')[0],x)).join(''));};updateOnInput(update);
}
