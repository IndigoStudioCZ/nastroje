<p align="center">
  <a href="https://nastroje.indigostudio.cz"><img src="https://raw.githubusercontent.com/IndigoStudioCZ/nastroje/main/docs/screenshot.png" width="800" alt="Calculator and Percentages tools as live previews on nastroje.indigostudio.cz"></a>
</p>

<h1 align="center">Online nástroje</h1>

<p align="center">
  35 small, free online tools by <a href="https://indigostudio.cz">Indigo Studio</a>, each on its own subdomain.<br>
  No sign-up, no ads, no cookies. Everything runs in your browser.
</p>

<p align="center">
  <a href="https://nastroje.indigostudio.cz"><strong>nastroje.indigostudio.cz</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/IndigoStudioCZ/nastroje/actions/workflows/ci.yml"><img src="https://github.com/IndigoStudioCZ/nastroje/actions/workflows/ci.yml/badge.svg" alt="CI/CD status" align="center"></a>
</p>

The tools speak Czech and cover everyday jobs: calculations, conversions, money, dates, text, images and a few browser and device checks. The overview at [nastroje.indigostudio.cz](https://nastroje.indigostudio.cz) shows every tool as a live preview, so you can use it without leaving the page. A directory of Czech public and commercial online services comes along at [ceska-republika.indigostudio.cz](https://ceska-republika.indigostudio.cz).

## The tools

| Group | Tool | What it does |
| --- | --- | --- |
| **Directories** | [Česká republika](https://ceska-republika.indigostudio.cz) | Czech government services, health and commercial insurers, transport, carriers and streaming in one place |
| **Calculations** | [Kalkulačka](https://kalkulacka.indigostudio.cz) | Quick calculations right in the browser |
| | [Procenta](https://procenta.indigostudio.cz) | Percentages, percentage change and ratios |
| | [Trojčlenka](https://trojclenka.indigostudio.cz) | Rule of three, direct and inverse proportion |
| | [DPH](https://dph.indigostudio.cz) | Add or remove Czech VAT |
| | [Spropitné](https://spropitne.indigostudio.cz) | Split the bill and work out the tip |
| **Conversions** | [Převody jednotek](https://prevody-jednotek.indigostudio.cz) | Length, weight, volume, area and temperature |
| | [Převody měn](https://prevody-men.indigostudio.cz) | Indicative currency conversion with ECB reference rates |
| | [Časová pásma](https://casova-pasma.indigostudio.cz) | The time in cities around the world |
| | [Velikosti oblečení](https://velikosti-obleceni.indigostudio.cz) | Indicative conversion of common clothing sizes |
| **Work and money** | [Čistá mzda](https://cista-mzda.indigostudio.cz) | Indicative Czech net salary for 2026 |
| | [Hodinová sazba](https://hodinova-sazba.indigostudio.cz) | Turn a monthly target into an hourly rate |
| | [Fakturace](https://fakturace.indigostudio.cz) | A simple invoice to print or save as PDF |
| | [Úroky](https://uroky.indigostudio.cz) | Simple and compound interest |
| | [Splátky](https://splatky.indigostudio.cz) | Indicative monthly loan repayment |
| **Time and planning** | [Kalendář](https://kalendar.indigostudio.cz) | A clear monthly calendar |
| | [Datum](https://datum.indigostudio.cz) | The difference between two dates, or a date moved by days |
| | [Pracovní dny](https://pracovni-dny.indigostudio.cz) | Working days between two dates |
| | [Odpočet](https://odpocet.indigostudio.cz) | Countdown to a chosen day and time |
| | [Stopky](https://stopky.indigostudio.cz) | A stopwatch with laps |
| | [Časovač](https://casovac.indigostudio.cz) | A timer that alerts you when the time is up |
| **Text and content** | [Počítadlo slov](https://pocitadlo-slov.indigostudio.cz) | Words, characters, sentences and reading time |
| | [Formátování textu](https://formatovani-textu.indigostudio.cz) | Letter case, spaces and line breaks |
| | [QR kód](https://qr-kod.indigostudio.cz) | A QR code for a link or a short text |
| | [Generátor hesel](https://generator-hesel.indigostudio.cz) | Strong passwords generated on your device |
| **Web and files** | [Barvy](https://barvy.indigostudio.cz) | Colors, shades and their HEX, RGB and HSL codes |
| | [Kontrast](https://kontrast.indigostudio.cz) | Readability of two colors against WCAG |
| | [Úpravy obrázku](https://upravy-obrazku.indigostudio.cz) | Rotate, crop, resize or convert an image |
| | [Rozměry obrázku](https://rozmery-obrazku.indigostudio.cz) | Dimensions and aspect ratio of an image |
| | [Komprese obrázku](https://komprese-obrazku.indigostudio.cz) | Make an image smaller |
| | [EXIF fotografií](https://exif.indigostudio.cz) | Read and edit EXIF data in a photo |
| | [Metadata souboru](https://metadata.indigostudio.cz) | Basic details and metadata of any file |
| **Development and devices** | [Převod formátů](https://prevod-formatu.indigostudio.cz) | Convert data between JSON, YAML, CSV, XML and more |
| | [Prohlížeč a zařízení](https://prohlizec.indigostudio.cz) | What your browser knows about your device and which features it supports |
| | [Bluetooth](https://bluetooth.indigostudio.cz) | Scan for Bluetooth LE devices and read their data |
| **Fun** | [Klakson](https://klakson.indigostudio.cz) | Honk like a car, a truck, a train, a ship or a vintage klaxon |

## How it works

- **One Worker, 37 domains.** A single [Cloudflare Worker](https://developers.cloudflare.com/workers/) answers on the overview, every tool and the directory. It picks the page by hostname from [`src/tools-data.js`](src/tools-data.js).
- **Server-rendered shell, tool in the browser.** The Worker fills a shared HTML shell with the tool's title, description, share image and structured data. [`public/tools/app.js`](public/tools/app.js) then builds the tool itself.
- **Live previews.** The overview embeds each tool with `?embed=1`. Only the overview may frame them (`Content-Security-Policy: frame-ancestors`), and the embedded copies are kept out of search results.
- **Private by design.** What you type and the files you open in the image, EXIF and metadata tools never leave your device. The only data request is the currency converter's exchange rates: the Worker fetches the ECB reference rates.
- **Counting without tracking.** [`src/mereni.js`](src/mereni.js) adds daily totals to the same EU database as the [indigostudio.cz](https://indigostudio.cz) website: page opens, rough device and source, how often a tool was actually used and how often it was opened as an installed app. No cookies, no identifiers, no IP addresses. Browsers with Global Privacy Control or Do Not Track are not counted, and neither is anyone who opted out on the website.
- **Tool core (stage 1 prototype).** DPH, Časovač and Převody měn keep their logic apart from the page in [`public/tools/core/<slug>/`](public/tools/core): `logic.js` (pure functions), `manifest.json` (typed inputs and outputs in JSON Schema, actions, offline mode) and `vectors.json` (test cases). The page remembers inputs on the device and carries them in the address, for example `dph.indigostudio.cz/?castka=1000&sazba=12`. The Swift package in [`native/apple/`](native/apple) implements the same logic for Apple apps and widgets and must pass the same test cases.
- **Installable and offline.** The overview and those three tools are installable apps with a service worker generated by the Worker. The three tools also run under the overview (`nastroje.indigostudio.cz/dph`, canonical URL stays on the subdomain), so the installed overview has them offline and in one storage. VAT rates are reference data in [`public/tools/data/`](public/tools/data), not code.
- **No build step.** Plain HTML, CSS and JavaScript, no frameworks and no runtime dependencies. Wrangler is the only development dependency.

## Run it locally

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
npm run dev                                             # the overview on http://localhost:8787
npx wrangler dev --local-upstream dph.indigostudio.cz   # one tool, here DPH
npm test                                                # tool core against its test cases
npm run check                                           # what CI runs before every deploy
npm run a11y                                            # accessibility of every page (needs Chrome)
(cd native/apple && swift test)                         # the Swift core against the same test cases (macOS)
```

`wrangler dev` serves one hostname at a time, and the Worker chooses the page by hostname. The overview embeds the tools from production, so open a single tool with `--local-upstream` while you work on it.

`npm run dev` on the overview also serves every tool under `/<slug>` (`/en/<slug>`, `/vi/<slug>`), with the service worker. The service worker cache is called `nastroje-dev` locally, so after changing a file clear it in DevTools (Application → Storage) or open a private window. `npm run check` verifies that the domains in `wrangler.toml`, the catalog and the share images match `src/tools-data.js`, checks the syntax of the scripts, and starts the Worker locally on all 37 hostnames.

## Add a tool

Every tool is a small, self-contained miniapp. Its files:

| File | What it holds |
|---|---|
| `public/tools/ui/<slug>.js` | The web interface: `export default async function` that renders into `root` from [`kit.js`](public/tools/kit.js). No calculations here. |
| `public/tools/core/<slug>/logic.js` | Pure functions: no DOM, no network, no clock (the caller passes `now`), no randomness unless injected. The same logic is rewritten natively (Swift, Kotlin) and checked by the vectors. |
| `public/tools/core/<slug>/manifest.json` | Typed inputs and outputs (JSON Schema, Czech deep-link names in `x-param`), callable `actions`, `state` (`persist`, `sensitive`), `offline` (`full`, `cached-data`, `none`), `referenceData`, `permissions`, `widget` (`full`, `presets`, `alternative`, `none`). |
| `public/tools/core/<slug>/vectors.json` | Shared test cases `{ tool, note, tolerance, cases: [{ name, fn, args, expect }] }` that every implementation must pass. Cover edge cases, not just the happy path. |
| `public/tools/core/<slug>/texts.json` | Every user-facing string in `cs`, `en` and `vi` with the same keys; placeholders as `{name}`. Vietnamese is formal (Quý khách), English is plain American English. |
| `public/tools/data/<id>.json` | Reference data (rates, holidays, size tables): `id`, `title`, `version`, `validFrom`, `source`, then the data. Updating data never needs a code change. |

Steps:

1. **[`src/tools-data.js`](src/tools-data.js):** add `[slug, title, description]` to `TOOLS`, English and Vietnamese to `TOOL_I18N`, and the slug to a group in `TOOL_CATALOG`. List the tool's extra files (logic, manifest, texts, data, libraries) in `TOOL_FILES` so the installed app has them offline; `npm run check` fails if one is missing.
2. **The files above.** Start from [`ui/dph.js`](public/tools/ui/dph.js) and [`core/dph/`](public/tools/core/dph/): `toolState('<slug>')` gives the state from defaults ← saved ← deep link and `save(state)` stores it after the first user action; `texts('<slug>')` returns `t(key, vars)`; `memoryNote(key)` adds the "Forget" link. Format numbers and dates with `nf`, `money` and `locale` from `kit.js`, never a hard-coded `cs-CZ`.
3. **Sensitive tools** (passwords, file contents) set `"state": { "persist": false, "sensitive": true }` and never store input.
4. **[`wrangler.toml`](wrangler.toml):** add `{ pattern = "<slug>.indigostudio.cz", custom_domain = true }`.
5. **`npm run og`:** generate the share image `public/tools/og/<slug>.png`. It needs `rsvg-convert` (on macOS `brew install librsvg`).
6. **`node scripts/registry.mjs`** updates [`public/tools/registry.json`](public/tools/registry.json), the list of tools and their actions for the native apps; after changing colours in `style.css` run `node scripts/tokens.mjs` (see [DESIGN.md](DESIGN.md)).
7. **`npm test`** (vectors, manifests, translations, reference data), **`npm run check`** and **`npm run a11y`**, then open a pull request. The deploy creates the DNS record and the certificate for the new subdomain.

## Notes for maintainers

- **Brand colors:** the default accent is Indigo `#2A018A` from the Indigo Studio logo. Tool groups keep their own accents. The mark in the top bar is `public/logo-mark.svg` used as a CSS mask, so it takes the `--brand` color (light indigo `#B899FF` on the dark tools).
- **Čistá mzda** (net salary) covers a standard employment contract in the Czech Republic for 2026. The rates and thresholds are reference data, one file per year ([`cz-mzda-2027.json`](public/tools/data/cz-mzda-2027.json)). For a new year, add `cz-mzda-<year>.json`, the year to `year.enum` in the manifest and the file to `TOOL_FILES`, ideally in autumn once the government sets the average wage. Users can pick the year; by default the tool uses the latest year that has started. The same goes for VAT (`cz-dph.json`) and public holidays (`cz-svatky.json`).
- **Převody měn** shows the date of the ECB reference rates it used. The ECB publishes them on working days.
- **EXIF fotografií** reads and writes JPEG metadata without libraries ([`public/tools/core/exif/logic.js`](public/tools/core/exif/logic.js)) and copies the manufacturer's MakerNote unchanged.
- **Bluetooth** relies on Web Bluetooth, which only Chrome and Edge support. The overview allows it in the preview with `allow="bluetooth"`.
- **Layout** follows the width of `.tool` through container queries, not the window, so short fields stay in columns even in a narrow card. Each preview reports its height to the overview with `postMessage`, so the cards grow without scrollbars.
- **The rail** on the right of the overview has a dot for every card (`renderToolNav` in the Worker). Cards have anchors by slug, for example `#klakson`.
- **Česká republika:** after you edit the links in [`src/ceska-republika-data.js`](src/ceska-republika-data.js), check that the target addresses still work.

## iOS app

`native/ios/` is the Indigo Tools app for iPhone and iPad (iOS 17+, bundle `cz.indigostudio.nastroje`, team `C8W48M2X85`). It lists every tool from `registry.json` by group, with search, in the device language (same rule as the web: cs and sk in Czech, vi in Vietnamese, everything else in English).

- **Native tools:** DPH, Časovač and Převody měn use `IndigoToolsCore` from `native/apple`. The timer schedules a local notification for its end, so it survives closing the app. Exchange rates come from `nastroje.indigostudio.cz/api/kurzy` and are cached for offline use.
- **Other tools:** a web view of `nastroje.indigostudio.cz/<slug>` (or `/en/`, `/vi/`) with the site header and footer hidden. One app-bound domain means one storage and a working service worker, so inputs are remembered and tools work offline after the first visit. Links elsewhere open in Safari, downloads open the share sheet. Bluetooth is hidden: there is no Web Bluetooth on iOS.
- **Shared data:** texts, VAT rates, the registry and colours are bundled straight from `public/tools`, so the app and the web cannot drift apart. A new tool appears in the app after the next build; give it an SF Symbol in `Tool.symbols` (a test checks it).

```bash
cd native/ios && xcodegen generate                       # after changing project.yml
xcodebuild -project native/ios/IndigoTools.xcodeproj -scheme IndigoTools -destination 'platform=iOS Simulator,name=iPhone 17' test
native/ios/scripts/archive.sh --upload                   # signed build to App Store Connect / TestFlight
native/ios/scripts/make-icon.sh                          # app icon from the studio logo mark
```

The build number is the date and time. The App Store Connect app record must exist before the first upload (the API cannot create it). Xcode Cloud is not set up yet: the first workflow can only be created in Xcode (Product → Xcode Cloud → Create Workflow).

## Deployment

[GitHub Actions](.github/workflows/ci.yml) runs on every push and pull request:

- **Every push and pull request:** `npm test`, `npm run check` and `wrangler deploy --dry-run`.
- **Pull requests only:** accessibility of every page (`npm run a11y`) and the Swift core against the shared test cases.
- **Push to `main`, including a merged pull request:** `wrangler deploy` to the *production* environment. Deploys run one after another, never in parallel.

Pull requests are merged with **Rebase and merge**. Merge commits and squashing are turned off and `main` requires a linear history.

The deploy job reads two repository secrets: `CLOUDFLARE_ACCOUNT_ID`, and `CLOUDFLARE_API_TOKEN` created from the *Edit Cloudflare Workers* template and limited to the `indigostudio.cz` zone.

## Project structure

```
src/
  worker.js                  routing by hostname, page rendering, app manifest, service worker, exchange rates
  mereni.js                  counting without cookies or identifiers
  tools-data.js              slugs, titles, descriptions and catalog groups
  tools.page.html            HTML shell shared by the overview and every tool
  ceska-republika-data.js    links in the Czech services directory
  ceska-republika.page.html  the directory page
public/
  tools/app.js               loader: picks ui/<slug>.js, embed height, offline, measurement
  tools/kit.js               shared helpers for tool UIs (fields, results, state, texts, plurals)
  tools/ui/<slug>.js         one tool's interface (DOM only)
  tools/style.css            shared styles; palettes per tool (see DESIGN.md)
  tools/design/tokens.json   palettes for the native apps, generated from style.css
  tools/qr.js, js-yaml.js    third-party code used by single tools
  tools/core/<slug>/         pure logic, manifest, test cases and texts (cs, en, vi) of every tool
  tools/core/manifest.js     defaults, input checks and deep links from a manifest
  tools/data/                reference data with source and validity (VAT, payroll, holidays, sizes)
  tools/icons/               app icons
  tools/fonts/               DM Sans and Literata
  tools/og/                  share images, one per subdomain
  ceska-republika/           directory styles and search
native/apple/                Swift package with the same tool logic, tested against vectors.json
native/ios/                  iPhone and iPad app (XcodeGen project, see “iOS app”)
tests/core.test.js           tool core tests (npm test)
scripts/
  check.mjs                  checks run by CI
  generate-tool-og.mjs       regenerates the share images
wrangler.toml                Worker configuration and all 37 domains
```

## Third-party code and fonts

- [QR Code Generator for JavaScript](public/tools/qr.js) by Kazuhiko Arase, [MIT](public/tools/qr-LICENSE.txt). “QR Code” is a registered trademark of DENSO WAVE INCORPORATED.
- [js-yaml 4.3.2](public/tools/js-yaml.js) by Vitaly Puzrin, [MIT](public/tools/js-yaml-LICENSE.txt).
- [DM Sans](public/tools/fonts/dm-sans-LICENSE.txt) and [Literata](public/tools/fonts/literata-LICENSE.txt), SIL Open Font License 1.1.

---

<p align="center">
  Made in Prague by <a href="https://indigostudio.cz">Indigo Studio</a>. The tools started inside the <a href="https://github.com/junkycoder/indigostudio.cz">indigostudio.cz</a> website and moved here with their history.
</p>
