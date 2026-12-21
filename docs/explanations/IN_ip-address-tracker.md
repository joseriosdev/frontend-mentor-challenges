## Summary

An IP address tracker built with React 19, TypeScript, Vite, Tailwind CSS v4 and Leaflet. On load it shows your own public IP, its location, timezone and ISP, and drops a custom pin on an OpenStreetMap map. You can search for any IP (v4 or v6) or domain. The brief suggests IPify, which needs an API key that would end up in the committed `dist/`. The app uses two keyless HTTPS APIs instead: **ipwho.is** for geolocation and **Google DNS-over-HTTPS** to turn a domain into an IP.

The main things to take away:

- React 19's **`use()` + `<Suspense>` + `useTransition`**, used to fetch data without a single `useEffect`
- wrapping a **non-React library (Leaflet)** by hand, with effects and cleanup
- **adapters and type guards** for untrusted JSON
- **Result types** instead of thrown errors
- **discriminated unions** checked exhaustively by the compiler

### Stack

- React 19 + TypeScript, built with Vite
- Tailwind CSS v4, Rubik from Google Fonts
- Leaflet with OpenStreetMap for the map
- **APIs:** ipwho.is (geolocation) and Google DNS-over-HTTPS (domain to IP)
- **Tests:** Vitest (unit) and Playwright (browser, Chromium)
- **Linting:** Oxlint

### Flow Diagram

```mermaid
flowchart TD
  load["Page load"] -->|"lookup: self"| ipwho(["ipwho.is API"])
  form["SearchForm"] --> parse{"parseQuery()"}
  parse -->|"empty or invalid"| inline["Inline error, no request"]
  parse -->|"same as last success"| result
  parse -->|"IP"| ipwho
  parse -->|"domain"| dns(["Google DNS-over-HTTPS API"])
  dns -->|"first A record"| ipwho
  dns -->|"no A record"| result
  ipwho -->|"checked JSON or error"| result["TrackerState promise: result, lastGood, query"]
  result -->|"use(promise): pending"| wait["First load: skeleton. Search: old card, faded"]
  wait -->|"resolved"| ok{"Success?"}
  ok -->|"yes"| show["InfoCard updates, map pin moves"]
  ok -->|"no"| fail["Friendly message, map keeps lastGood"]
  show --> form
  fail --> form
```

## The Flow

```
main.tsx ─ createRoot ─ <StrictMode><App/>
   App ─ <header> (pattern bg + h1) + <main><Tracker/>
      Tracker ─ useState(() => lookup({kind:'self'}, …))  ← promise created ONCE
         ├─ overlay: <SearchForm/> + <Suspense fallback=<InfoCard loading/>> <CardResult/>
         └─ <Suspense fallback=grey box> <MapResult/> → <LocationMap/> (Leaflet)
```

1. **Page load.** `Tracker`'s lazy `useState` initializer calls `lookup({ kind: 'self' }, …)`, which starts `fetchLocation`. That calls `https://ipwho.is/` with no IP, so ipwho.is answers for the caller. The *promise* is stored in state, not the data.
2. **First render.** `CardResult` and `MapResult` both call `use(promise)`. The promise is still pending, so React **suspends** them and shows the nearest `<Suspense>` fallbacks: a skeleton card and a grey map box.
3. **The promise resolves** to a `TrackerState` (`{ result, lastGood, query }`). React renders again:
   - the card shows the 4 facts;
   - `LocationMap` mounts and Leaflet creates the map (effect 1);
   - a second effect places the pin and centres the map so that the pin sits in the **visible part below the card**.
4. **The user searches.**
   - `SearchForm` parses the text with `parseQuery`. Empty or invalid text shows an inline error, and **no request** is sent.
   - A valid query (`ip` or `domain`) goes to `onSearch`.
   - `Tracker` builds the next promise, chained on the previous one, inside `startTransition`. Thanks to the transition, React **keeps the old card on screen**, faded to 60% (`isPending`), instead of going back to the skeleton.
