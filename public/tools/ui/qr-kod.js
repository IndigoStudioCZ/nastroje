// QR kód: rozhraní nástroje. Kontrola délky a rozvržení jsou v core/qr-kod/logic.js, kódování
// dělá globální `qrcode` z /tools/qr.js (knihovna třetí strany, načítá ji každá stránka),
// texty v core/qr-kod/texts.json (cs, en, vi). Text se pamatuje a nese v adrese (?text=…),
// kromě hesla k Wi-Fi a klíče dvoufázového ověření (isSecret).
import { root, val, panel, escapeHtml, toolState, memoryNote, texts } from '../kit.js';
import { validate, layout, isSecret } from '../core/qr-kod/logic.js';

const SIZE = 512;

export default async function qrCode() {
  const [{ manifest, state, save }, t] = await Promise.all([toolState('qr-kod'), texts('qr-kod')]);

  root.innerHTML = panel(
    `<label class="field"><span>${t('text')}</span><input id="text" type="text" value="${escapeHtml(state.text ?? '')}" maxlength="500"></label>` +
    `<div class="actions"><button class="button" id="download">${t('download')}</button></div>` +
    `<canvas id="qr" width="${SIZE}" height="${SIZE}" class="preview" role="img" aria-label="${t('canvas')}"></canvas>` +
    `<p id="status" class="status" role="status"></p>`,
  );
  const canvas = document.querySelector('#qr');
  const status = document.querySelector('#status');
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  const draw = () => {
    const text = val('text');
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, SIZE, SIZE);
    const check = validate(text);
    if (check.status === 'empty') {
      status.textContent = '';
      return;
    }
    if (check.status === 'too-long') {
      status.textContent = t('tooLong');
      return;
    }
    try {
      const code = qrcode(0, 'M');
      code.addData(text);
      code.make();
      const modules = code.getModuleCount();
      const { cell, offset } = layout(modules, SIZE);
      ctx.fillStyle = '#111';
      for (let y = 0; y < modules; y++) {
        for (let x = 0; x < modules; x++) {
          if (code.isDark(y, x)) ctx.fillRect(offset + x * cell, offset + y * cell, cell, cell);
        }
      }
      status.textContent = t('ready');
    } catch {
      status.textContent = t('tooLong');
    }
  };

  document.querySelector('#text').addEventListener('input', () => {
    state.text = val('text');
    // heslo k Wi-Fi nebo klíč dvoufázového ověření: kód se vykreslí, ale text se neuloží ani nebude v adrese
    save(isSecret(state.text) ? { ...state, text: manifest.inputs.properties.text.default } : state);
    draw();
  });
  document.querySelector('#download').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = t('filename');
    link.href = canvas.toDataURL('image/png');
    link.click();
  });
  draw();
  memoryNote('nastroje:qr-kod');
}
