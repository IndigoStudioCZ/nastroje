# Design system

How Indigo Studio tools look, read and behave, on the web today and in the native apps later. The web implementation is [`public/tools/style.css`](public/tools/style.css) and [`public/tools/kit.js`](public/tools/kit.js); this page is the contract the native apps follow.

## Tokens

Each tool has one palette, resolved in [`public/tools/design/tokens.json`](public/tools/design/tokens.json):

| Token | Use |
|---|---|
| `paper` | Page background |
| `surface` | Panels, inputs |
| `ink` | Text |
| `muted` | Labels, hints, secondary text |
| `line` | Borders, dividers |
| `accent` | Primary buttons, active tabs, focus ring, links on hover |
| `onAccent` | Text on `accent` |
| `wash` | Secondary buttons, hover and focus glow |
| `brand` | The Indigo Studio mark (`#2A018A`, light `#B899FF` on dark palettes) |
| `radius` | Panel corners (16 px) |
| `scheme` | `light` or `dark`. A tool keeps its palette regardless of the system setting; Kalkulačka, Stopky and Časovač are dark on purpose. |

Typography: DM Sans for everything, Literata (500–600) for the page title and panel headings. The page title scales with `clamp(2.75rem, 7vw, 5.6rem)`; results use tabular figures.

`style.css` is the source of truth. After changing a palette run `node scripts/tokens.mjs`; `npm run check` fails if `tokens.json` is out of date or if a palette drops below the contrast minimums: text 4.5 : 1 on `paper` and `surface` (`ink`, `muted`), 4.5 : 1 for `onAccent` on `accent`, 3 : 1 for `accent` against `surface`.

## Components

| Component | Web (`kit.js` / class) | Rules |
|---|---|---|
| Panel | `panel(html)` / `.panel` | One panel per task. A second panel for secondary options or output. |
| Field | `field(id, label, value, type)` / `.field` | Always a visible label above the control. Number fields use `type="number"` and accept a decimal comma. |
| Select | `select(id, label, options)` | Same as a field. Options come from texts or reference data, never hard-coded in another language. |
| Tabs (mode switch) | `.tabs` with `<button aria-pressed>` | Two to four modes. The active one has `.active` and `aria-pressed="true"`. |
| Result | `result()` + `out(value, detail)` / `.result` with `role="status"` | One large value, then a breakdown of `row(name, value)`. Updates as the user types, no submit button. |
| Note | `.note` (under the panel), `.hint` (small, inside) | Sources and validity of reference data go here, with a link to the source. |
| Buttons | `.button`, `.button.secondary` | One primary action per panel. At least 44 px tall. |
| Memory note | `memoryNote(key)` | Every tool that stores input shows "Remembered only in this browser … Forget". |

## Behaviour

- **State:** defaults ← saved on the device ← deep link (`toolState`). Nothing is saved until the user acts. Sensitive tools (passwords, file contents) save nothing and keep no history.
- **Deep links:** only non-default values, Czech parameter names (`?castka=1000&sazba=12`), the same in every language.
- **Offline:** every tool works without a connection once installed. Tools with external data show the date of the data and say when it is old.
- **Language:** all text comes from `core/<slug>/texts.json`. Numbers, money, dates and plurals go through `Intl` with the page locale (`nf`, `money`, `locale`, `Intl.PluralRules`). Tools bound to Czech law say so in English and Vietnamese.

## Accessibility

Target WCAG 2.2 AA. `npm run a11y` checks every page in all languages, and a manual audit covers what a script cannot (screen reader output, focus order, wording).

- Every control has a visible label, every button and link a name; icons are `aria-hidden`.
- Interactive targets are at least 24 × 24 px (44 px for buttons and tabs). The overview rail is the one documented exception.
- Focus is always visible: a 3 px `accent` outline.
- Results are announced through `role="status"`; running clocks use `role="timer"`.
- State is never shown by colour alone (contrast pass/fail has text, active tabs have `aria-pressed`).
- Animations respect `prefers-reduced-motion`.

## Copy

Short and plain. No exclamation marks, no emoji. Czech addresses the user formally (vykání), Vietnamese formally ("Quý khách"), English plainly in American spelling.

## Native mapping (stage 3)

| Web | SwiftUI | Jetpack Compose |
|---|---|---|
| Panel | `GroupBox` / `Form` section | `Card` |
| Field with label | `LabeledContent` + `TextField` | `OutlinedTextField` with `label` |
| Tabs | `Picker(.segmented)` | `SegmentedButton` |
| Result | `Text` with `.accessibilityAddTraits(.updatesFrequently)` | `Text` with `liveRegion = Polite` |
| Tokens | `Color` assets from `tokens.json` | `ColorScheme` from `tokens.json` |
