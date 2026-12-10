// Online nástroje Indigo Studio — jeden Worker obsluhuje přehled na nastroje.indigostudio.cz,
// každý nástroj na vlastní subdoméně a rozcestník ceska-republika.indigostudio.cz.

import toolsPage from "./tools.page.html";
import { APP_SHORTCUTS, DIRECTORY_I18N, GROUP_I18N, LANGS, LOCALES, TOOL_BY_HOST, TOOL_CATALOG, TOOL_FILES, TOOLS, toolText } from "./tools-data.js";
import { collect, countable, recordView } from "./mereni.js";
import czechRepublicPage from "./ceska-republika.page.html";
import { DIRECTORY, DIRECTORY_COUNT } from "./ceska-republika-data.js";

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload",
};

// Náhledy lze vložit výhradně do přehledu nástrojů Indigo Studio.
const EMBED_HEADERS = { ...SECURITY_HEADERS, "Content-Security-Policy": "frame-ancestors https://nastroje.indigostudio.cz" };
delete EMBED_HEADERS["X-Frame-Options"];
EMBED_HEADERS["X-Robots-Tag"] = "noindex, follow";

const DIRECTORY_HOST = "ceska-republika.indigostudio.cz";
const CATALOG_URL = "https://nastroje.indigostudio.cz/";

// Statika, kterou smí načíst každá subdoména; ostatní soubory z public/ patří jen své stránce.
const SHARED_ASSETS = ["/favicon.svg", "/apple-touch-icon.png", "/logo-mark.svg"];
const SHARED_PREFIXES = ["/tools/fonts/", "/tools/og/"];
const TOOL_ASSETS = ["/tools/app.js", "/tools/kit.js", "/tools/style.css", "/tools/qr.js", "/tools/js-yaml.js", "/tools/registry.json", ...SHARED_ASSETS];
// rozhraní a oddělená logika nástrojů, referenční data a ikony aplikací (PWA)
const TOOL_PREFIXES = ["/tools/ui/", "/tools/core/", "/tools/data/", "/tools/icons/", "/tools/design/"];
const DIRECTORY_ASSETS = ["/ceska-republika/style.css", "/ceska-republika/app.js", ...SHARED_ASSETS];

const TOOL_BY_SLUG = new Map([...TOOL_BY_HOST.values()].map(tool => [tool.slug, tool]));
const BRAND = "#2a018a";
const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|slack|linkedin|lighthouse|headless/i;

// Texty společné všem stránkám nástrojů. Vietnamsky formálně, anglicky věcně (jako web studia).
const UI = {
  cs: { skip: "Přeskočit na obsah", home: "Indigo Studio — úvodní stránka", all: "Všechny nástroje", site: "Indigo Studio — nástroje",
    footer: 'Malý užitečný nástroj od <a href="https://indigostudio.cz/">Indigo Studio</a>.</span><span>Vytvořeno s důrazem na jednoduchost.',
    ogAlt: title => `${title} — online nástroj Indigo Studio`, catalog: n => `${n} online nástrojů a služeb Indigo Studio s interaktivními náhledy.`,
    open: "Otevřít", openAlone: title => `Otevřít ${title} samostatně`, preview: title => `${title} — živý náhled`, rail: "Rychlá navigace mezi nástroji",
    lang: "Jazyk", browser: "Moderní webový prohlížeč", appName: "Online nástroje", appShort: "Nástroje", appDesc: "Praktické nástroje Indigo Studio, i bez připojení." },
  en: { skip: "Skip to content", home: "Indigo Studio — home", all: "All tools", site: "Indigo Studio — tools",
    footer: 'A small, useful tool by <a href="https://indigostudio.cz/en/">Indigo Studio</a>.</span><span>Built with simplicity in mind.',
    ogAlt: title => `${title} — an Indigo Studio online tool`, catalog: n => `${n} Indigo Studio online tools and services with live previews.`,
    open: "Open", openAlone: title => `Open ${title} on its own`, preview: title => `${title} — live preview`, rail: "Quick navigation between tools",
    lang: "Language", browser: "A modern web browser", appName: "Online tools", appShort: "Tools", appDesc: "Practical Indigo Studio tools, even offline." },
  vi: { skip: "Chuyển đến nội dung", home: "Indigo Studio — trang chủ", all: "Tất cả công cụ", site: "Indigo Studio — công cụ",
    footer: 'Một công cụ nhỏ hữu ích của <a href="https://indigostudio.cz/vi/">Indigo Studio</a>.</span><span>Được tạo ra với tiêu chí đơn giản.',
    ogAlt: title => `${title} — công cụ trực tuyến của Indigo Studio`, catalog: n => `${n} công cụ và dịch vụ trực tuyến của Indigo Studio với bản xem trước trực tiếp.`,
    open: "Mở", openAlone: title => `Mở riêng ${title}`, preview: title => `${title} — xem trước trực tiếp`, rail: "Điều hướng nhanh giữa các công cụ",
    lang: "Ngôn ngữ", browser: "Trình duyệt web hiện đại", appName: "Công cụ trực tuyến", appShort: "Công cụ", appDesc: "Các công cụ hữu ích của Indigo Studio, kể cả khi không có kết nối." },
};
const LANG_NAMES = { cs: "Čeština", en: "English", vi: "Tiếng Việt" };
const IN_LANGUAGE = { cs: "cs-CZ", en: "en-US", vi: "vi-VN" };
const langPrefix = lang => (lang === "cs" ? "/" : `/${lang}/`);

