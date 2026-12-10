// Kalendář: rozhraní nástroje. Mřížka měsíce je v core/kalendar/logic.js, texty
// v core/kalendar/texts.json (cs, en, vi). Názvy měsíců a dnů dodává Intl podle jazyka stránky.
import { root, panel, today, lang, locale, toolState, texts } from '../kit.js';
import { monthGrid, monthOf, shiftMonth, weekdayOrder } from '../core/kalendar/logic.js';

// Týden začíná v pondělí (česky i vietnamsky), v americké angličtině v neděli.
const WEEK_START = lang === 'en' ? 0 : 1;

// Poledne UTC daného dne: formátování s timeZone UTC pak nezávisí na pásmu zařízení.
const utcNoon = (year, month, day) => {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(12);
  return date;
};
const capitalize = text => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

export default async function calendar() {
  const [{ state, save }, t] = await Promise.all([toolState('kalendar'), texts('kalendar')]);
  // „current“ = aktuální měsíc; jiný měsíc přijde jen z odkazu (?mesic=2027-01), neukládá se
  let month = state.month === 'current' ? monthOf(today()) : state.month;

  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const weekdayShort = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' });
  const weekdayLong = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' });
  // 1. 1. 2023 byla neděle, takže 1. 1. 2023 + n = den v týdnu n (0 = neděle)
  const weekdays = weekdayOrder(WEEK_START).map(day => {
    const date = utcNoon(2023, 1, 1 + day);
    return `<span class="weekday" title="${weekdayLong.format(date)}">${capitalize(weekdayShort.format(date))}</span>`;
  });

  root.innerHTML = panel(
    '<div class="actions" style="justify-content:space-between;margin:0 0 1rem">' +
    `<button class="button secondary" id="prev" aria-label="${t('previous')}">←</button>` +
    '<h2 id="month" style="margin:0" aria-live="polite"></h2>' +
    `<button class="button secondary" id="next" aria-label="${t('next')}">→</button>` +
    '</div><div id="calendar" class="calendar"></div>',
  );

  const draw = () => {
    const grid = monthGrid({ month, today: today(), weekStart: WEEK_START });
    const [year, monthNumber] = month.split('-').map(Number);
    document.querySelector('#month').textContent = monthName.format(utcNoon(year, monthNumber, 1));
    const blanks = Array.from({ length: grid.offset }, () => '<span></span>');
    const days = Array.from({ length: grid.days }, (_, i) => {
      const day = i + 1;
      return day === grid.today ? `<span class="today" aria-current="date">${day}</span>` : `<span class="">${day}</span>`;
    });
    document.querySelector('#calendar').innerHTML = weekdays.join('') + blanks.join('') + days.join('');
  };

  const go = delta => {
    const next = shiftMonth(month, delta);
    if (!next) return;
    month = next;
    save({ month: month === monthOf(today()) ? 'current' : month });
    draw();
  };
  document.querySelector('#prev').onclick = () => go(-1);
  document.querySelector('#next').onclick = () => go(1);
  draw();
}
