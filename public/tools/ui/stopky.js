// Stopky: rozhraní nástroje. Stav a akce jsou v core/stopky/logic.js, texty v core/stopky/texts.json
// (cs, en, vi). Stav (i běžících stopek: jen okamžik spuštění) se ukládá, takže stopky vydrží
// obnovení i zavření stránky a měří dál.
import { root, panel, storage, texts, memoryNote } from '../kit.js';
import * as stopwatchCore from '../core/stopky/logic.js';

const RUN_KEY = 'nastroje:stopky:beh';

// uložený stav platí jen v očekávaném tvaru (starší nebo poškozený se zahodí)
const isState = value =>
  value && Number.isFinite(value.elapsedMs) &&
  (value.startedAt === null || Number.isFinite(value.startedAt)) &&
  Array.isArray(value.laps) && value.laps.every(Number.isFinite);

export default async function stopwatch() {
  const t = await texts('stopky');
  root.innerHTML = panel(
    '<div class="display" id="watch" role="timer">00:00.00</div>' +
    '<div class="actions">' +
    `<button class="button" id="toggle">${t('start')}</button>` +
    `<button class="button secondary" id="lap">${t('lap')}</button>` +
    `<button class="button secondary" id="reset">${t('reset')}</button>` +
    '</div>' +
    // nejnovější mezičas nahoře; reversed čísluje podle pořadí mezičasu
    `<ol id="laps" reversed aria-label="${t('laps')}"></ol>`,
  );

  const saved = storage.get(RUN_KEY);
  let run = isState(saved) ? saved : stopwatchCore.create();
  const watch = document.querySelector('#watch');
  const toggle = document.querySelector('#toggle');
  const laps = document.querySelector('#laps');

  const drawLaps = () => {
    laps.replaceChildren(...[...run.laps].reverse().map(ms => {
      const item = document.createElement('li');
      item.textContent = stopwatchCore.display(ms);
      return item;
    }));
  };
  const draw = () => {
    watch.textContent = stopwatchCore.display(stopwatchCore.elapsed(run, Date.now()));
    toggle.textContent = stopwatchCore.isRunning(run) ? t('pause') : t('start');
  };
  const dispatch = action => {
    const next = stopwatchCore.reduce(run, action);
    if (next === run) return;
    run = next;
    storage.set(RUN_KEY, run);
    drawLaps();
    draw();
  };

  toggle.onclick = () => dispatch({ type: 'toggle', now: Date.now() });
  document.querySelector('#lap').onclick = () => dispatch({ type: 'lap', now: Date.now() });
  document.querySelector('#reset').onclick = () => dispatch({ type: 'reset' });
  drawLaps();
  draw();
  setInterval(draw, 50);
  memoryNote(RUN_KEY);
}
