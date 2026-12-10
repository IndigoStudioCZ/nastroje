// Klakson: rozhraní nástroje a syntéza zvuku (Web Audio). Definice klaksonů, plán tónů, ladění
// a hlasitost jsou v core/klakson/logic.js, texty v core/klakson/texts.json (cs, en, vi).
// Klaksony se skládají z oscilátorů, nejde o nahrávky.
import { root, num, nf, locale, panel, toolState, memoryNote, texts } from '../kit.js';
import { HORNS, horn, schedule, pitchFactor, pitchParts, volumeGain, echoGain } from '../core/klakson/logic.js';

let audioCtx, hornOut, hornEcho;

function hornAudio() {
  if (audioCtx) return;
  audioCtx = new AudioContext();
  const limiter = audioCtx.createDynamicsCompressor();
  const delay = audioCtx.createDelay(1);
  const feedback = audioCtx.createGain();
  const damping = audioCtx.createBiquadFilter();
  limiter.threshold.value = -8;
  limiter.ratio.value = 12;
  delay.delayTime.value = 0.24;
  feedback.gain.value = 0.35;
  damping.frequency.value = 2500;
  hornOut = audioCtx.createGain();
  hornEcho = audioCtx.createGain();
  hornEcho.gain.value = 0;
  // Ozvěna: zpožděná kopie se zpětnou vazbou, výšky se s každým odrazem ztlumí.
  hornOut.connect(limiter);
  hornOut.connect(hornEcho).connect(delay).connect(damping).connect(feedback).connect(delay);
  damping.connect(limiter);
  limiter.connect(audioCtx.destination);
}

// Jeden hlas: oscilátory → zkreslení → filtr → obálka hlasitosti. hz jsou tóny už po ladění.
// Vrací stop() pro uvolnění.
function voice(p, at, hz) {
  const c = audioCtx;
  const env = c.createGain(), filter = c.createBiquadFilter(), drive = c.createWaveShaper(), k = p.drive || 1;
  drive.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh(k * (i / 511.5 - 1)) / Math.tanh(k));
  filter.type = p.filterType || 'lowpass';
  filter.frequency.value = p.cutoff || 3000;
  filter.Q.value = p.q ?? 1;
  drive.connect(filter).connect(env).connect(hornOut);
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(1, at + p.attack);
  const lfo = p.wobble ? c.createOscillator() : null, depth = c.createGain();
  if (lfo) {
    lfo.frequency.value = 5.5;
    depth.gain.value = p.wobble;
    lfo.connect(depth);
    lfo.start(at);
  }
  const oscs = hz.map(f => {
    const o = c.createOscillator(), level = c.createGain();
    o.type = p.wave;
    o.detune.value = Math.random() * 8 - 4;
    o.frequency.setValueAtTime(f * (1 - (p.rise || 0)), at);
    o.frequency.linearRampToValueAtTime(f, at + p.attack);
    if (lfo) depth.connect(o.detune);
    level.gain.value = 0.6 / Math.sqrt(hz.length);
    o.connect(level).connect(drive);
    o.start(at);
    return o;
  });
  return {
    oscs,
    filter,
    stop(t = c.currentTime) {
      t = Math.max(t, at + p.attack + 0.06);
      env.gain.setTargetAtTime(0, t, p.release / 4);
      if (p.fall) oscs.forEach((o, i) => o.frequency.setTargetAtTime(hz[i] * p.fall, t, p.release / 2));
      [...oscs, lfo].forEach(o => o?.stop(t + p.release * 1.5));
      oscs[0].onended = () => env.disconnect();
    },
  };
}

// Průběh parametru podle bodů [čas, hodnota, způsob] z definice klaksonu
function automate(param, points, at, scale = 1) {
  for (const [time, value, type] of points) {
    const t = at + time, v = value * scale;
    if (type === 'exp') param.exponentialRampToValueAtTime(v, t);
    else if (type === 'linear') param.linearRampToValueAtTime(v, t);
    else param.setValueAtTime(v, t);
  }
}

// Klaxon a balónková houkačka: jeden hlas s klouzavým tónem a pohyblivým filtrem
function sweep(h, plan, at, factor) {
  const v = voice(h, at, plan[0].frequencies), frequency = v.oscs[0].frequency;
  frequency.cancelScheduledValues(at);
  automate(frequency, h.sweep, at, factor);
  automate(v.filter.frequency, h.band, at);
  v.stop(at + plan[0].duration);
}

