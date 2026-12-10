// Časovač: rozhraní nástroje. Stav a akce jsou v core/casovac/logic.js, texty v core/casovac/texts.json
// (cs, en, vi). Stav časovače (i běžícího: jen okamžik konce) se ukládá, takže přežije obnovení
// a zavření stránky.
import { root, num, field, panel, storage, toolState, texts, memoryNote } from '../kit.js';
import * as timerCore from '../core/casovac/logic.js';

const TIMER_KEY = 'nastroje:casovac:beh';

// krátké pípnutí po doběhnutí; bez zvuku (zakázané audio) se nic nestane
function beep() {
  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.frequency.value = 880;
    gain.gain.value = 0.1;
    oscillator.start();
    oscillator.stop(context.currentTime + 0.25);
  } catch {}
}

export default async function timer() {
  const [{ state: inputs, save }, t] = await Promise.all([toolState('casovac'), texts('casovac')]);
  root.innerHTML = panel(
    '<div class="grid">' +
    field('minutes', t('minutes'), inputs.minutes, 'number', 'min="0" max="999" step="1"') +
    field('seconds', t('seconds'), inputs.seconds, 'number', 'min="0" max="59" step="1"') +
    '</div>' +
    '<div class="display" id="watch" role="timer">05:00</div>' +
    '<div class="actions">' +
    `<button class="button" id="toggle">${t('start')}</button>` +
    `<button class="button secondary" id="reset">${t('reset')}</button>` +
    '</div>' +
    '<p id="timer-status" class="status" role="status"></p>' +
    `<p class="hint">${t('hint')}</p>`,
  );

  const configured = () => timerCore.durationFrom({ minutes: num('minutes'), seconds: num('seconds') });
  const saved = storage.get(TIMER_KEY);
  // uložený běh platí, když časovač běží nebo má stejnou délku (jinou délku přinesl odkaz nebo nové zadání)
  const savedValid = saved && Number.isFinite(saved.durationMs) && 'endsAt' in saved &&
    (timerCore.isRunning(saved) || saved.durationMs === configured());
  let run = savedValid ? saved : timerCore.create(configured());

  const status = document.querySelector('#timer-status');
  const watch = document.querySelector('#watch');
  const toggle = document.querySelector('#toggle');

  const set = next => {
    if (next === run) return;
    run = next;
    storage.set(TIMER_KEY, run);
  };
  const draw = () => {
    const now = Date.now();
    const wasRunning = timerCore.isRunning(run);
    set(timerCore.reduce(run, { type: 'tick', now }));
    if (wasRunning && !timerCore.isRunning(run)) {
      status.textContent = t('done');
      beep();
    }
    watch.textContent = timerCore.display(timerCore.remaining(run, now));
    toggle.textContent = timerCore.isRunning(run) ? t('pause') : t('start');
  };

  root.addEventListener('input', () => {
    inputs.minutes = num('minutes');
    inputs.seconds = num('seconds');
    save(inputs);
    set(timerCore.reduce(run, { type: 'set', durationMs: configured() }));
    draw();
  });
  toggle.onclick = () => {
    status.textContent = '';
    set(timerCore.reduce(run, { type: 'toggle', now: Date.now() }));
    draw();
  };
  document.querySelector('#reset').onclick = () => {
    status.textContent = '';
    set(timerCore.create(configured()));
    draw();
  };
  if (!timerCore.isRunning(run) && run.remainingMs === 0 && saved) status.textContent = t('done');
  setInterval(draw, 200);
  draw();
  memoryNote('nastroje:casovac', TIMER_KEY);
}
