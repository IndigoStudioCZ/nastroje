// qr-kod: uživatelské rozhraní nástroje (výpočty postupně do core/qr-kod/logic.js)
import { root, val, field, panel } from '../kit.js';

export default function qrCode() {
  root.innerHTML=panel(`<label class="field"><span>Odkaz nebo krátký text</span><input id="text" type="text" value="https://indigostudio.cz" maxlength="500"></label><div class="actions"><button class="button" id="download">Stáhnout PNG</button></div><canvas id="qr" width="512" height="512" class="preview" aria-label="Vygenerovaný QR kód"></canvas><p id="status" class="status" role="status"></p>`);
  qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];
  const draw=()=>{let text=val('text'),canvas=document.querySelector('#qr'),ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,512,512);if(!text)return;try{let code=qrcode(0,'M');code.addData(text);code.make();let count=code.getModuleCount(),cell=Math.floor(512/(count+8)),size=cell*count,offset=Math.floor((512-size)/2);ctx.fillStyle='#111';for(let y=0;y<count;y++)for(let x=0;x<count;x++)if(code.isDark(y,x))ctx.fillRect(offset+x*cell,offset+y*cell,cell,cell);document.querySelector('#status').textContent='QR kód je připravený.';}catch{document.querySelector('#status').textContent='Text je pro QR kód příliš dlouhý.';}};document.querySelector('#text').addEventListener('input',draw);document.querySelector('#download').onclick=()=>{let a=document.createElement('a');a.download='qr-kod.png';a.href=document.querySelector('#qr').toDataURL('image/png');a.click();};draw();
}
