// pocitadlo-slov: uživatelské rozhraní nástroje (výpočty postupně do core/pocitadlo-slov/logic.js)
import { root, nf, val, out, row, field, panel, result, updateOnInput } from '../kit.js';

export default function wordCounter() {
  root.innerHTML=panel(`<label class="field"><span>Text</span><textarea id="text" placeholder="Vložte nebo napište text…"></textarea></label>${result()}`);
  updateOnInput(()=>{let t=val('text'),words=t.trim()?t.trim().split(/\s+/u).length:0,chars=[...t].length,noSpaces=[...t.replace(/\s/gu,'')].length,sentences=(t.match(/[.!?]+(?=\s|$)/gu)||[]).length;out(`${nf.format(words)} slov`,row('Znaky včetně mezer',nf.format(chars))+row('Znaky bez mezer',nf.format(noSpaces))+row('Věty (odhad)',nf.format(sentences))+row('Doba čtení',`${Math.max(1,Math.ceil(words/220))} min`));});
}
