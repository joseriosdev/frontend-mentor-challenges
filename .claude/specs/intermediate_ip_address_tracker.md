# intermediate_ip_address_tracker

> Frontend Mentor challenge · Level: **Intermediate** · Tech: **React 19 (TypeScript) + Vite + Tailwind CSS v4 + Leaflet** · Category: **Build step**

## 1. Overview
A one-page IP address tracker. At the top is a blue header with a map-pattern background, the title "IP Address Tracker" and a search bar ("Search for any IP address or domain") with a black arrow button. Below the header is a white info card that overlaps the header's bottom edge and shows four facts: **IP Address**, **Location**, **Timezone** and **ISP**. The rest of the page is a Leaflet map with a black location pin at that position. When the page loads, the app asks the keyless **ipwho.is** geolocation API about the visitor's own IP and shows the result. Searching for an IP address (IPv4 or IPv6) asks ipwho.is about it; searching for a domain first resolves it to an IP with Google's keyless **DNS-over-HTTPS** API, then asks ipwho.is. Either way the app updates the card and moves the map and pin to the new location. On mobile, the card's facts are stacked and centered. On desktop they sit in four columns with dividers between them.

It is a single-page React app built with Vite. `App` lays out the static header and the main area; `Tracker` owns the state and wires the search form, the info card and the map.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-8): scaffold a React + TypeScript app with Vite (it already lints with Oxlint), install Tailwind, Leaflet and the tools (Vitest, Playwright, Oxlint) and download Chromium. Then write the config, copy the assets and add the `.gitignore` rules. No API key and no `.env`: both APIs are keyless. You do this once, and after that every command runs on a known setup.
2. **Develop** (row 9): `npm run dev` with hot reload. Write the pure query/API functions first, then the page shell, then the `Tracker` from the top down: form, card, map. Every reload calls the real API, which has a fair-use limit (see section 9).
3. **Test** (rows 10-12): lint and type-check (`tsc -b` covers the app, the configs and the tests), unit-test the pure functions while you write them, then run the Playwright tests against the production build. The tests **mock both APIs** (and the map tiles), so they don't touch the fair-use limit and don't depend on your network or your IP.
4. **Build** (row 13): `tsc -b && vite build` writes the production build into `dist/`, with relative asset URLs so it works from the showcase's sub-path. Netlify serves only that folder, so it gets committed.
5. **Verify** (rows 14-16): preview the build, serve the whole `docs/` folder and open the card's sub-path, then check that `.gitignore` commits exactly the right files.

### Data flow
`page load → useState(() => lookup({ kind: 'self' }, INITIAL_STATE)) → a Promise<TrackerState> → <Suspense> → use(promise) in CardResult (4 facts) and MapResult (lat/lng props → effect → map.setView + marker.setLatLng)`
`type + submit → parseQuery(input) → invalid? show the inline error, keep the old result : startTransition(() => setPromise(lookup(parsed, prev))) → isPending is true, the old UI stays → the new promise resolves → card and map update`
`domain search → GET dns.google/resolve?name=<domain>&type=A → pickIpFromDns() → no A record? { ok: false } : GET ipwho.is/<ip> → toLocationInfo()`
`API error (ipwho.is HTTP 200 with { success: false, message: 'Invalid IP address' | 'Reserved range' }, DNS Status 3, HTTP 429, network) → fetchLocation resolves to { ok: false, message } → nextState() keeps lastGood → the card shows the message, the map stays where it was`

### Patterns used
- **Container and presentational components:** `Tracker` owns the state and the effects' inputs; `SearchForm`, `InfoCard` and `LocationMap` only get props and call callbacks. `App` is pure layout.
- **Pure core, thin shell:** parsing the input, building the URLs, reading the DNS answer, mapping the API response, classifying errors, formatting and the "keep the last good result" rule live in `lib/` with no React, Leaflet or `fetch` global, so Vitest tests them in Node.
- **Adapter / anti-corruption layer:** `toLocationInfo()` turns ipwho.is's response into the app's own `LocationInfo` type, and `ipwhoErrorKind()` turns its error messages into the app's own error kinds. ipwho.is reports bad input **inside an HTTP 200** (`{ success: false, message }`), so the adapter checks `success`, not only `response.ok`. If the API changes (or you swap it for another one), only `lib/ipwho.ts` changes.
- **Result type instead of throwing:** `fetchLocation()` returns `{ ok: true, data } | { ok: false, message }` and never rejects, so the UI handles errors as data. No try/catch in components and no error boundary needed.
- **Async state with React 19 (`use` + Suspense + transitions):** `Tracker` keeps a **promise** in state. Components read it with `use(promise)` inside `<Suspense>` (the first load shows the fallback). A search swaps in a new promise inside `startTransition`, so React keeps the old card on screen and `isPending` drives the "searching" state, with no loading flags written by hand. A newer search always wins, so a slow response can't overwrite a newer one.
- **Wrapping an imperative library:** Leaflet is created once in a `useEffect` with an empty dependency list (cleanup: `map.remove()`) and kept in a `useRef`. A second effect on `[lat, lng]` pushes new coordinates into it. React renders only the empty `<div>`; Leaflet owns everything inside it.
- **Chained async calls with early exit:** a domain lookup is two requests (DNS, then geolocation). Each step returns a Result; the first failure is returned as is and the second request never runs. `async`/`await` keeps it reading top to bottom.
- **Discriminated union:** `ParsedQuery = { kind: 'self' } | { kind: 'ip', value } | { kind: 'domain', value } | { kind: 'empty' } | { kind: 'invalid' }`, checked exhaustively with `switch`.
- **Design tokens in one place:** Tailwind v4 `@theme` holds the colors and the font.

### Things to practise
- Vite: `base: './'` for a build that works from any sub-path, asset imports (`?url`, CSS `url()`), `public/` vs `src/assets/`, `tsc -b` with project references.
- React 19: `useState` with a lazy initializer, `use(promise)`, `<Suspense>`, `useTransition` / `isPending`, `useEffect` + `useRef` with cleanup (and why StrictMode-style mount/unmount/mount must not leak a second map), a controlled input, typed props.
- Calling keyless third-party REST APIs straight from the browser: CORS (why it works without a proxy: both send `Access-Control-Allow-Origin: *`), HTTPS only (an HTTP API would be blocked as mixed content on Netlify), errors reported inside HTTP 200, chaining two requests, DNS-over-HTTPS (A records and CNAME chains), and fair-use limits.
- Integrating a vanilla JS library (Leaflet) into a declarative framework.
- Tailwind v4 (CSS-first `@theme`, responsive `md:` / `lg:` variants).
- Mocking network calls in Playwright (`page.route`).

## 3. User stories
- [ ] Users should be able to view the optimal layout for each page depending on their device's screen size (320px up to large screens)
- [ ] Users should be able to see hover states for all interactive elements on the page
- [ ] Users should be able to see their own IP address on the map on the initial page load
- [ ] Users should be able to search for any IP addresses or domains and see the key information and location
- [ ] (implied) Users should be able to see a clear message when the input is not a valid IP/domain or the lookup fails, without losing the last result
- [ ] (implied) Users should be able to see that a search is in progress
- [ ] (implied) Users should be able to use the search with the keyboard only (Enter submits, visible focus)

