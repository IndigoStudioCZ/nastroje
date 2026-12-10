// Automatické testy přístupnosti (npm run a11y, běží i v CI): každý nástroj a přehled ve všech
// jazycích, ve světlém i tmavém režimu, v Chromu bez okna. Bez závislostí: Chrome se ovládá
// přes DevTools Protocol (WebSocket je v Node 22 vestavěný), Worker běží lokálně přes Wrangler.
//
// Kontroluje to, co jde ověřit strojově (WCAG 2.2 AA): jazyk stránky, jeden nadpis H1, popisky
// polí, názvy tlačítek a odkazů, alternativní text obrázků, jedinečná id, velikost ovládacích prvků
// (2.5.8, aspoň 24 × 24 px), kontrast textu (1.4.3) a viditelné zaměření (2.4.7). Čtečku obrazovky,
// pořadí zaměření a srozumitelnost textů strojově neověří, ty zůstávají na ručním auditu.
//
// CHROME=/cesta/k/chrome npm run a11y   (výchozí: Chrome na macOS, google-chrome na Linuxu)
// A11Y_ONLY=dph,casovac npm run a11y     (jen vybrané nástroje)
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { unstable_startWorker } from "wrangler";
import { LANGS, TOOLS } from "../src/tools-data.js";

const CHROME = process.env.CHROME || ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
if (!CHROME) {
  console.error("Chrome nenalezen, nastavte proměnnou CHROME.");
  process.exit(1);
}
const only = process.env.A11Y_ONLY?.split(",").map(slug => slug.trim()).filter(Boolean);
const slugs = TOOLS.map(([slug]) => slug).filter(slug => !only || only.includes(slug));

