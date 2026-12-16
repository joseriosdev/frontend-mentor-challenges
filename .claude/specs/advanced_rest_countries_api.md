# advanced_rest_countries_api

> Frontend Mentor challenge · Level: **Advanced** · Tech: **React 19 (TypeScript) + Tailwind CSS v4 + React Router** · Category: **Build step**

## 1. Overview
"Where in the world?" is a country explorer built on the REST Countries data. The **home page** shows all 250 countries as flag cards (name, population, region, capital) under a search field ("Search for a country…") and a "Filter by Region" dropdown (Africa, America, Asia, Europe, Oceania). Clicking a card opens the **detail page**: a large flag next to the country's native name, population, region, sub region, capital, top level domain, currencies and languages, plus a row of **border country** buttons that link to those countries' own detail pages, and a "Back" button. A "Dark Mode" toggle in the header switches the whole UI between a light and a dark color scheme; the choice is remembered.

The challenge no longer uses the live API: the starter ships `data.json` with every country. The app treats it like an API: it is served as a static file and **fetched at runtime**, with loading and error states. The two pages are routes of one React app, using **React Router in hash mode** (`…/dist/#/country/BEL`), so deep links and reloads work on static hosting under a sub-path. The search text and the region live in the URL too (`#/?q=bel&region=europe`), so "Back" from a country returns to the same filtered list.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-8): scaffold the React + TS app with Vite, add React Router, lucide icons, Tailwind, the test tools and Oxlint, download Chromium, write the config, copy `data.json` to `public/` and add the `.gitignore` rules. After this, every later command runs on a known setup.
2. **Develop** (row 9): `npm run dev` with hot reload. Write the pure functions first (formatting, filtering, region parsing, listbox keys, the detail view model), then the shell (theme, router, data loader, header), then the home page from top to bottom, then the detail page. Style mobile first with utility classes, then add the `md:` / `lg:` variants.
3. **Test** (rows 10-12): lint and type-check, unit-test the pure functions while writing them, then run Playwright against the production build.
4. **Build** (row 13): `npm run build` type-checks and writes the deployable files (including `data.json`) to `dist/`, which is committed because Netlify runs no build.
5. **Verify** (rows 14-16): preview the build, then serve the whole `docs/` folder and open the project from its showcase sub-path, as Netlify serves it. Try a deep link (`…/dist/#/country/BEL`), a reload on it, and the browser Back button.

### Data flow
`public/data.json → loadCountries() (fetch once, memoized promise) → root route loader → { list, byCode } → useCountries() in any page`

`Home: URL ?q=&region= → useSearchParams() → filterCountries(list, { query, region }) (derived on render, not stored) → <CountryCard> grid`

`Detail: URL #/country/:code → useParams() → byCode.get(code) → toCountryDetail(country, byCode) → detail view + border <Link>s`

`type in search / pick a region → setSearchParams(…, { replace: true }) → URL changes → HomePage re-renders with the new filtered list`

`click a card or a border country → <Link to="/country/DEU"> → new history entry → CountryPage re-renders, focus moves to its h1`

`click "Dark Mode" → useTheme() → class "dark" on <html> + localStorage → CSS custom properties switch → every themed utility (bg-page, bg-element, text-ink) changes color`

### Patterns used
- **Route loader (fetch before render):** the root route's `loader` fetches the data before any page renders. Pages never handle "data not there yet": the router shows the `HydrateFallback` while loading and the `errorElement` if the fetch fails.
- **Memoized promise:** `loadCountries()` keeps one promise in a module variable, so the 396 KB file is fetched once even though the loader re-runs when the search params change. A failed promise is cleared so "Try again" fetches again.
- **URL as the source of truth:** search text, region and the selected country are read from the URL. No `useState` copy can disagree with it, and Back/Forward, reload and shared links all keep the view.
- **Derived state:** the filtered list is computed from `list` + URL params during render (with `useMemo`), never stored in state and synced with an effect.
- **Pure core, thin shell:** formatting, filtering, region parsing, listbox key rules and the detail mapping live in `src/lib/*.ts` with no React and no DOM, so Vitest runs them in Node.
- **Lookup map:** `byCode: Map<alpha3Code, Country>` is built once. It resolves border codes to names in O(1) and finds the country for `/country/:code`.
- **View model:** `toCountryDetail()` turns the raw country into ready-to-show strings (joined languages, formatted population, "N/A" fallbacks), so the JSX has no data logic and every fallback lives in one tested place.
- **Theme with CSS custom properties + class strategy:** semantic tokens (`page`, `element`, `ink`, `input`) are CSS variables whose values switch under `.dark`. A tiny inline script in `index.html` sets the class before the first paint (no flash of the wrong theme).
- **Stretched link:** the whole card is clickable through one real `<a>` on the country name, whose `::after` covers the card. One tab stop per card and a meaningful link text.
- **WAI-ARIA listbox (select-only combobox):** the region filter is a button plus a `role="listbox"` popup with `aria-activedescendant`, arrow keys, Home/End, Enter, Escape and click-outside.
- **React 19 document metadata:** each page renders its own `<title>`, and React hoists it into `<head>`.

### Things to practise
- No extra notes were given. Compared with the earlier React projects (`weather-app`, `frontpage-feed-reader`, both with SASS), this one adds **Tailwind CSS with React**, **React Router's data router** (`createHashRouter`, loaders, `errorElement`, `useSearchParams`, `useParams`), a **persisted light/dark theme**, and a **hand-built accessible listbox**.

## 3. User stories
- [ ] Users should be able to see all countries from the data on the homepage
- [ ] Users should be able to search for a country using an `input` field
- [ ] Users should be able to filter countries by region
- [ ] Users should be able to click on a country to see more detailed information on a separate page
- [ ] Users should be able to click through to the border countries on the detail page
- [ ] Users should be able to toggle the color scheme between light and dark mode, and the choice is remembered on the next visit (optional in the brief, included)
- [ ] Users should be able to go back from a country to the list with their search and filter kept, and open a country or a filtered list from its URL (implied by the routing decision)
- [ ] Users should be able to see a loading state while the data loads, an error message with a retry if it fails, and a message when no country matches (implied)
- [ ] Users should be able to see hover and focus states for all interactive elements (implied)
- [ ] Users should be able to view the optimal layout depending on their device's screen size (implied)
- [ ] Users should be able to use the whole app with the keyboard only, including the region dropdown (implied)

