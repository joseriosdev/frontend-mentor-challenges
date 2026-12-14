# intermediate_ip_address_tracker

> Frontend Mentor challenge · Level: **Intermediate** · Tech: **Astro + SolidJS (TypeScript) + Tailwind CSS v4 + Leaflet** · Category: **Build step**

## 1. Overview
A one-page IP address tracker. At the top is a blue header with a map-pattern background, the title "IP Address Tracker" and a search bar ("Search for any IP address or domain") with a black arrow button. Below the header is a white info card that overlaps the header's bottom edge and shows four facts: **IP Address**, **Location**, **Timezone** and **ISP**. The rest of the page is a Leaflet map with a black location pin at that position. When the page loads, the app asks the IPify Geolocation API about the visitor's own IP and shows the result. Searching for an IP address (IPv4 or IPv6) or a domain asks the API about it, updates the card and moves the map and pin to the new location. On mobile, the card's facts are stacked and centered. On desktop they sit in four columns with dividers between them.

Astro builds the static page shell: the head, the font, the header background and the title. The interactive part (search, card and map) is one SolidJS island that runs only in the browser.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-9): scaffold a minimal Astro site, add the Solid and Tailwind integrations, install Leaflet and the tools (type checker, Vitest, Playwright, Oxlint) and download Chromium. Then write the config, put the IPify key in `.env`, copy the assets and add the `.gitignore` rules. You do this once, and after that every command runs on a known setup.
2. **Develop** (row 10): `npm run dev` with hot reload. Write the pure query/API functions first, then the page shell, then the island from the top down: form, card, map. Every reload calls the real API and spends credits (see section 9).
3. **Test** (rows 11-13): lint and type-check (`astro check` also covers `.astro` files), unit-test the pure functions while you write them, then run the Playwright tests against the production build. The tests **mock the API**, so they spend no credits and don't depend on your network or your IP.
4. **Build** (row 14): `astro check && astro build` writes the static site into `dist/`, with the base path of the showcase. Netlify serves only that folder, so it gets committed.
5. **Verify** (rows 15-17): preview the build, serve the whole `docs/` folder and open the card's sub-path, then check that `.gitignore` commits exactly the right files (and **not** `.env`).

### Data flow
`.env (PUBLIC_IPIFY_KEY) → astro:env/client → Tracker island`
`page load → query signal = { kind: 'self' } → result = createMemo(async: fetchLocation(query, key)) → <Loading> → InfoCard (4 facts) + LocationMap (lat/lng props → effect → map.setView + marker.setLatLng)`
`type + submit → parseQuery(input) → invalid? show the inline error, keep the old result : setQuery(parsed) → memo re-runs → isPending shows "searching" → new result → card and map update`
`API error (422 bad input, 403 key/credits, network) → fetchLocation returns { ok: false, message } → the card shows the message, the map stays where it was`

### Patterns used
- **Islands architecture:** Astro ships static HTML with no JS, and only the `Tracker` island hydrates (`client:only="solid-js"`, because Leaflet needs `window`).
- **Pure core, thin shell:** parsing the input, building the URL, mapping the API response and formatting live in `lib/` with no Solid, Leaflet or `fetch` global, so Vitest tests them in Node.
- **Adapter / anti-corruption layer:** `toLocationInfo()` turns IPify's response into the app's own `LocationInfo` type. If the API changes, only that function changes.
- **Result type instead of throwing:** `fetchLocation()` returns `{ ok: true, data } | { ok: false, message }`, so the UI handles errors as data with no try/catch in components.
- **Async derived state:** the result is a `createMemo` over an async function of the `query` signal. A search only changes the query; Solid refetches, and `<Loading>` / `isPending` show the states.
- **Wrapping an imperative library:** Leaflet is created once in `onSettled` (with its cleanup), and a split `createEffect` pushes new coordinates into it. Solid never re-renders the map.
- **Discriminated union:** `ParsedQuery = { kind: 'self' } | { kind: 'ip', value } | { kind: 'domain', value } | { kind: 'empty' } | { kind: 'invalid', reason }`, checked exhaustively with `switch`.
- **Validated config:** `astro:env` declares `PUBLIC_IPIFY_KEY` in a schema, so a build with no key fails loudly instead of shipping a broken page.
- **Design tokens in one place:** Tailwind v4 `@theme` holds the colors and the font.

### Things to practise
- Astro: pages and layouts, frontmatter, `client:*` directives (and why this island is `client:only`), the `base` option, image imports, `astro:env`, `astro check`.
- SolidJS 2 inside Astro: signals, async `createMemo`, `<Loading>`, `isPending`, `onSettled` with cleanup, split `createEffect`, and props read lazily (never destructured).
- Calling a third-party REST API with a key: query params, HTTP status handling, rate limits/credits, and why a "public" key in a static site is visible to everyone.
- Integrating a vanilla JS library (Leaflet) into a reactive framework.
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
- **Tech:** Astro 7 (static output), SolidJS 2 (`solid-js` + `@solidjs/web`) through `@astrojs/solid-js` 8, TypeScript (Astro's `strict` preset), Tailwind CSS v4 through `@tailwindcss/vite`, Leaflet 1.9 with `@types/leaflet`. No state library: the island's signals are enough. No Leaflet wrapper library.
- **Decisions** (from step 2):
  - **API:** IPify Geolocation API (`geo.ipify.org`, `country,city` endpoint). The key goes in a git-ignored `.env` as `PUBLIC_IPIFY_KEY`, declared in `astro:env` as a public client variable, and is **inlined into the built JS in `dist/`**. Since `dist/` is committed and deployed, the key is public: accepted, because it is a free account with no card details (as the brief says). Never put card details on that account.
  - **Styling:** Tailwind CSS v4. Utilities in the `.astro` and `.tsx` markup; tokens in `@theme` in `src/styles/global.css`; Leaflet's own CSS imported in the map component.
  - **Map:** plain Leaflet inside a Solid component (`LocationMap.tsx`), with no wrapper library.
  - **Island strategy:** a single island, `Tracker.tsx`, holds the search form, the info card and the map, so they share state through ordinary signals (separate islands would need a shared store such as nanostores). It uses `client:only="solid-js"` because Leaflet touches `window` on import and the first lookup needs the visitor's browser (rendering it at build time would look up the build machine's IP). Astro renders a static fallback in its place until it loads.