// Jazyk z adresy: /en/… a /vi/…, jinak čeština. path = zbytek cesty (vždy začíná lomítkem).
function splitLang(pathname) {
  const match = /^\/(en|vi)(\/.*)?$/.exec(pathname);
  return match ? { lang: match[1], path: match[2] || "", bare: !match[2] } : { lang: "cs", path: pathname, bare: false };
}

// Přesměrování jako na webu studia: jen české stránky, jen při vstupu zvenku (ne prokliky uvnitř
// indigostudio.cz, ne náhledy, ne roboti). Přednost má volba z přepínače (cookie lang pro celou
// doménu indigostudio.cz), jinak Accept-Language: cs/sk → čeština, vi → vietnamština, jinak angličtina.
function languageRedirect(request, url, path) {
  if (request.method !== "GET" || url.searchParams.get("embed") === "1") return null;
  const referer = request.headers.get("Referer");
  if (referer) {
    try { if (/(^|\.)indigostudio\.cz$/.test(new URL(referer).hostname) || new URL(referer).host === url.host) return null; } catch {}
  }
  if (BOTS.test(request.headers.get("User-Agent") || "")) return null;
  const lang = preferredLang(request);
  if (lang === "cs") return null;
  return new Response(null, {
    status: 302,
    headers: { Location: new URL(`/${lang}${path === "/" ? "/" : path}${url.search}`, url.origin).href, "Cache-Control": "private, no-store", Vary: "Accept-Language, Cookie" },
  });
}