## 4. Tech stack & project setup
- **Tech:** React **19** with TypeScript (Vite `react-ts` template, `strict`), Vite (current), **React Router v8** (`react-router` package, data router with `createHashRouter`; v8 only removed `react-router-dom` and v7 future flags, none used here), **Tailwind CSS v4** through `@tailwindcss/vite`, **lucide-react** for the four icons. No state library, no data-fetching library, no UI component library.
- **Decisions:**
  - **Routing: React Router in hash mode.** `createHashRouter` + `RouterProvider`. URLs look like `…/dist/#/country/BEL`. The part after `#` never reaches the server, so deep links and reloads work from any sub-path on Netlify with no rewrite rules. Routes: `/` (home) and `/country/:code` (detail, `code` = `alpha3Code`), plus a `*` catch-all, all children of one root layout route.
  - **Data: fetched at runtime.** `data.json` is copied unchanged to `public/data.json`, so Vite copies it to `dist/data.json`. `loadCountries()` fetches `./data.json` (relative to the document, which is always `…/dist/index.html` with hash routing). It runs as the **root route's loader**, so both pages read the result with `useRouteLoaderData('root')` wrapped in a typed `useCountries()` hook. There are loading (`HydrateFallback`) and error (`errorElement`) states. The JS bundle stays small (the data is not bundled).
  - **Region filter: custom ARIA listbox** (button + popup `role="listbox"`), built by hand to match the design's popup. No native `<select>`, no headless UI library.
  - **Icons: lucide-react** (`Search`, `ChevronDown`, `Moon`, `ArrowLeft`), tree-shaken so only those four are bundled. All are decorative (`aria-hidden`), and the controls carry the accessible names.
  - **Styling: Tailwind CSS v4 only.** Utility classes go in the `.tsx` markup. `src/index.css` holds `@import "tailwindcss";`, the `dark` custom variant, the `@theme` tokens, the semantic theme variables and a short `@layer base`. No CSS Modules, no SASS. Media queries are the `md:` / `lg:` variants.
  - **Theme tokens: semantic.** Components use `bg-page`, `bg-element`, `text-ink`, `text-input`, which point to CSS variables that change under `html.dark`. This avoids repeating `bg-white dark:bg-blue-900` pairs on every element. The `dark:` variant (class-based, via `@custom-variant`) is still available for one-offs, such as filling the moon icon.
  - **Theme persistence:** `localStorage` key `theme` (`'light' | 'dark'`). With nothing stored, follow `prefers-color-scheme`. An inline script in `index.html` applies it before the first paint.
  - **Search and filter in the URL:** `?q=` (raw text) and `?region=` (lowercase region: `africa`, `americas`, `asia`, `europe`, `oceania`), updated with `{ replace: true }` so typing doesn't create one history entry per key.
  - **Fonts:** Nunito Sans 300 / 600 / 800 from Google Fonts (`<link>` with `preconnect` in `index.html`).
- **Source location:** `docs/advanced/rest-countries-api/`
- **Deploy location:** `docs/advanced/rest-countries-api/dist/` (committed), live at `/advanced/rest-countries-api/dist/`. Opening `/advanced/rest-countries-api/` itself shows the dev `index.html` (a blank page), which is expected.
- **File structure:**
  ```
  docs/advanced/rest-countries-api/
  ├── index.html                  # <html lang="en">, <title>, favicon, meta description, color-scheme, fonts, no-flash theme script, <div id="root">
  ├── package.json                # scripts: dev, build, preview, lint, typecheck, test, test:run, test:e2e
  ├── package-lock.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json   # from the template
  ├── vite.config.ts              # base './', react() + tailwindcss(), Vitest include, preview port 4282
  ├── .oxlintrc.json              # Oxlint config (from the template, adjusted)
  ├── playwright.config.ts        # testDir tests/e2e, chromium, webServer on 4282
  ├── public/
  │   ├── data.json               # starter data, unchanged (un-ignored in .gitignore)
  │   └── favicon.svg             # small globe icon (the starter has no favicon)
  ├── src/
  │   ├── main.tsx                # createRoot(...).render(<StrictMode><RouterProvider router={router} /></StrictMode>); imports index.css
  │   ├── index.css               # @import "tailwindcss"; @custom-variant dark; @theme; :root / .dark variables; @layer base
  │   ├── router.tsx              # createHashRouter route tree (root layout + loader + fallbacks, home, country, *)
  │   ├── lib/
  │   │   ├── types.ts            # Country, Currency, Language, Region, CountriesData, CountryDetail, Theme
  │   │   ├── format.ts           # PURE: formatPopulation(), formatList()
  │   │   ├── filter.ts           # PURE: REGIONS, normalizeText(), parseRegion(), filterCountries()
  │   │   ├── listbox.ts          # PURE: nextOptionIndex()
  │   │   ├── detail.ts           # PURE: indexByCode(), toCountryDetail()           (T2)
  │   │   ├── theme.ts            # PURE: resolveTheme(); THEME_STORAGE_KEY
  │   │   ├── countries-api.ts    # loadCountries(): memoized fetch of ./data.json → CountriesData
  │   │   ├── format.test.ts      # unit test 1
  │   │   ├── filter.test.ts      # unit tests 2-4
  │   │   ├── listbox.test.ts     # unit test 5
  │   │   └── detail.test.ts      # unit tests 6-7                                    (T2)
  │   ├── hooks/
  │   │   ├── useCountries.ts     # typed useRouteLoaderData('root') as CountriesData
  │   │   └── useTheme.ts         # [theme, toggle]: reads the <html> class, writes class + localStorage
  │   ├── components/
  │   │   ├── Layout.tsx          # skip link, <Header>, <main id="main"><Outlet/></main>, <ScrollRestoration/>
  │   │   ├── Header.tsx          # "Where in the world?" home link + <ThemeToggle>
  │   │   ├── ThemeToggle.tsx     # button, aria-pressed, Moon icon (outline / filled)
  │   │   ├── SearchInput.tsx     # labelled search input with icon; props: value, onChange
  │   │   ├── RegionFilter.tsx    # custom listbox; props: value: Region | null, onChange
  │   │   ├── CountryCard.tsx     # flag + name link + 3 facts; prop: country
  │   │   ├── StatusMessage.tsx   # shared box for loading / error / empty / not-found messages
  │   │   ├── InfoRow.tsx         # "<b>Label:</b> value" line; props: label, value               (T2)
  │   │   └── BorderList.tsx      # "Border Countries:" + chip links; prop: borders                 (T2)
  │   └── pages/
  │       ├── HomePage.tsx        # search + filter toolbar, live result count, card grid / empty state
  │       ├── CountryPage.tsx     # Back button, flag, detail columns, borders                      (T2)
  │       ├── NotFoundPage.tsx    # unknown route or unknown country code
  │       ├── LoadingPage.tsx     # HydrateFallback: header + "Loading countries…" + card skeletons
  │       └── ErrorPage.tsx       # errorElement: header + message + "Try again"
  ├── tests/
  │   └── e2e/
  │       └── countries.spec.ts
  └── dist/                       # build output (committed), includes dist/data.json
  ```