- **Source location:** `docs/intermediate/ip-address-tracker/`
- **Deploy location:** `docs/intermediate/ip-address-tracker/dist/` (committed). Opening `/intermediate/ip-address-tracker/` itself shows a directory listing or 404: that is expected.
- **File structure:**
  ```
  docs/intermediate/ip-address-tracker/
  ├── astro.config.mjs            # base, Solid integration, Tailwind Vite plugin, astro:env schema
  ├── vitest.config.ts            # unit tests only: src/**/*.test.ts, node environment
  ├── playwright.config.ts        # e2e against `astro preview` on port 4276
  ├── tsconfig.json               # extends astro/tsconfigs/strict, jsxImportSource solid-js
  ├── .oxlintrc.json
  ├── .env                        # PUBLIC_IPIFY_KEY=... (git-ignored, never committed)
  ├── .env.example                # PUBLIC_IPIFY_KEY= (committed, documents the variable)
  ├── package.json / package-lock.json
  ├── src/
  │   ├── pages/
  │   │   └── index.astro         # the only page: <Layout>, header (bg + h1), <Tracker client:only>
  │   ├── layouts/
  │   │   └── Layout.astro        # <html>, <head> (title, favicon, Rubik font), global.css, <slot/>
  │   ├── components/
  │   │   ├── Tracker.tsx         # island root: query signal, async result memo, wires the three below
  │   │   ├── SearchForm.tsx      # <form role="search">: input + submit button, inline error
  │   │   ├── InfoCard.tsx        # <dl> with the 4 facts; loading / pending / error states
  │   │   ├── LocationMap.tsx     # Leaflet map + custom marker; props lat, lng
  │   │   └── ArrowIcon.tsx       # inline SVG of icon-arrow.svg (so it inherits currentColor)
  │   ├── lib/
  │   │   ├── types.ts            # ParsedQuery, IpifyResponse, LocationInfo, LookupResult
  │   │   ├── query.ts            # parseQuery() (pure)
  │   │   ├── ipify.ts            # buildLookupUrl(), toLocationInfo(), errorMessage(), fetchLocation(query, key, fetchFn)
  │   │   ├── format.ts           # formatLocation(), formatTimezone() (pure)
  │   │   ├── query.test.ts
  │   │   └── ipify.test.ts       # covers ipify.ts and format.ts
  │   ├── assets/
  │   │   ├── pattern-bg-mobile.png
  │   │   ├── pattern-bg-desktop.png
  │   │   ├── icon-location.svg   # Leaflet marker icon (imported with ?url)
  │   │   └── favicon-32x32.png   # imported in Layout.astro, so it gets the base path
  │   └── styles/
  │       └── global.css          # @import "tailwindcss"; @theme tokens; header backgrounds; Leaflet tweaks
  ├── tests/
  │   └── e2e/
  │       ├── fixtures.ts         # two sample IPify responses + mockIpify(page) helper
  │       └── tracker.spec.ts
  └── dist/                       # build output, committed
  ```
- **Config:**
  - `astro.config.mjs`:
    ```js
    import { defineConfig, envField } from 'astro/config'
    import solid from '@astrojs/solid-js'
    import tailwindcss from '@tailwindcss/vite'

    export default defineConfig({
      // Absolute sub-path where Netlify (and `npx serve docs`) serves the build
      base: '/intermediate/ip-address-tracker/dist',
      // outDir stays the default './dist'
      integrations: [solid()],
      vite: { plugins: [tailwindcss()] },
      env: {
        schema: {
          PUBLIC_IPIFY_KEY: envField.string({ context: 'client', access: 'public' }),
        },
      },
    })
    ```
    Astro has no relative base like Vite's `base: './'`: `base` is an absolute path, so it names the deploy sub-path. Astro puts it in front of every bundled asset URL (`/_astro/...`) and in `import.meta.env.BASE_URL`. Because of this, the dev server and `astro preview` also serve the page at `http://localhost:<port>/intermediate/ip-address-tracker/dist/`. Renaming or moving the folder means changing `base`.
  - `vitest.config.ts`: plain `defineConfig` from `vitest/config` with `test: { include: ['src/**/*.test.ts'], environment: 'node' }`. The pure functions don't import anything Astro-specific (the key is a parameter), so the Astro Vite config isn't needed here.
  - `tsconfig.json`: `"extends": "astro/tsconfigs/strict"`, `"compilerOptions": { "jsx": "preserve", "jsxImportSource": "solid-js" }` (`astro add solid` writes this). Test files import `describe/it/expect` from `vitest` explicitly, so no global test types are needed.
  - `package.json` scripts:
    ```json
    "dev": "astro dev",
    "check": "astro check",
    "build": "astro check && astro build",
    "preview": "astro preview --port 4276",
    "lint": "oxlint",
    "test": "vitest",
    "test:run": "vitest run",
    "test:e2e": "playwright test"
    ```
    Port 4276: the other build-step projects use 4274/4275, so a server they left running can't be reused by mistake.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`; one `chromium` project (`devices['Desktop Chrome']`); `use.baseURL: 'http://localhost:4276/intermediate/ip-address-tracker/dist/'`; `webServer: { command: 'npm run build && npm run preview', url: <the same baseURL>, reuseExistingServer: !process.env.CI, timeout: 120_000 }`. Tests call `page.goto('./')`, relative to the base. The build needs `.env` (the `astro:env` schema), so the tests run where the key exists. They mock the API, so the key is never used.
  - `.oxlintrc.json`: plugins `typescript`, `import`, `unicorn`, `oxc`; `categories.correctness: "error"`; `env: { builtin: true, browser: true }`; `ignorePatterns: ["dist/**", ".astro/**", "test-results/**", "playwright-report/**"]`. Oxlint lints the `.ts`/`.tsx` files (and the script part of `.astro` files where it supports them); `astro check` type-checks the `.astro` templates.