function preferredLang(request) {
  const cookie = /(?:^|;\s*)lang=(cs|en|vi)(?:;|$)/.exec(request.headers.get("Cookie") || "");
  if (cookie) return cookie[1];
  const ranked = (request.headers.get("Accept-Language") || "").split(",").map(part => {
    const [tag, ...params] = part.trim().split(";");
    const q = params.map(p => p.trim()).find(p => p.startsWith("q="));
    return { lang: tag.trim().toLowerCase().split("-")[0], q: q ? Number(q.slice(2)) : 1 };
  }).filter(t => t.lang && t.lang !== "*" && t.q > 0).sort((a, b) => b.q - a.q);
  if (!ranked.length) return "cs";
  for (const { lang } of ranked) {
    if (lang === "cs" || lang === "sk") return "cs";
    if (LANGS.includes(lang)) return lang;
  }
  return "en";
}
const PAPER = "#f6f2eb";

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...SECURITY_HEADERS },
  });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Veřejný rozcestník českých online služeb žije na vlastní subdoméně.
    if (url.hostname === DIRECTORY_HOST) {
      if (url.pathname === "/" || url.pathname === "/index.html") {
        const html = czechRepublicPage
          .replace("__EMBED_CLASS__", url.searchParams.get("embed") === "1" ? "embed" : "")
          .replace("__COUNT__", String(DIRECTORY_COUNT))
          .replace("__CATEGORY_COUNT__", String(DIRECTORY.length))
          .replace("__NAV__", renderDirectoryNavigation())
          .replace("__STRUCTURED_DATA__", directoryStructuredData())
          .replace("__SECTIONS__", renderDirectorySections());
        return new Response(html, {
          headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "public, max-age=300",
            ...(url.searchParams.get("embed") === "1" ? EMBED_HEADERS : SECURITY_HEADERS),
          },
        });
      }
      if (url.pathname === "/robots.txt") {
        return siteRobots(url.hostname);
      }
      if (url.pathname === "/sitemap.xml") {
        return siteSitemap(url.hostname);
      }
      return serveAsset(request, env, url, DIRECTORY_ASSETS);
    }

    // Každý veřejný nástroj má vlastní subdoménu, stránku a metadata.
    const tool = TOOL_BY_HOST.get(url.hostname);
    if (tool) {
      const catalog = tool.slug === "nastroje";
      const { lang, path, bare } = splitLang(url.pathname);
      if (bare) return Response.redirect(new URL(`/${lang}/${url.search}`, url.origin).href, 301);
      // Varianta A z PRD (11.2): všechny nástroje běží i pod přehledem (nastroje.indigostudio.cz/dph),
      // aby je nainstalovaný přehled měl offline a se společným úložištěm. Kanonická adresa zůstává subdoména.
      const nested = catalog ? TOOL_BY_SLUG.get(path.slice(1)) : null;
      const page = nested && nested.slug !== "nastroje" ? nested : path === "/" || path === "/index.html" ? tool : null;
      if (page) {
        if (lang === "cs") {
          const redirect = languageRedirect(request, url, path === "/index.html" ? "/" : path);
          if (redirect) return redirect;
        }
        if (countable(request, url, env)) ctx.waitUntil(recordView(env, request, url));
        return renderToolPage(page, url, lang, nested ? path : "/");
      }
      if (path === "/manifest.webmanifest") return webManifest(tool, lang);
      if (lang !== "cs") return serveAsset(request, env, url, []);
      if (url.pathname === "/api/mereni") return collect(request, env, url);
      if (url.pathname === "/api/kurzy" && (tool.slug === "prevody-men" || catalog)) {
        return getExchangeRates();
      }
      if (url.pathname === "/sw.js") return serviceWorker(tool, env, LANGS.includes(url.searchParams.get("lang")) ? url.searchParams.get("lang") : "cs");
      if (url.pathname === "/robots.txt") {
        return siteRobots(url.hostname);
      }
      if (url.pathname === "/sitemap.xml") {
        return siteSitemap(url.hostname);
      }
      return serveAsset(request, env, url, TOOL_ASSETS, TOOL_PREFIXES);
    }

    // Jiná adresa (workers.dev, náhled verze) nástroj nezná — návštěvník patří na přehled.
    return Response.redirect(CATALOG_URL, 302);
  },
};

// Stránka nástroje nebo přehledu ze sdílené šablony. Každá patří instalovatelné aplikaci (PWA).
// path = cesta stránky bez jazyka: "/" nebo u nástroje pod přehledem "/dph".
function renderToolPage(tool, url, lang, path) {
  const embed = url.searchParams.get("embed") === "1";
  const ui = UI[lang];
  const { title, description: toolDescription } = toolText(tool.slug, lang);
  const description = tool.slug === "nastroje" ? ui.catalog(TOOLS.length) : toolDescription;
  // kanonická adresa je vždy subdoména nástroje, i když stránka běží pod přehledem
  const canonical = lang => `https://${tool.slug}.indigostudio.cz${langPrefix(lang)}`;
  const here = lang => `${langPrefix(lang)}${path === "/" ? "" : path.slice(1)}`;
  const hreflang = [...LANGS.map(l => `<link rel="alternate" hreflang="${l}" href="${canonical(l)}">`), `<link rel="alternate" hreflang="x-default" href="${canonical("cs")}">`].join("\n  ");
  const head = `<link rel="manifest" href="${langPrefix(lang)}manifest.webmanifest">\n  <meta name="theme-color" content="${BRAND}">`;
  const switcher = `<nav class="lang-switch" aria-label="${ui.lang}">${LANGS.map(l => `<a href="${here(l)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="page"' : ""}>${l.toUpperCase()}<span class="visually-hidden"> ${LANG_NAMES[l]}</span></a>`).join("")}</nav>`;
  const html = toolsPage
    .replace("__LANG__", lang)
    .replace("__OG_LOCALE__", LOCALES[lang])
    .replace("__OG_LOCALE_ALT__", LANGS.filter(l => l !== lang).map(l => `<meta property="og:locale:alternate" content="${LOCALES[l]}">`).join("\n  "))
    .replace("__SITE_NAME__", escapeHtml(ui.site))
    .replaceAll("__CANONICAL__", canonical(lang))
    .replace("__HREFLANG__", hreflang)
    .replace("__SKIP__", ui.skip)
    .replace("__HOME_URL__", `https://indigostudio.cz${langPrefix(lang)}`)
    .replace("__HOME_LABEL__", ui.home)
    .replace("__CATALOG_URL__", `https://nastroje.indigostudio.cz${langPrefix(lang)}`)
    .replace("__ALL_TOOLS__", ui.all)
    .replace("__LANG_SWITCH__", switcher)
    .replace("__FOOTER__", `<span>${ui.footer}</span>`)
    .replaceAll("__TITLE__", escapeHtml(title))
    .replaceAll("__DESCRIPTION__", escapeHtml(description))
    .replace("__EMBED_CLASS__", embed ? "embed" : "")
    .replace("__HEAD_EXTRA__", head)
    .replace("__CATALOG__", tool.slug === "nastroje" ? renderToolCatalog(lang) : "")
    .replace("__CATALOG_NAV__", tool.slug === "nastroje" ? renderToolNav(lang) : "")
    .replaceAll("__OG_IMAGE__", `https://${tool.slug}.indigostudio.cz/tools/og/${tool.slug}.png`)
    .replaceAll("__OG_ALT__", escapeHtml(ui.ogAlt(title)))
    .replace("__STRUCTURED_DATA__", structuredData(tool, lang, title, description))
    .replaceAll("__SLUG__", tool.slug);
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      ...(lang === "cs" && !embed ? { Vary: "Accept-Language, Cookie" } : {}),
      ...(embed ? EMBED_HEADERS : SECURITY_HEADERS),
    },
  });
}

