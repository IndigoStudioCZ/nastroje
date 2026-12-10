// kalkulacka: uživatelské rozhraní nástroje (výpočty postupně do core/kalkulacka/logic.js)
import { root, panel } from '../kit.js';

export default function calculator() {
  root.innerHTML = panel('<input id="display" class="display" aria-label="Výraz" value="0" inputmode="decimal">' + `<div class="keypad">${['C','(',')','÷','7','8','9','×','4','5','6','−','1','2','3','+','0',',','⌫','='].map(k => `<button type="button" data-key="${k}" class="${k==='='?'equals':''}">${k}</button>`).join('')}</div><p id="calc-status" class="status" role="status"></p>`);
  const display = document.querySelector('#display');
  const status = document.querySelector('#calc-status');
  const calculate = () => {
    const expression = display.value.replaceAll('×','*').replaceAll('÷','/').replaceAll('−','-').replaceAll(',','.');
    if (!/^[0-9+*/().\s-]+$/.test(expression)) { status.textContent = 'Zadejte platný výraz.'; return; }
    try { const value = Function(`"use strict"; return (${expression})`)(); if (!Number.isFinite(value)) throw Error(); display.value = String(Number(value.toPrecision(12))).replace('.',','); status.textContent = ''; }
    catch { status.textContent = 'Výraz se nepodařilo spočítat.'; }
  };
  root.addEventListener('click', e => { const key = e.target.closest('[data-key]')?.dataset.key; if (!key) return; if (key === 'C') display.value = '0'; else if (key === '⌫') display.value = display.value.slice(0,-1) || '0'; else if (key === '=') calculate(); else display.value = (display.value === '0' && /[0-9]/.test(key) ? '' : display.value) + key; });
  display.addEventListener('keydown', e => { if (e.key === 'Enter') calculate(); });
}
