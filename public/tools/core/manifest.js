// Manifest nástroje (manifest.json vedle logic.js): typované vstupy a výstupy v JSON Schema,
// akce, uložený stav a offline dostupnost. Odsud se berou výchozí hodnoty, kontrola vstupů
// a parametry deep linku (x-param). Čisté funkce bez DOM, testy v tests/core.test.js.

const properties = manifest => manifest.inputs?.properties || {};

// Výchozí hodnoty vstupů podle schématu
export function defaults(manifest) {
  return Object.fromEntries(Object.entries(properties(manifest)).map(([key, schema]) => [key, schema.default]));
}

// Jedna hodnota podle schématu, nebo undefined, když neprojde (text z adresy, starý uložený stav)
export function coerceValue(schema, raw) {
  if (raw === undefined || raw === null || raw === '') return undefined;
  let value = raw;
  if (schema.type === 'number' || schema.type === 'integer') {
    value = typeof raw === 'number' ? raw : Number(String(raw).replace(',', '.'));
    if (!Number.isFinite(value)) return undefined;
    if (schema.type === 'integer' && !Number.isInteger(value)) return undefined;
    if (schema.minimum !== undefined && value < schema.minimum) return undefined;
    if (schema.maximum !== undefined && value > schema.maximum) return undefined;
  } else if (schema.type === 'boolean') {
    // v adrese 1/0 (i true/false), v uloženém stavu true/false
    if (raw === true || raw === false) value = raw;
    else if (['1', 'true'].includes(String(raw))) value = true;
    else if (['0', 'false'].includes(String(raw))) value = false;
    else return undefined;
  } else if (schema.type === 'string') {
    value = String(raw);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) return undefined;
  } else {
    return undefined;
  }
  if (schema.enum && !schema.enum.includes(value)) return undefined;
  return value;
}

// Jen známé vstupy s platnou hodnotou; ostatní se zahodí
export function coerce(manifest, values = {}) {
  const out = {};
  for (const [key, schema] of Object.entries(properties(manifest))) {
    const value = coerceValue(schema, values?.[key]);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

// Vstupy z deep linku (?castka=1000&sazba=21), klíčem je x-param, jinak název vstupu
export function fromParams(manifest, params) {
  const raw = {};
  for (const [key, schema] of Object.entries(properties(manifest))) {
    const name = schema['x-param'] || key;
    if (params.has(name)) raw[key] = params.get(name);
  }
  return coerce(manifest, raw);
}

// Deep link ze stavu: jen hodnoty, které se liší od výchozích, v pořadí schématu
export function toParams(manifest, values) {
  const params = new URLSearchParams();
  for (const [key, schema] of Object.entries(properties(manifest))) {
    const value = coerceValue(schema, values?.[key]);
    if (value === undefined || value === schema.default) continue;
    params.set(schema['x-param'] || key, schema.type === 'boolean' ? (value ? '1' : '0') : String(value));
  }
  return params;
}
