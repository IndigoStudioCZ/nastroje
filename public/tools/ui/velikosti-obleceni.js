// Velikosti oblečení: rozhraní nástroje. Tabulka velikostí je v data/velikosti-obleceni.json,
// vyhledání v core/velikosti-obleceni/logic.js, texty v core/velikosti-obleceni/texts.json (cs, en, vi).
import { root, val, out, row, select, panel, result, updateOnInput, loadJson, toolState, memoryNote, texts } from '../kit.js';
import { sizesOf, lookup } from '../core/velikosti-obleceni/logic.js';

export default async function clothing() {
  const [{ state, save }, table, t] = await Promise.all([toolState('velikosti-obleceni'), loadJson('/tools/data/velikosti-obleceni.json'), texts('velikosti-obleceni')]);
  const categories = table.categories.map(item => item.id);
  if (!categories.includes(state.category)) state.category = categories[0];
  const sizeOptions = category => sizesOf({ table, category }).map(size => [size, size]);

  root.innerHTML = panel(
    `<div class="grid">${select('kind', t('category'), categories.map(id => [id, t(`category.${id}`)]))}${select('size', t('size'), sizeOptions(state.category))}</div>${result()}`,
  ) + `<p class="note">${t('note')}</p>`;
  document.querySelector('#kind').value = state.category;
  document.querySelector('#size').value = state.size;

  const update = () => {
    state.category = val('kind');
    // jiná kategorie bez vybrané velikosti: nabídnout její velikosti a vzít první
    if (!sizesOf({ table, category: state.category }).includes(val('size'))) {
      document.querySelector('#size').innerHTML = sizeOptions(state.category).map(([size]) => `<option value="${size}">${size}</option>`).join('');
    }
    state.size = val('size');
    const found = lookup({ table, ...state });
    if (!found) return;
    out(found.size, found.values.map(({ system, value }) => row(system, `${system} ${value}`)).join(''));
    save(state);
  };
  updateOnInput(update);
  memoryNote('nastroje:velikosti-obleceni');
}
