// casovac: uživatelské rozhraní nástroje (výpočty postupně do core/casovac/logic.js)
import { root, num, field, panel, storage, toolState, memoryNote } from '../kit.js';
import * as timerCore from '../core/casovac/logic.js';

const TIMER_KEY = 'nastroje:casovac:beh';

export default async function timer() {
  const { state: inputs, save } = await toolState('casovac');
  root.innerHTML=panel(`<div class="grid">${field('minutes','Minuty',inputs.minutes,'number','min="0" max="999" step="1"')}${field('seconds','Sekundy',inputs.seconds,'number','min="0" max="59" step="1"')}</div><div class="display" id="watch" role="timer">05:00</div><div class="actions"><button class="button" id="toggle">Spustit</button><button class="button secondary" id="reset">Vynulovat</button></div><p id="timer-status" class="status" role="status"></p><p class="hint">Po uplynutí času zazní krátké upozornění. Běžící časovač vydrží zavření i obnovení stránky.</p>`);
  // Stav časovače (i běžícího: jen okamžik konce) se ukládá, takže přežije obnovení a zavření stránky.
  const configured=()=>timerCore.durationFrom({minutes:num('minutes'),seconds:num('seconds')});
  const saved=storage.get(TIMER_KEY);
  // uložený běh platí, když časovač běží nebo má stejnou délku (jinou délku přinesl odkaz nebo nové zadání)
  let run=saved&&Number.isFinite(saved.durationMs)&&'endsAt' in saved&&(timerCore.isRunning(saved)||saved.durationMs===configured())?saved:timerCore.create(configured());
  const status=document.querySelector('#timer-status');
  const beep=()=>{try{let c=new AudioContext(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.value=.1;o.start();o.stop(c.currentTime+.25);}catch{}};
  const set=next=>{if(next!==run){run=next;storage.set(TIMER_KEY,run);}};
  const draw=()=>{
    const now=Date.now(),wasRunning=timerCore.isRunning(run);
    set(timerCore.reduce(run,{type:'tick',now}));
    if(wasRunning&&!timerCore.isRunning(run)){status.textContent='Čas vypršel.';beep();}
    document.querySelector('#watch').textContent=timerCore.display(timerCore.remaining(run,now));
    document.querySelector('#toggle').textContent=timerCore.isRunning(run)?'Pozastavit':'Spustit';
  };
  root.addEventListener('input',()=>{inputs.minutes=num('minutes');inputs.seconds=num('seconds');save(inputs);set(timerCore.reduce(run,{type:'set',durationMs:configured()}));draw();});
  document.querySelector('#toggle').onclick=()=>{status.textContent='';set(timerCore.reduce(run,{type:'toggle',now:Date.now()}));draw();};
  document.querySelector('#reset').onclick=()=>{status.textContent='';set(timerCore.create(configured()));draw();};
  if(!timerCore.isRunning(run)&&run.remainingMs===0&&saved)status.textContent='Čas vypršel.';
  setInterval(draw,200);draw();
  memoryNote('nastroje:casovac', TIMER_KEY);
}