- **Scaffold clean-up:** delete the scaffolder's `.gitignore` (it ignores `dist/`, which must be committed; the rules move to the root `.gitignore`), `README.md`, `public/favicon.svg` and `public/favicon.ico` (the starter's PNG is used, imported from `src/assets/`), `.vscode/`, and the template's `src/pages/index.astro` content (keep the file and rewrite it). If `public/` ends up empty, delete it.
- **Assets:** Astro processes files imported from `src/` (hashed, and the base is added to the URL). Files in `public/` are copied as-is, and you add the base to them yourself. So everything goes in `src/assets/`:
  - backgrounds: referenced from `global.css` with `url('../assets/pattern-bg-mobile.png')`, which Vite rewrites with the base;
  - favicon: `import favicon from '../assets/favicon-32x32.png'` → `<link rel="icon" href={favicon.src}>`;
  - location pin: `import pinUrl from '../assets/icon-location.svg?url'` in `LocationMap.tsx` → `L.icon({ iconUrl: pinUrl, ... })`;
  - arrow: inlined as JSX in `ArrowIcon.tsx` (copy the `<path>` from `icon-arrow.svg`), not copied as a file.
  Leaflet's default marker PNGs are not used (they break under bundlers anyway); only the custom icon is.
- **.gitignore rules** (add to the root `.gitignore`):
  ```
  # ip-address-tracker (Astro + SolidJS + TS + Tailwind): keep config, build output in dist/ is committed
  !docs/intermediate/ip-address-tracker/package.json
  !docs/intermediate/ip-address-tracker/package-lock.json
  !docs/intermediate/ip-address-tracker/tsconfig*.json
  !docs/intermediate/ip-address-tracker/.oxlintrc.json

  # Astro generated types, at any depth
  .astro/

  # Local env files with API keys, at any depth (examples are committed)
  .env
  .env.*
  !.env.example
  ```
  `test-results/`, `playwright-report/` and `blob-report/` are already ignored. Check from the repo root (read the printed rule, not the exit code):
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/package.json` → the `!docs/intermediate/...package.json` rule (committed)
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/node_modules/astro/package.json` → `node_modules/` (ignored)
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/dist/index.html` → no output (committed)
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/.env` → `.env` (ignored)
  - `git check-ignore -v --no-index docs/intermediate/ip-address-tracker/.env.example` → `!.env.example` (committed)