5. **The lookup.**
   - A **domain** makes two requests in a row: DNS first (`dns.google/resolve?name=…&type=A`, taking the first A record), then ipwho.is with that IP.
   - An **IP** makes one request.
   - Repeating the last successful query makes **zero** requests.
6. **The result.**
   - **Success:** the card updates and the pin moves (Leaflet animates, unless the user prefers reduced motion).
   - **Failure:** the card shows a friendly message, and the map **keeps the last good location**, because `lastGood` is kept by `nextState`. This covers an invalid IP, a reserved range, a domain with no A record, a 429 rate limit and network errors.

There is no storage: every state lives in memory, inside one promise.

## Files Changed

All paths are under `docs/intermediate/ip-address-tracker/`.

### App shell

**index.html** (new)
Vite's entry: title, meta description, favicon, Rubik from Google Fonts, `<div id="root">` and `/src/main.tsx`.

**src/main.tsx** (new)
Mounts `<App/>` inside `<StrictMode>` and imports the global CSS.

**src/App.tsx** (new)
Page layout only: the header with its background pattern and the `h1`, and the `main` that holds `Tracker`.

### Components

**src/components/Tracker.tsx** (new)
The **owner of the state**. It creates the lookup promise, runs searches in a transition and places the two `<Suspense>` boundaries.

**src/components/SearchForm.tsx** (new)
The controlled input and submit button. It validates input before anything reaches the network and shows the inline error.

**src/components/InfoCard.tsx** (new)
The white card with its four states: loading skeleton, data, error and pending (faded). It is a presentational component.

**src/components/LocationMap.tsx** (new)
A React wrapper around plain Leaflet: it creates the map once, follows the `lat`/`lng` props and centres the pin below the overlay.

**src/components/ArrowIcon.tsx** (new)
The arrow icon as inline SVG with `stroke="currentColor"`, so it takes the button's colour.

### Logic (`src/lib/`, pure TypeScript with no React)

**types.ts** (new)
Every shape in one place: the query union, the API responses, the app's own `LocationInfo`, the error kinds, `LookupResult` and `TrackerState`.

**query.ts** (new)
`parseQuery` turns free text into `ip`, `domain`, `empty` or `invalid`. It also has `isIPv4`, a pragmatic `isIPv6` and `toHost`, which strips the scheme, path and port from a pasted URL. `sameQuery` compares two queries.

**ipwho.ts** (new)
The **adapter** for ipwho.is: its URL, its response type guard, its mapping to `LocationInfo` and its error texts.

**dns.ts** (new)
The adapter for Google DNS-over-HTTPS: its URL, its type guard and `pickIpFromDns`, which skips CNAME hops.

**lookup.ts** (new)
The **only module that does I/O**: `fetchLocation` chains DNS and ipwho.is and turns every failure into a value. It also has `errorMessage`.

**state.ts** (new)
`INITIAL_STATE` and `nextState`, the pure rule "a failure keeps the last good location".

**format.ts** (new)
Builds the card text, for example "Brooklyn, New York 10001" and "UTC -05:00", with "—" for missing data.

### Styles

**src/styles/global.css** (new)
- Tailwind's import.
- The design tokens in `@theme`, with the default palette removed.
- The responsive header background.
- Leaflet style tweaks.

### Tests

**src/lib/query.test.ts** and **api.test.ts** (new)
7 unit tests in total, on the pure logic only.

**tests/e2e/fixtures.ts** and **tracker.spec.ts** (new)
3 Playwright tests. ipwho.is, DNS and the map tiles are mocked with `page.route`.

### Config

**vite.config.ts**, **playwright.config.ts**, **.oxlintrc.json**, **tsconfig\*.json** and **package.json** (new)
Build, test and lint config (see Tooling & Commands).

**Root .gitignore** (modified)
`!` rules so this project's `package.json`, lock file, tsconfigs and `.oxlintrc.json` are committed.

### Showcase

**docs/assets/rawProjectsData.json** and the root **README.md** (modified)
The showcase card (first in Intermediate) and the README row.

### Binaries and generated files

