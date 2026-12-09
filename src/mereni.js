// Měření návštěvnosti nástrojů bez cookies a bez identifikátoru. Stejný přístup i stejná databáze
// jako web indigostudio.cz (D1 indigostudio-mereni, binding MERENI, data jen v EU, přehled
// indigostudio.cz/mereni, zdroj src/mereni.js v repozitáři webu): ukládají se jen souhrnné počty
// za den v tabulce counts. Stránky nástrojů se ukládají i s doménou (dph.indigostudio.cz/),
// takže se s webem nepletou. Co návštěvník do nástroje zadá, se nikam neposílá.
//
// metric      path                    k                                  zapisuje
// view        stránka                 ''                  (hour 0–23)    server: otevření stránky
// visit       vstupní stránka         ''                  (hour 0–23)    server: otevření zvenku
// source      vstupní stránka         doména odkazujícího webu, utm_source, '' = přímo
// flow        cílová stránka          stránka, ze které vedl proklik (web i nástroje)
// country, device, browser, os, blang path '' (celek), jednou za návštěvu
// tool_use    stránka nástroje        stranka | nahled | aplikace        skript: nástroj se opravdu použil
// app_open    stránka nástroje        ''                                 skript: otevřeno jako nainstalovaná aplikace
//
// Neměříme prohlížeče s Global Privacy Control nebo Do Not Track ani ty, kdo si měření vypnuli
// v knize návštěv na indigostudio.cz (cookie mereni=ne pro celou doménu indigostudio.cz).
// Náhledy v přehledu (?embed=1) se jako otevření nepočítají, jinak by každá návštěva přehledu
// přičetla 35 zobrazení.

const KEEP_DAYS = 760;
const OWN_HOST = /(^|\.)indigostudio\.cz$|^(www\.)?indg\.cz$/;
const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|phantom|puppeteer|playwright/i;
const CONTEXTS = new Set(["stranka", "nahled", "aplikace"]);

export function optedOut(request) {
  const h = request.headers;
  if (h.get("Sec-GPC") === "1" || h.get("DNT") === "1") return true;
  return /(?:^|;\s*)mereni=ne(?:;|$)/.test(h.get("Cookie") || "");
}