// Manifest instalovatelné aplikace: přehled (se zkratkami na oblíbené nástroje) nebo jeden nástroj.
// Každý jazyk je samostatná aplikace (id a start_url /en/), rozsah je celá doména.
function webManifest(tool, lang) {
  const ui = UI[lang], { title, description } = toolText(tool.slug, lang), prefix = langPrefix(lang);
  const catalog = tool.slug === "nastroje";
  const icons = [
    { src: "/tools/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/tools/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/tools/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ];
  const manifest = {
    id: prefix,
    name: catalog ? `${ui.appName} — Indigo Studio` : `${title} — Indigo Studio`,
    short_name: catalog ? ui.appShort : title,
    description: catalog ? ui.appDesc : description,
    lang,
    dir: "ltr",
    start_url: prefix,
    scope: "/",
    display: "standalone",
    background_color: PAPER,
    theme_color: BRAND,
    categories: ["utilities", "productivity"],
    icons,
  };
  if (catalog) {
    manifest.shortcuts = APP_SHORTCUTS.map(slug => ({ name: toolText(slug, lang).title, url: `${prefix}${slug}`, icons: [icons[0]] }));
  }
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600", ...SECURITY_HEADERS },
  });
}

// Service worker aplikace. Stránky: nejdřív síť (vždy čerstvé), bez připojení uložená verze.
// Statika: kopie z instalace; každé nasazení má vlastní mezipaměť (id verze Workeru), takže
// nový service worker stáhne novou statiku a starou smaže. /api/ jde vždy na síť: kurzy si
// nástroj ukládá sám i s datem, aby uměl říct, jak jsou staré.
function serviceWorker(tool, env, lang) {
  const version = env.CF_VERSION_METADATA?.id || "dev";
  const catalog = tool.slug === "nastroje";
  const slugs = catalog ? TOOLS.map(([slug]) => slug).filter(slug => slug !== "nastroje") : [tool.slug];
  // stránky v jazyce, ve kterém se aplikace instalovala (sw.js?lang=en); ostatní se uloží při návštěvě
  const prefix = langPrefix(lang);
  const pages = catalog ? [prefix, ...slugs.map(slug => `${prefix}${slug}`)] : [prefix];
  const assets = [...new Set([
    "/tools/app.js", "/tools/kit.js", "/tools/style.css", "/tools/qr.js", "/favicon.svg", "/logo-mark.svg",
    "/tools/fonts/dm-sans-latin.woff2", "/tools/fonts/dm-sans-ext.woff2", "/tools/fonts/literata-latin.woff2", "/tools/fonts/literata-ext.woff2",
    "/tools/core/manifest.js", "/tools/icons/icon-192.png", "/tools/ui/nastroje.js",
    ...slugs.flatMap(slug => [`/tools/ui/${slug}.js`, ...(TOOL_FILES[slug] || [])]),
  ])];
  const script = `// Service worker nástrojů Indigo Studio (generuje src/worker.js), verze ${version}
const CACHE = ${JSON.stringify(`nastroje-${version}`)};
const PAGES = ${JSON.stringify(pages)};
const ASSETS = ${JSON.stringify(assets)};
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...PAGES, ...ASSETS])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/") || url.pathname === "/sw.js") return;
  if (request.mode === "navigate") {
    // náhled v přehledu (?embed=1) má jinou podobu stránky, ukládá se zvlášť
    const key = url.pathname + (url.searchParams.get("embed") === "1" ? "?embed=1" : "");
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(cache => cache.put(key, copy))); }
      return response;
    }).catch(() => caches.match(key).then(hit => hit || caches.match(url.pathname)).then(hit => hit || Response.error())));
    return;
  }
  // soubory nástrojů: nejdřív uložená verze; co chybí, se po stažení uloží (nová verze aplikace = nová cache)
  event.respondWith(caches.match(request).then(hit => hit || fetch(request).then(response => {
    if (response.ok && url.pathname.startsWith("/tools/")) { const copy = response.clone(); event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy))); }
    return response;
  })));
});
`;
  return new Response(script, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache", ...SECURITY_HEADERS },
  });
}