// ----- Kontrola běžící ve stránce (vrací seznam problémů) -----
function audit(expectedLang) {
  const problems = [];
  const report = (rule, el, detail = "") => {
    const id = el?.id ? `#${el.id}` : "";
    const cls = el?.classList?.length ? `.${[...el.classList].slice(0, 2).join(".")}` : "";
    const text = (el?.textContent || el?.getAttribute?.("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 40);
    problems.push(`${rule}: <${el?.tagName?.toLowerCase() || "?"}${id}${cls}>${text ? ` „${text}“` : ""}${detail ? ` ${detail}` : ""}`);
  };
  const visible = el => {
    const style = getComputedStyle(el);
    if (style.visibility === "hidden" || style.display === "none") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && !el.closest("[hidden], [aria-hidden='true'], .visually-hidden, .skip-link");
  };
  const name = el => {
    const labelled = el.getAttribute("aria-labelledby");
    if (labelled) return labelled.split(/\s+/).map(id => document.getElementById(id)?.textContent || "").join(" ").trim();
    if (el.getAttribute("aria-label")?.trim()) return el.getAttribute("aria-label").trim();
    if (["INPUT", "SELECT", "TEXTAREA"].includes(el.tagName)) {
      const labels = [...(el.labels || [])].map(label => label.textContent.trim()).join(" ");
      if (labels) return labels;
      if (el.type === "submit" || el.type === "button") return el.value;
    }
    const text = (el.innerText || el.textContent || "").trim();
    if (text) return text;
    const img = el.querySelector("img[alt]");
    if (img?.alt.trim()) return img.alt.trim();
    return el.getAttribute("title")?.trim() || "";
  };

  if (document.documentElement.lang !== expectedLang) report("jazyk stránky", document.documentElement, `lang="${document.documentElement.lang}", čekal jsem "${expectedLang}"`);
  const h1 = [...document.querySelectorAll("h1")].filter(visible);
  if (h1.length !== 1) report("nadpis H1", document.body, `${h1.length}× místo jednou`);

  const controls = [...document.querySelectorAll("input:not([type=hidden]), select, textarea")].filter(visible);
  for (const el of controls) if (!name(el)) report("pole bez popisku", el);
  // i u skrytých částí (např. až po nahrání souboru): <label> kolem <output> a pole patří výstupu, ne poli
  for (const label of document.querySelectorAll("label")) if (label.control?.tagName === "OUTPUT") report("popisek patří výstupu, ne poli", label);
  for (const el of [...document.querySelectorAll("button, a[href], [role=button], [role=tab]")].filter(visible)) if (!name(el)) report("ovládací prvek bez názvu", el);
  for (const el of [...document.querySelectorAll("img")].filter(visible)) if (!el.hasAttribute("alt")) report("obrázek bez alt", el);

  const ids = new Map();
  for (const el of document.querySelectorAll("[id]")) ids.set(el.id, (ids.get(el.id) || 0) + 1);
  for (const [id, count] of ids) if (count > 1) report("duplicitní id", document.getElementById(id), `${count}×`);

  // 2.5.8: ovládací prvek aspoň 24 × 24 px. Výjimky: odkaz v souvislém textu a menší cíl,
  // kolem kterého je dost místa (kruh o průměru 24 px kolem středu nezasahuje do jiného cíle).
  const targets = [...document.querySelectorAll("button, input:not([type=hidden]), select, [role=button], [role=tab], a[href]")].filter(visible);
  const centers = targets.map(el => { const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const spaced = el => {
    const me = centers.find(c => c.el === el);
    return centers.every(other => other.el === el || Math.hypot(other.x - me.x, other.y - me.y) >= 24);
  };
  for (const el of targets) {
    if (el.closest('[data-a11y-exempt~="target-size"]')) continue; // popsaná výjimka (lišta přehledu)
    if (el.tagName === "A" && getComputedStyle(el).display === "inline") continue;
    if (el.type === "range" || el.type === "checkbox" || el.type === "radio") {
      // malé přepínače jsou v pořádku, když je klikací celý popisek
      if (el.closest("label") && el.closest("label").getBoundingClientRect().height >= 24) continue;
    }
    const rect = el.getBoundingClientRect();
    if ((rect.width < 24 || rect.height < 24) && !spaced(el)) report("malý ovládací prvek", el, `${Math.round(rect.width)} × ${Math.round(rect.height)} px`);
  }

  // 1.4.3: kontrast textu proti skutečnému pozadí (první neprůhledné pozadí předka)
  const rgba = value => {
    const match = value.match(/rgba?\(([^)]+)\)/);
    if (!match) return null;
    const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r: parts[0], g: parts[1], b: parts[2], a: parts.length > 3 ? parts[3] : 1 };
  };
  const blend = (top, bottom) => ({ r: top.r * top.a + bottom.r * (1 - top.a), g: top.g * top.a + bottom.g * (1 - top.a), b: top.b * top.a + bottom.b * (1 - top.a), a: 1 });
  const luminance = ({ r, g, b }) => [r, g, b].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const background = el => {
    const layers = [];
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== "none") return null;
      const color = rgba(style.backgroundColor);
      if (color && color.a > 0) {
        layers.push(color);
        if (color.a >= 1) break;
      }
    }
    return layers.reverse().reduce((acc, layer) => blend(layer, acc), { r: 255, g: 255, b: 255, a: 1 });
  };
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement;
    if (!walker.currentNode.textContent.trim() || !el || seen.has(el) || !visible(el)) continue;
    seen.add(el);
    if (el.closest("button:disabled, input:disabled, [aria-disabled='true'], .swatch, canvas, svg")) continue;
    const style = getComputedStyle(el);
    const bg = background(el);
    const fg = rgba(style.color);
    if (!bg || !fg) continue;
    const color = blend({ ...fg, a: fg.a * Number(style.opacity) }, bg);
    const [a, b] = [luminance(color), luminance(bg)];
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(style.fontSize), bold = Number(style.fontWeight) >= 700;
    const needed = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (ratio < needed - 0.005) report("nízký kontrast", el, `${ratio.toFixed(2)} : 1, potřeba ${needed} : 1`);
  }
  return problems;
}

// 2.4.7: po zaměření klávesnicí je vidět obrys nebo jiná změna vzhledu
function focusAudit() {
  const problems = [];
  const items = [...document.querySelectorAll("#tool button, #tool input:not([type=hidden]), #tool select, #tool textarea, #tool a[href]")]
    .filter(el => el.getBoundingClientRect().width > 0 && !el.disabled).slice(0, 40);
  for (const el of items) {
    const before = getComputedStyle(el);
    const snapshot = [before.outlineStyle, before.outlineWidth, before.boxShadow, before.borderColor].join("|");
    el.focus({ focusVisible: true });
    const after = getComputedStyle(el);
    const changed = [after.outlineStyle, after.outlineWidth, after.boxShadow, after.borderColor].join("|") !== snapshot;
    const outline = after.outlineStyle !== "none" && parseFloat(after.outlineWidth) > 0;
    if (!changed && !outline) problems.push(`zaměření není vidět: <${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}>`);
    el.blur();
  }
  return problems;
}