// Otevření stránky v prohlížeči: navigace dokumentu (ne náhled v rámu, ne předběžné načtení,
// ne stažení service workerem při instalaci), jen prohlížeče a ne roboti.
export function countable(request, url, env) {
  if (!env.MERENI || request.method !== "GET" || url.searchParams.get("embed") === "1") return false;
  const h = request.headers;
  // navigaci, kterou přeposílá service worker, prohlížeč označí Sec-Fetch-Dest: empty, režim zůstává navigate
  const mode = h.get("Sec-Fetch-Mode");
  if (mode ? mode !== "navigate" || h.get("Sec-Fetch-Dest") === "iframe" : !(h.get("Accept") || "").includes("text/html")) return false;
  if (h.get("Sec-Purpose") || h.get("Purpose")) return false;
  const ua = h.get("User-Agent") || "";
  if (!/Mozilla\//.test(ua) || BOT_UA.test(ua)) return false;
  return !optedOut(request);
}

export async function recordView(env, request, url) {
  try {
    const h = request.headers;
    const now = pragueNow();
    const path = pagePath(url.hostname, url.pathname);
    const src = source(h.get("Referer"), url);
    const rows = [["view", path, "", 1, now.hour]];
    if (src.internal) {
      if (src.internal !== path) rows.push(["flow", path, src.internal]);
    } else {
      const agent = agentInfo(h);
      rows.push(
        ["visit", path, "", 1, now.hour],
        ["source", path, src.ref],
        ["country", "", request.cf?.country || ""],
        ["device", "", agent.device],
        ["browser", "", agent.browser],
        ["os", "", agent.os],
        ["blang", "", browserLang(h)]
      );
    }
    await bump(env.MERENI, rows, now);
  } catch (err) {
    console.log("mereni view:", err && err.message);
  }
}

// POST /api/mereni { p: cesta, e: [{ t: "use", k: kontext } | { t: "app" }] }
export async function collect(request, env, url) {
  const done = new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (!env.MERENI || optedOut(request)) return done;
  const h = request.headers;
  const site = h.get("Sec-Fetch-Site");
  if (site ? site !== "same-origin" : h.get("Origin") !== url.origin) return new Response(null, { status: 403 });
  if (BOT_UA.test(h.get("User-Agent") || "")) return done;
  const text = await request.text();
  if (text.length > 2000) return new Response(null, { status: 413 });
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  if (typeof body?.p !== "string" || !body.p.startsWith("/") || !Array.isArray(body.e)) return new Response(null, { status: 400 });
  if (flooding(h.get("CF-Connecting-IP") || "", Date.now())) return done;
  const path = pagePath(url.hostname, body.p);
  const rows = [];
  for (const e of body.e.slice(0, 5)) {
    if (e?.t === "use" && CONTEXTS.has(e.k)) rows.push(["tool_use", path, e.k]);
    if (e?.t === "app") rows.push(["app_open", path]);
  }
  await bump(env.MERENI, rows, pragueNow());
  return done;
}

// Přičte počty jedním dotazem do D1. rows = [[metric, path, k, n = 1, hour = -1]]
async function bump(db, rows, now) {
  if (!rows.length) return;
  await db.batch(
    rows.map(([metric, path, k = "", n = 1, hour = -1]) =>
      db
        .prepare(
          `INSERT INTO counts (day, metric, path, k, hour, n) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
           ON CONFLICT (day, metric, path, k, hour) DO UPDATE SET n = n + excluded.n`
        )
        .bind(now.day, metric, path, k || "", hour, n)
    )
  );
  await prune(db, now.day);
}

let prunedDay = null;
async function prune(db, day) {
  if (prunedDay === day) return;
  prunedDay = day;
  await db.prepare(`DELETE FROM counts WHERE day < date(?1, ?2)`).bind(day, `-${KEEP_DAYS} days`).run();
}

// Stránky webu studia bez domény (jako ukládá web), všechno ostatní s doménou
function pagePath(host, path) {
  const bare = host === "indigostudio.cz" || host === "www.indigostudio.cz";
  return bare ? clip(path, 200) : `${host}${clip(path, 160)}`;
}

// Odkud návštěvník přišel: jen doména cizího webu; z našich webů cesta (proklik uvnitř)
function source(referer, url) {
  const utm = clip(url.searchParams.get("utm_source"), 60).toLowerCase();
  const out = { ref: utm, internal: null };
  if (!referer) return out;
  try {
    const u = new URL(referer);
    if (!/^https?:$/.test(u.protocol)) return out;
    const host = u.hostname.toLowerCase();
    if (OWN_HOST.test(host)) out.internal = pagePath(host, u.pathname);
    else out.ref = utm || clip(host.replace(/^(?:www|m|l|lm|mobile|out)\./, ""), 80);
  } catch {}
  return out;
}

function agentInfo(h) {
  const ua = h.get("User-Agent") || "";
  const browser =
    /FBAN|FBAV|FB_IAB/.test(ua) ? "Facebook (aplikace)"
    : /Instagram/.test(ua) ? "Instagram (aplikace)"
    : /SznProhlizec|Seznam/.test(ua) ? "Seznam"
    : /Edg(?:e|A|iOS)?\//.test(ua) ? "Edge"
    : /OPR\/|Opera/.test(ua) ? "Opera"
    : /SamsungBrowser/.test(ua) ? "Samsung Internet"
    : /Firefox\/|FxiOS/.test(ua) ? "Firefox"
    : /CriOS|Chrome\//.test(ua) ? "Chrome"
    : /Safari\//.test(ua) ? "Safari"
    : "jiný";
  const os =
    /iPhone|iPad|iPod/.test(ua) ? "iOS"
    : /Android/.test(ua) ? "Android"
    : /Windows/.test(ua) ? "Windows"
    : /CrOS/.test(ua) ? "ChromeOS"
    : /Macintosh|Mac OS X/.test(ua) ? "macOS"
    : /Linux/.test(ua) ? "Linux"
    : "jiný";
  const device =
    /iPad|Tablet|PlayBook|Silk/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? "tablet"
    : h.get("Sec-CH-UA-Mobile") === "?1" || /Mobi|iPhone|iPod|Android/.test(ua) ? "mobil"
    : "počítač";
  return { browser, os, device };
}

function browserLang(h) {
  const m = /^\s*([a-z]{2})/i.exec(h.get("Accept-Language") || "");
  return m ? m[1].toLowerCase() : "";
}

// Brzda proti zahlcení jen v paměti izolátu; IP adresa se nikam neukládá.
const recent = new Map();
function flooding(ip, ts) {
  const minute = Math.floor(ts / 60000);
  const entry = recent.get(ip);
  if (!entry || entry.minute !== minute) {
    if (recent.size > 5000) recent.clear();
    recent.set(ip, { minute, n: 1 });
    return false;
  }
  entry.n += 1;
  return entry.n > 30;
}

const PRAGUE = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" });
function pragueNow() {
  const p = Object.fromEntries(PRAGUE.formatToParts(new Date()).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) % 24 };
}

// jeden řádek bez řídicích znaků (i tabulátoru), oříznutý na délku
function clip(value, max) {
  if (value == null) return "";
  return String(value).normalize("NFC").replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, max).trim();
}
