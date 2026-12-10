// Barvy a rozměry nástrojů ze style.css (proměnné v :root a v pravidlech body[data-tool=…]).
// Zdroj pravdy je style.css; public/tools/design/tokens.json z něj vzniká (node scripts/tokens.mjs)
// a npm run check hlídá, že se neliší. Tokeny čtou nativní aplikace (SwiftUI, Compose).
import { readFileSync, writeFileSync } from "node:fs";
import { TOOLS } from "../src/tools-data.js";

const NAMES = { "--ink": "ink", "--muted": "muted", "--paper": "paper", "--surface": "surface", "--line": "line", "--accent": "accent", "--on-accent": "onAccent", "--wash": "wash", "--brand": "brand", "--radius": "radius", "--display": "fontDisplay" };

export function tokensFromCss(css) {
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body }));
  const declarations = body => Object.fromEntries([...body.matchAll(/(--[\w-]+|color-scheme)\s*:\s*([^;]+)/g)].map(([, name, value]) => [name, value.trim()]));
  const root = declarations(rules.find(rule => rule.selector === ":root").body);
  const tools = {};
  for (const [slug] of TOOLS) {
    const values = { ...root };
    for (const rule of rules) {
      const selectors = rule.selector.split(",").map(part => part.trim());
      if (selectors.every(part => /^body\[data-tool=[\w-]+\]$/.test(part)) && selectors.includes(`body[data-tool=${slug}]`)) Object.assign(values, declarations(rule.body));
    }
    tools[slug] = { scheme: values["color-scheme"] || "light", ...Object.fromEntries(Object.entries(NAMES).map(([css, name]) => [name, values[css]])) };
  }
  return { note: "Generuje scripts/tokens.mjs ze style.css, ručně neupravovat.", fontBody: "DM Sans", tools };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const tokens = tokensFromCss(readFileSync(new URL("../public/tools/style.css", import.meta.url), "utf8"));
  writeFileSync(new URL("../public/tools/design/tokens.json", import.meta.url), `${JSON.stringify(tokens, null, 2)}\n`);
  console.log(`tokens.json: ${Object.keys(tokens.tools).length} nástrojů`);
}
