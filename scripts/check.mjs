// Kontrola před nasazením (npm run check, běží i v CI):
// 1. seznam domén ve wrangler.toml, katalog a obrázky OG odpovídají src/tools-data.js,
// 2. naše skripty jdou přeložit,
// 3. Worker spuštěný lokálně odpoví na každé ze subdomén vlastní stránkou.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { unstable_startWorker } from "wrangler";
import { APP_SHORTCUTS, TOOL_FILES, TOOLS, TOOL_CATALOG } from "../src/tools-data.js";
import { tokensFromCss } from "./tokens.mjs";
import { buildRegistry } from "./registry.mjs";

const DIRECTORY = "ceska-republika";
const DOMAIN = "indigostudio.cz";
const failures = [];
const fail = message => failures.push(message);

// ----- 1. Data a konfigurace -----
const slugs = [...TOOLS.map(([slug]) => slug), DIRECTORY];
const routes = [...readFileSync(new URL("../wrangler.toml", import.meta.url), "utf8").matchAll(/pattern = "([^"]+)"/g)].map(match => match[1]);
const hosts = slugs.map(slug => `${slug}.${DOMAIN}`);
for (const host of hosts) if (!routes.includes(host)) fail(`wrangler.toml: chybí doména ${host}`);
for (const route of routes) if (!hosts.includes(route)) fail(`wrangler.toml: doména ${route} nemá nástroj v src/tools-data.js`);

const catalog = TOOL_CATALOG.flatMap(([, group]) => group);
for (const slug of catalog) if (!slugs.includes(slug)) fail(`TOOL_CATALOG: neznámý nástroj ${slug}`);
for (const slug of slugs) {
  if (slug === "nastroje") continue;
  const count = catalog.filter(item => item === slug).length;
  if (count !== 1) fail(`TOOL_CATALOG: ${slug} je v přehledu ${count}×, má být jednou`);
}
for (const slug of slugs) {
  if (!existsSync(new URL(`../public/tools/og/${slug}.png`, import.meta.url))) fail(`chybí obrázek OG public/tools/og/${slug}.png (npm run og)`);
}

// ----- 2. Syntaxe našich skriptů (knihovny třetích stran se nekontrolují) -----
const ours = [
  ...readdirSync(new URL("../src/", import.meta.url)).filter(name => name.endsWith(".js")).map(name => `src/${name}`),
  "public/tools/app.js", "public/tools/kit.js", "public/ceska-republika/app.js", "public/tools/core/manifest.js",
  ...readdirSync(new URL("../public/tools/ui/", import.meta.url)).filter(name => name.endsWith(".js")).map(name => `public/tools/ui/${name}`),
  ...readdirSync(new URL("../public/tools/core/", import.meta.url), { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => `public/tools/core/${entry.name}/logic.js`),
  ...readdirSync(new URL("../scripts/", import.meta.url)).filter(name => name.endsWith(".mjs")).map(name => `scripts/${name}`),
];
for (const file of ours) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) fail(`${file}: ${result.stderr.trim().split("\n").slice(0, 4).join(" ")}`);
}

// ----- 2a. Design: tokens.json odpovídá style.css a barvy mají dost kontrastu (WCAG 1.4.3, 1.4.11) -----
const tokens = JSON.parse(readFileSync(new URL("../public/tools/design/tokens.json", import.meta.url), "utf8"));
if (JSON.stringify(tokens) !== JSON.stringify(tokensFromCss(readFileSync(new URL("../public/tools/style.css", import.meta.url), "utf8")))) fail("public/tools/design/tokens.json neodpovídá style.css (node scripts/tokens.mjs)");
const hex = value => { const h = value.replace("#", ""); const full = h.length === 3 ? [...h].map(c => c + c).join("") : h; return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16)); };
const lum = value => hex(value).map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
for (const [slug, t] of Object.entries(tokens.tools)) {
  for (const [fg, bg, min] of [["ink", "paper", 4.5], ["ink", "surface", 4.5], ["muted", "surface", 4.5], ["muted", "paper", 4.5], ["onAccent", "accent", 4.5], ["accent", "surface", 3]]) {
    const value = ratio(t[fg], t[bg]);
    if (value < min) fail(`design ${slug}: ${fg} na ${bg} má kontrast ${value.toFixed(2)} : 1, potřeba ${min} : 1`);
  }
}

