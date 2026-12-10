// barvy: uživatelské rozhraní nástroje (výpočty postupně do core/barvy/logic.js)
import { root, val, out, row, field, panel, result } from '../kit.js';
import { hexRgb, hsl } from '../core/barvy/logic.js';
import { luminance } from '../core/kontrast/logic.js';

export default function colors() {
  root.innerHTML=panel(`<div class="grid">${field('color','Vyberte barvu','#2a018a','color')}${field('hex','HEX','#2A018A','text')}</div><div id="swatch" class="swatch" style="margin-top:1.2rem"></div>${result()}`);
  const update=(source)=>{let hex=val(source).trim();if(!/^#[0-9a-f]{6}$/i.test(hex))return out('Zadejte šestimístný HEX kód.');document.querySelector(source==='color'?'#hex':'#color').value=hex;let rgb=hexRgb(hex),[h,s,l]=hsl(rgb),swatch=document.querySelector('#swatch');swatch.style.backgroundColor=hex;swatch.style.color=luminance(hex)>.45?'#111':'#fff';swatch.textContent=hex.toUpperCase();out(hex.toUpperCase(),row('RGB',rgb.join(', '))+row('HSL',`${h}°, ${s} %, ${l} %`));};root.addEventListener('input',e=>{if(e.target.id==='color'||e.target.id==='hex')update(e.target.id);});update('color');
}
