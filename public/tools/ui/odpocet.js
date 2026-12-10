// Odpočet: rozhraní nástroje. Výpočet je v core/odpocet/logic.js, texty v core/odpocet/texts.json
// (cs, en, vi). Běžící odpočet je jen cílové datum a čas: uloží se, takže vydrží obnovení stránky.
// Datum rovné zítřku se ukládá jako „tomorrow“, takže se příště doplní nový zítřek.
import { root, val, out, field, panel, toolState, texts, memoryNote } from '../kit.js';
import { clock, countdown, targetInstant } from '../core/odpocet/logic.js';

// Den v místním čase zařízení posunutý o počet dní, jako YYYY-MM-DD.
function localDate(offsetDays) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
const resolve = value => (value === 'tomorrow' ? localDate(1) : value);
const relative = value => (value === localDate(1) ? 'tomorrow' : value);

export default async function countdownTool() {
  const [{ state, save }, t] = await Promise.all([toolState('odpocet'), texts('odpocet')]);
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // role="timer": čtečka obrazovky nehlásí každou sekundu
  root.innerHTML = panel(
    '<div class="grid">' +
    field('target', t('date'), resolve(state.date), 'date') +
    field('time', t('time'), state.time, 'time') +
    '</div><div id="result" class="result" role="timer"></div>',
  );

  const update = () => {
    const targetAt = targetInstant(val('target'), val('time'), timeZone);
    const left = targetAt === null ? null : countdown(targetAt, Date.now());
    if (!left) return out(t('pick'));
    out(t('display', { days: left.days, time: clock(left.totalSeconds) }));
  };
  const onInput = () => {
    save({ date: relative(val('target')), time: val('time') });
    update();
  };
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  update();
  setInterval(update, 1000);
  memoryNote('nastroje:odpocet');
}