// ----- 2a'. Registr nástrojů a akcí: odpovídá zdrojům a každá akce je exportovaná funkce logiky -----
const registry = JSON.parse(readFileSync(new URL("../public/tools/registry.json", import.meta.url), "utf8"));
if (JSON.stringify(registry) !== JSON.stringify(buildRegistry())) fail("public/tools/registry.json neodpovídá manifestům a src/tools-data.js (node scripts/registry.mjs)");
for (const action of registry.actions) {
  const module = await import(new URL(`../public${action.module}`, import.meta.url));
  if (typeof module[action.function] !== "function") fail(`akce ${action.id}: ${action.module} neexportuje funkci ${action.function}`);
}

// ----- 2b. Každý nástroj má rozhraní a service worker zná všechny jeho soubory -----
// Projde importy ui/<slug>.js (i dynamické), cesty /tools/… v kódu a manifest z toolState('<id>').
const SHARED_FILES = new Set(["/tools/app.js", "/tools/kit.js", "/tools/core/manifest.js", "/tools/qr.js"]);
function needs(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  const code = readFileSync(new URL(`../public${file}`, import.meta.url), "utf8");
  for (const [, spec] of code.matchAll(/(?:from\s*|import\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g)) needs(new URL(spec, `https://x${file}`).pathname, seen);
  for (const [, path] of code.matchAll(/['"`](\/tools\/(?:data|core)\/[^'"`$]+)['"`]/g)) seen.add(path);
  for (const [, id] of code.matchAll(/toolState\(\s*['"]([a-z0-9-]+)['"]/g)) seen.add(`/tools/core/${id}/manifest.json`);
  for (const [, id] of code.matchAll(/texts\(\s*['"]([a-z0-9-]+)['"]/g)) seen.add(`/tools/core/${id}/texts.json`);
  return seen;
}
for (const [slug] of TOOLS) {
  const ui = `/tools/ui/${slug}.js`;
  if (!existsSync(new URL(`../public${ui}`, import.meta.url))) { fail(`chybí rozhraní nástroje public${ui}`); continue; }
  const listed = new Set([ui, ...(TOOL_FILES[slug] || [])]);
  for (const file of needs(ui)) if (!SHARED_FILES.has(file) && !listed.has(file)) fail(`${slug}: ${file} chybí v TOOL_FILES (src/tools-data.js), offline by nástroj nefungoval`);
}

// ----- 3. Lokální Worker na každé subdoméně -----
// wrangler dev posílá všechny požadavky na jednu adresu (dev.origin), proto se
// Worker spouští pro každou doménu zvlášť — trvá to zlomek sekundy.
async function withHost(hostname, run) {
  const worker = await unstable_startWorker({
    config: new URL("../wrangler.toml", import.meta.url).pathname,
    dev: { server: { port: 0 }, inspector: false, logLevel: "warn", persist: false, origin: { hostname, secure: true } },
  });
  try {
    await worker.ready;
    await run((path, init = {}) => worker.fetch(`http://localhost${path}`, { redirect: "manual", ...init }));
  } finally {
    await worker.dispose();
  }
}

const titles = new Map([...TOOLS.map(([slug, title]) => [slug, `${title} — Indigo Studio`]), [DIRECTORY, "Česká republika — rozcestník online služeb | Indigo Studio"]]);
for (const slug of slugs) {
  const host = `${slug}.${DOMAIN}`;
  await withHost(host, async get => {
    const res = await get("/");
    const html = await res.text();
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
    if (res.status !== 200) return fail(`${host}/: stav ${res.status}`);
    if (title !== titles.get(slug)) fail(`${host}/: titulek „${title}", čekal jsem „${titles.get(slug)}"`);
    if (!html.includes(`content="https://${host}/tools/og/${slug}.png"`)) fail(`${host}/: og:image nemíří na vlastní doménu`);
    if (html.includes("__")) fail(`${host}/: v HTML zůstal nevyplněný zástupný text __…__`);
    if (slug === "nastroje") {
      const cards = html.match(/class="catalog-card"/g)?.length ?? 0;
      if (cards !== catalog.length) fail(`${host}/: přehled má ${cards} karet, katalog ${catalog.length}`);
    }
    if (slug === DIRECTORY) return;
    // aplikace (PWA): manifest a service worker, který ukládá jen existující soubory
    if (!html.includes('<link rel="manifest" href="/manifest.webmanifest">')) fail(`${host}/: chybí odkaz na manifest aplikace`);
    const manifest = await (await get("/manifest.webmanifest")).json();
    if (manifest.start_url !== "/" || manifest.icons?.length !== 3) fail(`${host}/manifest.webmanifest: neúplný manifest`);
    const sw = await get("/sw.js");
    const code = await sw.text();
    if (sw.status !== 200 || !code.includes(`/tools/ui/${slug}.js`)) fail(`${host}/sw.js: stav ${sw.status} nebo chybí rozhraní nástroje`);
    for (const file of JSON.parse(code.match(/const ASSETS = (\[.*\]);/)[1])) {
      const asset = await get(file);
      if (asset.status !== 200) fail(`${host}${file}: service worker ukládá soubor, který neexistuje (stav ${asset.status})`);
      await asset.arrayBuffer();
    }
  });
}

// Statika, robots, sitemap, vkládání do přehledu a neznámá adresa — stačí na jedné doméně.
await withHost(`kalkulacka.${DOMAIN}`, async get => {
  const expect = async (path, status, check = () => true, label = "") => {
    const res = await get(path);
    if (res.status !== status || !check(res)) fail(`kalkulacka.${DOMAIN}${path}: stav ${res.status}${label}`);
    await res.arrayBuffer();
  };
  await expect("/tools/app.js", 200);
  await expect("/tools/style.css", 200);
  await expect("/tools/og/kalkulacka.png", 200, res => res.headers.get("content-type") === "image/png", " nebo špatný typ");
  await expect("/tools/fonts/dm-sans-latin.woff2", 200);
  await expect("/ceska-republika/app.js", 404);
  await expect("/wrangler.toml", 404);
  await expect("/robots.txt", 200);
  await expect("/sitemap.xml", 200);
  await expect("/?embed=1", 200, res => res.headers.get("content-security-policy") === "frame-ancestors https://nastroje.indigostudio.cz" && !res.headers.get("x-frame-options"), " nebo chybí CSP pro náhled");
  await expect("/", 200, res => res.headers.get("x-frame-options") === "DENY", " nebo chybí X-Frame-Options");
  await expect("/tools/core/dph/logic.js", 200);
  await expect("/tools/data/cz-dph.json", 200);
  await expect("/tools/kit.js", 200);
  await expect("/tools/ui/kalkulacka.js", 200);
  await expect("/api/mereni", 405);
});

// Varianta A: všechny nástroje i pod přehledem, s kanonickou adresou na subdoméně.
await withHost(`nastroje.${DOMAIN}`, async get => {
  for (const [slug] of TOOLS.filter(([slug]) => slug !== "nastroje")) {
    const res = await get(`/${slug}`);
    const html = await res.text();
    if (res.status !== 200 || !html.includes(`<link rel="canonical" href="https://${slug}.${DOMAIN}/">`) || !html.includes(`data-tool="${slug}"`)) fail(`nastroje.${DOMAIN}/${slug}: stav ${res.status} nebo špatná kanonická adresa`);
  }
  const unknown = await get("/neexistuje");
  if (unknown.status !== 404) fail(`nastroje.${DOMAIN}/neexistuje: stav ${unknown.status}`);
  await unknown.arrayBuffer();
  const manifest = await (await get("/manifest.webmanifest")).json();
  if (manifest.shortcuts?.length !== APP_SHORTCUTS.length) fail(`nastroje.${DOMAIN}/manifest.webmanifest: zkratky neodpovídají APP_SHORTCUTS`);
});
// Jazykové verze: /en/ a /vi/, přesměrování při vstupu zvenku jako na webu studia.
await withHost(`dph.${DOMAIN}`, async get => {
  for (const [path, lang] of [["/", "cs"], ["/en/", "en"], ["/vi/", "vi"]]) {
    const res = await get(path);
    const html = await res.text();
    if (res.status !== 200 || !html.includes(`<html lang="${lang}">`)) fail(`dph.${DOMAIN}${path}: stav ${res.status} nebo chybí lang="${lang}"`);
    if (!html.includes(`<link rel="canonical" href="https://dph.${DOMAIN}${path}">`)) fail(`dph.${DOMAIN}${path}: špatná kanonická adresa`);
    if (!html.includes('hreflang="x-default"') || !html.includes(`hreflang="vi" href="https://dph.${DOMAIN}/vi/"`)) fail(`dph.${DOMAIN}${path}: chybí odkazy hreflang`);
    if (!html.includes(`href="${path}manifest.webmanifest"`)) fail(`dph.${DOMAIN}${path}: manifest aplikace v jiném jazyce`);
  }
  const english = await (await get("/en/manifest.webmanifest")).json();
  if (english.start_url !== "/en/" || english.lang !== "en") fail(`dph.${DOMAIN}/en/manifest.webmanifest: start_url ${english.start_url}, lang ${english.lang}`);
  const expectRedirect = async (path, headers, location) => {
    const res = await get(path, { headers });
    const target = res.status === 302 || res.status === 301 ? new URL(res.headers.get("location")).pathname : null;
    if (target !== location) fail(`dph.${DOMAIN}${path} s ${JSON.stringify(headers)}: přesměrování na ${target}, čekal jsem ${location}`);
    await res.arrayBuffer();
  };
  await expectRedirect("/en", {}, "/en/");
  await expectRedirect("/", { "Accept-Language": "en-GB,en;q=0.9" }, "/en/");
  await expectRedirect("/", { "Accept-Language": "vi-VN,vi;q=0.9" }, "/vi/");
  await expectRedirect("/", { "Accept-Language": "de-DE" }, "/en/");
  await expectRedirect("/", { "Accept-Language": "sk-SK" }, null);
  await expectRedirect("/", { "Accept-Language": "en", Cookie: "lang=cs" }, null);
  await expectRedirect("/", { "Accept-Language": "en", Referer: "https://nastroje.indigostudio.cz/" }, null);
  await expectRedirect("/", { "Accept-Language": "en", "User-Agent": "Googlebot/2.1" }, null);
  await expectRedirect("/en/", { "Accept-Language": "cs" }, null);
  const sitemap = await (await get("/sitemap.xml")).text();
  if ((sitemap.match(/<loc>/g) || []).length !== 3 || !sitemap.includes('hreflang="vi"')) fail(`dph.${DOMAIN}/sitemap.xml: chybí jazykové verze`);
  const asset = await get("/en/tools/app.js");
  if (asset.status !== 404) fail(`dph.${DOMAIN}/en/tools/app.js: statika nemá jazykovou verzi (stav ${asset.status})`);
  await asset.arrayBuffer();
});
await withHost(`nastroje.${DOMAIN}`, async get => {
  const res = await get("/vi/dph");
  const html = await res.text();
  if (res.status !== 200 || !html.includes('<html lang="vi">') || !html.includes(`<link rel="canonical" href="https://dph.${DOMAIN}/vi/">`)) fail(`nastroje.${DOMAIN}/vi/dph: stav ${res.status} nebo špatný jazyk či kanonická adresa`);
  const catalog = await (await get("/en/")).text();
  if (!catalog.includes('src="/en/dph?embed=1"') || !catalog.includes(">Calculations</h2>")) fail(`nastroje.${DOMAIN}/en/: přehled není anglicky`);
});
await withHost("example.com", async get => {
  const res = await get("/");
  if (res.status !== 302 || res.headers.get("location") !== "https://nastroje.indigostudio.cz/") fail(`neznámá adresa: stav ${res.status} → ${res.headers.get("location")}`);
});

if (failures.length) {
  console.error(`Kontrola selhala (${failures.length}):\n${failures.map(message => `  • ${message}`).join("\n")}`);
  process.exit(1);
}
console.log(`V pořádku: ${hosts.length} domén, ${catalog.length} karet v přehledu, ${ours.length} skriptů.`);
