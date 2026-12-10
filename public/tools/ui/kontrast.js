// Kontrast: rozhraní nástroje. Poměr a úrovně WCAG jsou v core/kontrast/logic.js,
// texty v core/kontrast/texts.json (cs, en, vi). Výsledek je slovy (Splňuje / Nesplňuje),
// nespoléhá jen na barvu. Barvy se pamatují v zařízení a nesou v odkazu (?text=…&pozadi=…).
import { root, val, out, row, field, panel, result, updateOnInput, toolState, memoryNote, texts, locale } from '../kit.js';
import { check } from '../core/kontrast/logic.js';

const RULE = 'https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html';
// poměr vždy na dvě desetinná místa (21,00 : 1), proto vlastní formát místo nf z kitu
const ratioFormat = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default async function contrast() {
  const [{ state, save }, t] = await Promise.all([toolState('kontrast'), texts('kontrast')]);

  root.innerHTML = panel(
    `<div class="grid">${field('foreground', t('foreground'), `#${state.foreground.toLowerCase()}`, 'color')}${field('background', t('background'), `#${state.background.toLowerCase()}`, 'color')}</div>` +
    `<div id="swatch" class="swatch" style="margin-top:1.2rem">${t('sample')}</div>${result()}`,
  ) + `<p class="note">${t('note')} <a href="${RULE}">${t('source')}</a>.</p>`;
  const swatch = document.querySelector('#swatch');

  updateOnInput(() => {
    const foreground = val('foreground');
    const background = val('background');
    const outcome = check({ foreground, background });
    if (!outcome) return;
    swatch.style.color = foreground;
    swatch.style.backgroundColor = background;
    const verdict = passed => t(passed ? 'pass' : 'fail');
    out(
      t('ratio', { ratio: ratioFormat.format(outcome.ratio) }),
      row(t('normalAA'), verdict(outcome.normalAA)) + row(t('largeAA'), verdict(outcome.largeAA)) + row(t('normalAAA'), verdict(outcome.normalAAA)),
    );
    state.foreground = foreground.slice(1).toLowerCase();
    state.background = background.slice(1).toLowerCase();
    save(state);
  });
  memoryNote('nastroje:kontrast');
}