// Zvonec: plán má pro každý úder alikvóty v pořadí definice, hlasitost alikvótu je v h.partials
function bell(h, plan, at) {
  plan.forEach(({ start, duration, frequencies }, i) => {
    const level = h.partials[i % h.partials.length][1];
    const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = at + start;
    o.frequency.value = frequencies[0];
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    o.connect(g).connect(hornOut);
    o.start(t);
    o.stop(t + duration + 0.05);
  });
}

// Zatroubí; klakson, který zní po dobu držení, vrátí hlas k pozdějšímu stop()
function playHorn(h, semitones) {
  const at = audioCtx.currentTime + 0.01, plan = schedule(h.id, semitones);
  if (h.synth === 'bell') bell(h, plan, at);
  else if (h.synth === 'sweep') sweep(h, plan, at, pitchFactor(semitones));
  else if (plan.length === 1 && plan[0].duration === null) return voice(h, at, plan[0].frequencies);
  else plan.forEach(({ start, duration, frequencies }) => voice(h, at + start, frequencies).stop(at + start + duration));
  return null;
}

export default async function horns() {
  const [{ state, save }, t] = await Promise.all([toolState('klakson'), texts('klakson')]);
  const plural = new Intl.PluralRules(locale);

  const buttons = HORNS.map(h =>
    `<button type="button" class="horn" data-horn="${h.id}">` +
      `<b>${t(h.id)}</b><small>${h.hold ? t('holdHint', { hint: t(`${h.id}Hint`) }) : t(`${h.id}Hint`)}</small>` +
    `</button>`,
  );
  root.innerHTML = panel(
    `<div class="horns" role="group" aria-label="${t('horns')}">${buttons.join('')}</div>` +
    `<div class="grid" style="margin-top:1.2rem">` +
      `<label class="field"><span>${t('volume')} <output id="volume-value"></output></span>` +
        `<input id="volume" type="range" min="0" max="100" value="${state.volume}"></label>` +
      `<label class="field"><span>${t('pitch')} <output id="pitch-value"></output></span>` +
        `<input id="pitch" type="range" min="-7" max="7" step="1" value="${state.pitch}"></label>` +
    `</div>` +
    `<div class="actions"><label><input id="echo" type="checkbox"${state.echo ? ' checked' : ''}> ${t('echo')}</label></div>`,
  ) + `<p class="note">${t('note')}</p>`;

  const applyAudio = () => {
    if (!audioCtx) return;
    hornOut.gain.value = volumeGain(state.volume);
    hornEcho.gain.value = echoGain(state.echo);
  };
  const settings = () => {
    state.volume = num('volume');
    state.pitch = num('pitch');
    state.echo = document.querySelector('#echo').checked ? 1 : 0;
    const { sign, semitones } = pitchParts(state.pitch);
    document.querySelector('#volume-value').textContent = t('volumeValue', { n: nf.format(state.volume) });
    document.querySelector('#pitch-value').textContent = sign + t(`semitones.${plural.select(semitones)}`, { n: nf.format(semitones) });
    applyAudio();
    save(state);
  };

  // Stisk myší, prstem i klávesou: klíčem je pointerId nebo 'key', aby šlo troubit víc najednou
  const playing = new Map();
  const press = (button, key) => {
    if (playing.has(key)) return;
    hornAudio();
    audioCtx.resume();
    applyAudio();
    playing.set(key, { button, voice: playHorn(horn(button.dataset.horn), state.pitch) });
    button.classList.add('active');
  };
  const release = key => {
    const p = playing.get(key);
    if (!p) return;
    playing.delete(key);
    p.voice?.stop();
    p.button.classList.remove('active');
  };

  root.addEventListener('pointerdown', event => {
    const button = event.target.closest('[data-horn]');
    if (!button || event.button) return;
    button.setPointerCapture(event.pointerId);
    press(button, event.pointerId);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    root.addEventListener(type, event => release(event.pointerId));
  }
  root.addEventListener('keydown', event => {
    const button = event.target.closest('[data-horn]');
    if (!button || (event.key !== ' ' && event.key !== 'Enter')) return;
    event.preventDefault();
    if (!event.repeat) press(button, 'key');
  });
  root.addEventListener('keyup', event => {
    if (event.key === ' ' || event.key === 'Enter') release('key');
  });
  root.addEventListener('contextmenu', event => {
    if (event.target.closest('[data-horn]')) event.preventDefault();
  });
  addEventListener('blur', () => [...playing.keys()].forEach(release));
  root.addEventListener('input', settings);
  root.addEventListener('change', settings);
  settings();
  memoryNote('nastroje:klakson');
}
