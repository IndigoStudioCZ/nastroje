// Časová pásma: rozhraní nástroje. Převod času (i kolem přechodů letního času) je
// v core/casova-pasma/logic.js, texty a názvy měst v core/casova-pasma/texts.json (cs, en, vi).
// Zobrazení času a data formátuje Intl podle jazyka stránky.
import { root, val, field, select, panel, updateOnInput, today, toolState, memoryNote, texts, locale } from '../kit.js';
import { ZONES, convert } from '../core/casova-pasma/logic.js';

export default async function timeZones() {
  const [{ state, save }, t] = await Promise.all([toolState('casova-pasma'), texts('casova-pasma')]);
  // „today“ = dnešní den zařízení, takže uložené zadání zítra ukáže zase dnešek
  const date = state.date === 'today' ? today() : state.date;

  root.innerHTML = panel(
    `${select('zone', t('city'), ZONES.map(zone => [zone, t(`city.${zone}`)]))}<div id="time" class="result" role="timer"></div>` +
    `<div class="grid" style="margin-top:1rem">${field('date', t('date'), date, 'date')}${field('clock', t('clock'), state.time, 'time')}</div>` +
    '<div id="other" class="result" role="status"></div>',
  );
  document.querySelector('#zone').value = state.zone;

  // Živé hodiny ve vybraném městě, každou sekundu
  const tick = () => {
    const timeZone = val('zone'), now = new Date();
    const time = new Intl.DateTimeFormat(locale, { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(now);
    const day = new Intl.DateTimeFormat(locale, { timeZone, dateStyle: 'full' }).format(now);
    document.querySelector('#time').innerHTML = `<strong>${time}</strong><small>${day}</small>`;
  };

  // Čas v Praze ve vybraný den převedený do vybraného pásma
  const update = () => {
    state.zone = val('zone');
    state.date = val('date') === today() ? 'today' : val('date');
    state.time = val('clock');
    save(state);
    tick();
    const converted = convert({ date: val('date'), time: state.time, to: state.zone });
    if (!converted) return;
    const moment = new Intl.DateTimeFormat(locale, { timeZone: state.zone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(converted.instant));
    document.querySelector('#other').innerHTML = `<small>${t('atMoment')}</small><strong>${moment}</strong>`;
  };
  updateOnInput(update);
  setInterval(tick, 1000);
  memoryNote('nastroje:casova-pasma');
}