- **Config:**
  - `vite.config.ts`:
    ```ts
    /// <reference types="vitest/config" />
    import { defineConfig } from 'vite';
    import react from '@vitejs/plugin-react';
    import tailwindcss from '@tailwindcss/vite';

    export default defineConfig({
      base: './',                                // relative URLs, works under /advanced/rest-countries-api/dist/
      plugins: [react(), tailwindcss()],
      preview: { port: 4282, strictPort: true }, // 4273-4281 are other projects' previews
      test: { include: ['src/**/*.test.ts'], environment: 'node' },
    });
    ```
    Keep the default `build.outDir: 'dist'`. The unit tests only cover pure `.ts` files, so `environment: 'node'` is enough (no jsdom, no Testing Library).
  - `router.tsx` (shape, not final code):
    ```tsx
    export const router = createHashRouter([
      {
        id: 'root',
        path: '/',
        element: <Layout />,
        loader: () => loadCountries(),
        HydrateFallback: LoadingPage,
        errorElement: <ErrorPage />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'country/:code', element: <CountryPage /> },   // added in T2
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ]);
    ```
    `RouterProvider` is imported from `react-router/dom`, everything else from `react-router`.
  - `tsconfig.app.json`: keep the template settings (`strict`, `jsx: react-jsx`). `tsconfig.node.json`: add `playwright.config.ts` and `tests/**/*.ts` to `include`.
  - `package.json` scripts: `"dev": "vite"`, `"build": "tsc -b && vite build"` (template), `"preview": "vite preview"`, `"lint": "oxlint"`, `"typecheck": "tsc -b"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`.
  - `.oxlintrc.json` (the template's, adjusted): `"plugins": ["react", "typescript", "oxc", "import", "jsx-a11y"]`, `"rules": { "react/rules-of-hooks": "error", "react/exhaustive-deps": "warn", "react/only-export-components": ["warn", { "allowConstantExport": true }] }`, `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`. `router.tsx` exports a non-component (`router`), which is fine because it exports no components.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4282'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4282', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. Every test stubs the flag CDN in a `beforeEach`: `page.route('https://flagcdn.com/**', r => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"/>' }))`, so tests never depend on the network.
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`), since all rules live in the root `.gitignore`.
  - Delete the template `README.md`, `public/vite.svg` (and any other template file in `public/`), `src/assets/` (`react.svg` and the rest), `src/App.css`, `src/App.tsx` (the router replaces it). Empty `src/index.css` and refill it as in section 6.
  - If ESLint was installed anyway (`eslint.config.js`, `eslint*` / `typescript-eslint` packages, a `lint` script calling eslint), remove all of it.
  - `index.html`:
    ```html
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta name="description" content="Browse every country: search, filter by region and explore borders, in light or dark mode." />
      <meta name="color-scheme" content="light dark" />
      <link rel="icon" type="image/svg+xml" href="./favicon.svg" />
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
      <link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:wght@300;600;800&display=swap" rel="stylesheet" />
      <title>Where in the world? | REST Countries</title>
      <script>
        // Runs before first paint. Keep in sync with resolveTheme() in src/lib/theme.ts.
        (function () {
          var stored = null;
          try { stored = localStorage.getItem('theme'); } catch (e) {}
          var dark = stored ? stored === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
          if (dark) document.documentElement.classList.add('dark');
        })();
      </script>
    </head>
    ```
    The inline script duplicates three lines of `resolveTheme()` on purpose: it must run synchronously before the CSS paints, and a module script runs too late.
- **Assets:**
  - `public/` is copied as-is to the root of `dist/`. `data.json` goes there unchanged and is fetched with the relative URL `./data.json`. `favicon.svg` is a small hand-written globe (the starter has no favicon or images).
  - Flags are **not** copied: they load from `flagcdn.com` through the URLs in the data (`flags.png` = 320px wide for cards, `flags.svg` for the detail page).
  - Icons come from `lucide-react` as components, so no icon files.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright report folders are already covered at any depth):
  ```gitignore
  # rest-countries-api (React + TS + Tailwind): keep config and data, build output in dist/ is committed (including its copy of data.json)
  !docs/advanced/rest-countries-api/package.json
  !docs/advanced/rest-countries-api/package-lock.json
  !docs/advanced/rest-countries-api/tsconfig*.json
  !docs/advanced/rest-countries-api/.oxlintrc.json
  !docs/advanced/rest-countries-api/public/data.json
  !docs/advanced/rest-countries-api/dist/data.json
  ```
  **Watch out:** the root rule `*.json` would also ignore the built `dist/data.json`. Without the last line the live site deploys without its data and shows the error page, even though it works locally.

  Verify from the repo root, reading the printed rule (`!` means committed) rather than the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/advanced/rest-countries-api/public/data.json` → prints the `!…/public/data.json` rule.
  - `git check-ignore -v --no-index docs/advanced/rest-countries-api/dist/data.json` → prints the `!…/dist/data.json` rule.
  - `git check-ignore -v --no-index docs/advanced/rest-countries-api/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/advanced/rest-countries-api/dist/index.html` → prints nothing (not ignored, so it is committed).

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest rest-countries-api -- --template react-ts --no-interactive --no-immediate --no-eslint` | `docs/advanced/` | Scaffolds the React + TypeScript project. `--` passes the flags through npm to the scaffolder, `--no-interactive` stops it asking questions, `--no-immediate` stops it installing and starting the dev server on its own, and `--no-eslint` keeps Oxlint as the linter. Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/advanced/rest-countries-api/` | Installs the template's dependencies (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `typescript`, `oxlint`) into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install react-router lucide-react` | `docs/advanced/rest-countries-api/` | Installs React Router v8 (routes, loaders, URL params) and the lucide icon components. Both are runtime dependencies. |
| 4 | `npm install -D tailwindcss @tailwindcss/vite` | `docs/advanced/rest-countries-api/` | Installs Tailwind v4 and its Vite plugin, which scans the `.tsx` files and generates only the utility classes they use. |
| 5 | `npm install -D vitest @playwright/test` | `docs/advanced/rest-countries-api/` | Installs Vitest (unit tests, reads `vite.config.ts`) and Playwright (browser tests). Oxlint already came with the template. If it didn't, add `oxlint` here and run `npx oxlint --init`. |
| 6 | `npx playwright install chromium` | `docs/advanced/rest-countries-api/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 7 | Edit `vite.config.ts`, `tsconfig.node.json`, `package.json`, `.oxlintrc.json`, `index.html`, write `playwright.config.ts` | `docs/advanced/rest-countries-api/` | Applies the config from section 4 (relative base, Tailwind plugin, test include, preview port, scripts, fonts, theme script). Not a command, but it must happen before the first build. Also add the root `.gitignore` rules. |
| 8 | Copy `data.json` to `public/` | `docs/advanced/rest-countries-api/` | The only starter file the app uses (section 10). `/feature load` asks for the starter path. |
| 9 | `npm run dev` | `docs/advanced/rest-countries-api/` | Starts the Vite dev server with hot reload at `http://localhost:5173`. Open `http://localhost:5173/#/country/BEL` to jump to a route. |
| 10 | `npm run lint` / `npm run typecheck` | `docs/advanced/rest-countries-api/` | Oxlint reports likely bugs (unused variables, broken hook rules, a11y mistakes in JSX). `tsc -b` checks the types of the app, config and test files without emitting files. |
| 11 | `npm test` / `npm run test:run` | `docs/advanced/rest-countries-api/` | Vitest runs the unit tests in `src/**/*.test.ts`, in watch mode while coding or as a single run. |
| 12 | `npm run test:e2e` | `docs/advanced/rest-countries-api/` | Playwright builds, starts `vite preview` on port 4282 and runs `tests/e2e/` in Chromium against the production build. |
| 13 | `npm run build` | `docs/advanced/rest-countries-api/` | Runs `tsc -b && vite build`: a type check, then the production build into `dist/` (minified, hashed file names, Tailwind trimmed to the used classes, `public/` copied, so `dist/data.json` exists). This is what gets deployed and committed. |
| 14 | `npm run preview` | `docs/advanced/rest-countries-api/` | Serves `dist/` at `http://localhost:4282` to check the build before committing. |
| 15 | `npx serve docs` | repo root | Serves the whole showcase. Open the card on the Advanced tab (`/advanced/rest-countries-api/dist/`), then a deep link `…/dist/#/country/BEL` and reload it, to check routing, data and flags from the sub-path, as on Netlify. |
| 16 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path. Run it for the four paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Defined once in `src/index.css`. `--color-*: initial;` removes Tailwind's default palette, so only these colors exist. The semantic tokens are what components use:

```css
@import "tailwindcss";
@source not "../dist";   /* dist/ is committed, so Tailwind's git-ignore-based auto-detection would rescan the old build */
@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --color-*: initial;
  --color-blue-900: hsl(209 23% 22%);  /* dark mode elements */
  --color-blue-950: hsl(207 26% 17%);  /* dark mode background */
  --color-grey-950: hsl(200 15% 8%);   /* light mode text */
  --color-grey-400: hsl(0 0% 50%);     /* light mode input (icon) */
  --color-grey-50:  hsl(0 0% 99%);     /* light mode background */
  --color-white:    hsl(0 0% 100%);    /* dark mode text, light mode elements */
  --font-sans: 'Nunito Sans', sans-serif;
  --shadow-control: 0 2px 9px 0 hsl(0 0% 0% / 0.05);
  --shadow-card: 0 0 7px 2px hsl(0 0% 0% / 0.03);
  --shadow-chip: 0 0 4px 1px hsl(0 0% 0% / 0.1);
}

/* semantic tokens → bg-page, bg-element, text-ink, text-input, placeholder:text-input */
@theme inline {
  --color-page: var(--theme-page);
  --color-element: var(--theme-element);
  --color-ink: var(--theme-ink);
  --color-input: var(--theme-input);
}

:root {
  color-scheme: light;
  --theme-page: var(--color-grey-50);
  --theme-element: var(--color-white);
  --theme-ink: var(--color-grey-950);
  --theme-input: hsl(0 0% 45%);       /* grey-400 darkened for 4.5:1 placeholder text, see section 12 */
}
:root.dark {
  color-scheme: dark;
  --theme-page: var(--color-blue-950);
  --theme-element: var(--color-blue-900);
  --theme-ink: var(--color-white);
  --theme-input: var(--color-white);
}
```

| Token (Tailwind class) | Light | Dark | Usage |
| --- | --- | --- | --- |
| `bg-page` | grey-50 `hsl(0 0% 99%)` | blue-950 `hsl(207 26% 17%)` | body background |
| `bg-element` | white | blue-900 `hsl(209 23% 22%)` | header, search, filter button and popup, cards, Back button, border chips |
| `text-ink` | grey-950 `hsl(200 15% 8%)` | white | all text |
| `text-input` | `hsl(0 0% 45%)` (≈ grey-400) | white | search placeholder; the search icon uses `text-grey-400 dark:text-white` |
| `shadow-control` / `shadow-card` / `shadow-chip` | as above | same values (barely visible on dark, as in the design) | controls / cards / chips |

`@layer base { body { @apply bg-page text-ink font-sans antialiased; } }`, plus a short `transition-colors` on themed surfaces (`motion-safe:` only).

### Typography
| Token | Value |
| --- | --- |
| Font family | Nunito Sans (Google Fonts), fallback `sans-serif` |
| Weights | 300 `font-light` (values, inputs, chips, Back), 600 `font-semibold` (labels "Population:", toggle text), 800 `font-extrabold` (site title, card name, detail h1) |
| Base size | Home items 14px (`text-sm`); detail page 16px (`text-base`) on desktop, 14px on mobile |
| Site title | 14px mobile → 24px `md` (`text-sm md:text-2xl`), extrabold |
| Theme toggle | 12px mobile → 16px `md`, semibold |
| Search / filter | 12px mobile → 14px `md`, `font-light` (input, button label and options) |
| Card name | 18px, extrabold, line-height 26px |
| Card facts | 14px, line-height 24px; label 600, value 300 |
| Detail h1 | 22px mobile → 32px `lg`, extrabold |
| Detail facts | 14px mobile → 16px `lg`, line-height 32px; label 600, value 300 |
| Border Countries label | 16px, semibold |
| Border chip | 12px mobile → 14px `lg`, light |
| Back button | 14px mobile → 16px `lg`, light |

### Spacing & radius
- Page gutter: 16px mobile (home controls), 28px mobile (detail), 40px `md`, 80px `lg`. Max content width 1280px (`max-w-[90rem]` container with `px-20` at `lg` = 1440 design).
- Header: 80px tall at every size, bottom shadow `shadow-control`.
- Home: 24px (mobile) / 48px (`md`+) from the header to the controls; controls 48px tall mobile, 56px `md`+; 40px (mobile) / 48px (`md`+) from the controls to the grid.
- Card: 264px wide, ≈336px tall, flag area 160px tall, body padding 24px top / 24px sides / 44px bottom, 16px between name and facts. Grid gap 40px mobile, 4.5rem (72px) `lg`.
- Detail: 40px (mobile) / 80px (`lg`) from the header to Back; 64px (mobile) / 80px (`lg`) from Back to the flag; flag 560×400 desktop; ≈120px gap between flag and text at `lg`; 32px between h1 and facts; 32px (mobile, two stacked groups) between fact groups; 68px above the borders row.
- Radius: 5px (`rounded-[5px]`) on search, filter, popup, cards, flag image corners of cards (top only); 6px on Back; 2px on chips.

## 7. Layout & responsive behavior (media queries)
Mobile first. The media queries are the Tailwind `md:` (48rem / 768px) and `lg:` (64rem / 1024px) variants, written in each component's classes. No custom breakpoints are needed. The page container is `mx-auto w-full max-w-[90rem] px-4 md:px-10 lg:px-20`, shared by the header and `<main>`.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Header: small title and toggle. Home: the search is full width, the filter (200px) sits under it, left aligned, and the cards form one column (264px wide, centered). Detail: everything stacks: Back, full-width flag, h1, first fact group, second fact group, then "Border Countries:" as its own line above wrapping chips. |
| Tablet | `@media (min-width: 48rem)` (`md:`) | Header type grows to the desktop sizes. Home: search (max 480px) and filter on one row, `justify-between`; the grid becomes `repeat(auto-fill, minmax(16.5rem, 1fr))`, so 2 columns at 768px. Detail: the flag is limited to `max-w-[35rem]`, and the two fact groups sit side by side. |
| Desktop | `@media (min-width: 64rem)` (`lg:`), checked against the `1440px` design | Gutter 80px; the grid gives 3 columns at 1024px and 4 at 1280px+ (gap 4.5rem). Detail: two columns, `grid-cols-2 items-center gap-x-[7.5rem]`, flag left (560×400), text right: h1, two fact columns, then borders on one line with the label inline (`flex items-baseline gap-4`, chips wrap). |
| Wide | above 1440px | The container stops at 90rem and centers. Nothing else changes. |

Details:
- **Card grid:** a `@utility card-grid` with explicit columns: 1 → `md` 2 → `lg` 3 → `xl` 4 (`minmax(0, 1fr)` each), gap 40px, 4.5rem from 1440px. (Changed in T1.4: `auto-fill, minmax(16.5rem, 1fr)` with a 4.5rem gap needs 936px for 3 columns, but the content box at 1024px is 864px, so it gave 2 columns at 1024 and 3 at 1280.) On mobile a card is `w-full max-w-[16.5rem] justify-self-center`. From `md` it fills its column (`md:max-w-none`). The flag is `h-40 w-full object-cover`.
- **Detail flag:** `object-cover` is used on cards only. On the detail page the flag keeps its own aspect ratio (`h-auto w-full max-w-[35rem]`), so unusual flags (Nepal, Switzerland, Qatar) aren't cropped.
- **Long names** ("United Kingdom of Great Britain and Northern Ireland", 52 chars) wrap. Never truncate, and check the card and h1 at 320px.
- **Region popup:** absolutely positioned under the filter button, same width (200px), 4px gap, `z-10`, so it overlaps the first card as in the design.
- No horizontal scroll from 320px up.

## 8. Components
### Layout (root route element)
- **Purpose:** the frame shared by all pages.
- **Structure:** skip link "Skip to content" (`sr-only focus:not-sr-only`, first focusable) → `<Header>` → `<main id="main" tabIndex={-1}>` with `<Outlet />` → `<ScrollRestoration />` (new pages start at the top; Back restores the list scroll position).
- **States:** n/a.

### Header
- **Structure:** `<header>` (`bg-element shadow-control`, 80px tall), container with `flex items-center justify-between`. Left: `<Link to="/">` with the text **"Where in the world?"** (not a heading, the pages own their `h1`). Right: `<ThemeToggle>`.
- **States:** the title link has no underline, an underline on hover and a `focus-visible` ring.
- **Responsive:** `text-sm` / `text-xs` mobile, `md:text-2xl` / `md:text-base`.

### ThemeToggle
- **Structure:** `<button type="button" aria-pressed={theme === 'dark'}>` containing `<Moon aria-hidden size={16|20} className="dark:fill-current" />` and the text **"Dark Mode"** (the design shows that label in both themes; `aria-pressed` tells screen readers the state).
- **Behavior:** calls `toggle()` from `useTheme()`, which flips the `dark` class on `<html>`, writes `localStorage.theme`, and updates its own state.
- **States:** hover: text underline; `focus-visible` ring; pressed: filled moon.

### SearchInput
- **Structure:** `<form role="search" onSubmit={e => e.preventDefault()}>` with `<label className="sr-only" for="search">Search for a country</label>`, `<input id="search" type="search" placeholder="Search for a country…" autoComplete="off">` and a `<Search aria-hidden>` icon positioned at the left (≈32px from the edge; the input text starts ≈74px in, `pl-[4.625rem]`).
- **Props:** `value: string`, `onChange(value: string)`.
- **Look:** `bg-element shadow-control rounded-[5px] h-12 md:h-14 w-full md:max-w-[30rem]`, placeholder `placeholder:text-input`, value `text-ink`.
- **States:** focus-visible ring on the input; the native clear button of `type="search"` clears it (→ `onChange('')`).

### RegionFilter
- **Purpose:** choose one region, or all.
- **Structure:** a wrapper `div.relative` with:
  - `<span id="region-label" class="sr-only">Filter by region</span>`
  - `<button id="region-button" type="button" aria-haspopup="listbox" aria-expanded={open} aria-labelledby="region-label region-button" aria-controls="region-listbox">` showing **"Filter by Region"** when `value` is null, otherwise the region's label, plus `<ChevronDown aria-hidden>` (rotates 180° when open, `motion-safe` transition).
  - when open: `<ul id="region-listbox" role="listbox" tabIndex={-1} aria-labelledby="region-label" aria-activedescendant={`region-option-${active}`}>` with `<li id="region-option-…" role="option" aria-selected={…}>` items: **All regions**, **Africa**, **America**, **Asia**, **Europe**, **Oceania**.
- **Props:** `value: Region | null`, `onChange(region: Region | null)`. **Local state:** `open: boolean`, `activeIndex: number`.
- **Behavior:**
  - Button: click, `ArrowDown`, `ArrowUp`, `Enter` and `Space` open the list and move focus to the `<ul>`, with the active option = the selected one (or "All regions").
  - List: `nextOptionIndex(key, activeIndex, count)` handles `ArrowDown` / `ArrowUp` (stop at the ends, no wrap), `Home` / `End`. `Enter` / `Space` / click selects, closes and returns focus to the button. `Escape` closes without changing and returns focus. `Tab` closes (focus moves on naturally). A `pointerdown` outside the wrapper closes it.
  - The active option is scrolled into view (`scrollIntoView({ block: 'nearest' })`).
- **Look:** button `bg-element shadow-control rounded-[5px] h-12 md:h-14 w-50 px-6 flex justify-between items-center`; popup `bg-element shadow-control rounded-[5px] py-4 mt-1 absolute w-full z-10`; options `px-6 py-1 cursor-pointer`.
- **States:** button hover / focus-visible ring; active option `bg-ink/10` (hover too); selected option `font-semibold` plus a check-less marker (the weight is enough).

### HomePage
- **Structure:** `<title>Where in the world? | REST Countries</title>`, `<h1 className="sr-only">Countries</h1>`, a toolbar (`<SearchInput>`, `<RegionFilter>`), a live region `<p role="status" className="sr-only">` with "{n} countries found", then either `<ul>` of `<li><CountryCard/></li>` or the empty `<StatusMessage>`: **No countries match "{query}"** (+ " in {Region}" when filtered).
- **State:** none of its own. `q` and `region` come from `useSearchParams()` (`parseRegion(params.get('region'))`), and `visible = useMemo(() => filterCountries(list, { query: q, region }), [list, q, region])`.
- **Updates:** `setSearchParams(prev => { … }, { replace: true })`. An empty value deletes the param, so the clean URL stays `#/`.

### CountryCard
- **Structure:** `<article className="relative bg-element rounded-[5px] shadow-card overflow-hidden">` → `<img src={flags.png} alt="" width={320} height={213} loading="lazy" decoding="async" className="h-40 w-full object-cover">` → body with `<h2>` containing `<Link to={`/country/${alpha3Code}`} className="after:absolute after:inset-0">{name}</Link>` (stretched link; in T1, before the detail route exists, the name is plain text) → `<dl>`-style facts: **Population:** `formatPopulation()`, **Region:** region, **Capital:** capital or "N/A".
- **States:** hover: `motion-safe:hover:-translate-y-1` and a stronger shadow; focus-visible on the link: a ring around the whole card (`has-[:focus-visible]:ring-2` on the article).
- **Content example:** Germany · Population: 83,516,593 (the data's figure; the design shows an older 81,770,900) · Region: Europe · Capital: Berlin.

### CountryPage (T2)
- **Structure:** `<title>{name} | REST Countries</title>`, a **Back** `<button>` (`<ArrowLeft aria-hidden>` + "Back", `bg-element shadow-chip rounded-md px-8 py-2`), then `<article>`: `<img src={flags.svg} alt={`Flag of ${name}`}>`, `<h1 tabIndex={-1} ref={headingRef}>{name}</h1>`, two `<dl>` groups via `<InfoRow>`:
  - group 1: **Native Name**, **Population**, **Region**, **Sub Region**, **Capital**
  - group 2: **Top Level Domain**, **Currencies**, **Languages**
  - then `<BorderList>`.
- **Behavior:** `code = useParams().code.toUpperCase()`, `country = byCode.get(code)`. When there's no match, render `<NotFoundPage>` ("We couldn't find a country with the code "XYZ"." + link "Back to all countries"). The detail comes from `toCountryDetail(country, byCode)`. On every `code` change, focus the h1 (`useEffect`). Back: `location.key !== 'default' ? navigate(-1) : navigate('/')`, so a deep-linked page (no history inside the app) still gets home.
- **Responsive:** see section 7.

### InfoRow (T2)
- `<div><dt className="inline font-semibold">{label}:</dt> <dd className="inline font-light">{value}</dd></div>` inside a `<dl>`.

### BorderList (T2)
- **Structure:** `<section aria-labelledby="borders-heading">` with `<h2 id="borders-heading">Border Countries:</h2>` and `<ul className="flex flex-wrap gap-2.5">` of `<li><Link to={`/country/${code}`} className="chip">{name}</Link></li>`. Chips: `bg-element shadow-chip rounded-[2px] min-w-24 px-4 py-1 text-center font-light`.
- **Empty:** "None (island or no land borders)" in `font-light` instead of the list. Data example: Belgium → France, Germany, Luxembourg, Netherlands (the design shows three).
- **States:** chip hover `bg-ink/5` overlay, focus-visible ring.

### StatusMessage / LoadingPage / ErrorPage / NotFoundPage
- `StatusMessage`: centered `bg-element rounded-[5px] p-8 text-center` box with a heading and optional action.
- `LoadingPage` (`HydrateFallback`): renders `<Header>` + "Loading countries…" (`role="status"`) and 8 pulsing card skeletons (`motion-safe:animate-pulse`).
- `ErrorPage` (`errorElement`): `<Header>` + "Something went wrong loading the countries." + the error message in small text + a **Try again** button (`window.location.reload()`). It also catches render errors (`useRouteError()`; for 404 responses show the not-found text).
- `NotFoundPage`: unknown path or code, with a link back to `/`.

## 9. Behavior & logic
- **Data loading (`src/lib/countries-api.ts`):**
  ```ts
  let cache: Promise<CountriesData> | null = null;
  export function loadCountries(): Promise<CountriesData> {
    cache ??= fetch('./data.json')
      .then(res => { if (!res.ok) throw new Error(`HTTP ${res.status}`); return res.json(); })
      .then((raw: unknown) => {
        if (!Array.isArray(raw)) throw new Error('Unexpected data shape');
        const list = raw as Country[];
        return { list, byCode: indexByCode(list) };
      })
      .catch(err => { cache = null; throw err; });
    return cache;
  }
  ```
  The loader re-runs when the search params change, but returns the cached promise immediately, so no new request is made. (In T1, `byCode` is a plain `new Map(list.map(c => [c.alpha3Code, c]))`; T2 moves it to `indexByCode()`.)
- **Types (`types.ts`):** `Country` holds only the fields the UI uses: `name`, `nativeName`, `capital?` (missing for 5 places), `region`, `subregion`, `population` (0 for 2 uninhabited islands), `topLevelDomain: string[]`, `currencies?: Currency[]` (missing for Antarctica), `languages: Language[]`, `borders?: string[]` (missing for 85), `alpha3Code`, `flags: { svg: string; png: string }`. `Region = 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania'`. `CountriesData = { list: Country[]; byCode: Map<string, Country> }`.
- **Pure functions** (what the unit tests cover):
  - `formatPopulation(n: number): string`: `Intl.NumberFormat('en-US')` → `"11,319,511"`, `0` → `"0"`.
  - `formatList(items: string[], fallback = 'N/A'): string`: joins with `", "`, or returns the fallback for an empty array.
  - `normalizeText(s: string): string`: `s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()`, so "Åland" matches "aland".
  - `REGIONS: { value: Region; slug: string; label: string }[]`: Africa, Americas (label **"America"**, as in the design), Asia, Europe, Oceania.
  - `parseRegion(param: string | null): Region | null`: case-insensitive match on the slug, anything else → `null`.
  - `filterCountries(list, { query, region }): Country[]`: keeps the countries whose `normalizeText(name)` contains `normalizeText(query)` (empty query = all), and whose `region === region` (null = all). Keeps the data order (alphabetical). Antarctica, Bouvet Island and Heard Island (regions Polar / Antarctic / Antarctic Ocean) only appear with "All regions".
  - `nextOptionIndex(key: string, current: number, count: number): number | null`: `ArrowDown` → `min(current + 1, count - 1)`, `ArrowUp` → `max(current - 1, 0)`, `Home` → 0, `End` → `count - 1`, any other key → `null` (not handled).
  - `resolveTheme(stored: string | null, prefersDark: boolean): Theme`: a valid stored value wins, otherwise the system preference.
  - (T2) `indexByCode(list): Map<string, Country>`.
  - (T2) `toCountryDetail(country, byCode): CountryDetail`: `{ name, nativeName, population: formatPopulation(…), region, subregion, capital: capital ?? 'N/A', topLevelDomain: formatList(topLevelDomain), currencies: formatList(currencies?.map(c => c.name) ?? []), languages: formatList(languages.map(l => l.name)), borders: { code, name }[] }`. Borders keep the data order, and a code with no match is skipped (none today, but the function must not crash).
- **Theme (`useTheme.ts`):** the initial state reads `document.documentElement.classList.contains('dark')` (already set by the inline script). `toggle()` computes the next theme, then sets the class with `classList.toggle('dark', next === 'dark')` and writes `localStorage.setItem('theme', next)` inside `try` (private mode can throw). No listener for system changes after an explicit choice.
- **Routing:** see section 4. URL examples: `#/`, `#/?q=united&region=europe`, `#/country/BEL`. An unknown path renders `NotFoundPage` inside the layout.
- **Focus & title:** each page renders its `<title>`. CountryPage focuses its h1 when `code` changes (also when moving from one country to a border country). Home does not move focus (so typing in the search isn't interrupted).
- **Performance:** 250 cards render at once (no virtualization needed). Flags are `loading="lazy"` with `width`/`height` so the layout doesn't shift, and the detail flag uses the SVG. Filtering 250 items per keystroke is cheap; `useDeferredValue(q)` is optional if typing ever feels slow.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `data.json` | `public/` | `countries-api.ts` (fetched as `./data.json`) | unchanged copy, 396 KB, un-ignored in `.gitignore` (both `public/` and `dist/` copies) |
| `favicon.svg` | `public/` | `index.html` | hand-written globe, relative `./favicon.svg` |
| Flag images | flagcdn.com (URLs in the data) | `CountryCard` (`flags.png`, 320px), `CountryPage` (`flags.svg`) | not copied; stubbed in browser tests |
| `Search`, `ChevronDown`, `Moon`, `ArrowLeft` | `lucide-react` | `SearchInput`, `RegionFilter`, `ThemeToggle`, `CountryPage` | `aria-hidden`, sized 16-20px |
| Nunito Sans 300/600/800 | Google Fonts CDN | `index.html` | not self-hosted |
| `design/*.jpg`, `preview.jpg`, `README*.md`, `style-guide.md`, `AGENTS.md`, `CLAUDE.md`, starter `.gitignore` | not copied | n/a | reference only |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Files: `src/lib/*.test.ts`, `tests/e2e/countries.spec.ts`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `formatPopulation` | `11319511`; `0`; `1000` | `"11,319,511"`; `"0"`; `"1,000"` |
| 2 | `filterCountries` | small fixture (Belgium, Belize, Belarus, Åland Islands, Germany); query `"  BEL "`; query `"aland"`; query `""` | the three "Bel…" countries in input order; Åland Islands (diacritics ignored); all five |
| 3 | `filterCountries` | same fixture; region `Europe` with query `""`; region `Europe` with query `"bel"`; region `Asia` with query `"bel"` | Belgium, Belarus, Åland Islands, Germany; Belgium and Belarus (Belize is Americas); `[]` |
| 4 | `parseRegion` | `"europe"`, `"AMERICAS"`, `"america"`, `null`, `"polar"` | `'Europe'`, `'Americas'`, `null`, `null`, `null` |
| 5 | `nextOptionIndex` | count 6: `('ArrowDown', 0)`, `('ArrowDown', 5)`, `('ArrowUp', 0)`, `('Home', 3)`, `('End', 1)`, `('a', 2)` | `1`, `5`, `0`, `0`, `5`, `null` |
| 6 | `toCountryDetail` (T2) | Belgium-like fixture with a `byCode` holding FRA, DEU, LUX, NLD | population `"11,319,511"`, languages `"Dutch, French, German"`, currencies `"Euro"`, borders `[{ code: 'FRA', name: 'France' }, …]` in data order |
| 7 | `toCountryDetail` (T2) | Antarctica-like fixture: no `capital`, no `currencies`, no `borders`, `population: 0`; plus a country whose `borders` has an unknown code `"XXX"` | capital `"N/A"`, currencies `"N/A"`, borders `[]`, population `"0"`; the unknown code is skipped without throwing |

### Browser tests (1-3)
Every test stubs `https://flagcdn.com/**` (section 4) and starts in the light theme (`test.use({ colorScheme: 'light' })`).

| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Search and filter by region (T1) | `goto('/')`; fill the search box (by its label "Search for a country") with `bel`; focus the "Filter by Region" button, press `ArrowDown`, `ArrowDown` ×4 (to Europe), `Enter`; `page.reload()`; then fill `zzz` | 250 cards before searching. After `bel`: the cards include Belgium and Belize, every card name contains "bel" (case-insensitive), the URL contains `q=bel`. After Europe: the button reads "Europe", focus is back on it, Belize is gone, Belgium is still there, the URL contains `region=europe`. After reload: same input value, button text and cards. After `zzz`: the text `No countries match "zzz"` is visible |
| 2 | Detail page and border countries (T2) | `goto('/#/?q=belgium')`; click the "Belgium" card; click the "Germany" border link; click "Back" twice; then `goto('/#/country/XYZ')` | After the card: URL ends with `#/country/BEL`, the h1 "Belgium" is visible **and focused**, the title is "Belgium \| REST Countries", the text includes "België" and "Dutch, French, German", and the border links are France, Germany, Luxembourg, Netherlands. After Germany: h1 "Germany". First Back: h1 "Belgium". Second Back: the home page with the search box still holding "belgium". Unknown code: the "couldn't find a country" message and a link to all countries |
| 3 | Theme toggle, persistence and mobile layout (T1) | `page.setViewportSize({ width: 375, height: 812 })`; `goto('/')`; click "Dark Mode"; `page.reload()`; click "Dark Mode" again | Before: `<html>` has no `dark` class, the button has `aria-pressed="false"`. After the click: `<html class="dark">`, `aria-pressed="true"`, the body's computed background differs from the light one and equals the computed `--color-blue-950` (compare computed values; don't hard-code an rgb string, the HSL→RGB rounding varies). After reload: still dark (from `localStorage`). After the second click: light again. Throughout: `document.documentElement.scrollWidth <= 375` (no horizontal scroll) |

## 12. Accessibility
- **Landmarks:** skip link, `<header>`, `<main id="main">`, `<form role="search">` on the home page. No `<nav>` (the only navigation is the title link).
- **Headings:** home: one `sr-only` `<h1>Countries</h1>`, then each card name is an `<h2>`. Detail: the country name is the `<h1>`, and "Border Countries:" is an `<h2>`.
- **Images:** card flags `alt=""` (the name is the link text next to them); detail flag `alt="Flag of {name}"`; lucide icons `aria-hidden`.
- **Search:** a real `<label>` (visually hidden) and a `type="search"` input inside a search landmark. The result count is announced through `role="status"` ("12 countries found"), and the empty state is visible text.
- **Region filter:** WAI-ARIA select-only combobox / listbox pattern (section 8): `aria-haspopup`, `aria-expanded`, `aria-controls`, `role="listbox"`, `role="option"` with `aria-selected`, `aria-activedescendant` for the active option, keyboard per the pattern, Escape and focus return.
- **Theme toggle:** a toggle button with `aria-pressed`. The visible label stays "Dark Mode", as in the design.
- **Cards:** one link per card (stretched), so one tab stop and a link text equal to the country name. The focus ring shows around the whole card.
- **Route changes:** each page sets `<title>`. The detail page moves focus to its h1 (`tabIndex={-1}`, `focus:outline-none` on programmatic focus only, keeping `focus-visible`). `ScrollRestoration` resets or restores scroll.
- **Focus:** `@layer base { :focus-visible { outline: 2px solid var(--theme-ink); outline-offset: 3px; } }`, which follows the theme (dark ring in light mode, white in dark mode).
- **Contrast:** ink on page/element ≈ 19:1 (light) and ≈ 13:1 (dark). The style guide's grey-400 `hsl(0 0% 50%)` on white is ≈ 3.95:1, below the 4.5:1 required for placeholder text, so the placeholder uses `hsl(0 0% 45%)` (≈ 4.7:1, visually almost the same). The search icon keeps grey-400 (non-text, ≥ 3:1).
- **Motion:** card lift, chevron rotation, skeleton pulse and theme color transitions are all `motion-safe:` only.
- **Zoom / reflow:** works at 320px wide and at 200% zoom without horizontal scroll. Long country names wrap.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `advanced` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab:
```json
{
  "url": "./advanced/rest-countries-api/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_475/Challenges/yhq5ihanseyinzwblaw1.jpg",
  "name": "REST Countries API",
  "title": "REACT - TS - TAILWIND",
  "subtitle": ""
}
```
And a matching row at the top of the Advanced table in the root `README.md`:
```markdown
| REST Countries API | React · TypeScript · Tailwind · React Router | [Code](docs/advanced/rest-countries-api/) · [Live](https://josechallenges.netlify.app/advanced/rest-countries-api/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches the mobile designs at 375px and the desktop designs at 1440px, home and detail, in both light and dark themes
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented (card hover/focus, search focus, filter open/active/selected, toggle pressed, Back and chip hover/focus, focus-visible everywhere)
- [ ] All user stories in section 3 work, including deep links, reload and Back/Forward with the search and region kept
- [ ] Loading, error (with retry), empty-result and not-found states are implemented
- [ ] Accessible: keyboard operable (including the region listbox), visible focus, focus moves to the detail h1, valid semantic HTML
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (lint and type check clean, the build has no errors)
- [ ] Works when served with `npx serve docs` from its sub-path `/advanced/rest-countries-api/dist/`, including a reload on `…/dist/#/country/BEL`, with the data and flags loading
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); the JSON config files, `public/data.json` **and `dist/data.json`** are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in the Advanced tab) and README updated

