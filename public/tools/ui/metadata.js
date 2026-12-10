// metadata: uživatelské rozhraní nástroje (výpočty postupně do core/metadata/logic.js)
import { root, nf, out, row, field, panel, result, escapeHtml } from '../kit.js';

export default function metadata() {
  root.innerHTML=panel(`<label class="field"><span>Vyberte soubor</span><input id="file" type="file"></label>${result()}<p class="hint">Údaje se čtou pouze ve vašem prohlížeči.</p>`);
  document.querySelector('#file').onchange=async e=>{let file=e.target.files[0];if(!file)return;let detail=row('Typ',escapeHtml(file.type||'Neznámý'))+row('Velikost',`${nf.format(file.size/1024)} kB`)+row('Poslední změna',new Intl.DateTimeFormat('cs-CZ',{dateStyle:'medium',timeStyle:'short'}).format(file.lastModified));if(file.type.startsWith('image/')){let url=URL.createObjectURL(file);try{let img=new Image();img.src=url;await img.decode();detail+=row('Rozměry',`${img.naturalWidth} × ${img.naturalHeight} px`);}catch{}finally{URL.revokeObjectURL(url);}}out(escapeHtml(file.name),detail);};
}
