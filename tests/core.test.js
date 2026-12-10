// Testy oddělené logiky nástrojů (npm test, běží i v CI):
// 1. každý nástroj v public/tools/core/<slug>/ projde svými testovacími příklady (vectors.json) —
//    tytéž příklady čte i nativní implementace (native/apple, swift test),
// 2. manifest má platné výchozí hodnoty a deep link jde tam i zpět.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { coerce, defaults, fromParams, toParams } from '../public/tools/core/manifest.js';

const CORE = new URL('../public/tools/core/', import.meta.url);
const slugs = readdirSync(CORE, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name);
const readJson = path => JSON.parse(readFileSync(new URL(path, CORE), 'utf8'));

// shoda výsledků: čísla s tolerancí, ostatní přesně (i vnořené objekty)
function close(actual, expected, tolerance, where) {
  if (typeof expected === 'number') {
    assert.equal(typeof actual, 'number', `${where}: čekal jsem číslo, je ${JSON.stringify(actual)}`);
    assert.ok(Math.abs(actual - expected) <= tolerance, `${where}: ${actual} ≠ ${expected}`);
  } else if (expected && typeof expected === 'object') {
    assert.ok(actual && typeof actual === 'object', `${where}: čekal jsem objekt, je ${JSON.stringify(actual)}`);
    assert.deepEqual(Object.keys(actual).sort(), Object.keys(expected).sort(), `${where}: jiné klíče`);
    for (const key of Object.keys(expected)) close(actual[key], expected[key], tolerance, `${where}.${key}`);
  } else {
    assert.equal(actual, expected, where);
  }
}

for (const slug of slugs) {
  test(`${slug}: soubory nástroje`, () => {
    for (const file of ['logic.js', 'manifest.json', 'vectors.json']) {
      assert.ok(existsSync(new URL(`${slug}/${file}`, CORE)), `chybí ${slug}/${file}`);
    }
  });

  test(`${slug}: testovací příklady`, async () => {
    const logic = await import(new URL(`${slug}/logic.js`, CORE));
    const vectors = readJson(`${slug}/vectors.json`);
    assert.equal(vectors.tool, slug);
    assert.ok(vectors.cases.length > 0, 'žádné příklady');
    for (const c of vectors.cases) {
      assert.equal(typeof logic[c.fn], 'function', `${c.name}: funkce ${c.fn} v logic.js chybí`);
      close(logic[c.fn](...structuredClone(c.args)), c.expect, vectors.tolerance, `${slug} „${c.name}“`);
    }
  });

  test(`${slug}: manifest`, async () => {
    const manifest = readJson(`${slug}/manifest.json`);
    const logic = await import(new URL(`${slug}/logic.js`, CORE));
    assert.equal(manifest.slug, slug);
    const values = defaults(manifest);
    for (const key of manifest.inputs.required || []) assert.notEqual(values[key], undefined, `vstup ${key} nemá výchozí hodnotu`);
    assert.deepEqual(coerce(manifest, values), values, 'výchozí hodnoty neprojdou vlastním schématem');
    for (const action of manifest.actions) assert.equal(typeof logic[action.function], 'function', `akce ${action.id}: chybí funkce ${action.function}`);
    // deep link: výchozí stav = prázdná adresa, změněný stav se vrátí beze ztráty
    assert.equal(toParams(manifest, values).toString(), '');
  });
}

test('deep link DPH tam a zpět', () => {
  const manifest = readJson('dph/manifest.json');
  const params = toParams(manifest, { amount: 2500.5, rate: 12, mode: 'remove' });
  assert.equal(params.toString(), 'castka=2500.5&sazba=12&rezim=remove');
  assert.deepEqual(fromParams(manifest, new URLSearchParams('castka=2500%2C5&sazba=12&rezim=remove')), { amount: 2500.5, rate: 12, mode: 'remove' });
});

test('neplatné vstupy z adresy a úložiště se zahodí', () => {
  const dph = readJson('dph/manifest.json');
  const casovac = readJson('casovac/manifest.json');
  const men = readJson('prevody-men/manifest.json');
  assert.deepEqual(fromParams(dph, new URLSearchParams('castka=abc&sazba=150&rezim=jinak&neznamy=1')), {});
  assert.deepEqual(coerce(casovac, { minutes: 1.5, seconds: 75 }), {});
  assert.deepEqual(coerce(casovac, { minutes: '10', seconds: 30 }), { minutes: 10, seconds: 30 });
  assert.deepEqual(fromParams(men, new URLSearchParams('z=usd&na=GBP')), { to: 'GBP' });
});

test('referenční data DPH', () => {
  const data = JSON.parse(readFileSync(new URL('../public/tools/data/cz-dph.json', import.meta.url), 'utf8'));
  const manifest = readJson('dph/manifest.json');
  assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(data.validFrom), 'validFrom');
  assert.ok(data.rates.some(rate => rate.value === manifest.inputs.properties.rate.default), 'výchozí sazba není v datech');
});

// Texty nástroje: každý jazyk má stejné klíče jako čeština a stejné zástupné hodnoty {n}.
for (const slug of slugs.filter(slug => existsSync(new URL(`${slug}/texts.json`, CORE)))) {
  test(`${slug}: překlady`, () => {
    const texts = readJson(`${slug}/texts.json`);
    const keys = Object.keys(texts.cs || {});
    assert.ok(keys.length > 0, 'chybí české texty');
    for (const lang of ['en', 'vi']) {
      assert.deepEqual(Object.keys(texts[lang] || {}).sort(), [...keys].sort(), `${lang}: jiné klíče než čeština`);
      for (const key of keys) {
        const vars = text => (text.match(/\{\w+\}/g) || []).sort();
        assert.deepEqual(vars(texts[lang][key]), vars(texts.cs[key]), `${lang}.${key}: jiné zástupné hodnoty`);
        assert.ok(texts[lang][key].trim(), `${lang}.${key}: prázdný text`);
      }
    }
  });
}

// Referenční data: verzovaná sada s datem platnosti a zdrojem (PRD kap. 7).
for (const file of readdirSync(new URL('../public/tools/data/', import.meta.url)).filter(name => name.endsWith('.json'))) {
  test(`referenční data ${file}`, () => {
    const data = JSON.parse(readFileSync(new URL(`../public/tools/data/${file}`, import.meta.url), 'utf8'));
    assert.equal(`${data.id}.json`, file, 'id neodpovídá názvu souboru');
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(data.validFrom), 'validFrom');
    assert.ok(data.version, 'chybí version');
    assert.ok(/^https:\/\//.test(data.source), 'chybí zdroj (source)');
  });
}

test('manifest: hodnoty ano/ne v adrese i v uloženém stavu', () => {
  const manifest = { inputs: { properties: { echo: { type: 'boolean', default: false, 'x-param': 'ozvena' } } } };
  assert.deepEqual(fromParams(manifest, new URLSearchParams('ozvena=1')), { echo: true });
  assert.deepEqual(fromParams(manifest, new URLSearchParams('ozvena=ano')), {});
  assert.deepEqual(coerce(manifest, { echo: false }), { echo: false });
  assert.equal(toParams(manifest, { echo: true }).toString(), 'ozvena=1');
  assert.equal(toParams(manifest, { echo: false }).toString(), '');
});
