// Velikosti oblečení: orientační převod písmenné velikosti (XS–XL) na evropské, britské
// a americké číslování. Čisté funkce bez DOM; tabulka je referenční data
// (/tools/data/velikosti-obleceni.json), volající ji předá v `table`. Testy ve vectors.json.

const category = (table, id) => table?.categories?.find(item => item.id === id);

/** Velikosti kategorie v pořadí tabulky, prázdné pole pro neznámou kategorii. */
export function sizesOf({ table, category: id }) {
  return (category(table, id)?.sizes || []).map(item => item.size);
}

/**
 * Hodnoty velikosti ve všech soustavách kategorie, v pořadí `systems`.
 * @param {{ table: object, category: string, size: string }} input
 * @returns {{ size: string, values: { system: string, value: string }[] } | null} null pro neznámou kategorii nebo velikost
 */
export function lookup({ table, category: id, size }) {
  const found = category(table, id);
  const row = found?.sizes.find(item => item.size === size);
  if (!row) return null;
  return { size, values: found.systems.filter(system => system in row.values).map(system => ({ system, value: row.values[system] })) };
}