## 15. Assumptions
1. **Card order:** the data order (alphabetical: Afghanistan, Åland Islands, Albania…). The design's first row (Germany, USA, Brazil, Iceland) is just sample content.
2. **Population figures:** the data's 2024 values, not the older numbers in the design.
3. **"All regions" option:** added at the top of the region list so a filter can be cleared. The design shows only the five regions. The button shows "Filter by Region" when nothing is selected.
4. **"America" label:** the design's text, mapped to the data's `Americas` region (`?region=americas`). Polar / Antarctic territories (3) only show with "All regions".
5. **Search scope:** matches the common `name` only (contains, case and accent insensitive), not native names or codes.
6. **Missing data:** missing capital or currencies show "N/A". Population 0 shows "0". No borders shows "None (island or no land borders)" instead of an empty row.
7. **Back button:** browser-history back (returns to the previous country after following borders, or to the filtered list). With no history inside the app (deep link) it goes home.
8. **Theme toggle label:** always "Dark Mode", as in both designs. The state is in `aria-pressed` and the moon fill.
9. **Detail flag:** shown at its own aspect ratio, up to 560px wide, instead of being cropped to the design's 560×400 box. Card flags are cropped (`object-cover`) to keep the cards aligned.
10. **Placeholder color:** grey-400 darkened to `hsl(0 0% 45%)` for 4.5:1 contrast (section 12).
11. **Tablet:** no tablet design, so a 2-column grid and side-by-side fact groups at 768px (section 7).
12. **Favicon:** a small hand-written globe SVG, since the starter ships none.

