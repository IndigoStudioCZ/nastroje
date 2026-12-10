// rozmery-obrazku: uživatelské rozhraní nástroje (výpočty postupně do core/rozmery-obrazku/logic.js)
import { root, nf, out, row, field, panel, result, escapeHtml } from '../kit.js';

export default function imageDimensions() {
  root.innerHTML=panel(`<label class="field"><span>Vyberte obrázek</span><input id="file" type="file" accept="image/*"></label><div id="preview-slot"></div>${result()}<p class="hint">Soubor zůstává ve vašem zařízení.</p>`);
  let currentUrl;document.querySelector('#file').onchange=async e=>{let file=e.target.files[0];if(!file)return;if(currentUrl)URL.revokeObjectURL(currentUrl);currentUrl=URL.createObjectURL(file);let img=new Image();img.className='preview';img.alt='Náhled vybraného obrázku';img.src=currentUrl;document.querySelector('#preview-slot').replaceChildren(img);try{await img.decode();let w=img.naturalWidth,h=img.naturalHeight,gcd=(a,b)=>b?gcd(b,a%b):a,d=gcd(w,h);out(`${w} × ${h} px`,row('Poměr stran',`${w/d}:${h/d}`)+row('Velikost souboru',`${nf.format(file.size/1024)} kB`)+row('Typ',escapeHtml(file.type||'Neznámý')));}catch{out('Obrázek nelze přečíst.');}};
}
