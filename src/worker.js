// Online nástroje Indigo Studio — jeden Worker obsluhuje přehled na nastroje.indigostudio.cz,
// každý nástroj na vlastní subdoméně a rozcestník ceska-republika.indigostudio.cz.

import toolsPage from "./tools.page.html";
import { APP_SHORTCUTS, TOOL_BY_HOST, TOOL_CATALOG, TOOL_FILES, TOOLS } from "./tools-data.js";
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
const TOOL_ASSETS = ["/tools/app.js", "/tools/kit.js", "/tools/style.css", "/tools/qr.js", "/tools/exif.js", "/tools/js-yaml.js", ...SHARED_ASSETS];
// rozhraní a oddělená logika nástrojů, referenční data a ikony aplikací (PWA)
const TOOL_PREFIXES = ["/tools/ui/", "/tools/core/", "/tools/data/", "/tools/icons/"];
const DIRECTORY_ASSETS = ["/ceska-republika/style.css", "/ceska-republika/app.js", ...SHARED_ASSETS];

const TOOL_BY_SLUG = new Map([...TOOL_BY_HOST.values()].map(tool => [tool.slug, tool]));
const BRAND = "#2a018a";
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
      // Varianta A z PRD (11.2): všechny nástroje běží i pod přehledem (nastroje.indigostudio.cz/dph),
      // aby je nainstalovaný přehled měl offline a se společným úložištěm. Kanonická adresa zůstává subdoména.
      const nested = catalog ? TOOL_BY_SLUG.get(url.pathname.slice(1)) : null;
      const page = nested && nested.slug !== "nastroje" ? nested : url.pathname === "/" || url.pathname === "/index.html" ? tool : null;
      if (page) {
        if (countable(request, url, env)) ctx.waitUntil(recordView(env, request, url));
        return renderToolPage(page, url);
      }
      if (url.pathname === "/api/mereni") return collect(request, env, url);
      if (url.pathname === "/api/kurzy" && (tool.slug === "prevody-men" || catalog)) {
        return getExchangeRates();
      }
      if (url.pathname === "/manifest.webmanifest") return webManifest(tool);
      if (url.pathname === "/sw.js") return serviceWorker(tool, env);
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
function renderToolPage(tool, url) {
  const embed = url.searchParams.get("embed") === "1";
  const description = tool.slug === "nastroje" ? `${TOOLS.length} online nástrojů a služeb Indigo Studio s interaktivními náhledy.` : tool.description;
  const head = `<link rel="manifest" href="/manifest.webmanifest">\n  <meta name="theme-color" content="${BRAND}">`;
  const html = toolsPage
    .replaceAll("__TITLE__", escapeHtml(tool.title))
    .replaceAll("__DESCRIPTION__", escapeHtml(description))
    .replace("__EMBED_CLASS__", embed ? "embed" : "")
    .replace("__HEAD_EXTRA__", head)
    .replace("__CATALOG__", tool.slug === "nastroje" ? renderToolCatalog() : "")
    .replace("__CATALOG_NAV__", tool.slug === "nastroje" ? renderToolNav() : "")
    .replaceAll("__OG_IMAGE__", `https://${tool.slug}.indigostudio.cz/tools/og/${tool.slug}.png`)
    .replaceAll("__OG_ALT__", escapeHtml(`${tool.title} — online nástroj Indigo Studio`))
    .replace("__STRUCTURED_DATA__", structuredData(tool, description))
    .replaceAll("__SLUG__", tool.slug);
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      ...(embed ? EMBED_HEADERS : SECURITY_HEADERS),
    },
  });
}