## 5. Commands
Node.js 24 LTS assumed (any version the current Astro supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create astro@latest ip-address-tracker -- --template minimal --no-install --no-git --skip-houston --yes` | `docs/intermediate/` | Scaffolds a minimal Astro site with TypeScript. `--` passes the flags through npm to the scaffolder; `--no-install` lets you install next; `--no-git` because it lives inside this repo; `--skip-houston` and `--yes` skip the animation and questions. Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/intermediate/ip-address-tracker/` | Installs Astro into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npx astro add solid tailwind --yes` | `docs/intermediate/ip-address-tracker/` | Installs `@astrojs/solid-js` (+ `solid-js`, `@solidjs/web`) and Tailwind v4 (`tailwindcss`, `@tailwindcss/vite`), registers them in `astro.config.mjs`, sets `jsxImportSource` in `tsconfig.json` and creates `src/styles/global.css`. Review the diff, then apply the rest of the config from section 4. |
| 4 | `npm install leaflet` | `docs/intermediate/ip-address-tracker/` | The map library (runtime dependency, bundled into the island). |
| 5 | `npm install -D @types/leaflet @astrojs/check typescript vitest @playwright/test oxlint` | `docs/intermediate/ip-address-tracker/` | Leaflet's types, `astro check` (type-checks `.astro` + `.ts(x)`), Vitest (unit tests), Playwright (browser tests) and Oxlint (the linter). |
| 6 | `npx oxlint --init` | `docs/intermediate/ip-address-tracker/` | Creates `.oxlintrc.json`; then set the plugins and `ignorePatterns` from section 4 and add the scripts. |
| 7 | `npx playwright install chromium` | `docs/intermediate/ip-address-tracker/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 8 | Write `.env.example` and `.env`, edit the config files | `docs/intermediate/ip-address-tracker/` | `.env.example` holds `PUBLIC_IPIFY_KEY=` (committed); copy it to `.env` and paste your key from the IPify dashboard (never committed). Apply `astro.config.mjs`, `vitest.config.ts`, `playwright.config.ts`, `package.json` scripts and the root `.gitignore` rules from section 4. Not a command, but it must happen before the first build. |
| 9 | Copy the starter assets | `docs/intermediate/ip-address-tracker/` | Copies the two backgrounds, `icon-location.svg` and `favicon-32x32.png` to `src/assets/` (section 10). `/feature load` asks for the starter path. |
| 10 | `npm run dev` | `docs/intermediate/ip-address-tracker/` | Astro dev server with hot reload at `http://localhost:4321/intermediate/ip-address-tracker/dist/` (the base applies in dev too). Each full reload makes one real API call. |
| 11 | `npm run lint` / `npm run check` | `docs/intermediate/ip-address-tracker/` | Oxlint reports likely bugs (unused variables, unreachable code) / `astro check` type-checks `.astro`, `.ts` and `.tsx` files and also generates the `astro:env` types. |
| 12 | `npm test` / `npm run test:run` | `docs/intermediate/ip-address-tracker/` | Vitest runs the unit tests in `src/**/*.test.ts`: watch mode while coding / a single run. |
| 13 | `npm run test:e2e` | `docs/intermediate/ip-address-tracker/` | Playwright builds, starts `astro preview` on port 4276 and runs `tests/e2e/` in Chromium against the production build, with the IPify API and map tiles mocked. |
| 14 | `npm run build` | `docs/intermediate/ip-address-tracker/` | `astro check && astro build`: type check, then the static build into `dist/` (HTML, hashed JS/CSS in `dist/_astro/`, Tailwind purged to the used classes, key inlined). Fails if `PUBLIC_IPIFY_KEY` is missing. This is what gets deployed and committed. |
| 15 | `npm run preview` | `docs/intermediate/ip-address-tracker/` | Serves `dist/` at `http://localhost:4276/intermediate/ip-address-tracker/dist/` to check the build (real API) before committing. |
| 16 | `npx serve docs` | repo root | Serves the whole showcase. Open `/intermediate/ip-address-tracker/dist/` (and the card on the Intermediate tab) to check that the page, the backgrounds, the pin and the API call work from the sub-path, as on Netlify. |
| 17 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path; run it for the five paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Defined in `@theme` in `src/styles/global.css`. Reset Tailwind's palette first with `--color-*: initial;` so only these exist (an unknown color class then generates nothing, which catches typos).

| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-gray-950` | `hsl(0, 0%, 17%)` | fact values, input text, button hover background |
| `--color-gray-400` | `hsl(0, 0%, 58%)` | fact labels, input placeholder |
| `--color-gray-200` | `hsl(0, 0%, 88%)` (estimate, not in the guide) | vertical dividers between the desktop columns |
| `--color-white` | `hsl(0, 0%, 100%)` | title, card and input background |
| `--color-black` | `hsl(0, 0%, 0%)` | search button background |
| `--color-red-600` | `hsl(0, 70%, 45%)` (not in the guide) | inline error text (contrast ≥ 4.5:1 on white) |
| `--color-blue-700` | `hsl(234, 51%, 45%)` (estimate from the pattern) | header background colour shown before / under the pattern image |

### Typography
| Token | Value |
| --- | --- |
| Font family | `--font-sans: 'Rubik', Arial, sans-serif` (in `@theme`), loaded from Google Fonts in `Layout.astro`: `<link rel="preconnect" href="https://fonts.googleapis.com">`, `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`, `<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">` |
| Weights | 400 (input text, placeholder), 500 (title, fact values), 700 (fact labels) |
| Base size | 18px for the input (from the guide); body 1rem |
| Title | 1.625rem (26px) mobile → 2rem (32px) desktop, weight 500, white, line-height 1.2 |
| Fact label | 0.625rem (10px) mobile → 0.75rem (12px) desktop, weight 700, uppercase, letter-spacing ~0.15em, gray-400 |
| Fact value | 1.25rem (20px) mobile → 1.625rem (26px) desktop, weight 500, gray-950, line-height ~1.2 |

### Spacing & radius
- Scale (estimates from the designs): 0.5rem, 0.75rem, 1rem, 1.5rem, 2rem, 2.5rem.
- Page side padding: 1.5rem (24px) on mobile (card and form are 327px wide at 375px).
- Radii: input/button group and card **15px** (`rounded-[15px]`; the input gets the left corners, the button the right ones).
- Search group height: 58px; button 58×58px.
- Card shadow: soft, below the card: `0 50px 50px -25px hsl(0 0% 0% / 0.1)`.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries are Tailwind's responsive variants in the markup (`md:` = `@media (min-width: 48rem)`, `lg:` = `@media (min-width: 64rem)`, Tailwind's defaults), plus the header background swap in `global.css` written with `@media (min-width: 48rem)` (CSS backgrounds can't use `<picture>`).

Page structure: `body` is a full-height flex column (`min-h-dvh flex flex-col`). The `<header>` has a fixed height and the pattern background (`bg-cover bg-center`). `<main>` (`flex-1 relative`) holds the island, whose map fills the remaining height. The search form sits inside the header. The info card is positioned **absolutely** at the top of `<main>`, pulled up into the header with a negative offset, centered horizontally, and given `z-index` above Leaflet's panes and controls (Leaflet uses up to 1000, so use `z-[1100]`).

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Header 300px tall, `pattern-bg-mobile.png`. Title 26px, ~26px from the top. Search group full width minus 24px each side (max 555px), 58px tall, ~30px below the title. Card: 24px side margins, top ~168px from page top (overlaps the header by ~132px), facts **stacked and centered**, padding ~26px 24px, gap ~24px between facts, no dividers. Map: fills the rest of the viewport (min height ~300px so it never vanishes). |
| Tablet | `@media (min-width: 48rem)` (`md:`) | Header switches to `pattern-bg-desktop.png` (280px tall). Card max width 44rem, facts in a **2×2 grid**, left-aligned, padding ~32px. Label/value sizes step up to the desktop ones. |
| Desktop | `@media (min-width: 64rem)` (`lg:`), checked against the `1440px` design | Title 32px, ~33px from the top. Search group 555px wide. Card max width **1110px** (69.375rem), top at ~200px (overlaps the 280px header by 80px), **4 columns** (`grid-cols-4`), padding ~37px 32px, each column after the first has a 1px gray-200 left border ~75px tall and ~32px inner padding. Facts left-aligned. At 1440px and wider the card stays 1110px and centered; the map and header stretch to full width. |

Check that the layout holds at 320px (the card text wraps; long ISPs or IPv6 addresses must wrap with `break-words`, no horizontal scroll) and with a short viewport (the card must not cover the whole map: the map's min height keeps the pin visible below it, see section 9 about offsetting the pin).

## 8. Components
### Layout (`src/layouts/Layout.astro`)
- **Purpose:** the HTML document shell.
- **Structure:** `<html lang="en">`, `<head>` with `<meta charset>`, viewport, `<title>Frontend Mentor | IP Address Tracker</title>`, a meta description, favicon (`favicon.src`), the Rubik font links, `import '../styles/global.css'`; `<body class="font-sans min-h-dvh flex flex-col">` with `<slot />`.
- **Props:** `title?: string`.

### Page (`src/pages/index.astro`)
- **Structure:** `<Layout>` → `<header class="header-bg h-[300px] md:h-[280px] pt-[26px] lg:pt-[33px] text-center">` with `<h1>IP Address Tracker</h1>` (static, rendered by Astro) → `<main class="flex-1 flex flex-col">` with the island.
- **Island placement:** `<Tracker client:only="solid-js">` with a `<p slot="fallback">` ("Loading tracker…", white, placed where the form goes) so the page isn't empty while the JS loads. The island renders two things:
  1. an **overlay column**, `absolute inset-x-0 z-[1100] px-6` positioned from the top of the page (`<body>` is `relative`), at `top-[84px]` mobile / `lg:top-[94px]`, holding the form and, below it, the card (gap ~24px mobile / ~48px desktop). Because it is absolutely positioned, it floats over both the header and the map, which is exactly the overlap in the designs;
  2. the **map**, in normal flow, filling `<main>` (`flex-1`).
  The header stays a pure static background band with the `<h1>`; only the island needs JS.
- **States:** none (static).

### SearchForm (`SearchForm.tsx`)
- **Purpose:** take an IP or domain and submit it.
- **Structure:** `<form role="search" novalidate onSubmit>` → visually hidden `<label for="query">Search for any IP address or domain</label>` → `<input id="query" name="query" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Search for any IP address or domain" aria-describedby="query-error" aria-invalid={...}>` → `<button type="submit" aria-label="Search">` with `<ArrowIcon />` → `<p id="query-error" role="alert">` (only when there is an error).
- **Props:** `onSearch(query: ParsedQuery)`, `pending: boolean`. **Local state:** `error` signal (string | null). On submit: `parseQuery(input.value)`; `empty` or `invalid` → set the error, don't call `onSearch`; otherwise clear the error and call `onSearch`. Typing clears the error.
- **Content:** placeholder above; error messages: empty → "Please enter an IP address or domain"; invalid → "Enter a valid IP address (e.g. 8.8.8.8) or domain (e.g. example.com)".
- **States:**
  - input default: white, gray-950 text 18px, placeholder gray-400; `cursor-pointer` on hover (the active-states image shows a pointer); focus-visible: 2px outline (white/gray-950 so it shows against both the blue and the white).
  - button default: black, white arrow; **hover: gray-950** (`hsl(0 0% 17%)`, as in active-states.jpg); focus-visible: outline; while pending: `aria-busy="true"`, arrow replaced by a small spinner or reduced opacity, still clickable (a new search replaces the old one).
  - error: the input gets a 2px red-600 outline, and the message appears just below the group in **white** text, 0.875rem, weight 500 (red text on the blue header would not have enough contrast).
- **Responsive:** full width on mobile, 555px max on desktop; the input font stays 18px.

### InfoCard (`InfoCard.tsx`)
- **Purpose:** show the 4 facts, or the loading/error state.
- **Structure:** `<section aria-labelledby="results-heading" aria-live="polite">` with a visually hidden `<h2 id="results-heading">Search result</h2>`, then `<dl class="grid ...">` with four `<div>`s of `<dt>` + `<dd>`.
- **Props:** `info: LocationInfo | undefined`, `error: string | undefined`, `pending: boolean`.
- **Content:** labels "IP Address", "Location", "Timezone", "ISP" (uppercase via CSS, so screen readers read them as words). Values from `LocationInfo`, e.g. `192.212.174.101` / `Brooklyn, NY 10001` / `UTC -05:00` / `SpaceX Starlink`. Missing value → "—".
- **States:**
  - loading (first load, inside `<Loading>` fallback): the four labels with skeleton bars or "…" values, same size as the real card (no layout jump);
  - pending (a new search in flight): the card keeps the old values at reduced opacity, `aria-busy="true"`;
  - error: the card shows only a single centered message (gray-950, weight 500, e.g. "We couldn't find that address. Check it and try again."), with a min height so it doesn't collapse. The map keeps the last good location.
  - no hover states (not interactive).
- **Responsive:** see section 7 (stacked/centered → 2×2 → 4 columns with dividers).

### LocationMap (`LocationMap.tsx`)
- **Purpose:** show the location on an interactive map.
- **Structure:** `<div ref={el} class="h-full w-full min-h-[300px]" role="region" aria-label="Map of the location">`.
- **Props:** `lat: number`, `lng: number`, `label: string` (for the marker's alt text / title).
- **Behavior:** `onSettled(() => { map = L.map(el, { zoomControl: false }) ...; return () => map.remove() })` (the default zoom control is turned off here so it can be re-added at `bottomright`). Default tile layer: `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png` with the OSM attribution (required by the tile usage policy). Add a zoom control at `bottomright` so it doesn't sit under the card. Marker: `L.marker([lat,lng], { icon: L.icon({ iconUrl: pinUrl, iconSize: [46, 56], iconAnchor: [23, 56] }), alt: props.label, keyboard: false })`. Split `createEffect(() => [props.lat, props.lng] as const, ([lat, lng]) => { map.setView([lat, lng], 13, { animate: !reducedMotion }); marker.setLatLng([lat, lng]) })`.
- **Leaflet CSS:** `import 'leaflet/dist/leaflet.css'` in this file.
- **States:** Leaflet's own (drag, zoom). Zoom buttons get a focus-visible outline and a hover background (gray-200) via a few rules in `global.css`.
- **Responsive:** fills `<main>`; calls `map.invalidateSize()` isn't needed unless the container size changes after creation (it doesn't, except on rotate/resize, which Leaflet handles).

### Tracker (`Tracker.tsx`, the island)
- **Purpose:** owns the state and wires the three components.
- **State:** `const [query, setQuery] = createSignal<ParsedQuery>({ kind: 'self' })`; `const result = createMemo(() => fetchLocation(query(), PUBLIC_IPIFY_KEY))` (async memo). `const lastGood = ...` a memo that keeps the last `ok` result, so an error doesn't remove the map/pin.
- **Render:** `<SearchForm onSearch={setQuery} pending={isPending(() => result())} />` · `<Loading fallback={<InfoCard loading />}>` → `<InfoCard info={...} error={...} pending={...} />` · `<LocationMap lat={...} lng={...} label={...} />` (shown once the first good result exists; before that, the map area keeps the gray background `#e5e3df` Leaflet uses).
- **Props:** none.

### ArrowIcon (`ArrowIcon.tsx`)
- Inline `<svg aria-hidden="true" width="11" height="14" viewBox="0 0 11 14">` with the starter's path, `stroke="currentColor"` (the original uses `stroke="#FFF"`).

## 9. Behavior & logic
### IPify API
- **Endpoint:** `GET https://geo.ipify.org/api/v2/country,city?apiKey=<key>[&ipAddress=<ip> | &domain=<domain>]`. With neither param, the API answers for the caller's own IP (used on page load).
- **Response (shape used):**
  ```ts
  type IpifyResponse = {
    ip: string
    location: { country: string; region: string; city: string; lat: number; lng: number; postalCode: string; timezone: string /* "-05:00" */; geonameId?: number }
    isp: string
    as?: { asn: number; name: string; route: string; domain: string; type: string }
    domains?: string[]
  }
  ```
- **Errors:** `422` with `{ code: 422, messages: "Input correct IPv4 or IPv6 address." }` (bad IP/domain), `403` (wrong key or no credits left), `400`, `5xx`, or a network failure (offline, ad blocker). `errorMessage(status)` maps them to user text:
  - 400/422 → "We couldn't find that address. Check it and try again."
  - 401/403 → "The lookup service refused the request (API key or credits)."
  - other / network → "Something went wrong. Please try again in a moment."
- **Credits:** the free plan has a limited monthly number of lookups. To spare them: validate input before calling (invalid input never hits the API); don't refetch when the same query is submitted twice (compare with the current query and skip `setQuery`); e2e tests mock the API.

### Pure functions (what the unit tests cover)
- `parseQuery(input: string): ParsedQuery` (`lib/query.ts`): trims; empty → `{ kind: 'empty' }`; strips a leading `http://`/`https://`, a path, a port and a trailing dot (so a pasted URL works); IPv4 (four 0-255 octets, no leading zeros beyond `0`) → `{ kind: 'ip', value }`; IPv6 (contains `:` and only hex/`:`/`.`, at most one `::`) → `ip`; a hostname (labels of letters/digits/hyphens, not starting/ending with `-`, at least one dot, TLD of 2+ letters) → `{ kind: 'domain', value: lowercased }`; anything else → `{ kind: 'invalid' }`. Note `999.1.1.1` is **invalid**, not a domain (all-numeric labels).
- `buildLookupUrl(query: ParsedQuery, apiKey: string): string` (`lib/ipify.ts`): builds the URL with `URL` / `URLSearchParams` (no string concatenation), `self` → no extra param, `ip` → `ipAddress`, `domain` → `domain`. Throws for `empty`/`invalid` (programming error: the form never sends them).
- `toLocationInfo(res: IpifyResponse): LocationInfo` (`lib/ipify.ts`): `{ ip, location: formatLocation(res.location), timezone: formatTimezone(res.location.timezone), isp: res.isp || '—', lat, lng }`.
- `formatLocation({ city, region, postalCode })` (`lib/format.ts`): `"<city>, <region> <postalCode>"`, dropping empty parts and their separators: `"Brooklyn, New York 10001"`; `{ city: '', region: 'Texas', postalCode: '' }` → `"Texas"`; all empty → `"—"`.
- `formatTimezone(offset: string)` (`lib/format.ts`): `"-05:00"` → `"UTC -05:00"`; `""` → `"—"`.
- `errorMessage(status: number | 'network'): string` (`lib/ipify.ts`): see above.
- `fetchLocation(query, apiKey, fetchFn = fetch): Promise<LookupResult>` (`lib/ipify.ts`): the only function that does I/O; catches everything and returns `{ ok: true, data: LocationInfo } | { ok: false, message }`. Injecting `fetchFn` keeps it testable, but it isn't in the 7 unit tests (it's covered by the e2e tests).

### State (Solid 2, in `Tracker.tsx`)
- `query` signal, async `result` memo, `<Loading>` for the first load, `isPending(() => result())` for later searches, a memo for the last good `LocationInfo` (the map and card keep it when a search fails).
- The key is read with `import { PUBLIC_IPIFY_KEY } from 'astro:env/client'` in `Tracker.tsx` only, and passed down to `fetchLocation`.
- Map centring: the card covers the top part of the map, so a centred pin can sit right under it on short screens. Default: after `setView`, `map.panBy([0, -cardOverlap / 2])` without animation, where `cardOverlap` = the card's bottom minus the map's top (measured in the effect). If that looks wrong in the designs, drop it: the designs show the pin in the middle of the visible map.
- No persistence (no `localStorage`).

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `images/pattern-bg-mobile.png` | `src/assets/pattern-bg-mobile.png` | `global.css` (`.header-bg`, base) | 375×300 |
| `images/pattern-bg-desktop.png` | `src/assets/pattern-bg-desktop.png` | `global.css` (`.header-bg`, `min-width: 48rem`) | 1440×280, `background-size: cover` so wider screens stretch it |
| `images/icon-location.svg` | `src/assets/icon-location.svg` | `LocationMap.tsx` (`?url` import → `L.icon`) | 46×56, anchor at bottom centre |
| `images/icon-arrow.svg` | not copied: inlined in `ArrowIcon.tsx` | `SearchForm.tsx` | 11×14, stroke white → `currentColor` |
| `images/favicon-32x32.png` | `src/assets/favicon-32x32.png` | `Layout.astro` (import → `favicon.src`) | |
| Rubik font | Google Fonts (CDN) | `Layout.astro` | 400, 500, 700 |
| Map tiles | OpenStreetMap tile server (CDN) | `LocationMap.tsx` | attribution required; mocked in e2e |
| `design/*.jpg`, `preview.jpg`, `index.html`, `AGENTS.md`, `CLAUDE.md`, `README-template.md` | not copied | | reference only |

## 11. Tests
Runner: Vitest (unit, Node environment) + Playwright (Chromium). Files: `src/lib/*.test.ts`, `tests/e2e/`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `parseQuery` | `"  192.212.174.101 "` and `"2001:4860:4860::8888"` | both `{ kind: 'ip', value: <trimmed input> }` |
| 2 | `parseQuery` | `"https://Example.com/path?x=1"` | `{ kind: 'domain', value: 'example.com' }` |
| 3 | `parseQuery` | `""`, `"999.1.1.1"`, `"not a domain"` | `empty`, `invalid`, `invalid` |
| 4 | `buildLookupUrl` | `self`, `ip 8.8.8.8`, `domain example.com` with key `"k"` | URL has `apiKey=k` and, respectively, no other param, `ipAddress=8.8.8.8`, `domain=example.com` |
| 5 | `toLocationInfo` | the design's sample response (Brooklyn, New York, 10001, `-05:00`, SpaceX Starlink) | `{ ip: '192.212.174.101', location: 'Brooklyn, New York 10001', timezone: 'UTC -05:00', isp: 'SpaceX Starlink', lat, lng }` |
| 6 | `formatLocation` | `{ city: '', region: 'Texas', postalCode: '' }` and all empty | `"Texas"` and `"—"` |
| 7 | `errorMessage` | `422`, `403`, `'network'` | the three messages from section 9 |

### Browser tests (1-3)
All tests call `mockIpify(page, ...)` first: `page.route('https://geo.ipify.org/**', ...)` answers from `fixtures.ts` (and records the request URLs), and `page.route('https://*.tile.openstreetmap.org/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: <1×1 png buffer> }))` keeps the tests offline and fast.

| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | See my own IP on load | mock returns the Brooklyn fixture; `page.goto('./')` | the card shows `192.212.174.101`, `Brooklyn, New York 10001`, `UTC -05:00`, `SpaceX Starlink`; one `.leaflet-marker-icon` is visible; the recorded request has no `ipAddress`/`domain` param |
| 2 | Search a domain | load as in 1; type `google.com`, press Enter | the request has `domain=google.com`; the card shows the second fixture's IP and location; the marker is still visible |
| 3 | Invalid input and API error | type `999.1.1.1`, click the button → error text visible, `aria-invalid="true"`, **no new request**; then make the mock answer `422`, search `1.2.3.4` | the card shows "We couldn't find that address…"; the map and marker are still there |

## 12. Accessibility
- Landmarks: `<header>`, `<main>`, `<form role="search">`; one `<h1>` ("IP Address Tracker"), a visually hidden `<h2>` for the results.
- The input has a real `<label>` (visually hidden), not only a placeholder; the button has `aria-label="Search"` and the SVG is `aria-hidden`.
- Errors: `aria-invalid` + `aria-describedby` on the input, message in `role="alert"`.
- Results: the card is `aria-live="polite"`, so a screen reader announces the new facts after a search; `aria-busy` while pending.
- Facts use `<dl>/<dt>/<dd>`; labels are uppercased with CSS (`uppercase`), not typed in caps.
- Keyboard: Enter submits; Tab order is input → button → map (Leaflet makes the map focusable and arrow keys pan it) → zoom buttons → attribution links. Visible `focus-visible` outlines on all of them, working against the blue header and the white card.
- Contrast: gray-950 on white is fine; gray-400 (`hsl(0 0% 58%)`) labels on white are ~3:1, below 4.5:1 for 10-12px text: keep the design's colour (bold uppercase) but list it in the README as a known design trade-off, or darken it slightly (`hsl(0 0% 46%)`) if you want strict AA. Default: darken to pass AA, it is barely visible.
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
  "title": "ASTRO - SOLIDJS - TS - TAILWIND - API",
  "subtitle": ""
}
```
And a row at the top of the Intermediate table in the root `README.md`:
`| IP Address Tracker | Astro · SolidJS · TypeScript · Tailwind · Leaflet · API | [Code](docs/intermediate/ip-address-tracker/) · [Live](https://josechallenges.netlify.app/intermediate/ip-address-tracker/dist/) |`

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented (input pointer cursor, button hover gray-950, focus-visible everywhere, pending, error)
- [ ] All user stories in section 3 work: own IP on load, IP (v4 and v6) and domain search update the card and move the pin
- [ ] Invalid input never calls the API; API errors show a message and keep the last result on the map
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML, results announced
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (`npm run build` has no type errors, `npm run lint` is clean)
- [ ] Works when served with `npx serve docs` from its sub-path `/intermediate/ip-address-tracker/dist/`, no broken asset paths (backgrounds, favicon, pin, JS/CSS)
- [ ] Only source and deploy files are committed (no `node_modules/`, no `.astro/`, no `.env`, no test reports); needed JSON files are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in its level) and README updated

