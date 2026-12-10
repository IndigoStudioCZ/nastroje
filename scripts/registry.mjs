// Registr nástrojů a akcí (PRD 11: Tool Registry, Action Registry) pro nativní aplikace,
// zkratky systému a integrace: co který nástroj umí, v jakých jazycích, jaká má data, oprávnění
// a offline režim, a jaké čisté funkce (akce) nabízí. Skládá se z src/tools-data.js a manifestů
// v public/tools/core/<slug>/; public/tools/registry.json z něj vzniká (node scripts/registry.mjs)
// a npm run check hlídá, že se neliší. Worker ho servíruje na /tools/registry.json.
import { readFileSync, writeFileSync } from "node:fs";
import { TOOLS, TOOL_CATALOG, TOOL_FILES, LANGS, GROUP_I18N, toolText } from "../src/tools-data.js";

const read = path => JSON.parse(readFileSync(new URL(`../public${path}`, import.meta.url), "utf8"));
const byLang = fn => Object.fromEntries(LANGS.map(lang => [lang, fn(lang)]));

export function buildRegistry() {
  const groupOf = new Map(TOOL_CATALOG.flatMap(([group, slugs]) => slugs.map(slug => [slug, group])));
  const tools = [], actions = [];
  for (const [slug] of TOOLS) {
    if (slug === "nastroje") continue;
    const base = `/tools/core/${slug}`;
    const manifest = read(`${base}/manifest.json`);
    const group = groupOf.get(slug);
    tools.push({
      slug,
      url: `https://${slug}.indigostudio.cz/`,
      group: byLang(lang => (lang === "cs" ? group : GROUP_I18N[group]?.[lang] ?? group)),
      title: byLang(lang => toolText(slug, lang).title),
      description: byLang(lang => toolText(slug, lang).description),
      version: manifest.version,
      offline: manifest.offline,
      widget: manifest.widget,
      permissions: manifest.permissions || [],
      state: manifest.state || {},
      referenceData: manifest.referenceData || [],
      manifest: `${base}/manifest.json`,
      logic: `${base}/logic.js`,
      texts: `${base}/texts.json`,
      vectors: `${base}/vectors.json`,
      files: [`/tools/ui/${slug}.js`, ...(TOOL_FILES[slug] || [])],
    });
    for (const action of manifest.actions || []) {
      actions.push({ id: `${slug}.${action.id}`, tool: slug, function: action.function, module: `${base}/logic.js`, title: action.title, ...(action.note ? { note: action.note } : {}) });
    }
  }
  return { note: "Generuje scripts/registry.mjs, ručně neupravovat.", languages: LANGS, tools, actions };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const registry = buildRegistry();
  writeFileSync(new URL("../public/tools/registry.json", import.meta.url), `${JSON.stringify(registry, null, 2)}\n`);
  console.log(`registry.json: ${registry.tools.length} nástrojů, ${registry.actions.length} akcí`);
}