## 4. Tech stack & project setup
- **Tech:** React 19 (`react` + `react-dom`) with TypeScript, built with Vite 8 (`@vitejs/plugin-react`), Tailwind CSS v4 through `@tailwindcss/vite`, Leaflet 1.9 with `@types/leaflet`. A single-page app with no router (one screen). No state library and no data-fetching library (no TanStack Query): `useState` + `use` + `useTransition` are enough for one query at a time. No Leaflet wrapper library (no `react-leaflet`).
- **Decisions** (from step 2):
  - **API: keyless, no `.env`.** The brief suggests IPify, which needs a key that would end up inlined in the committed `dist/`. Instead:
    - **ipwho.is** for geolocation: `https://ipwho.is/<ip>` (or `https://ipwho.is/` for the caller's own IP), HTTPS, `Access-Control-Allow-Origin: *`, IPv4 and IPv6, free for non-commercial use with a fair-use limit. It returns everything the card needs.
    - **Google DNS-over-HTTPS** for domains (ipwho.is only takes IPs): `https://dns.google/resolve?name=<domain>&type=A`, HTTPS, CORS `*`, no key.
    - Rejected: ip-api.com (free plan is HTTP only, so the HTTPS page can't call it), ipapi.co (answered 429 on the first try: shared limits), IPify (key). All checked with `curl` on 2026-12-16.
    - Trade-off: no service guarantee. If ipwho.is goes away, the page shows the error message; swapping the provider means rewriting `lib/ipwho.ts` only.
  - **Styling:** Tailwind CSS v4. Utilities in the `.tsx` markup (`className`); tokens in `@theme` in `src/styles/global.css`; Leaflet's own CSS imported in the map component.
  - **Map:** plain Leaflet inside a React component (`LocationMap.tsx`), with no wrapper library. Wrapping it by hand is the learning goal; `react-leaflet` would hide it.
  - **Build tool:** plain Vite (same base as the weather app). Astro was tried first and dropped: its markdown engine ships a native Windows binary that needs the Visual C++ runtime, and a static shell around one interactive screen didn't justify the extra layer.
  - **StrictMode stays on** (the template's `<StrictMode>` in `main.tsx`): in dev it runs effects twice, which proves the Leaflet cleanup works, and calls the lazy `useState` initializer twice, so dev makes **two** ipwho.is calls per load. The production build makes one (checked by e2e test 1).
- **Source location:** `docs/intermediate/ip-address-tracker/`
- **Deploy location:** `docs/intermediate/ip-address-tracker/dist/` (committed). Opening `/intermediate/ip-address-tracker/` itself shows a directory listing or 404: that is expected.
- **File structure:**
  ```
  docs/intermediate/ip-address-tracker/
  ├── index.html                  # <head>: title, description, favicon, Rubik font links; <div id="root">; /src/main.tsx
  ├── vite.config.ts              # base './', react + tailwind plugins, preview port 4276, Vitest test block
  ├── playwright.config.ts        # e2e against `vite preview` on port 4276
  ├── tsconfig.json               # references tsconfig.app.json + tsconfig.node.json (template)
  ├── tsconfig.app.json           # src/: strict, jsx react-jsx, types ["vite/client"]
  ├── tsconfig.node.json          # vite.config.ts, playwright.config.ts, tests/
  ├── .oxlintrc.json
  ├── package.json / package-lock.json
  ├── public/
  │   └── favicon-32x32.png       # copied as is; linked as ./favicon-32x32.png
  ├── src/
  │   ├── main.tsx                # createRoot + <StrictMode><App/></StrictMode>; imports styles/global.css
  │   ├── App.tsx                 # page layout: <header> (bg + h1) and <main> with <Tracker/>
  │   ├── components/
  │   │   ├── Tracker.tsx         # owns the state: promise state, useTransition, two <Suspense> boundaries
  │   │   ├── SearchForm.tsx      # <form role="search">: controlled input + submit button, inline error
  │   │   ├── InfoCard.tsx        # <dl> with the 4 facts; loading / pending / error states
  │   │   ├── LocationMap.tsx     # Leaflet map + custom marker; props lat, lng, label
  │   │   └── ArrowIcon.tsx       # inline SVG of icon-arrow.svg (so it inherits currentColor)
  │   ├── lib/
  │   │   ├── types.ts            # ParsedQuery, IpwhoResponse, DnsResponse, LocationInfo, LookupErrorKind, LookupResult, TrackerState
  │   │   ├── query.ts            # parseQuery() (pure)
  │   │   ├── ipwho.ts            # buildIpwhoUrl(), toLocationInfo(), ipwhoErrorKind() (pure adapter for ipwho.is)
  │   │   ├── dns.ts              # buildDnsUrl(), pickIpFromDns() (pure, Google DNS-over-HTTPS)
  │   │   ├── lookup.ts           # errorMessage() (pure) + fetchLocation(query, fetchFn): the only I/O, chains dns → ipwho
  │   │   ├── format.ts           # formatLocation(), formatTimezone() (pure)
  │   │   ├── state.ts            # INITIAL_STATE, nextState(prev, result) (pure: keeps the last good result)
  │   │   ├── query.test.ts
  │   │   └── api.test.ts         # covers ipwho.ts, dns.ts, lookup.ts, format.ts and state.ts
  │   ├── assets/
  │   │   ├── pattern-bg-mobile.png
  │   │   ├── pattern-bg-desktop.png
  │   │   └── icon-location.svg   # Leaflet marker icon (imported with ?url)
  │   └── styles/
  │       └── global.css          # @import "tailwindcss"; @theme tokens; header backgrounds; Leaflet tweaks
  ├── tests/
  │   └── e2e/
  │       ├── fixtures.ts         # two ipwho.is responses, one DNS answer + mockApis(page) helper
  │       └── tracker.spec.ts
  └── dist/                       # build output, committed
  ```
- **Config:**
  - `vite.config.ts`:
    ```ts
    /// <reference types="vitest/config" />
    import react from '@vitejs/plugin-react'
    import tailwindcss from '@tailwindcss/vite'
    import { defineConfig } from 'vite'

    export default defineConfig({
      // Relative URLs, so the build works under /intermediate/ip-address-tracker/dist/
      base: './',
      plugins: [tailwindcss(), react()],
      // 4273-4275 and 4277-4282 are taken by other projects' previews
      preview: { port: 4276, strictPort: true },
      // Unit tests cover only the pure .ts files in src/lib, so Node is enough (no jsdom)
      test: { include: ['src/**/*.test.ts'], environment: 'node' },
    })
    ```
    `base: './'` makes every asset URL in the build relative (`./assets/index-<hash>.js`), so the same `dist/` works at any sub-path: Netlify's `/intermediate/ip-address-tracker/dist/`, `npx serve docs`, and `vite preview` at `/`. Renaming or moving the folder changes nothing.
  - `tsconfig.app.json` (from the template): add `"types": ["vite/client"]` if missing (types for `?url` imports and `import.meta.env`); keep `"jsx": "react-jsx"`, strict and the template's lint flags (`noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `noFallthroughCasesInSwitch`). `tsconfig.node.json`: `"types": ["node"]`, `"lib": ["ES2023", "DOM"]` (Playwright callbacks such as `page.evaluate` run in the browser) and `"include": ["vite.config.ts", "playwright.config.ts", "tests/**/*.ts"]` so the configs and e2e tests are type-checked too. Test files import `describe/it/expect` from `vitest` explicitly, so no global test types are needed.
  - `package.json` scripts:
    ```json
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "lint": "oxlint",
    "typecheck": "tsc -b",
    "test": "vitest",
    "test:run": "vitest run",
    "test:e2e": "playwright test"
    ```
  - `playwright.config.ts`: `testDir: 'tests/e2e'`; one `chromium` project (`devices['Desktop Chrome']`); `use.baseURL: 'http://localhost:4276'`; `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4276', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. Tests call `page.goto('/')`. No `.env` is needed anywhere, so the tests run on any machine (and in CI) as they are.
  - `.oxlintrc.json` (same shape as the weather app's): plugins `react`, `typescript`, `oxc`, `import`; `categories.correctness: "error"`; rules `react/rules-of-hooks: "error"`, `react/exhaustive-deps: "warn"`, `react/only-export-components: ["warn", { "allowConstantExport": true }]`; `env: { builtin: true, browser: true }`; `ignorePatterns: ["dist/**", "test-results/**", "playwright-report/**"]`.
- **Scaffold clean-up:** the current `react-ts` template already lints with Oxlint (it ships `.oxlintrc.json` and a `lint` script, no ESLint), so only extend its config (section above). Delete the scaffolder's `.gitignore` (it ignores `dist`, which must be committed; the rules move to the root `.gitignore`), `README.md`, the demo files (`src/App.css`, `src/index.css`, `src/assets/hero.png`, `react.svg`, `vite.svg`, `public/favicon.svg`, `public/icons.svg`) and the demo content of `src/App.tsx` (keep the file and rewrite it); `main.tsx` then imports `./styles/global.css` instead of `./index.css`.
- **Assets:** Vite processes files imported from `src/` (hashed, with relative URLs under `base: './'`); files in `public/` are copied as is to the root of `dist/`.
  - backgrounds: `src/assets/`, referenced from `global.css` with `url('../assets/pattern-bg-mobile.png')`, which Vite rewrites to the hashed file;
  - favicon: `public/favicon-32x32.png`, linked in `index.html` as `href="./favicon-32x32.png"` (relative, so it works from the sub-path);
  - location pin: `import pinUrl from '../assets/icon-location.svg?url'` in `LocationMap.tsx` → `L.icon({ iconUrl: pinUrl, ... })`;
  - arrow: inlined as JSX in `ArrowIcon.tsx` (copy the `<path>` from `icon-arrow.svg`, with `strokeWidth` in camelCase), not copied as a file.
  Leaflet's default marker PNGs are not used (they break under bundlers anyway); only the custom icon is.
- **.gitignore rules** (add to the root `.gitignore`):
  ```
  # ip-address-tracker (React + TS + Tailwind + Leaflet): keep config, build output in dist/ is committed
  !docs/intermediate/ip-address-tracker/package.json
  !docs/intermediate/ip-address-tracker/package-lock.json
  !docs/intermediate/ip-address-tracker/tsconfig*.json
  !docs/intermediate/ip-address-tracker/.oxlintrc.json
  ```
  `node_modules/`, `test-results/`, `playwright-report/` and `blob-report/` are already ignored. Check from the repo root (read the printed rule, not the exit code):
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/package.json` → the `!docs/intermediate/...package.json` rule (committed)
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/tsconfig.app.json` → the `!docs/intermediate/...tsconfig*.json` rule (committed)
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/node_modules/react/package.json` → `node_modules/` (ignored)
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/dist/index.html` → no output (committed)

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest ip-address-tracker -- --template react-ts --no-interactive` | `docs/intermediate/` | Scaffolds a React + TypeScript + Vite app. `--` passes the flags through npm to the scaffolder; `--no-interactive` skips the questions (and doesn't install or start it). Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/intermediate/ip-address-tracker/` | Installs React, Vite and TypeScript into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install leaflet` | `docs/intermediate/ip-address-tracker/` | The map library (runtime dependency, bundled into the app). |
| 4 | `npm install -D tailwindcss @tailwindcss/vite @types/leaflet @types/node vitest @playwright/test oxlint` | `docs/intermediate/ip-address-tracker/` | Tailwind v4 and its Vite plugin, Leaflet's and Node's types, Vitest (unit tests), Playwright (browser tests) and Oxlint (the linter). |
| 5 | (no command) | `docs/intermediate/ip-address-tracker/` | The template already ships `.oxlintrc.json` and the `lint` script; extend the config with the `import` plugin, `categories`, `env`, the hook rules and `ignorePatterns` from section 4, and add the other scripts. |
| 6 | `npx playwright install chromium` | `docs/intermediate/ip-address-tracker/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 7 | Edit the config files | `docs/intermediate/ip-address-tracker/` | Apply `vite.config.ts`, the tsconfigs, `playwright.config.ts`, `package.json` scripts and the root `.gitignore` rules from section 4. Not a command, but it must happen before the first build. |
| 8 | Copy the starter assets | `docs/intermediate/ip-address-tracker/` | Copies the two backgrounds and `icon-location.svg` from the starter's `images/` to `src/assets/`, and `favicon-32x32.png` to `public/` (section 10). `/feature load` asks for the starter path. |
| 9 | `npm run dev` | `docs/intermediate/ip-address-tracker/` | Vite dev server with hot reload at `http://localhost:5173/`. StrictMode makes two real ipwho.is calls per full reload. |
| 10 | `npm run lint` / `npm run typecheck` | `docs/intermediate/ip-address-tracker/` | Oxlint reports likely bugs (unused variables, unreachable code, broken hook rules) / `tsc -b` type-checks the app, the configs and the tests. |
| 11 | `npm test` / `npm run test:run` | `docs/intermediate/ip-address-tracker/` | Vitest runs the unit tests in `src/**/*.test.ts`: watch mode while coding / a single run. |
| 12 | `npm run test:e2e` | `docs/intermediate/ip-address-tracker/` | Playwright builds, starts `vite preview` on port 4276 and runs `tests/e2e/` in Chromium against the production build, with ipwho.is, Google DNS and the map tiles mocked. |
| 13 | `npm run build` | `docs/intermediate/ip-address-tracker/` | `tsc -b && vite build`: type check, then the production build into `dist/` (`index.html`, hashed JS/CSS in `dist/assets/` with relative URLs, Tailwind purged to the used classes). This is what gets deployed and committed. |
| 14 | `npm run preview` | `docs/intermediate/ip-address-tracker/` | Serves `dist/` at `http://localhost:4276/` to check the build (real APIs) before committing. |
| 15 | `npx serve docs` | repo root | Serves the whole showcase. Open `/intermediate/ip-address-tracker/dist/` (and the card on the Intermediate tab) to check that the page, the backgrounds, the pin and the API calls work from the sub-path, as on Netlify. |
| 16 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path; run it for the four paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Defined in `@theme` in `src/styles/global.css`. Reset Tailwind's palette first with `--color-*: initial;` so only these exist (an unknown color class then generates nothing, which catches typos).

| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-gray-950` | `hsl(0, 0%, 17%)` | fact values, input text, button hover background |
| `--color-gray-400` | `hsl(0, 0%, 58%)` | input placeholder (fact labels use a darker shade, see section 12) |
| `--color-gray-500` | `hsl(0, 0%, 46%)` (not in the guide) | fact labels (darkened gray-400 so it passes AA) |
| `--color-gray-200` | `hsl(0, 0%, 88%)` (estimate, not in the guide) | vertical dividers between the desktop columns, zoom button hover |
| `--color-white` | `hsl(0, 0%, 100%)` | title, card and input background |
| `--color-black` | `hsl(0, 0%, 0%)` | search button background |
| `--color-red-600` | `hsl(0, 70%, 45%)` (not in the guide) | input outline in the error state |
| `--color-blue-700` | `hsl(234, 51%, 45%)` (estimate from the pattern) | header background colour shown before / under the pattern image |

### Typography
| Token | Value |
| --- | --- |
| Font family | `--font-sans: 'Rubik', Arial, sans-serif` (in `@theme`), loaded from Google Fonts in `index.html`: `<link rel="preconnect" href="https://fonts.googleapis.com">`, `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`, `<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">` |
| Weights | 400 (input text, placeholder), 500 (title, fact values), 700 (fact labels) |
| Base size | 18px for the input (from the guide); body 1rem |
| Title | 1.625rem (26px) mobile → 2rem (32px) desktop, weight 500, white, line-height 1.2 |
| Fact label | 0.625rem (10px) mobile → 0.75rem (12px) desktop, weight 700, uppercase, letter-spacing ~0.15em |
| Fact value | 1.25rem (20px) mobile → 1.625rem (26px) desktop, weight 500, gray-950, line-height ~1.2 |

### Spacing & radius
- Scale (estimates from the designs): 0.5rem, 0.75rem, 1rem, 1.5rem, 2rem, 2.5rem.
- Page side padding: 1.5rem (24px) on mobile (card and form are 327px wide at 375px).
- Radii: input/button group and card **15px** (`rounded-[15px]`; the input gets the left corners, the button the right ones).
- Search group height: 58px; button 58×58px.
- Card shadow: soft, below the card: `0 50px 50px -25px hsl(0 0% 0% / 0.1)`.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries are Tailwind's responsive variants in the markup (`md:` = `@media (min-width: 48rem)`, `lg:` = `@media (min-width: 64rem)`, Tailwind's defaults), plus the header background swap in `global.css` written with `@media (min-width: 48rem)` (CSS backgrounds can't use `<picture>`).

Page structure: the root `<div>` rendered by `App` is a full-height flex column (`relative min-h-dvh flex flex-col`). The `<header>` has a fixed height and the pattern background (`bg-cover bg-center`). `<main>` (`flex-1 flex flex-col`) holds `Tracker`, whose map fills the remaining height. The search form and the info card sit in an absolutely positioned overlay column (section 8, App), above Leaflet's panes and controls (Leaflet uses z-index up to 1000, so the overlay uses `z-[1100]`).

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Header 300px tall, `pattern-bg-mobile.png`. Title 26px, ~26px from the top. Search group full width minus 24px each side (max 555px), 58px tall, ~30px below the title. Card: 24px side margins, top ~168px from page top (overlaps the header by ~132px), facts **stacked and centered**, padding ~26px 24px, gap ~24px between facts, no dividers. Map: fills the rest of the viewport (min height ~300px so it never vanishes). |
| Tablet | `@media (min-width: 48rem)` (`md:`) | Header switches to `pattern-bg-desktop.png` (280px tall). Card max width 44rem, facts in a **2×2 grid**, left-aligned, padding ~32px. Label/value sizes step up to the desktop ones. |
| Desktop | `@media (min-width: 64rem)` (`lg:`), checked against the `1440px` design | Title 32px, ~33px from the top. Search group 555px wide. Card max width **1110px** (69.375rem), top at ~200px (overlaps the 280px header by 80px), **4 columns** (`grid-cols-4`), padding ~37px 32px, each column after the first has a 1px gray-200 left border ~75px tall and ~32px inner padding. Facts left-aligned. At 1440px and wider the card stays 1110px and centered; the map and header stretch to full width. |

Check that the layout holds at 320px (the card text wraps; long ISPs or IPv6 addresses must wrap with `wrap-anywhere`, i.e. `overflow-wrap: anywhere`: `break-words` doesn't lower a grid column's min-content width, so an unbreakable IPv6 address widened the column and scrolled the page sideways) and with a short viewport (the card must not cover the whole map: the map's min height keeps the pin visible below it, see section 9 about offsetting the pin).

## 8. Components
### Document (`index.html` + `src/main.tsx`)
- **`index.html`:** `<html lang="en">`, `<head>` with `<meta charset>`, viewport, `<title>Frontend Mentor | IP Address Tracker</title>`, a meta description, `<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">`, the Rubik font links; `<body>` with `<div id="root">` and `<script type="module" src="/src/main.tsx">` (Vite rewrites it to a relative URL at build time).
- **`main.tsx`:** `import './styles/global.css'`, then `createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)`.
- The page is blank until the JS loads (a small bundle); after that, the `<Suspense>` skeleton covers the first lookup.

### App (`App.tsx`)
- **Purpose:** the page layout; no state.
- **Structure:** a root `<div className="relative min-h-dvh flex flex-col font-sans">` → `<header className="header-bg h-[300px] md:h-[280px] pt-[26px] lg:pt-[33px] text-center">` with `<h1>IP Address Tracker</h1>` → `<main className="flex-1 flex flex-col">` with `<Tracker />`. `Tracker` renders two things:
  1. an **overlay column**, `absolute inset-x-0 z-[1100] px-6` positioned from the top of the root `<div>` (which is `relative`), at `top-[84px]` mobile / `lg:top-[94px]`, holding the form and, below it, the card (gap ~24px mobile / ~48px desktop). Because it is absolutely positioned, it floats over both the header and the map, which is exactly the overlap in the designs;
  2. the **map**, in normal flow, filling `<main>` (`flex-1`).
- **States:** none.

### SearchForm (`SearchForm.tsx`)
- **Purpose:** take an IP or domain and submit it.
- **Structure:** `<form role="search" noValidate onSubmit={...}>` → visually hidden `<label htmlFor="query">Search for any IP address or domain</label>` → `<input id="query" name="query" type="text" inputMode="url" autoComplete="off" spellCheck={false} placeholder="Search for any IP address or domain" value={text} onChange={...} aria-describedby="query-error" aria-invalid={error ? true : undefined}>` → `<button type="submit" aria-label="Search" aria-busy={pending}>` with `<ArrowIcon />` → `<p id="query-error" role="alert">` (only when there is an error).
- **Props:** `onSearch: (query: ParsedQuery) => void`, `pending: boolean`. **Local state:** `text` (the controlled input value) and `error` (`string | null`), both `useState`. On submit: `event.preventDefault()`, then `parseQuery(text)`; `empty` or `invalid` → set the error, don't call `onSearch`; otherwise clear the error and call `onSearch`. Typing clears the error.
- **Why `onSubmit` and not a React 19 form `action`:** a form action resets uncontrolled fields after it runs, so the typed text would vanish when the input is invalid. A plain `onSubmit` with a controlled input keeps it.
- **Content:** placeholder above; error messages: empty → "Please enter an IP address or domain"; invalid → "Enter a valid IP address (e.g. 8.8.8.8) or domain (e.g. example.com)".
- **States:**
  - input default: white, gray-950 text 18px, placeholder gray-400; `cursor-pointer` on hover (the active-states image shows a pointer). Focus: a 2px white ring with 2px offset around the **whole group** (input + button), drawn on the wrapper with `has-[input:focus-visible]:outline-*`; the input's own outline is set by state only (`outline-none`, or red on error), so a `focus-visible:` variant on the input can't hide the error outline (a first version did: the input is always focused right after Enter).
  - button default: black, white arrow; **hover: gray-950** (`hsl(0 0% 17%)`, as in active-states.jpg; `motion-safe:transition-colors`); focus-visible: 2px white outline with offset; while pending: `aria-busy="true"`, arrow at reduced opacity (or a small spinner), still clickable (a new search replaces the old one).
  - error: the input gets a 2px red-600 outline, and the message appears just below the group in **white** text, 0.875rem, weight 500 (red text on the blue header would not have enough contrast).
- **Responsive:** full width on mobile, 555px max on desktop; the input font stays 18px.

### InfoCard (`InfoCard.tsx`)
- **Purpose:** show the 4 facts, or the loading/error state.
- **Structure:** `<section aria-labelledby="results-heading" aria-live="polite" aria-busy={pending}>` with a visually hidden `<h2 id="results-heading">Search result</h2>`, then `<dl className="grid ...">` with four `<div>`s of `<dt>` + `<dd>`.
- **Props:** `info?: LocationInfo`, `error?: string`, `pending?: boolean`, `loading?: boolean`.
- **Content:** labels "IP Address", "Location", "Timezone", "ISP" (uppercase via CSS, so screen readers read them as words). Values from `LocationInfo`, e.g. `192.212.174.101` / `Brooklyn, New York 10001` / `UTC -05:00` / `SpaceX Starlink`. Missing value → "—".
- **States:**
  - loading (`loading`, the first-load `<Suspense>` fallback): the four labels with skeleton bars (`block h-[1.2em]`, `motion-safe:animate-pulse`, visually hidden "Loading" text), same size as the real card (checked: 312/182/164px at 375/768/1440, skeleton = real). The bars are `block`, not `inline-block`: an inline bar sits on a text line and adds descender space. Desktop card `lg:min-h-[10.25rem]` (the design's card is ~161px), because a two-line location makes the real card taller than one line of bars;
  - pending (a new search in flight, `isPending` from the transition): the card keeps the old values at reduced opacity, `aria-busy="true"`;
  - error: the card shows only a single centered message (gray-950, weight 500, e.g. "We couldn't find that address. Check it and try again."), with a min height so it doesn't collapse. The map keeps the last good location.
  - no hover states (not interactive).
- **Responsive:** see section 7 (stacked/centered → 2×2 → 4 columns with dividers).

### LocationMap (`LocationMap.tsx`)
- **Purpose:** show the location on an interactive map.
- **Structure:** `<div ref={containerRef} className="h-full w-full min-h-[300px]" role="region" aria-label="Map of the location" />`. React renders nothing inside it.
- **Props:** `lat: number`, `lng: number`, `label: string` (the marker's alt text), `coverRef: RefObject<HTMLElement | null>` (the overlay floating over the top of the map, passed by `Tracker`).
- **Behavior:**
  - `const containerRef = useRef<HTMLDivElement>(null)`, `const mapRef = useRef<L.Map | null>(null)`, `const markerRef = useRef<L.Marker | null>(null)`.
  - **Create once:** `useEffect(() => { const map = L.map(containerRef.current!, { zoomControl: false }); ...; mapRef.current = map; return () => { map.remove(); mapRef.current = null } }, [])`. The default zoom control is turned off so it can be re-added at `bottomright`. Tile layer: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` with the OSM attribution (required by the tile usage policy). Marker: `L.marker([0, 0], { icon: L.icon({ iconUrl: pinUrl, iconSize: [46, 56], iconAnchor: [23, 56] }), keyboard: false })`, kept in `markerRef` (created at 0,0 so this effect needs no props and keeps its empty dependency list; effect 2 moves it and sets its alt). The cleanup matters: React's StrictMode (and a remount) runs effect → cleanup → effect, and without `map.remove()` Leaflet throws "Map container is already initialized".
  - **Follow the props:** a second `useEffect(() => { mapRef.current?.setView([lat, lng], 13, { animate: !reducedMotion }); markerRef.current?.setLatLng([lat, lng]); markerRef.current?.getElement()?.setAttribute('alt', label) }, [lat, lng, label])` (Leaflet has no `setAlt`, so the `<img>`'s `alt` is updated directly). Also set `marker.options.alt = label`: on the first run the `<img>` doesn't exist yet (Leaflet creates it when the map gets its first view, inside `setView`) and reads `options.alt` then. Without it the first pin kept Leaflet's default alt "Marker" (caught by e2e test 3). Effects run in order, so on mount the map already exists when this one runs.
  - `reducedMotion` = `window.matchMedia('(prefers-reduced-motion: reduce)').matches`, read inside the effect.
- **Leaflet CSS:** `import 'leaflet/dist/leaflet.css'` in this file. It lands after `global.css` in the bundle and is unlayered, so the tweaks in `global.css` are unlayered too and use one more selector part than Leaflet's rules (`div.leaflet-container` for the font, `.leaflet-container .leaflet-bar a:hover`) to win on specificity.
- **Pin URL:** the SVG is under Vite's 4 KB inline limit, so `?url` gives a `data:` URI: no extra request.
- **States:** Leaflet's own (drag, zoom). Zoom buttons get a focus-visible outline and a hover background (gray-200) via a few rules in `global.css`.
- **Responsive:** fills `<main>`; `map.invalidateSize()` isn't needed unless the container size changes after creation (it doesn't, except on rotate/resize, which Leaflet handles).

### Tracker (`Tracker.tsx`)
- **Purpose:** owns the state and wires the three components.
- **State:**
  ```tsx
  // module level: no refs, no React
  function lookup(query: LookupQuery, prev: Promise<TrackerState>): Promise<TrackerState> {
    return prev.then(async (state) => {
      if (state.result.ok && state.query && sameQuery(query, state.query)) return state // no repeat request
      return nextState(state, await fetchLocation(query), query)
    })
  }

  // in Tracker
  const [statePromise, setStatePromise] = useState(() => lookup({ kind: 'self' }, Promise.resolve(INITIAL_STATE)))
  const [isPending, startTransition] = useTransition()
  function handleSearch(query: LookupQuery) {
    startTransition(() => setStatePromise(lookup(query, statePromise)))
  }
  ```
  The promise is created **once** in a lazy `useState` initializer or in the event handler, never during render: `use()` needs the same promise object on every render, and a promise made in the render body would be new each time and refetch forever. The handler passes the current promise directly instead of an updater (`setStatePromise(prev => lookup(query, prev))`): updaters must be pure, StrictMode calls them twice, and `lookup()` fetches. `TrackerState = { result: LookupResult; lastGood: LocationInfo | null; query: LookupQuery | null }`; `nextState(prev, result, query)` (pure, `lib/state.ts`) keeps `lastGood` when the new result is an error and records the query behind the result. The repeated-query skip lives in the promise chain and applies only after a **successful** lookup, so retrying the same query after a failure (offline, rate limit) works. A first version tracked this in a ref written from `lookup()`; Oxlint's `react(refs)` rule flagged it, because the lazy initializer calls `lookup()` during render.
- **Render:**
  ```tsx
  <>
    <div className="absolute inset-x-0 top-[84px] lg:top-[94px] z-[1100] px-6 ...">
      <SearchForm onSearch={handleSearch} pending={isPending} />
      <Suspense fallback={<InfoCard loading />}>
        <CardResult promise={statePromise} pending={isPending} />
      </Suspense>
    </div>
    <Suspense fallback={<div className="flex-1 min-h-[300px] bg-[#e5e3df]" />}>
      <MapResult promise={statePromise} />
    </Suspense>
  </>
  ```
  `CardResult` and `MapResult` are small components in `Tracker.tsx` that call `use(promise)`. Two boundaries read the **same** promise, because the card and the map live in different containers. `CardResult` renders `<InfoCard info={state.result.ok ? state.result.data : state.lastGood ?? undefined} error={state.result.ok ? undefined : state.result.message} pending={pending} />`; `MapResult` renders `<LocationMap .../>` from `state.lastGood` (or the gray placeholder while it is `null`, e.g. when the very first lookup failed). Because each new promise is set inside `startTransition`, React keeps showing the old resolved content instead of the fallback while it loads, and `isPending` is `true`. No error boundary: `fetchLocation` never rejects.
- **Props:** none.

### ArrowIcon (`ArrowIcon.tsx`)
- Inline `<svg aria-hidden="true" width="11" height="14" viewBox="0 0 11 14">` with the starter's path, `stroke="currentColor"` (the original uses `stroke="#FFF"`) and `strokeWidth={3}`.

## 9. Behavior & logic
### APIs (both keyless, HTTPS, CORS `*`)
**ipwho.is** (geolocation)
- **Endpoint:** `GET https://ipwho.is/<ip>?fields=success,message,ip,city,region,postal,latitude,longitude,timezone.utc,connection.isp`. With no `<ip>` (`https://ipwho.is/?fields=...`) it answers for the caller's own IP (used on page load). `fields` trims the response to what the card uses. IPv6 goes in the path as is (`https://ipwho.is/2001:4860:4860::8888`).
- **Response (with those fields):**
  ```ts
  type IpwhoResponse =
    | { success: true; ip: string; city: string; region: string; postal: string; latitude: number; longitude: number; timezone: { utc: string /* "-05:00" */ }; connection: { isp: string } }
    | { success: false; message: string /* "Invalid IP address" | "Reserved range" | ... */ }
  ```
- **Errors arrive as HTTP 200** with `success: false`: `"Invalid IP address"` (bad input that slipped past `parseQuery`), `"Reserved range"` (private/reserved IPs such as `10.0.0.1`, `192.168.x.x`). Over the fair-use limit → HTTP `429`. Offline / ad blocker → `fetch` rejects.

**Google DNS-over-HTTPS** (domains only)
- **Endpoint:** `GET https://dns.google/resolve?name=<domain>&type=A` (JSON API, no `Accept` header needed).
- **Response (shape used):** `type DnsResponse = { Status: number; Answer?: { name: string; type: number; data: string }[] }`. `Status: 0` = found, `3` = no such domain (NXDOMAIN). `Answer` can be a **CNAME chain** (`www.github.com → github.com (type 5) → 140.82.113.3 (type 1)`), so pick the first record with `type === 1` (A). An IPv6-only domain has no A record: treated as "no address" (assumption, section 15).

**Error kinds** (`LookupErrorKind`) and the text `errorMessage(kind)` shows:
- `invalid` (ipwho `"Invalid IP address"`, or any other `success: false` message) → "We couldn't find that address. Check it and try again."
- `reserved` (ipwho `"Reserved range"`) → "That is a private or reserved IP address, so it has no public location."
- `no-address` (DNS `Status` ≠ 0 or no A record) → "We couldn't find an IPv4 address for that domain."
- `rate-limit` (HTTP 429 from either API) → "Too many lookups right now. Please wait a minute and try again."
- `network` (fetch rejected, other non-2xx, JSON that doesn't parse) → "Something went wrong. Please try again in a moment."

**Fair use:** ipwho.is is free for non-commercial use with a usage limit, and every visitor's page load is one call from **their** IP (not a shared key), so a showcase stays far below it. Still: validate input before calling (invalid input never hits the API); don't refetch when the same query is submitted twice (compare with the current `query` and skip); e2e tests mock everything. In dev, `<StrictMode>` runs the lazy initializer twice, so each load makes two calls there; the production build makes one.

**Privacy:** the visitor's IP is sent to ipwho.is (that's the feature) and a searched domain to Google DNS. No other data leaves the page.

### Pure functions (what the unit tests cover)
- `parseQuery(input: string): ParsedQuery` (`lib/query.ts`): trims; empty → `{ kind: 'empty' }`; strips a leading `http://`/`https://`, a path, a port and a trailing dot (so a pasted URL works); IPv4 (four 0-255 octets, no leading zeros beyond `0`) → `{ kind: 'ip', value }`; IPv6 (contains `:` and only hex/`:`/`.`, at most one `::`) → `ip`; a hostname (labels of letters/digits/hyphens, not starting/ending with `-`, at least one dot, TLD of 2+ letters) → `{ kind: 'domain', value: lowercased }`; anything else → `{ kind: 'invalid' }`. Note `999.1.1.1` is **invalid**, not a domain (all-numeric labels).
- `buildIpwhoUrl(ip?: string): string` (`lib/ipwho.ts`): `new URL(ip ? encodeURIComponent(ip) : '', 'https://ipwho.is/')` plus the `fields` param via `searchParams.set` (no string concatenation). No `ip` → the caller's own IP. (`encodeURIComponent` leaves IPv4 alone and turns IPv6's `:` into `%3A`, which ipwho.is accepts.)
- `toLocationInfo(res: IpwhoSuccess): LocationInfo` (`lib/ipwho.ts`): `{ ip, location: formatLocation({ city, region, postalCode: res.postal }), timezone: formatTimezone(res.timezone?.utc ?? ''), isp: res.connection?.isp || '—', lat: res.latitude, lng: res.longitude }`.
- `ipwhoErrorKind(message: string): LookupErrorKind` (`lib/ipwho.ts`): `"Reserved range"` → `reserved`; anything else → `invalid`.
- `buildDnsUrl(domain: string): string` (`lib/dns.ts`): `https://dns.google/resolve` with `name` and `type=A` set through `searchParams`.
- `pickIpFromDns(res: DnsResponse): string | null` (`lib/dns.ts`): `Status !== 0` → `null`; otherwise the `data` of the first `Answer` with `type === 1`, or `null` when there is none (CNAME-only).
- `formatLocation({ city, region, postalCode })` (`lib/format.ts`): `"<city>, <region> <postalCode>"`, dropping empty parts and their separators: `"Brooklyn, New York 10001"`; `{ city: '', region: 'Texas', postalCode: '' }` → `"Texas"`; all empty → `"—"`.
- `formatTimezone(offset: string)` (`lib/format.ts`): `"-05:00"` → `"UTC -05:00"`; `""` → `"—"`.
- `errorMessage(kind: LookupErrorKind): string` (`lib/lookup.ts`): see the list above; an exhaustive `switch` (a new kind without a message is a type error).
- `nextState(prev: TrackerState, result: LookupResult, query: LookupQuery): TrackerState` (`lib/state.ts`): `{ result, lastGood: result.ok ? result.data : prev.lastGood, query }`. `INITIAL_STATE = { result: { ok: false, message: '' }, lastGood: null, query: null }` (never shown: the first lookup replaces it before `<Suspense>` reveals anything).
- `fetchLocation(query, fetchFn = fetch): Promise<LookupResult>` (`lib/lookup.ts`): the only function that does I/O; catches everything and returns `{ ok: true, data: LocationInfo } | { ok: false, message }`. `switch (query.kind)`: `self` → `lookupIp()`; `ip` → `lookupIp(value)`; `domain` → `fetch(buildDnsUrl(value))` → `pickIpFromDns()` → `null`? return `no-address` : `lookupIp(ip)`; its parameter type is `LookupQuery = Extract<ParsedQuery, { kind: 'self' | 'ip' | 'domain' }>`, so passing `empty`/`invalid` is a compile error instead of a runtime throw. JSON is read as `unknown` and checked with `isDnsResponse()` / `isIpwhoResponse()` type guards before use (a changed API shape becomes the `network` message, not a crash). `lookupIp` checks `status === 429` → `rate-limit`, other non-2xx → `network`, then `success` → `toLocationInfo` or `ipwhoErrorKind(message)`. The `LocationInfo.ip` for a domain is the resolved IP (what ipwho.is returns). Injecting `fetchFn` keeps it testable, but it isn't in the 7 unit tests (it's covered by the e2e tests).

### State (React 19, in `Tracker.tsx`)
- a promise of `TrackerState` in state (the resolved state carries the query, for the same-query check), `useTransition` for later searches, `use(promise)` + `<Suspense>` for the first load, `nextState()` for the last good `LocationInfo` (the map and card keep it when a search fails).
- Map centring: the card covers the top part of the map, so a plainly centred pin can sit right under it on short screens. The follow-the-props effect measures `covered` = overlay bottom − map top and centres the map on `unproject(project(pin, 13) − [0, covered / 2])`, so the pin lands in the middle of the **visible** map (checked: pin tip = middle of the area below the card at 375 and 1440). One `setView` with the final centre, not `setView` + `panBy`, so a single animation runs.
- No persistence (no `localStorage`).

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `images/pattern-bg-mobile.png` | `src/assets/pattern-bg-mobile.png` | `global.css` (`.header-bg`, base) | 375×300 |
| `images/pattern-bg-desktop.png` | `src/assets/pattern-bg-desktop.png` | `global.css` (`.header-bg`, `min-width: 48rem`) | 1440×280, `background-size: cover` so wider screens stretch it |
| `images/icon-location.svg` | `src/assets/icon-location.svg` | `LocationMap.tsx` (`?url` import → `L.icon`) | 46×56, anchor at bottom centre |
| `images/icon-arrow.svg` | not copied: inlined in `ArrowIcon.tsx` | `SearchForm.tsx` | 11×14, stroke white → `currentColor` |
| `images/favicon-32x32.png` | `public/favicon-32x32.png` | `index.html` (`./favicon-32x32.png`) | |
| Rubik font | Google Fonts (CDN) | `index.html` | 400, 500, 700 |
| Map tiles | OpenStreetMap tile server (CDN) | `LocationMap.tsx` | attribution required; mocked in e2e |
| `design/*.jpg`, `preview.jpg`, `index.html`, `AGENTS.md`, `CLAUDE.md`, `README-template.md` | not copied | | reference only |

## 11. Tests
Runner: Vitest (unit, Node environment) + Playwright (Chromium). Files: `src/lib/*.test.ts`, `tests/e2e/`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `parseQuery` (valid) | `"  192.212.174.101 "`, `"2001:4860:4860::8888"`, `"https://Example.com/path?x=1"` | `{ kind: 'ip', value: '192.212.174.101' }`, `{ kind: 'ip', value: '2001:4860:4860::8888' }`, `{ kind: 'domain', value: 'example.com' }` |
| 2 | `parseQuery` (rejected) | `""`, `"999.1.1.1"`, `"not a domain"` | `empty`, `invalid`, `invalid` |
| 3 | `buildIpwhoUrl` + `buildDnsUrl` | no IP, `"8.8.8.8"`; domain `"example.com"` | origin `https://ipwho.is`, pathname `/` and `/8.8.8.8`, both with the `fields` param; DNS URL has `name=example.com` and `type=A` |
| 4 | `toLocationInfo` + `formatLocation` | an ipwho.is success response (Brooklyn, New York, 10001, `utc: "-05:00"`, isp SpaceX Starlink); then `formatLocation` with `{ city: '', region: 'Texas', postalCode: '' }` and all empty | `{ ip: '192.212.174.101', location: 'Brooklyn, New York 10001', timezone: 'UTC -05:00', isp: 'SpaceX Starlink', lat, lng }`; `"Texas"` and `"—"` |
| 5 | `pickIpFromDns` | the `www.github.com` CNAME chain; `Status: 3`; a CNAME-only answer | `'140.82.113.3'`; `null`; `null` |
| 6 | `nextState` | prev with `lastGood = Brooklyn`, then an `ok` result (Mountain View), then an error result | first → `lastGood` is Mountain View; second → `result` is the error, `lastGood` is still Mountain View |
| 7 | `ipwhoErrorKind` + `errorMessage` | `"Reserved range"`, `"Invalid IP address"`; then `errorMessage` of `reserved`, `no-address`, `network` | `reserved`, `invalid`; the three messages from section 9 |

### Browser tests (1-3)
All tests call `mockApis(page, ...)` first. It routes `https://ipwho.is/**` and answers by path (`/` → the Brooklyn fixture, `/142.250.185.78` → the Mountain View fixture, others → whatever the test sets), routes `https://dns.google/resolve**` to a fixture answering `google.com` with `142.250.185.78`, and records every request URL. `page.route('https://*.tile.openstreetmap.org/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: <1×1 png buffer> }))` keeps the tests offline and fast.

| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | See my own IP on load | `page.goto('/')` | the card shows `192.212.174.101`, `Brooklyn, New York 10001`, `UTC -05:00`, `SpaceX Starlink`; one `.leaflet-marker-icon` is visible; exactly one request was recorded, to `ipwho.is/` with no IP in the path |
| 2 | Search a domain | load as in 1; type `google.com`, press Enter | a DNS request with `name=google.com`, then an ipwho.is request for `/142.250.185.78`; the card shows `142.250.185.78` and the Mountain View location; the marker is still visible |
| 3 | Invalid input and API error | type `999.1.1.1`, click the button → error text visible, `aria-invalid="true"`, **no new request**; then search `10.0.0.1`, which the mock answers with HTTP 200 `{ success: false, message: 'Reserved range' }` | the card shows "That is a private or reserved IP address…"; the map and marker are still there |

## 12. Accessibility
- Landmarks: `<header>`, `<main>`, `<form role="search">`; one `<h1>` ("IP Address Tracker"), a visually hidden `<h2>` for the results.
- The input has a real `<label>` (visually hidden), not only a placeholder; the button has `aria-label="Search"` and the SVG is `aria-hidden`.
- Errors: `aria-invalid` + `aria-describedby` on the input, message in `role="alert"`.
- Results: the card is `aria-live="polite"`, so a screen reader announces the new facts after a search; `aria-busy` while pending.
- Facts use `<dl>/<dt>/<dd>`; labels are uppercased with CSS (`uppercase`), not typed in caps.
- Keyboard: Enter submits; Tab order is input → button → map (Leaflet makes the map focusable and arrow keys pan it) → zoom buttons → attribution links. Visible `focus-visible` outlines on all of them, working against the blue header and the white card.
- Contrast: gray-950 on white is fine; the design's gray-400 (`hsl(0 0% 58%)`) labels on white are ~3:1, below 4.5:1 for 10-12px text, so the labels use gray-500 (`hsl(0 0% 46%)`), which passes AA and barely looks different. The placeholder keeps gray-400.
- The marker has `alt` text with the location; the map region has an `aria-label`.
- Reduced motion: `setView(..., { animate: false })` when `matchMedia('(prefers-reduced-motion: reduce)')` matches; no other animations.
- Text zoom: sizes in `rem`, the card grows rather than clipping at 200% zoom.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `intermediate` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab:
```json
{
  "url": "./intermediate/ip-address-tracker/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/ld4kxbjoxpqpjenak8w6.jpg",
  "name": "IP Address Tracker",
  "title": "REACT - TS - TAILWIND - API",
  "subtitle": ""
}
```
And a row at the top of the Intermediate table in the root `README.md`:
`| IP Address Tracker | React · TypeScript · Vite · Tailwind · Leaflet · API | [Code](docs/intermediate/ip-address-tracker/) · [Live](https://josechallenges.netlify.app/intermediate/ip-address-tracker/dist/) |`

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented (input pointer cursor, button hover gray-950, focus-visible everywhere, pending, error)
- [ ] All user stories in section 3 work: own IP on load, IP (v4 and v6) and domain search update the card and move the pin
- [ ] Invalid input never calls an API; API errors (including errors inside an HTTP 200, unknown domains and private IPs) show a message and keep the last result on the map
- [ ] No API key anywhere (no `.env`, nothing secret in `dist/`)
- [ ] One API call per page load in the production build (no refetch loop from a promise created during render; dev makes two because of StrictMode)
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML, results announced
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (`npm run build` has no type errors, `npm run lint` is clean)
- [ ] Works when served with `npx serve docs` from its sub-path `/intermediate/ip-address-tracker/dist/`, no broken asset paths (backgrounds, favicon, pin, JS/CSS)
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); needed JSON files are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in its level) and README updated

## 15. Assumptions
- **API choice:** the brief suggests IPify; ipwho.is + Google DNS-over-HTTPS are used instead so the project needs no key (section 4). The showcase is non-commercial, which ipwho.is's free use requires.
- **Location text:** ipwho.is returns the full region name ("New York"), not the design's "NY". The card shows `Brooklyn, New York 10001`; no state-abbreviation table.
- **Tablet design:** none given; a 2×2 card grid from 48rem until the 4 columns fit at 64rem.
- **Map look:** the designs show Google-style tiles; OpenStreetMap's standard tiles are used (free, no key). Zoom 13 on each result. Zoom control at bottom right; scroll-wheel zoom left on.
- **Divider, label and error colours, header fallback blue:** not in the style guide; estimated (section 6).
- **Fact labels contrast:** darkened from gray-400 to gray-500 to pass WCAG AA (section 12).
- **Pin offset:** the map centres the pin in the part of the map the overlay doesn't cover (section 9); the covered height is capped at `map height − 2 × pin height`, so the pin always stays inside the map. Known edge case: on a very short phone with an extreme result (a five-line ISP name), the absolutely positioned card can still cover the whole map; the page then scrolls vertically to it. Real results leave room below the card.
- **Error copy and the loading fallback text:** written here (section 8/9); not in the designs.
- **Repeated identical searches:** skipped, to stay well inside the fair-use limit.
- **Domains:** resolved to their first IPv4 (A) record only; an IPv6-only domain shows the "no IPv4 address" message. The located IP is the resolved one, which for big sites is often a CDN edge, not the company's headquarters (same as IPify would show).
- **IPv6 validation:** a pragmatic check (hex groups, at most one `::`), not a full RFC parser; ipwho.is rejects anything that slips through with `"Invalid IP address"`.
- **Overlay offsets** (`top-[84px]` / `lg:top-[94px]`, header heights): measured from the JPGs, fine-tune against the designs.
- **React data fetching:** `use()` + `<Suspense>` + `useTransition` instead of the `useEffect` + `useReducer` + `AbortController` hooks used in the weather app, to practise React 19's async model. Transitions already make the newest search win, so no `AbortController` is needed; an older response that finishes late is simply never shown.

## 16. Implementation plan
Tickets: 1 · single ticket (one page; the API layer is small and only feeds this page, 8 steps). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · IP address tracker
- **Done when:** every user story in section 3 and every acceptance criterion in section 14 pass.
- **Depends on:** none
- **Branch:** `feature/ip-address-tracker`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `ip tracker: scaffold vite react-ts with tailwind, leaflet, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts`, tsconfigs, `playwright.config.ts`, `.oxlintrc.json`, `package.json` scripts, `src/assets/`, `public/favicon-32x32.png`, root `.gitignore` | `npm run dev` serves the page at `http://localhost:5173/`; `npm run build` writes `dist/index.html` whose script and CSS URLs start with `./assets/`; `npm run lint` and `npm run typecheck` run; the four `git check-ignore` checks print the expected rules |
| T1.2 | `ip tracker: theme tokens, rubik font, layout and header shell with first build` | `index.html`, `src/main.tsx`, `src/App.tsx`, `src/styles/global.css`, `dist/` | header with the mobile pattern at 375px and the desktop one from 768px, "IP Address Tracker" in Rubik 500; favicon shows; `bg-red-500` (a default Tailwind colour) generates nothing; `npx serve docs` shows it at `/intermediate/ip-address-tracker/dist/` with the backgrounds loading |
| T1.3 | `ip tracker: pure query, url, dns, mapping, format and state functions with unit tests` | `lib/types.ts`, `lib/query.ts`, `lib/ipwho.ts`, `lib/dns.ts`, `lib/lookup.ts`, `lib/format.ts`, `lib/state.ts`, `lib/query.test.ts`, `lib/api.test.ts` | `npm run test:run`: the 7 unit tests pass; `npm run check` and `npm run lint` clean |
| T1.4 | `ip tracker: tracker with search form and info card on ipwho.is and dns-over-https` | `components/Tracker.tsx`, `SearchForm.tsx`, `InfoCard.tsx`, `ArrowIcon.tsx`, `App.tsx` | on load the card shows your own IP (two requests in dev because of StrictMode, one in `npm run preview`); searching `8.8.8.8` updates it (one `ipwho.is/8.8.8.8` request) and `google.com` updates it (a `dns.google/resolve?name=google.com` request, then `ipwho.is/<resolved ip>`); `999.1.1.1` shows the inline error, keeps the typed text and makes no request; card stacked at 375px, 2×2 at 768px, 4 columns with dividers at 1440px |
| T1.5 | `ip tracker: leaflet map with custom pin following the result` | `components/LocationMap.tsx`, `Tracker.tsx`, `global.css` | the map fills the space below the header with the black pin on your location; a search moves the map and the pin; the card sits above the map and its zoom control; no "Map container is already initialized" error and no default-marker 404s in the console |
| T1.6 | `ip tracker: loading, pending and error states, hover and focus, accessibility and responsive polish` | components, `global.css` | first-load skeleton has the card's size; a slow search (DevTools throttling) keeps the old card dimmed (no skeleton flash) and marks the button busy; API errors show their message and keep the old pin (search `10.0.0.1` → reserved; `no-such-domain-zz9.com` → no address; block `ipwho.is` in DevTools → network); button hover is gray-950; Tab-only run through the form and map shows every focus ring; no horizontal scroll at 320px; reduced motion disables the map animation |
| T1.7 | `ip tracker: e2e tests with mocked ipwho.is, dns and tiles` | `tests/e2e/fixtures.ts`, `tests/e2e/tracker.spec.ts` | `npm run test:e2e`: the 3 browser tests pass, also with the network off (every request is mocked) |
| T1.8 | `ip tracker: build and showcase card` | `dist/`, `docs/assets/rawProjectsData.json`, root `README.md` | `npm run build` clean; the card shows first in the Intermediate tab of `npx serve docs` and opens the working page with your own IP and the map; a search for `google.com` works from the sub-path |