- **Binaries:** `src/assets/pattern-bg-mobile.png`, `pattern-bg-desktop.png`, `icon-location.svg` and `public/favicon-32x32.png`.
- **Generated:**
  - `dist/` is generated by `npm run build` and committed, because Netlify runs no build.
  - `package-lock.json` is generated by `npm install`.

## Code Walkthrough

### 1. Data fetching with a promise in state + `use()`

- Where: [Tracker.tsx:11-18](docs/intermediate/ip-address-tracker/src/components/Tracker.tsx#L11-L18) and [Tracker.tsx:49-64](docs/intermediate/ip-address-tracker/src/components/Tracker.tsx#L49-L64)
- What it does: keeps **one promise** in state that resolves to the next `TrackerState`. Components read it with `use()`.

```tsx
const [statePromise, setStatePromise] = useState(() =>
  lookup({ kind: 'self' }, Promise.resolve(INITIAL_STATE)),
)
const [isPending, startTransition] = useTransition()

function handleSearch(query: LookupQuery) {
  startTransition(() => setStatePromise(lookup(query, statePromise)))
}
```

- How it works:
  - `use(promise)` needs the **same promise object** on every render; a new one each render would suspend forever. That's why the promise is created only in the lazy initializer, which runs once, or in an event handler, and never in the component body.
  - Each `lookup` is chained on the previous promise (`prev.then(...)`), because the next state needs the previous `lastGood`.
  - The handler passes `statePromise` directly instead of an updater (`set(p => lookup(query, p))`). Updaters must be **pure**, and StrictMode calls them twice in dev, which would fire two fetches.
  - `startTransition` marks the update as non-urgent, so React keeps showing the old UI (`isPending = true`) instead of the Suspense fallback.
- Why this way: it is the React 19 "render-as-you-fetch" style, with no `useEffect` + `useState(loading)` + `useState(error)` trio and no race conditions. The newest transition always wins. A library like TanStack Query adds caching and retries, but for one query at a time this is enough and teaches what such libraries do underneath.

### 2. Skipping repeated searches without a ref

- Where: [Tracker.tsx:12-17](docs/intermediate/ip-address-tracker/src/components/Tracker.tsx#L12-L17)

```tsx
return prev.then(async (state) => {
  if (state.result.ok && state.query && sameQuery(query, state.query)) return state
  return nextState(state, await fetchLocation(query), query)
})
```

- The query that produced a result is **stored in the state** (`TrackerState.query`). The check happens inside the promise chain, once the previous lookup has finished.
- A first version kept the last query in a `useRef`. Oxlint's React rules rejected it, because `lookup` also runs from the lazy initializer, which runs *during render*, and refs must not be written during render.
- Storing the query in the state made the check pure, and it fixed a subtle case too: after a **failure**, the same query runs again, so it works as a retry.

### 3. One promise, two Suspense boundaries

- Where: [Tracker.tsx:22-47](docs/intermediate/ip-address-tracker/src/components/Tracker.tsx#L22-L47) and [Tracker.tsx:66-81](docs/intermediate/ip-address-tracker/src/components/Tracker.tsx#L66-L81)
- The card lives in the absolutely positioned overlay and the map lives below it, so they can't share one `<Suspense>`. Each one wraps a small component (`CardResult`, `MapResult`) that calls `use()` on the **same** promise, and React resolves both together.
- `MapResult` reads `lastGood`, not `result`, so an error never moves the map. If the very first lookup fails, `lastGood` is `null` and the grey placeholder stays.

### 4. A fetch that never throws (Result type)

- Where: [lookup.ts:29-67](docs/intermediate/ip-address-tracker/src/lib/lookup.ts#L29-L67)

```ts
const ip = await resolveIp(query, fetchFn)
if (!ip.ok) return fail(ip.kind) // the second request never runs

const geo = await getJson(buildIpwhoUrl(ip.value), fetchFn)
if (!geo.ok) return fail(geo.kind)
if (!isIpwhoResponse(geo.value)) return fail('network')
if (!geo.value.success) return fail(ipwhoErrorKind(geo.value.message ?? ''))
return { ok: true, data: toLocationInfo(geo.value) }
```

- Every failure becomes `{ ok: false, message }`:
  - an HTTP 429 becomes `rate-limit`, and any other non-OK status becomes `network`;
  - an error inside an **HTTP 200** (ipwho.is says `{ success: false, message: 'Reserved range' }`) is mapped by `ipwhoErrorKind`;
  - a JSON shape it doesn't recognise, and anything thrown (offline, bad JSON), become `network` (the `catch`).
- Why: a promise that never rejects means `use()` never throws into an Error Boundary, so errors are **ordinary data** for the card to render.
- `fetchFn` is a parameter, defaulting to `fetch`: a small **dependency injection** that would let a test pass a fake fetch.

### 5. Exhaustive error messages

- Where: [lookup.ts:6-23](docs/intermediate/ip-address-tracker/src/lib/lookup.ts#L6-L23)
- `switch (kind)` handles every `LookupErrorKind`. In the `default` branch, `const unhandled: never = kind` only compiles if every case has been handled. Add a new kind to the union without a message, and `tsc` fails. This is **exhaustiveness checking** with the `never` type.
- `LookupQuery = Extract<ParsedQuery, { kind: 'self' | 'ip' | 'domain' }>` in [types.ts:10](docs/intermediate/ip-address-tracker/src/lib/types.ts#L10) does the same kind of job: `fetchLocation` can't even *receive* an `empty` or `invalid` query. The types make invalid states unrepresentable.

### 6. Parsing what people paste

- Where: [query.ts:39-60](docs/intermediate/ip-address-tracker/src/lib/query.ts#L39-L60)
- `toHost` turns `https://Example.com:8080/path?x` into `Example.com`:
  - it handles bracketed IPv6 (`[2001:db8::1]:443`);
  - it strips a port only when there is exactly one colon (more colons means IPv6);
  - it drops the trailing dot of a fully qualified name.
- `parseQuery` then tries IPv4, then IPv6, then domain.
- `999.1.1.1` is rejected twice: its first octet is out of range, and its last label isn't alphabetic, so it isn't a domain either ([query.ts:35](docs/intermediate/ip-address-tracker/src/lib/query.ts#L35)).

### 7. Adapters and type guards for untrusted JSON

- Where: [ipwho.ts:18-39](docs/intermediate/ip-address-tracker/src/lib/ipwho.ts#L18-L39) and [dns.ts:15-25](docs/intermediate/ip-address-tracker/src/lib/dns.ts#L15-L25)
- `response.json()` is treated as `unknown`, so nothing can read it until a **type guard** (`value is IpwhoResponse`) has checked the fields the app relies on.
- `toLocationInfo` then maps ipwho.is's shape (`latitude`, `connection.isp`…) to the app's own `LocationInfo`. The rest of the app never sees ipwho.is's shape, so switching to another provider means rewriting this one file.
- `pickIpFromDns` handles real DNS behaviour. `www.github.com` answers with a CNAME (type 5) first and then the A record (type 1). Status 3 is NXDOMAIN.
- `buildIpwhoUrl` uses `new URL()` and `searchParams.set`. It doesn't glue strings together, so the encoding is always right.

### 8. Wrapping Leaflet in React

- Where: [LocationMap.tsx:34-70](docs/intermediate/ip-address-tracker/src/components/LocationMap.tsx#L34-L70)
- React renders only an empty `<div>`; Leaflet owns everything inside it. There are two effects with two jobs.
- **Effect 1 (`[]`)** creates the map, the tile layer, the zoom control and the marker **once**. Its cleanup calls `map.remove()`. StrictMode runs effect → cleanup → effect in dev, which proves the cleanup works: without it, the second run throws "Map container is already initialized".
- **Effect 2 (`[lat, lng, label, coverRef]`)** follows the props:
  - it moves the marker and updates its alt text;
  - it measures how much of the map the overlay covers;
  - it centres the map so that the pin is in the middle of the **uncovered** area.

```ts
const covered = Math.min(Math.max(0, coverBottom - mapBox.top), mapBox.height - 2 * PIN_HEIGHT)
map.setView(centreBelowCover(map, point, covered), ZOOM, { animate })
```

- `centreBelowCover` ([LocationMap.tsx:21-24](docs/intermediate/ip-address-tracker/src/components/LocationMap.tsx#L21-L24)) converts the point to pixels (`project`), moves it up by half the covered height and converts it back (`unproject`).
- The `Math.min` cap keeps room for the pin on short screens, where the card could cover nearly the whole map.
- Gotcha caught by a browser test: Leaflet only creates the marker `<img>` at the first `setView`, and reads `options.alt` at that moment. So `marker.options.alt = label` must be set **before** `setView`, or the first pin's alt text is "Marker".
- The custom `L.icon` with `?url` replaces Leaflet's default marker PNGs, which break under bundlers.

### 9. The search form and its errors

- Where: [SearchForm.tsx:22-31](docs/intermediate/ip-address-tracker/src/components/SearchForm.tsx#L22-L31) and [SearchForm.tsx:39-58](docs/intermediate/ip-address-tracker/src/components/SearchForm.tsx#L39-L58)
- The form uses a controlled input with `onSubmit`, not a React 19 form `action`: an action resets the form afterwards, and an invalid entry would vanish before the user could fix it.
- Errors set `aria-invalid` and `aria-describedby="query-error"`, and the message is a `role="alert"`. The input's red outline depends on the **error state only**.
- The focus ring goes around the whole input + button group, drawn on the wrapper with `has-[input:focus-visible]:outline-2`. That's the CSS `:has()` parent selector, used through a Tailwind variant.

### 10. The card's states

- Where: [InfoCard.tsx:17-56](docs/intermediate/ip-address-tracker/src/components/InfoCard.tsx#L17-L56)
- One component draws four states: `loading` (pulse skeleton bars), data (`<dl>` of `<dt>`/`<dd>`), `error` (one paragraph) and `pending` (60% opacity).
- The skeleton has the same height as the real card at every breakpoint (`lg:min-h-[10.25rem]`, `h-[1.2em]` bars), so nothing jumps when data arrives.
- `aria-live="polite"` announces new results without moving focus.
- `wrap-anywhere` lets a long IPv6 address break, so it can't push a 320px screen sideways.

### 11. Tokens and the cascade

- Where: [global.css:5-17](docs/intermediate/ip-address-tracker/src/styles/global.css#L5-L17) and [global.css:33-57](docs/intermediate/ip-address-tracker/src/styles/global.css#L33-L57)
- `--color-*: initial` clears Tailwind's default palette, so only the design's colours exist. A stray `bg-red-500` produces no CSS, which keeps the design honest.
- Leaflet's tweaks are written **outside** any `@layer`:
  - `leaflet.css` is unlayered, and **unlayered styles beat every layer**, whatever the specificity;
  - so the tweaks must be unlayered too, and win on specificity (`div.leaflet-container` beats `.leaflet-container`).

## Tooling & Commands

### Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest ip-address-tracker -- --template react-ts --no-interactive` | `docs/intermediate/` | Scaffolds React + TypeScript + Vite. The `--` passes the flags through npm to the scaffolder. |
| Delete the scaffold extras | `docs/intermediate/ip-address-tracker/` | Its `.gitignore` (it ignores `dist`, which this repo commits), `README.md`, `src/App.css`, `src/index.css`, `hero.png`, `react.svg`, `vite.svg`, `public/favicon.svg`, `public/icons.svg`. |
| `npm install` | `docs/intermediate/ip-address-tracker/` | Installs React, Vite and TypeScript. |
| `npm install leaflet` | `docs/intermediate/ip-address-tracker/` | Runtime: the map library, bundled into the app. |
| `npm install -D tailwindcss @tailwindcss/vite` | `docs/intermediate/ip-address-tracker/` | Dev only: Tailwind v4 and its Vite plugin. The utilities are compiled at build time. |
| `npm install -D @types/leaflet @types/node` | `docs/intermediate/ip-address-tracker/` | Dev only: types for Leaflet (written in JS) and for Node (config files, `Buffer` in fixtures). |
| `npm install -D vitest` | `docs/intermediate/ip-address-tracker/` | Dev only: unit test runner, which reuses Vite's config. |
| `npm install -D @playwright/test` then `npx playwright install chromium` | `docs/intermediate/ip-address-tracker/` | Dev only: browser tests, plus the one-time Chromium download (stored outside the repo). |
| `npm install -D oxlint` | `docs/intermediate/ip-address-tracker/` | Dev only: the linter. The repo uses Oxlint, never ESLint; the template already ships it. |

The root `.gitignore` ignores every `*.json` file, so these rules let the config be committed:

```
!docs/intermediate/ip-address-tracker/package.json
!docs/intermediate/ip-address-tracker/package-lock.json
!docs/intermediate/ip-address-tracker/tsconfig*.json
!docs/intermediate/ip-address-tracker/.oxlintrc.json
```

To check how a path is handled, run `git check-ignore -v --no-index <path>` from the repo root and read the printed rule: a `!` rule means committed.

### Everyday commands (run the project)

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | `docs/intermediate/ip-address-tracker/` | Needed after every clone: `node_modules/` isn't committed. |
| `npm run dev` | `docs/intermediate/ip-address-tracker/` | Dev server with hot reload at `http://localhost:5173/`. StrictMode makes 2 ipwho.is calls per reload. |
| `npm run lint` | `docs/intermediate/ip-address-tracker/` | Oxlint: likely bugs and the rules of hooks (it caught the ref written during render). |
| `npm run typecheck` | `docs/intermediate/ip-address-tracker/` | `tsc -b` checks the app, the configs and the tests, through project references. |
| `npm run build` | `docs/intermediate/ip-address-tracker/` | `tsc -b && vite build`: type-checks first, then writes the production build into `dist/`. This is what gets committed. |
| `npm run preview` | `docs/intermediate/ip-address-tracker/` | Serves `dist/` at `http://localhost:4276/`, to check the real build against the real APIs. |
| `npx serve docs` | repo root | Serves the whole showcase. Open `/intermediate/ip-address-tracker/dist/` to check that it works from the sub-path, as on Netlify. |

### Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | `docs/intermediate/ip-address-tracker/` | Vitest in watch mode: re-runs the unit tests as you save. |
| `npm run test:run` | `docs/intermediate/ip-address-tracker/` | One run of the 7 unit tests in `src/lib/*.test.ts`, in Node with no browser. |
| `npx vitest run src/lib/query.test.ts` / `npx vitest run -t "nextState"` | `docs/intermediate/ip-address-tracker/` | One file / tests whose name matches. |
| `npm run test:e2e` | `docs/intermediate/ip-address-tracker/` | Playwright builds the app, starts `vite preview` on port 4276 and runs `tests/e2e/` in Chromium. |
| `npx playwright test -g "domain"` | `docs/intermediate/ip-address-tracker/` | Runs only the browser tests whose title matches. |

### What each tool does here

- **Vite**
  - In dev it serves the source files as ES modules, with hot reload.
  - `vite build` bundles, minifies and **hashes** the file names (`index-BGMGH37p.js`), so browsers can cache them forever. Files under 4 KB, like the pin SVG, are inlined as data URIs.
  - `base: './'` makes every URL in `dist/index.html` relative, so the same build works at `/` (preview) and at `/intermediate/ip-address-tracker/dist/` (Netlify).
- **Tailwind v4 (Vite plugin)**
  - It scans the `.tsx` files for class names and generates only those.
  - Tokens are declared in CSS (`@theme`), with no JS config file.
- **TypeScript project references**
  - `tsconfig.json` points to `tsconfig.app.json` (the browser code in `src/`) and `tsconfig.node.json` (configs and tests).
  - They get different `lib`s and types, and `tsc -b` builds both.
- **Vitest**
  - It reads the `test` block of `vite.config.ts`.
  - It runs in the `node` environment because only pure `src/lib` code is unit-tested, so no simulated DOM (jsdom) is needed.
- **Playwright**
  - `webServer` runs `npm run build && npm run preview` and waits for port 4276 before any test starts, so the tests run against the **production** build.
  - `page.route` answers ipwho.is, DNS and the tile requests with fixtures, so the tests are fast, need no network and can't hit rate limits.
  - Test 1 also checks that production makes exactly **one** request on load.
- **Why `dist/` is committed:** Netlify serves `docs/` as it is, with no build step. The `dist/` folder *is* the deploy.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| `use(promise)` + `<Suspense>` | Tracker.tsx | Reads a promise during render; React shows the fallback until it settles. Data fetching with no effect. |
| `useTransition` / `isPending` | Tracker.tsx | Keeps the old card visible (faded) during a new search, instead of flashing the skeleton. |
| Lazy `useState` initializer | Tracker.tsx | `useState(() => …)` runs once, so the first lookup's promise is stable across renders. |
| `useEffect` with cleanup | LocationMap.tsx | Creates the Leaflet map once and removes it on unmount (and on StrictMode's dev re-run). |
| `useRef` (DOM and instance) | LocationMap.tsx, Tracker.tsx | Holds the map container, the map, the marker and the overlay element without re-rendering. |
| `StrictMode` | main.tsx | In dev it double-runs effects and initializers to expose impure code; it did (the double fetch, the cleanup). |
| Discriminated unions + `never` | types.ts, lookup.ts | `kind` / `ok` tags let TS narrow types; `never` makes a forgotten case a compile error. |
| `Extract<>` utility type | types.ts | Derives `LookupQuery` from `ParsedQuery`, so invalid queries can't reach the API. |
| Type guards (`value is T`) | ipwho.ts, dns.ts | Check the `unknown` JSON before trusting it. |
| `URL` / `URLSearchParams` | ipwho.ts, dns.ts | Build query strings with correct encoding. |
| DNS-over-HTTPS (A vs CNAME records) | dns.ts | Resolves a domain from the browser; follows CNAME hops to the first A record. |
| CORS | lookup.ts | Both APIs send `Access-Control-Allow-Origin: *`, which is why a static page can call them. |
| Leaflet `project` / `unproject` | LocationMap.tsx | Converts lat/lng to pixels and back, to offset the centre below the overlay. |
| Tailwind `@theme`, `--color-*: initial` | global.css | Design tokens; the default palette is removed. |
| Cascade layers vs unlayered CSS | global.css | Unlayered `leaflet.css` beats `@layer components`, so the overrides stay unlayered. |
| `:has()` (via `has-[…]:`) | SearchForm.tsx | Draws the focus ring on the parent when the input inside is focused. |
| `motion-safe:` / `prefers-reduced-motion` | InfoCard, SearchForm, LocationMap | Animations only for users who haven't asked for reduced motion. |
| `aria-live`, `aria-busy`, `role="alert"`, `aria-invalid` | InfoCard, SearchForm | Results and errors are announced; the invalid field is linked to its message. |
| `<dl>` / `<dt>` / `<dd>` | InfoCard.tsx | A description list is the semantic element for label-value pairs. |
| `page.route` mocking | tests/e2e/fixtures.ts | Playwright intercepts network requests and answers them with fixtures. |

## Patterns & Principles

### Functional core, imperative shell

- **What it is:** keep the logic in pure functions (same input, same output, no I/O) and push side effects to a thin outer layer.
- **Where it shows up here:**
  - `query.ts`, `ipwho.ts`, `dns.ts`, `format.ts`, `state.ts` and `errorMessage` are all pure.
  - `fetchLocation` is the only network code, and `LocationMap` is the only DOM-library code.
- **Why it helps:** all 7 unit tests run in Node in under half a second, with no mocks.
- **Trade-off:** more files for a small app. For a one-screen toy, one file would work, but it couldn't be tested this way.

### Adapter pattern

- **What it is:** a module that translates an external interface into the shape your app uses.
- **Where it shows up here:** `ipwho.ts` turns ipwho.is responses into `LocationInfo`, and `dns.ts` turns the DNS JSON into an IP.
- **Why it helps:** the UI never sees provider field names, so swapping the API means one file changes.
- **Trade-off:** a little mapping code. Without it, `res.connection?.isp` would spread through the components.

### Result type (errors as values)

- **What it is:** return `{ ok: true, data } | { ok: false, message }` instead of throwing.
- **Where it shows up here:** `fetchLocation`, plus the internal `Step<T>` in `lookup.ts`.
- **Why it helps:** the compiler forces callers to handle failure, and `use()` never throws, so no Error Boundary is needed.
- **Trade-off:** more explicit `if (!x.ok) return` lines. Exceptions are shorter, but invisible in the types.

### Make invalid states unrepresentable

- **What it is:** design types so that wrong combinations can't compile.
- **Where it shows up here:**
  - `LookupQuery` excludes `empty` and `invalid`;
  - `LookupResult` can't have both data and an error;
  - the exhaustive `switch` with `never`.
- **Why it helps:** whole classes of bugs, like sending "" to the API, are caught by `tsc`, not by users.

### Single source of truth / derived state

- **What it is:** store each fact once and compute everything else from it.
- **Where it shows up here:**
  - one promise of `TrackerState` feeds both the card and the map;
  - `lastGood` lives in the state, so the map position isn't kept separately in sync;
  - the input's red outline is derived from `error`.
- **Why it helps:** the card and the map can't disagree.

### Lifting state up / one-way data flow

- **What it is:** the closest common parent owns the state; children get props and report events through callbacks.
- **Where it shows up here:** `Tracker` owns the promise. `SearchForm` calls `onSearch`; `InfoCard` and `LocationMap` only receive props.
- **Why it helps:** `InfoCard` is purely presentational and easy to reason about.

### Wrapping an imperative library (effects + cleanup)

- **What it is:** let React own a container element and let the library own everything inside it, synchronised through effects.
- **Where it shows up here:** `LocationMap`'s two effects, one to create and remove the map and one to follow the props.
- **Why it helps:** you learn exactly what `react-leaflet` does for you.
- **Trade-off:** more code than `<MapContainer>`, and you must remember the cleanup yourself.

### Dependency injection (lightweight)

- **What it is:** pass a dependency in instead of reaching for a global.
- **Where it shows up here:** `fetchLocation(query, fetchFn = fetch)`.
- **Why it helps:** a test could pass a fake `fetch`. This project mocks at the browser level instead, but the door is open.

### Mobile-first, progressive enhancement and accessibility-first

- **Mobile-first:** base classes are for mobile, and `md:` / `lg:` add the tablet and desktop layouts.
- **Accessibility:**
  - real `<form role="search">`, `<label>`, `<dl>` and `<section aria-labelledby>`;
  - visible focus rings everywhere, including Leaflet's controls;
  - reduced motion is respected.

## Possible Improvements

All of these are optional learning exercises:

- **Remove the cast in `sameQuery`.** [query.ts:65](docs/intermediate/ip-address-tracker/src/lib/query.ts#L65) uses `(b as typeof a).value`, because checking `a.kind === b.kind` narrows `a` but not `b`. A `switch (a.kind)` with `b.kind === 'ip' && a.value === b.value` in each case lets the compiler prove it (*let the type system work for you*).
- **Token for the map placeholder colour.** `bg-[#e5e3df]` in [Tracker.tsx:31](docs/intermediate/ip-address-tracker/src/components/Tracker.tsx#L31) is the only hard-coded hex. Add `--color-map` to `@theme` and use `bg-map` (*single source of truth for design tokens*).
- **Name the layout numbers.** `top-[84px]` / `lg:top-[94px]` in [Tracker.tsx:70](docs/intermediate/ip-address-tracker/src/components/Tracker.tsx#L70) only work with the header heights in `App.tsx`. Make them theme spacing tokens, or at least add a comment in both places (*no magic numbers; make coupling visible*).
- **A unit test for `fetchLocation` with a fake `fetchFn`.** The DI hook exists but no test uses it. One test could cover a 429 → rate-limit and a DNS NXDOMAIN → no-address without a browser (*test the seams you designed*). It would need to fit inside the 7-unit-test budget.
- **Cache successful lookups in a `Map`.** Going back to a previous IP refetches today; only the *last* query is skipped. A small cache keyed by query would save requests to a fair-use API (*memoisation*).