## 16. Implementation plan
Tickets: 2 · two routes that each work on their own, with the data layer and the home page as a deployable first half. T1 ships a searchable, filterable, themed country list (cards not yet clickable). T2 adds the detail route, links the cards to it and adds the showcase card. One ticket would need about 11 steps. Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Home page: data loading, country list, search, region filter and theme
- **Done when:** user stories 1, 2, 3, 6, the loading/error/empty part of 8, and 9-11 for the home page work; unit tests 1-5 and browser tests 1 and 3 pass; a first build is committed in `dist/` (with `dist/data.json`).
- **Depends on:** none
- **Branch:** `feature/rest-countries-api-t1-home`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `rest countries api (T1): scaffold react ts with tailwind, react router, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts`, `tsconfig.node.json`, `package.json`, `.oxlintrc.json`, `playwright.config.ts`, `index.html` (fonts, meta, theme script), `public/data.json`, `public/favicon.svg`, root `.gitignore` | `npm run dev` shows an empty page with no console errors; `npm run build` writes `dist/index.html` **and `dist/data.json`**; `npm run lint` and `npm run typecheck` clean; the four `git check-ignore` checks print the expected rules |
| T1.2 | `rest countries api (T1): formatting, filtering, region parsing, listbox keys and theme logic with unit tests` | `src/lib/types.ts`, `format.ts`, `filter.ts`, `listbox.ts`, `theme.ts`, `format.test.ts`, `filter.test.ts`, `listbox.test.ts` | `npm run test:run` passes unit tests 1-5; `npm run typecheck` clean |
| T1.3 | `rest countries api (T1): theme tokens, router with countries loader, layout, header and theme toggle` | `src/index.css`, `countries-api.ts`, `router.tsx`, `main.tsx`, `useCountries.ts`, `useTheme.ts`, `Layout.tsx`, `Header.tsx`, `ThemeToggle.tsx`, `LoadingPage.tsx`, `ErrorPage.tsx`, `NotFoundPage.tsx`, `StatusMessage.tsx`, a placeholder `HomePage.tsx` showing the country count | the home shows "250 countries"; DevTools Network: `data.json` is requested once, even after changing the URL query; throttling shows the loading page; renaming `public/data.json` shows the error page and "Try again" works after renaming it back; the toggle switches the theme, survives reload and doesn't flash; `#/nope` shows not found; `bg-red-500` (a default Tailwind color) generates nothing |
| T1.4 | `rest countries api (T1): country cards grid` | `CountryCard.tsx`, `HomePage.tsx` | 250 cards with flags, name, population with commas, region, capital ("N/A" for Antarctica); 1 / 2 / 3 / 4 columns at 375 / 768 / 1024 / 1440px; hover lift; both themes match the designs |
| T1.5 | `rest countries api (T1): search input and region listbox synced with the url` | `SearchInput.tsx`, `RegionFilter.tsx`, `HomePage.tsx` | typing filters live and updates `?q=` without adding history entries; the listbox works with mouse and keyboard only (arrows, Home/End, Enter, Escape, Tab, click outside); reload keeps both; the empty state and the sr-only result count appear |
| T1.6 | `rest countries api (T1): responsive and accessibility polish, playwright tests and first build` | components touched for fixes, `tests/e2e/countries.spec.ts` (tests 1 and 3), `dist/` | 320 / 375 / 768 / 1024 / 1440px without horizontal scroll; keyboard-only run (skip link, toggle, search, listbox, cards); reduced motion turns off the lift and pulse; `npm run test:e2e` passes tests 1 and 3; `npm run build` committed and `npx serve docs` → `/advanced/rest-countries-api/dist/` works |