// ----- Chrome přes DevTools Protocol -----
async function startChrome() {
  const profile = mkdtempSync(join(tmpdir(), "a11y-chrome-"));
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--window-size=1280,900", "about:blank"], { stdio: "ignore", detached: true });
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  const [port] = readFileSync(portFile, "utf8").split("\n");
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = targets.find(target => target.type === "page");
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map(), listeners = new Set();
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      message.error ? reject(new Error(message.error.message)) : resolve(message.result);
    } else listeners.forEach(listener => listener(message));
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    pending.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const once = method => new Promise(resolve => {
    const listener = message => { if (message.method === method) { listeners.delete(listener); resolve(message.params); } };
    listeners.add(listener);
  });
  const close = async () => {
    socket.close();
    const exited = new Promise(resolve => chrome.once("exit", resolve));
    // celá skupina procesů: na Linuxu jinak pomocné procesy Chrome píšou do profilu i po skončení hlavního
    try { process.kill(-chrome.pid); } catch { chrome.kill(); }
    await exited;
    // dočasný profil je jen úklid, jeho smazání nesmí shodit výsledek kontroly
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }); } catch {}
  };
  const listen = (method, fn) => listeners.add(message => { if (message.method === method) fn(message.params); });
  return { send, once, listen, close };
}

const worker = await unstable_startWorker({
  config: new URL("../wrangler.toml", import.meta.url).pathname,
  dev: { server: { port: 0 }, inspector: false, logLevel: "none", persist: false, // vlastní úložiště v paměti: nesdílí zámek s běžícím wrangler dev
         origin: { hostname: "nastroje.indigostudio.cz", secure: true } },
});
await worker.ready;
const base = (await worker.url).origin;
const chrome = await startChrome();
await chrome.send("Page.enable");
await chrome.send("Runtime.enable");
await chrome.send("Emulation.setFocusEmulationEnabled", { enabled: true }); // stránka bez okna se chová jako zaměřená

const failures = [];
const errors = []; // nezachycené výjimky na právě otevřené stránce
chrome.listen("Runtime.exceptionThrown", ({ exceptionDetails: d }) => errors.push(d.exception?.description?.split("\n")[0] || d.text));
let pages = 0;
try {
  // Samotest: stránka se schválně vloženými chybami musí neprojít, jinak kontrola nic nehlídá.
  const broken = `<html lang="en"><body style="background:#fff"><h1>A</h1><h1>B</h1><input id="x"><input id="x"><button style="width:10px;height:10px;padding:0;border:0">a</button><button style="width:10px;height:10px;padding:0;border:0">b</button><a href="#x" style="display:inline-block;width:30px;height:30px"></a>
    <label hidden>Hlasitost <output>5</output><input type="range"></label><p style="color:#bbb">Faint text</p><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="20" height="20"></body></html>`;
  const loadedBroken = chrome.once("Page.loadEventFired");
  await chrome.send("Page.navigate", { url: `data:text/html;charset=utf-8,${encodeURIComponent(broken)}` });
  await loadedBroken;
  const found = (await chrome.send("Runtime.evaluate", { expression: `(${audit})("cs")`, returnByValue: true })).result.value.join("\n");
  for (const rule of ["jazyk stránky", "nadpis H1", "pole bez popisku", "ovládací prvek bez názvu", "obrázek bez alt", "duplicitní id", "malý ovládací prvek", "nízký kontrast", "popisek patří výstupu"]) {
    if (!found.includes(rule)) failures.push(`samotest: kontrola „${rule}“ nic nenašla na stránce s chybou`);
  }

  for (const scheme of ["light", "dark"]) {
    await chrome.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-color-scheme", value: scheme }, { name: "prefers-reduced-motion", value: "reduce" }] });
    for (const lang of LANGS) {
      for (const slug of slugs) {
        const path = `${lang === "cs" ? "/" : `/${lang}/`}${slug === "nastroje" ? "" : slug}`;
        const loaded = chrome.once("Page.loadEventFired");
        errors.length = 0;
        await chrome.send("Page.navigate", { url: `${base}${path}` });
        await loaded;
        await sleep(slug === "nastroje" ? 300 : 600); // rozhraní nástroje se kreslí po načtení modulu
        const run = async fn => (await chrome.send("Runtime.evaluate", { expression: `(${fn})(${JSON.stringify(lang)})`, returnByValue: true, awaitPromise: true })).result.value || [];
        // rozhraní se musí vykreslit bez chyby (app.js při selhání modulu nastaví data-failed)
        const broken = await run(() => document.querySelector("[data-failed]") ? ["rozhraní nástroje se nenačetlo"] : []);
        const problems = [...broken, ...errors.map(message => `chyba skriptu: ${message}`), ...await run(audit), ...(scheme === "light" && slug !== "nastroje" ? await run(focusAudit) : [])];
        pages++;
        for (const problem of new Set(problems)) failures.push(`${path} (${scheme}): ${problem}`);
      }
    }
  }
} finally {
  await chrome.close();
  await worker.dispose();
}

if (failures.length) {
  console.error(`Přístupnost: ${failures.length} problémů na ${pages} stránkách:\n${failures.map(line => `  • ${line}`).join("\n")}`);
  process.exit(1);
}
console.log(`Přístupnost v pořádku: ${pages} stránek (${slugs.length} × ${LANGS.length} jazyky × světlý a tmavý režim).`);