// Statika jen z povoleného seznamu, ostatní cesty na subdoménách neexistují.
async function serveAsset(request, env, url, allowed, prefixes = []) {
  if (!allowed.includes(url.pathname) && ![...SHARED_PREFIXES, ...prefixes].some(prefix => url.pathname.startsWith(prefix))) {
    return new Response("Stránka nenalezena.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", ...SECURITY_HEADERS } });
  }
  const res = await env.ASSETS.fetch(request);
  const headers = new Headers(res.headers);
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) headers.set(key, value);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function siteRobots(hostname) {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: https://${hostname}/sitemap.xml\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", ...SECURITY_HEADERS },
  });
}

function siteSitemap(hostname) {
  // rozcestník je jen česky, nástroje a přehled ve třech jazycích s odkazy na ostatní verze
  const langs = hostname === DIRECTORY_HOST ? ["cs"] : LANGS;
  const alternates = langs.length > 1 ? langs.map(l => `<xhtml:link rel="alternate" hreflang="${l}" href="https://${hostname}${langPrefix(l)}"/>`).join("") + `<xhtml:link rel="alternate" hreflang="x-default" href="https://${hostname}/"/>` : "";
  const urls = langs.map(l => `<url><loc>https://${hostname}${langPrefix(l)}</loc>${alternates}</url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls}</urlset>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=86400", ...SECURITY_HEADERS },
  });
}

const catalogName = (slug, lang) => (slug === "ceska-republika" ? DIRECTORY_I18N[lang] : toolText(slug, lang).title);
const groupName = (group, lang) => (lang === "cs" ? group : GROUP_I18N[group]?.[lang] || group);

function renderToolCatalog(lang) {
  const ui = UI[lang], prefix = langPrefix(lang);
  return TOOL_CATALOG.map(([group, slugs]) => `<section class="catalog-section"><h2>${escapeHtml(groupName(group, lang))}</h2><div class="catalog-grid">${slugs.map(slug => {
    const title = catalogName(slug, lang);
    // rozcestník je jen česky
    const url = `https://${slug}.indigostudio.cz${slug === "ceska-republika" ? "/" : prefix}`;
    // nástroje se v přehledu načítají z jeho vlastní adresy: fungují offline a sdílí s ním úložiště
    const preview = TOOL_BY_SLUG.has(slug) ? `${prefix}${slug}?embed=1` : `${url}?embed=1`;
    return `<article class="catalog-card" id="${slug}"><div class="catalog-card-head"><h3>${escapeHtml(title)}</h3><a href="${url}" aria-label="${escapeHtml(ui.openAlone(title))}">${ui.open} <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 15 15 5M8 5h7v7"/></svg></a></div><iframe src="${preview}" title="${escapeHtml(ui.preview(title))}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="clipboard-write; bluetooth; autoplay" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"></iframe></article>`;
  }).join("")}</div></section>`).join("");
}

// Svislá lišta pro rychlý přesun mezi kartami; skupiny odděluje mezera. Body lišty jsou menší než
// 24 px (WCAG 2.5.8), aby se 36 nástrojů vešlo na výšku okna; lišta je jen doplněk, ke kartám vede
// i posun stránky. Test přístupnosti (scripts/a11y.mjs) ji proto u velikosti cílů vynechává.
function renderToolNav(lang) {
  return `<nav class="rail" aria-label="${UI[lang].rail}" data-a11y-exempt="target-size"><ol>${TOOL_CATALOG.map(([group, slugs]) => `<li><ol aria-label="${escapeHtml(groupName(group, lang))}">${slugs.map(slug => `<li><a href="#${slug}"><span>${escapeHtml(catalogName(slug, lang))}</span></a></li>`).join("")}</ol></li>`).join("")}</ol></nav>`;
}

function structuredData(tool, lang, title, description) {
  const url = `https://${tool.slug}.indigostudio.cz${langPrefix(lang)}`;
  const publisher = { "@type": "Organization", name: "Indigo Studio", url: "https://indigostudio.cz/" };
  const data = tool.slug === "nastroje" ? {
    "@context": "https://schema.org", "@type": "CollectionPage", name: title, description, url,
    inLanguage: IN_LANGUAGE[lang], publisher,
    mainEntity: { "@type": "ItemList", itemListElement: TOOL_CATALOG.flatMap(([, slugs]) => slugs).map((slug, index) => ({
      "@type": "ListItem", position: index + 1, name: catalogName(slug, lang), url: `https://${slug}.indigostudio.cz${slug === "ceska-republika" ? "/" : langPrefix(lang)}`,
    })) },
  } : {
    "@context": "https://schema.org", "@type": "WebApplication", name: title, description, url,
    inLanguage: IN_LANGUAGE[lang], browserRequirements: UI[lang].browser, applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web", isAccessibleForFree: true, offers: { "@type": "Offer", price: "0", priceCurrency: "CZK" }, publisher,
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function directoryStructuredData() {
  const data = {
    "@context": "https://schema.org", "@type": "CollectionPage", name: "Česká republika — rozcestník online služeb",
    description: "Odkazy na české úřady, zdravotní a komerční pojišťovny, dopravu, operátory a streamovací služby.",
    url: "https://ceska-republika.indigostudio.cz/", inLanguage: "cs-CZ",
    publisher: { "@type": "Organization", name: "Indigo Studio", url: "https://indigostudio.cz/" },
    mainEntity: { "@type": "ItemList", itemListElement: DIRECTORY.flatMap(section => section.items).map(([name, url], index) => ({
      "@type": "ListItem", position: index + 1, name, url,
    })) },
  };
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function renderDirectoryNavigation() {
  return `<ul>${DIRECTORY.map(section => `<li data-nav-id="${escapeHtml(section.id)}"><a href="#${escapeHtml(section.id)}">${escapeHtml(section.title)}</a></li>`).join("")}</ul>`;
}

function renderDirectorySections() {
  const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11"/></svg>';
  return DIRECTORY.map(section => {
    const items = section.items.map(([name, href, description]) => {
      const domain = new URL(href).hostname.replace(/^www\./, "");
      return `<a class="service" href="${escapeHtml(href)}"><span><strong>${escapeHtml(name)}</strong><em>${escapeHtml(description)}</em><small>${escapeHtml(domain)}</small></span>${arrow}</a>`;
    }).join("");
    return `<section class="directory-section" id="${escapeHtml(section.id)}" aria-labelledby="${escapeHtml(section.id)}-title"><div class="section-head"><div><h2 id="${escapeHtml(section.id)}-title">${escapeHtml(section.title)}</h2><p>${escapeHtml(section.intro)}</p></div><small>${section.items.length} odkazů</small></div><div class="service-list">${items}</div></section>`;
  }).join("");
}

// ECB vydává referenční kurzy v pracovní dny. Krátká cache šetří požadavky.
async function getExchangeRates() {
  try {
    const response = await fetch("https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml");
    if (!response.ok) throw new Error("ECB nedostupná");
    const xml = await response.text();
    const date = xml.match(/time=['"]([^'"]+)['"]/i)?.[1];
    const rates = { EUR: 1 };
    for (const match of xml.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([0-9.]+)['"]/g)) {
      rates[match[1]] = Number(match[2]);
    }
    if (!date || !rates.CZK || !rates.USD) throw new Error("Neplatná data ECB");
    return new Response(JSON.stringify({ date, rates }), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=3600", ...SECURITY_HEADERS },
    });
  } catch (error) {
    console.error("ECB rates:", error?.message || error);
    return json({ error: "Kurzy se nyní nepodařilo načíst." }, 503);
  }
}
