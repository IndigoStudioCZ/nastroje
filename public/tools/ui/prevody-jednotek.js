// Převody jednotek: rozhraní nástroje. Výpočet a seznam jednotek jsou v core/prevody-jednotek/logic.js,
// texty (i názvy veličin a značky jednotek) v core/prevody-jednotek/texts.json (cs, en, vi).
import { root, nf, num, out, field, select, panel, result, updateOnInput, toolState, memoryNote, texts } from '../kit.js';
import { KINDS, unitsOf, convert } from '../core/prevody-jednotek/logic.js';

export default async function unitConverter() {
  const [{ state, save }, t] = await Promise.all([toolState('prevody-jednotek'), texts('prevody-jednotek')]);
  const unitSelect = (id, label) => `<label class="field"><span>${label}</span><select id="${id}"></select></label>`;

  root.innerHTML = panel(
    `<div class="grid">${select('kind', t('kind'), KINDS.map(kind => [kind, t(`kind.${kind}`)]))}${field('amount', t('value'), state.value)}</div>` +
    `<div class="grid" style="margin-top:1rem">${unitSelect('from', t('from'))}${unitSelect('to', t('to'))}</div>${result()}`,
  );
  const kind = document.querySelector('#kind');
  const from = document.querySelector('#from');
  const to = document.querySelector('#to');

  // Jednotky vybrané veličiny; uložená jednotka platí, jen když k veličině patří,
  // jinak jako dřív první jednotka vlevo a druhá vpravo.
  const fillUnits = (fromUnit, toUnit) => {
    const units = unitsOf(kind.value);
    const options = units.map(unit => `<option value="${unit}">${t(`unit.${unit}`)}</option>`).join('');
    from.innerHTML = options;
    to.innerHTML = options;
    from.value = units.includes(fromUnit) ? fromUnit : units[0];
    to.value = units.includes(toUnit) ? toUnit : units[1];
  };

  const update = () => {
    state.kind = kind.value;
    state.value = num('amount');
    state.from = from.value;
    state.to = to.value;
    const value = convert(state);
    if (value === null) return;
    out(`${nf.format(value)} ${t(`unit.${state.to}`)}`);
    save(state);
  };

  kind.value = state.kind;
  fillUnits(state.from, state.to);
  // změna veličiny nabídne nové jednotky dřív, než update přečte výběr
  kind.addEventListener('change', () => fillUnits());
  updateOnInput(update);
  memoryNote('nastroje:prevody-jednotek');
}