## 15. Assumptions
- **Location text:** IPify returns the full region name ("New York"), not the design's "NY". The card shows `Brooklyn, New York 10001`; no state-abbreviation table.
- **Tablet design:** none given; a 2×2 card grid from 48rem until the 4 columns fit at 64rem.
- **Map look:** the designs show Google-style tiles; OpenStreetMap's standard tiles are used (free, no key). Zoom 13 on each result. Zoom control at bottom right; scroll-wheel zoom left on.
- **Divider and error colours, header fallback blue:** not in the style guide; estimated (section 6).
- **Fact labels contrast:** darkened slightly from gray-400 to pass WCAG AA (section 12).
- **Pin offset:** small upward pan so the pin isn't hidden under the card on short screens (section 9); drop it if it looks off.
- **Error copy and the loading fallback text:** written here (section 8/9); not in the designs.
- **Repeated identical searches:** skipped, to save API credits.
- **IPv6 validation:** a pragmatic check (hex groups, at most one `::`), not a full RFC parser; the API rejects anything that slips through with a 422.
- **Overlay offsets** (`top-[84px]` / `lg:top-[94px]`, header heights): measured from the JPGs, fine-tune against the designs.

## 16. Implementation plan
Tickets: 1 · single ticket (one page with one island; the API layer is small and only feeds this page, 8 steps). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · IP address tracker
- **Done when:** every user story in section 3 and every acceptance criterion in section 14 pass.
- **Depends on:** none
- **Branch:** `feature/ip-address-tracker`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `ip tracker: scaffold astro with solid, tailwind, leaflet, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `.oxlintrc.json`, `package.json` scripts, `.env.example`, `src/assets/`, root `.gitignore` | `npm run dev` serves the minimal page at `/intermediate/ip-address-tracker/dist/`; `npm run build` without `.env` fails with the `astro:env` error, and with `.env` writes `dist/index.html`; `npm run lint` runs; the five `git check-ignore` checks print the expected rules |
| T1.2 | `ip tracker: theme tokens, rubik font, layout and header shell with first build` | `src/styles/global.css`, `layouts/Layout.astro`, `pages/index.astro`, `dist/` | header with the mobile pattern at 375px and the desktop one from 768px, "IP Address Tracker" in Rubik 500; favicon shows; `bg-red-500` (a default Tailwind colour) generates nothing; `npx serve docs` shows it at `/intermediate/ip-address-tracker/dist/` with the backgrounds loading |
| T1.3 | `ip tracker: pure query, url, mapping and format functions with unit tests` | `lib/types.ts`, `lib/query.ts`, `lib/ipify.ts`, `lib/format.ts`, `lib/query.test.ts`, `lib/ipify.test.ts` | `npm run test:run`: the 7 unit tests pass; `npm run check` and `npm run lint` clean |
| T1.4 | `ip tracker: tracker island with search form and info card on the ipify api` | `components/Tracker.tsx`, `SearchForm.tsx`, `InfoCard.tsx`, `ArrowIcon.tsx`, `pages/index.astro` | on load the card shows your own IP; searching `8.8.8.8` and `google.com` updates it (Network tab: `ipAddress=` / `domain=` params); `999.1.1.1` shows the inline error and makes no request; card stacked at 375px, 2×2 at 768px, 4 columns with dividers at 1440px |
| T1.5 | `ip tracker: leaflet map with custom pin following the result` | `components/LocationMap.tsx`, `Tracker.tsx`, `global.css` | the map fills the space below the header with the black pin on your location; a search moves the map and the pin; the card sits above the map and its zoom control; no default-marker 404s in the console |
| T1.6 | `ip tracker: loading, pending and error states, hover and focus, accessibility and responsive polish` | components, `global.css` | first-load skeleton has the card's size; a slow search (DevTools throttling) dims the card and marks the button busy; an API error (wrong key in `.env`) shows the message and keeps the old pin; button hover is gray-950; Tab-only run through the form and map shows every focus ring; no horizontal scroll at 320px; reduced motion disables the map animation |
| T1.7 | `ip tracker: e2e tests with mocked ipify and tiles` | `tests/e2e/fixtures.ts`, `tests/e2e/tracker.spec.ts` | `npm run test:e2e`: the 3 browser tests pass; the IPify dashboard shows no new requests from the run |
| T1.8 | `ip tracker: build and showcase card` | `dist/`, `docs/assets/rawProjectsData.json`, root `README.md` | `npm run build` clean (with `.env`); the card shows first in the Intermediate tab of `npx serve docs` and opens the working page with your own IP and the map; `git status` shows no `.env` |