// Manifest instalovatelné aplikace: přehled (se zkratkami na nástroje s PWA) nebo jeden nástroj.
function webManifest(tool) {
  const catalog = tool.slug === "nastroje";
  const icons = [
    { src: "/tools/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/tools/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/tools/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ];
  const manifest = {
    id: "/",
    name: catalog ? "Online nástroje — Indigo Studio" : `${tool.title} — Indigo Studio`,
    short_name: catalog ? "Nástroje" : tool.title,
    description: catalog ? "Praktické nástroje Indigo Studio, i bez připojení." : tool.description,
    lang: "cs",
    dir: "ltr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: PAPER,
    theme_color: BRAND,
    categories: ["utilities", "productivity"],
    icons,
  };
  if (catalog) {
    manifest.shortcuts = APP_SHORTCUTS.map(slug => ({ name: TOOL_BY_SLUG.get(slug).title, url: `/${slug}`, icons: [icons[0]] }));
  }
  return new Response(JSON.stringify(manifest), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600", ...SECURITY_HEADERS },
  });
}

// Service worker aplikace. Stránky: nejdřív síť (vždy čerstvé), bez připojení uložená verze.
// Statika: kopie z instalace; každé nasazení má vlastní mezipaměť (id verze Workeru), takže
// nový service worker stáhne novou statiku a starou smaže. /api/ jde vždy na síť: kurzy si
// nástroj ukládá sám i s datem, aby uměl říct, jak jsou staré.
function serviceWorker(tool, env) {
  const version = env.CF_VERSION_METADATA?.id || "dev";
  const catalog = tool.slug === "nastroje";
  const slugs = catalog ? TOOLS.map(([slug]) => slug).filter(slug => slug !== "nastroje") : [tool.slug];
  const pages = catalog ? ["/", ...slugs.map(slug => `/${slug}`)] : ["/"];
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
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://${hostname}/</loc></url></urlset>`, {
    headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=86400", ...SECURITY_HEADERS },
  });
}

const CATALOG_NAMES = new Map([...TOOLS.map(([slug, title]) => [slug, title]), ["ceska-republika", "Česká republika"]]);

function renderToolCatalog() {
  return TOOL_CATALOG.map(([group, slugs]) => `<section class="catalog-section"><h2>${escapeHtml(group)}</h2><div class="catalog-grid">${slugs.map(slug => {
    const title = CATALOG_NAMES.get(slug);
    const url = `https://${slug}.indigostudio.cz/`;
    // nástroje se v přehledu načítají z jeho vlastní adresy: fungují offline a sdílí s ním úložiště
    const preview = TOOL_BY_SLUG.has(slug) ? `/${slug}?embed=1` : `${url}?embed=1`;
    return `<article class="catalog-card" id="${slug}"><div class="catalog-card-head"><h3>${escapeHtml(title)}</h3><a href="${url}" aria-label="Otevřít ${escapeHtml(title)} samostatně">Otevřít <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 15 15 5M8 5h7v7"/></svg></a></div><iframe src="${preview}" title="${escapeHtml(title)} — živý náhled" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="clipboard-write; bluetooth; autoplay" sandbox="allow-scripts allow-same-origin allow-forms allow-downloads"></iframe></article>`;
  }).join("")}</div></section>`).join("");
}

// Svislá lišta pro rychlý přesun mezi kartami; skupiny odděluje mezera.
function renderToolNav() {
  return `<nav class="rail" aria-label="Rychlá navigace mezi nástroji"><ol>${TOOL_CATALOG.map(([group, slugs]) => `<li><ol aria-label="${escapeHtml(group)}">${slugs.map(slug => `<li><a href="#${slug}"><span>${escapeHtml(CATALOG_NAMES.get(slug))}</span></a></li>`).join("")}</ol></li>`).join("")}</ol></nav>`;
}

function structuredData(tool, description) {
  const url = `https://${tool.slug}.indigostudio.cz/`;
  const publisher = { "@type": "Organization", name: "Indigo Studio", url: "https://indigostudio.cz/" };
  const data = tool.slug === "nastroje" ? {
    "@context": "https://schema.org", "@type": "CollectionPage", name: tool.title, description, url,
    inLanguage: "cs-CZ", publisher,
    mainEntity: { "@type": "ItemList", itemListElement: TOOL_CATALOG.flatMap(([, slugs]) => slugs).map((slug, index) => ({
      "@type": "ListItem", position: index + 1, name: slug === "ceska-republika" ? "Česká republika" : TOOLS.find(item => item[0] === slug)?.[1], url: `https://${slug}.indigostudio.cz/`,
    })) },
  } : {
    "@context": "https://schema.org", "@type": "WebApplication", name: tool.title, description, url,
    inLanguage: "cs-CZ", browserRequirements: "Moderní webový prohlížeč", applicationCategory: "UtilitiesApplication",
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
