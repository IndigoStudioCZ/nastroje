// kontrast: uživatelské rozhraní nástroje (výpočty postupně do core/kontrast/logic.js)
import { root, val, out, row, field, panel, result, updateOnInput } from '../kit.js';
import { luminance } from '../core/kontrast/logic.js';

export default function contrast() {
  root.innerHTML=panel(`<div class="grid">${field('foreground','Barva textu','#2a018a','color')}${field('background','Barva pozadí','#ffffff','color')}</div><div id="swatch" class="swatch" style="margin-top:1.2rem">Ukázka čitelnosti</div>${result()}`)+'<p class="note">Podle WCAG 2.2 je pro běžný text úroveň AA od poměru 4,5 : 1, pro velký text od 3 : 1. <a href="https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html">Pravidlo kontrastu W3C</a>.</p>';
  updateOnInput(()=>{let f=val('foreground'),b=val('background'),a=luminance(f),c=luminance(b),ratio=(Math.max(a,c)+.05)/(Math.min(a,c)+.05),swatch=document.querySelector('#swatch');swatch.style.color=f;swatch.style.backgroundColor=b;out(`${ratio.toFixed(2).replace('.',',')} : 1`,row('Běžný text AA',ratio>=4.5?'Splňuje':'Nesplňuje')+row('Velký text AA',ratio>=3?'Splňuje':'Nesplňuje')+row('Běžný text AAA',ratio>=7?'Splňuje':'Nesplňuje'));});
}