### T2 · Country detail page with border navigation
- **Done when:** user stories 4, 5, 7, the not-found part of 8, and 9-11 for the detail page work; unit tests 6-7 and browser test 2 pass; every acceptance criterion in section 14 is checked; the showcase card and README row are added.
- **Depends on:** T1
- **Branch:** `feature/rest-countries-api-t2-detail`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T2.1 | `rest countries api (T2): country lookup and detail view model with unit tests` | `src/lib/detail.ts`, `detail.test.ts`, `types.ts` (`CountryDetail`), `countries-api.ts` (use `indexByCode()`) | `npm run test:run` passes all 7 unit tests; `npm run typecheck` clean |
| T2.2 | `rest countries api (T2): country route and detail page layout, cards link to it` | `router.tsx`, `CountryPage.tsx`, `InfoRow.tsx`, `CountryCard.tsx` (stretched link), `NotFoundPage.tsx` | clicking a card opens `#/country/<code>` with flag, h1 and both fact groups; layout matches the detail designs at 375 and 1440px in both themes; side-by-side fact groups at 768px; `#/country/xyz` shows "couldn't find"; the card focus ring wraps the whole card |
| T2.3 | `rest countries api (T2): border country links, back button, focus, scroll and page title` | `BorderList.tsx`, `CountryPage.tsx` | Belgium shows France, Germany, Luxembourg, Netherlands, and each opens its country (focus on its h1, scrolled to top, tab title updated); Iceland shows the "None" text; Back walks back through the countries, then to the list with the search, region and scroll position kept; Back on a deep-linked page goes home |
| T2.4 | `rest countries api (T2): detail polish and playwright detail test` | components touched for fixes, `tests/e2e/countries.spec.ts` (test 2) | the longest name ("United Kingdom of Great Britain and Northern Ireland") wraps at 320px; Nepal's flag isn't cropped on the detail page; keyboard-only run through Back, chips and the h1 focus; `npm run test:e2e` passes all 3 tests |
| T2.5 | `rest countries api (T2): build, showcase card and readme row` | `dist/`, `docs/assets/rawProjectsData.json`, `README.md` | `npm run build` clean; `git status` shows `dist/data.json` tracked; `npx serve docs` → the card is first in the Advanced tab and opens `/advanced/rest-countries-api/dist/`; reloading `…/dist/#/country/BEL` opens Belgium directly with its flag |
