# intermediate_weather_app

> Frontend Mentor challenge · Level: **Intermediate** · Tech: **React 19 (TypeScript) + SASS (SCSS Modules)** · Category: **Build step**

## 1. Overview
"Weather Now" is a one-page weather dashboard built on the free **Open-Meteo API** (no key). On load it asks for the user's position and shows the weather there; if the user refuses (or doesn't answer within 8 s) it shows **Berlin, Germany**, the design's city. A search bar under the headline ("How’s the sky looking today?") suggests cities while the user types (Open-Meteo geocoding) and loads the chosen one. The dashboard shows a blue **current weather** card (place, long date, icon, big temperature), four **metric cards** (Feels Like, Humidity, Wind, Precipitation), a **7-day daily forecast** (weekday, icon, high/low) and an **hourly forecast** panel with a **day selector** dropdown. A **Units** dropdown in the header switches every value between metric and imperial, all at once ("Switch to Imperial") or one unit at a time (temperature, wind speed, precipitation); the choice is saved in `localStorage`. The designs also define a **loading** skeleton, a **search in progress** row, a **no results** message and a full-page **API error** state with a Retry button.

The weather is always fetched in metric units and converted in the browser, so changing units never needs a new request.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-9): scaffold the React + TS app with Vite, add Sass, Vitest, Playwright and Oxlint, download Chromium, write the config (relative base, `@` alias, test include, preview port), copy the assets and fonts, and add the `.gitignore` rules. Done once; every later command runs on a known setup.
2. **Develop** (row 10): `npm run dev` with hot reload. Write the pure functions in `src/lib/` first (they have no React in them), then the custom hooks that call the API, then the components from the header down. Style mobile first in each `*.module.scss`, then add `mq(md)` / `mq(lg)` rules.
3. **Test** (rows 11-13): lint and type-check, unit-test the pure functions while writing them, then run Playwright against the production build with every API mocked.
4. **Build** (row 14): `npm run build` type-checks and writes the deployable files to `dist/`. That folder is committed, because Netlify runs no build.
5. **Verify** (rows 15-17): preview the build, then serve the whole `docs/` folder and open the project from its showcase sub-path, the way Netlify serves it.

### Data flow
`first load → getStartPlace() (geolocation → BigDataCloud name, or BERLIN) → useWeather.loadPlace(place)`

`loadPlace(place) → dispatch(start) → fetchForecast(place, fetch) → Open-Meteo → parseForecast() → dispatch(succeed | fail) → weatherReducer → state (status, place, forecast) in App → CurrentWeather / WeatherMetrics / DailyForecast / HourlyForecast`

`type in search → useCitySearch(query) (300 ms debounce) → searchPlaces() → geocoding API → parsePlaces() → suggestions listbox → pick one → loadPlace(place)`
`press Search → searchCity(query) → first place found → loadPlace(place) · none → dispatch(notFound) → "No search result found!"`

`Units menu → UnitsContext (units state + localStorage) → format*() at render time → every value re-renders, no request`

`Day selector → selectedDate (local state in HourlyForecast) → hoursForDay(forecast.hourly, selectedDate, current.time) → HourRow × n`

### Patterns used
- **Pure core, thin shell:** URL builders, response parsers, unit conversion, weather-code mapping, date formatting and the reducer live in `src/lib/*.ts` with no React and no browser globals, so Vitest runs them in Node.
- **Reducer as a state machine:** `weatherReducer` moves between `loading`, `success`, `no-results` and `error`; components only read the status, they never set flags by hand.
- **Discriminated unions:** `WeatherState` and `WeatherRequest` are unions tagged by `status` / `type`, so TypeScript forces every case to be handled.
- **Adapter:** `parseForecast()`, `parsePlaces()` and `parseReverseGeocode()` turn each API's JSON into the app's own types. Changing an API only touches its file in `src/lib/`.
- **Custom hooks:** `useWeather`, `useCitySearch`, `useUnits` and `useDismiss` hold the effects (fetch, debounce, storage, outside click); components stay presentational.
- **Context:** `UnitsProvider` shares the units with every card without passing them through props.
- **Dependency injection:** the fetch functions take `fetchFn` as an argument, so tests can pass a fake.
- **Cancellation:** an `AbortController` per request drops stale responses (a slow Berlin response can't overwrite a newer London one), which also makes React's StrictMode double effects harmless.
- **Reset state with `key`:** `<HourlyForecast key={place.id} …>` remounts on a new place, so the selected day goes back to today without an effect.
- **WAI-ARIA patterns:** menu button (Units), select-only combobox / listbox (day selector) and combobox with listbox popup (search), all hand-written.
- **Design tokens:** colors, fonts and radii are CSS custom properties defined once in `_tokens.scss`; SCSS only adds mixins and breakpoints.

### Things to practise
- N/A beyond the chosen tech (no extra notes). The parts that will be new in this repo: fetching from two APIs with loading/error/empty states, `AbortController`, debouncing, React Context, and building accessible dropdowns by hand.

## 3. User stories
- [ ] Users should be able to search for weather information by entering a location in the search bar
- [ ] Users should be able to view current weather conditions including temperature, weather icon, and location details
- [ ] Users should be able to see additional weather metrics like "feels like" temperature, humidity percentage, wind speed, and precipitation amounts
- [ ] Users should be able to browse a 7-day weather forecast with daily high/low temperatures and weather icons
- [ ] Users should be able to view an hourly forecast showing temperature changes throughout the day
- [ ] Users should be able to switch between different days of the week using the day selector in the hourly forecast section
- [ ] Users should be able to toggle between Imperial and Metric measurement units via the units dropdown
- [ ] Users should be able to view the optimal layout for the interface depending on their device's screen size
- [ ] Users should be able to see hover and focus states for all interactive elements on the page
- [ ] Users should see city suggestions while typing, and a "Search in progress" row while they load (implied, `dropdown-state.jpg`, `search-in-progress-state.jpg`)
- [ ] Users should see a loading skeleton while the weather loads (implied, `loading-state.jpg`)
- [ ] Users should see "No search result found!" when a search finds no place (implied, `no-results-state.jpg`)
- [ ] Users should see an error page with a Retry button when the API fails (implied, `api-error-state.jpg`)
- [ ] Users should see the weather for their own location on first load, or Berlin if they don't share it (implied)
- [ ] Users should keep their unit choice after a reload (implied)

## 4. Tech stack & project setup
- **Tech:** React **19** with TypeScript, Vite 8 (`react-ts` template), `@vitejs/plugin-react`. Function components and hooks only. Sass (`sass` package) compiled by Vite. No router, no state library, no data-fetching library, no UI or icon library: `fetch`, `useReducer` and Context are enough.
- **Decisions:**
  - **Framework variant:** React + TypeScript via Vite (`react-ts`).
  - **Styling: SCSS Modules.** Each component has its own `Component.module.scss` (locally scoped class names, its own media queries through the `mq()` mixin). Global styles live in `src/styles/`: `main.scss` (imported once in `main.tsx`) `@use`s `_tokens.scss` (`:root` custom properties), `_fonts.scss` (`@font-face`) and `_base.scss` (reset, body, `.visually-hidden`, focus ring). `src/styles/abstracts/` holds only Sass that emits **no CSS** (`_breakpoints.scss`, `_mixins.scss`, `_index.scss` that `@forward`s both), so each module can start with `@use '@/styles/abstracts' as *;` without duplicating CSS. Class names are written in camelCase (`.todayCard`) so they read as `styles.todayCard` in TSX.
  - **Data fetching: plain `fetch` + custom hooks.** A pure API layer (`src/lib/`) and hooks (`useWeather`, `useCitySearch`) with `useReducer` and `AbortController`. No TanStack Query.
  - **Dropdowns: hand-written.** Units menu (menu button pattern), day selector (select-only combobox with a listbox) and search suggestions (combobox with a listbox). No Headless UI.
  - **First load: geolocation with Berlin fallback.** `navigator.geolocation.getCurrentPosition()`; the place name comes from **BigDataCloud's free client-side reverse geocoding** (no key, CORS `*`, checked 2026-12-14), because Open-Meteo has no reverse geocoding. Refused, failed or unanswered after 8 s → Berlin, Germany.
  - **Units: fetch metric, convert in the browser.** One request per place; the Units menu only changes formatting.
  - **Fonts: self-hosted** from the starter's font files (DM Sans variable + italic variable, Bricolage Grotesque Bold), loaded with `@font-face`. No Google Fonts request.
- **Source location:** `docs/intermediate/weather-app/`
- **Deploy location:** `docs/intermediate/weather-app/dist/` (committed), live at `/intermediate/weather-app/dist/`. Opening `/intermediate/weather-app/` itself shows the dev `index.html` (a blank page). That is expected.
- **File structure:**
  ```
  docs/intermediate/weather-app/
  ├── index.html                    # <html lang="en">, <title>, favicon, <div id="root">
  ├── package.json                  # scripts: dev, build, preview, lint, typecheck, test, test:run, test:e2e
  ├── package-lock.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json   # from the template; + "@/*" path in app
  ├── vite.config.ts                # base './', react(), @ alias, Vitest include, preview port 4279
  ├── .oxlintrc.json                # Oxlint config (from the template, adjusted)
  ├── playwright.config.ts          # testDir tests/e2e, chromium, webServer on 4279
  ├── public/
  │   └── favicon-32x32.png
  ├── src/
  │   ├── main.tsx                  # createRoot + <StrictMode><UnitsProvider><App/></UnitsProvider></StrictMode>; imports styles/main.scss
  │   ├── App.tsx                   # page layout, switches on weather status
  │   ├── App.module.scss           # page container, headline, results grid (md / lg)
  │   ├── lib/
  │   │   ├── types.ts              # Place, Forecast, CurrentWeather, DailyItem, HourlyItem, Units, WeatherState…
  │   │   ├── units.ts              # PURE: DEFAULT_UNITS, formatTemperature/Wind/Precipitation, isImperial, switchSystem, parseStoredUnits
  │   │   ├── units.test.ts         # unit tests 1-2
  │   │   ├── weather-codes.ts      # PURE: weatherIconFor(code) → { icon, label }
  │   │   ├── weather-codes.test.ts # unit test 3
  │   │   ├── forecast.ts           # PURE: buildForecastUrl, parseForecast, hoursForDay
  │   │   ├── forecast.test.ts      # unit tests 4-5
  │   │   ├── geocoding.ts          # PURE: buildSearchUrl, parsePlaces, placeLabel, BERLIN; buildReverseUrl, parseReverseGeocode
  │   │   ├── geocoding.test.ts     # unit test 6
  │   │   ├── weather-state.ts      # PURE: initialWeatherState, weatherReducer
  │   │   ├── weather-state.test.ts # unit test 7
  │   │   ├── dates.ts              # PURE: formatLongDate, formatWeekday, formatHour
  │   │   ├── api.ts                # effectful: fetchForecast, searchPlaces, reverseGeocode (fetchFn injected, never throw)
  │   │   └── start-place.ts        # effectful: getStartPlace() → geolocation + reverse geocode, or BERLIN
  │   ├── hooks/
  │   │   ├── useWeather.ts         # useReducer(weatherReducer); loadPlace, searchCity, retry; first-load effect
  │   │   ├── useCitySearch.ts      # debounced suggestions with abort
  │   │   ├── useUnits.tsx          # UnitsProvider (Context + localStorage) and useUnits()
  │   │   └── useDismiss.ts         # close a popup on outside pointerdown / Escape
  │   ├── components/
  │   │   ├── Header/               # Header.tsx + .module.scss: logo + UnitsMenu
  │   │   ├── UnitsMenu/            # menu button, "Switch to …", 3 radio groups
  │   │   ├── SearchBar/            # combobox: input, suggestions listbox, Search button
  │   │   ├── CurrentWeather/       # blue card (or loading card)
  │   │   ├── WeatherMetrics/       # <dl> of 4 MetricCard
  │   │   ├── DailyForecast/        # h2 + 7 DayCard
  │   │   ├── HourlyForecast/       # panel, DaySelect, HourRow list; state: selectedDate
  │   │   ├── DaySelect/            # select-only combobox + listbox of the 7 days
  │   │   ├── WeatherIcon/          # <img> from the icon key (imports the 8 .webp files)
  │   │   ├── NoResults/            # "No search result found!"
  │   │   └── ErrorState/           # icon, h2, text, Retry button
  │   ├── styles/
  │   │   ├── main.scss             # @use tokens, fonts, base
  │   │   ├── _tokens.scss          # :root custom properties (section 6)
  │   │   ├── _fonts.scss           # @font-face × 3
  │   │   ├── _base.scss            # reset, body, .visually-hidden, :focus-visible ring, button reset
  │   │   └── abstracts/
  │   │       ├── _index.scss       # @forward 'breakpoints'; @forward 'mixins';
  │   │       ├── _breakpoints.scss # $breakpoints: (md: 48rem, lg: 75rem)
  │   │       └── _mixins.scss      # mq($bp), focus-ring(), visually-hidden(), card()
  │   ├── test/
  │   │   └── fixtures.ts           # sample Open-Meteo / geocoding responses (Berlin, Tue Aug 5 2025), shared by Vitest and Playwright
  │   └── assets/
  │       ├── fonts/                # dm-sans-variable.ttf, dm-sans-italic-variable.ttf, bricolage-grotesque-bold.ttf
  │       └── images/               # logo.svg, icon-*.svg, icon-*.webp, bg-today-small.svg, bg-today-large.svg
  ├── tests/
  │   └── e2e/
  │       └── weather.spec.ts
  └── dist/                         # build output (committed)
  ```
  Each component folder holds `Name.tsx` and `Name.module.scss` (one component per folder; small helpers like `MetricCard`, `DayCard`, `HourRow` live in their parent's folder and file).
- **Config:**
  - `vite.config.ts`:
    ```ts
    /// <reference types="vitest/config" />
    import { fileURLToPath, URL } from 'node:url';
    import { defineConfig } from 'vite';
    import react from '@vitejs/plugin-react';

    export default defineConfig({
      base: './',                                   // relative URLs, works under /intermediate/weather-app/dist/
      plugins: [react()],
      resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
      preview: { port: 4279, strictPort: true },
      test: { include: ['src/**/*.test.ts'], environment: 'node' },
    });
    ```
    Keep the default `build.outDir: 'dist'`. Unit tests only cover pure `.ts` files, so `environment: 'node'` is enough (no jsdom, no Testing Library). Port 4279, because 4273-4278 are taken by other projects' previews.
  - `tsconfig.app.json`: keep the template's settings (`strict`, `jsx: react-jsx`) and add `"paths": { "@/*": ["./src/*"] }`. `tsconfig.node.json`: add `playwright.config.ts` and `tests/**/*.ts` to `include`, and `"lib": ["ES2023", "DOM"]` (Playwright's `page.evaluate` callbacks use DOM types). The e2e spec imports `src/test/fixtures.ts`; that file has no DOM or React code, so it type-checks in both projects.
  - `package.json` scripts: `"dev": "vite"`, `"build": "tsc -b && vite build"` (template: type check first), `"preview": "vite preview"`, `"lint": "oxlint"`, `"typecheck": "tsc -b"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`.
  - `.oxlintrc.json` (the template ships one; keep it and adjust): `"plugins": ["react", "typescript", "oxc", "import"]`, `"rules": { "react/rules-of-hooks": "error", "react/exhaustive-deps": "warn", "react/only-export-components": ["warn", { "allowConstantExport": true }] }`, `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4279'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4279', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. Contexts get no geolocation permission (Playwright's default), so the app falls back to Berlin and the tests are deterministic.
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`). All rules live in the root `.gitignore`.
  - Delete the template `README.md`, `public/vite.svg` (or `public/favicon.svg`, whichever the template ships), `src/assets/react.svg`, `src/App.css` and `src/index.css`. Replace the demo counter in `App.tsx`; point `main.tsx` at `./styles/main.scss`.
  - If the template still installs ESLint (`eslint.config.js`, `eslint*` and `typescript-eslint` packages, a `lint` script calling `eslint`), remove all of it. Passing `--no-eslint` to the scaffolder should prevent it.
  - In `index.html`: `<html lang="en">`, `<title>Weather Now | Frontend Mentor</title>`, `<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">` (relative), `<meta name="description" content="Current weather, hourly and 7-day forecast for any city.">`.
- **Assets:**
  - `public/` is copied as-is to the root of `dist/`. Only the favicon goes there.
  - Everything else lives in `src/assets/` and is **imported**, so Vite fingerprints it and rewrites the URL for the relative base:
    - `<img>` files (logo, small icons, weather `.webp` icons): `import logo from '@/assets/images/logo.svg'`, then `<img src={logo} …>`. `WeatherIcon.tsx` imports the 8 `.webp` files into a `Record<WeatherIconKey, string>`.
    - Decorative backgrounds (`bg-today-small/large.svg`): `background-image: url('@/assets/images/bg-today-small.svg')` in `CurrentWeather.module.scss`, switched to the large one inside `mq(md)`. Vite resolves the `@` alias inside Sass `url()`.
    - Fonts: `url('@/assets/fonts/dm-sans-variable.ttf')` in `_fonts.scss`.
  - Rename the font files when copying (the starter names contain commas): `DMSans-VariableFont_opsz,wght.ttf` → `dm-sans-variable.ttf`, `DMSans-Italic-VariableFont_opsz,wght.ttf` → `dm-sans-italic-variable.ttf`, `static/BricolageGrotesque-Bold.ttf` → `bricolage-grotesque-bold.ttf`.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright report folders are already covered at any depth):
  ```gitignore
  # weather-app (React + TS + SASS): keep config, build output in dist/ is committed
  !docs/intermediate/weather-app/package.json
  !docs/intermediate/weather-app/package-lock.json
  !docs/intermediate/weather-app/tsconfig*.json
  !docs/intermediate/weather-app/.oxlintrc.json
  ```
  The test fixtures are a `.ts` file, not JSON, so they need no rule. Verify from the repo root. Read the printed rule (`!` means the file is committed), not the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/intermediate/weather-app/package.json` → prints the `!…/package.json` rule.
  - `git check-ignore -v --no-index docs/intermediate/weather-app/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/intermediate/weather-app/dist/index.html` → prints nothing (not ignored, so it is committed).

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest weather-app -- --template react-ts --no-eslint --no-interactive --no-immediate` | `docs/intermediate/` | Scaffolds the React + TypeScript project with Oxlint instead of ESLint. `--` passes the flags through npm to the scaffolder; `--no-interactive` stops it asking questions; `--no-immediate` stops it installing and starting the dev server on its own. Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/intermediate/weather-app/` | Installs the template's dependencies (`react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `typescript`, `oxlint`, types) into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install -D sass` | `docs/intermediate/weather-app/` | Lets Vite compile `.scss` and `.module.scss` imports. No separate `sass` command is needed. |
| 4 | `npm install -D vitest @playwright/test` | `docs/intermediate/weather-app/` | Vitest (unit tests, reads `vite.config.ts`) and Playwright (browser tests). Oxlint is already there from the template. |
| 5 | `npx oxlint --init` | `docs/intermediate/weather-app/` | Only if the template did not create `.oxlintrc.json`. Then set the plugins, rules and `ignorePatterns` from section 4. |
| 6 | `npm install -D @types/node` | `docs/intermediate/weather-app/` | Types for `node:url` in `vite.config.ts` (the `@` alias). Skip if the template already lists it. |
| 7 | `npx playwright install chromium` | `docs/intermediate/weather-app/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 8 | Edit `vite.config.ts`, `tsconfig.app.json`, `tsconfig.node.json`, `package.json`, `index.html`, write `playwright.config.ts` | `docs/intermediate/weather-app/` | Applies the config from section 4 (relative base, `@` alias, test include, preview port, scripts, title). Not a command, but it must happen before the first build. Also add the root `.gitignore` rules. |
| 9 | Copy the starter assets | `docs/intermediate/weather-app/` | Copies the favicon to `public/`, the images to `src/assets/images/` and the three renamed fonts to `src/assets/fonts/` (section 10). `/feature load` asks for the starter path. |
| 10 | `npm run dev` | `docs/intermediate/weather-app/` | Vite dev server with hot reload at `http://localhost:5173`. Calls the real Open-Meteo and BigDataCloud APIs. |
| 11 | `npm run lint` / `npm run typecheck` | `docs/intermediate/weather-app/` | Oxlint reports likely bugs (unused variables, broken hook rules, missing effect dependencies) / `tsc -b` checks the types of the app, config and test files without emitting files. |
| 12 | `npm test` / `npm run test:run` | `docs/intermediate/weather-app/` | Vitest runs the unit tests in `src/**/*.test.ts`: watch mode while coding / a single run. |
| 13 | `npm run test:e2e` | `docs/intermediate/weather-app/` | Playwright builds, starts `vite preview` on port 4279 and runs `tests/e2e/` in Chromium against the production build, with all three APIs mocked. |
| 14 | `npm run build` | `docs/intermediate/weather-app/` | `tsc -b && vite build`: type check, then the production build into `dist/` (minified, hashed file names, SCSS compiled and scoped). This is what gets deployed and committed. |
| 15 | `npm run preview` | `docs/intermediate/weather-app/` | Serves `dist/` at `http://localhost:4279` to check the build before committing. |
| 16 | `npx serve docs` | repo root | Serves the whole showcase. Open `/intermediate/weather-app/dist/` (and the card on the Intermediate tab) to check that the page, fonts, icons and API calls work from the sub-path, as on Netlify. |
| 17 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path. Run it for the three paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Defined once in `src/styles/_tokens.scss` as `:root` custom properties:

| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--neutral-900` | hsl(243, 96%, 9%) | page background; gap color of the focus ring |
| `--neutral-800` | hsl(243, 27%, 20%) | search input, Units button, metric / day cards, hourly panel, dropdown panels, loading card |
| `--neutral-700` | hsl(243, 23%, 24%) | hourly rows, hover of the search input, Units button and dropdown items, selected dropdown item |
| `--neutral-600` | hsl(243, 23%, 30%) | card and row borders (1px), dropdown separators, day selector button, Retry button |
| `--neutral-300` | hsl(240, 6%, 70%) | dropdown group labels (Temperature, Wind Speed, Precipitation), search placeholder, the "–" placeholders, error icon |
| `--neutral-200` | hsl(250, 6%, 84%) | metric labels, current date, error message text |
| `--neutral-0` | hsl(0, 0%, 100%) | text, headings, big temperature, focus ring |
| `--orange-500` | hsl(28, 100%, 52%) | logo sun (inside `logo.svg`), decorative stars in the today background (inside the SVG). Not used in CSS. |
| `--blue-500` | hsl(233, 67%, 56%) | Search button, today card background color under the SVG |
| `--blue-700` | hsl(248, 70%, 36%) | Search button hover (`hover-state.jpg`) |

### Typography
| Token | Value |
| --- | --- |
| Font family | `--font-body: 'DM Sans', Arial, sans-serif` (everything); `--font-display: 'Bricolage Grotesque', 'DM Sans', sans-serif` (the h1 and the "Something went wrong" h2). Self-hosted with `@font-face` (`font-display: swap`): DM Sans variable `font-weight: 300 700`, DM Sans italic variable `font-style: italic; font-weight: 300 700`, Bricolage Grotesque `font-weight: 700`. |
| Weights | DM Sans 300 (metric values, hour-row temperatures), 500 (body, labels, buttons, hours), 600 (section titles, location), 600 italic (the big temperature), 700 (location name on desktop); Bricolage Grotesque 700 |
| Base size | **18px** (`1.125rem`) for body copy. Keep the root at 16px so `rem` stays predictable, and set `body { font-size: 1.125rem }`. |

Type scale (estimated from the designs; mobile → desktop):

| Element | Mobile | Desktop | Notes |
| --- | --- | --- | --- |
| `h1` headline | 3.25rem (52px), line-height 1.2 | 3.25rem | Bricolage 700, centered; wraps to 3 lines at 375px |
| Error `h2` "Something went wrong" | 3.25rem | 3.25rem | Bricolage 700 |
| Logo | 138×28 image | 197×40 | `logo.svg` (wordmark included) |
| Units button | 0.875rem (14px) | 1rem | 500 |
| Search input / button | 1.25rem (20px) | 1.25rem | 500 |
| Location (`h2` in the card) | 1.75rem (28px) | 1.75rem | 700 |
| Date | 1.125rem | 1.125rem | 500, neutral-200 at ~80% |
| Big temperature | 6rem (96px), line-height 1 | 6rem | 600 italic, letter-spacing -0.02em |
| Metric label / value | 1.125rem / 2rem (32px) | same | 500 neutral-200 / 300 white |
| Section titles (Daily / Hourly forecast) | 1.25rem (20px) | 1.25rem | 600 |
| Day card weekday / temps | 1.125rem / 1rem | same | 500 |
| Hour row time / temperature | 1.25rem / 1rem | same | 500 / 500 |
| Dropdown items / group labels | 1rem / 0.875rem | same | 500 / 500 neutral-300 |
| No results text | 1.75rem | 1.75rem | 700, centered |
| Error text | 1.25rem, line-height 1.2 | same | 500, neutral-200, max-width 33rem |

### Spacing & radius
- **Container:** `width: 100%; max-width: 76rem; margin-inline: auto; padding-inline: 1rem` (mobile) / `1.5rem` (`md`) / `2rem` (`lg`). 1216px content at the 1440px design (112px each side).
- **Spacing scale:** 0.25rem steps; mostly 0.5rem, 0.75rem, 1rem, 1.25rem, 1.5rem, 2rem, 3rem, 4rem.
- **Radii:** `--radius-sm: 0.5rem` (dropdown items, hourly rows, day selector button, Units button), `--radius-md: 0.75rem` (search input and button, metric and day cards, dropdown panels, Retry), `--radius-lg: 1.25rem` (today card, hourly panel).
- **Borders:** `1px solid var(--neutral-600)` on metric cards, day cards, hourly rows and dropdown panels.
- **Shadows:** dropdown panels only, `0 0.5rem 1rem hsl(243 96% 4% / 0.32)` (estimated).
- **Focus ring:** `outline: 2px solid var(--neutral-0); outline-offset: 3px` (`focus-state.jpg`: a white ring with a dark gap around the Units button, input and Search button; inside dropdowns the ring sits on the item, offset 0).

## 7. Layout & responsive behavior (media queries)
Mobile first. Breakpoints `md: 48rem` and `lg: 75rem`, used through the `mq($bp)` mixin (`@media (min-width: $value)`). Media queries live in **each component's `*.module.scss`** (SearchBar, CurrentWeather, WeatherMetrics, DailyForecast, Header), plus `App.module.scss` for the page container, the headline spacing and the results grid.

**Why `lg` is 75rem and not 64rem:** the desktop design puts the hourly panel (24rem) beside the left column. At 1024px that column would be about 34rem wide, and the 7 day cards would be about 4rem each, too narrow for the icon and two temperatures side by side. From 1200px the left column is about 45rem and the day cards about 5.5rem, close to the design's 100px.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Header: small logo left, Units button right. Headline centered (3 lines). Search: input and Search button stacked, both full width. Results in one column: today card (centered text: location, date, then icon + temperature in a row), metrics in **2 columns**, "Daily forecast" with day cards in **3 columns** (7 cards → 3 + 3 + 1), then the hourly panel full width. |
| Tablet | `@include mq(md)` → `(min-width: 48rem)` | Search: input and button in one row (button auto width), the whole bar `max-width: 41rem` centered. Today card: location + date on the left, icon + temperature on the right, vertically centered; large background SVG. Metrics in **4 columns**. Day cards in **7 columns**. Hourly panel still full width below. Logo full size. |
| Desktop | `@include mq(lg)` → `(min-width: 75rem)`, checked against the `1440px` design | Results become a 2-column grid: `grid-template-columns: minmax(0, 1fr) 24rem; column-gap: 2rem`. Left column: today card, metrics, daily forecast. Right column: hourly panel spanning the column's full height (`align-self: stretch`). At 1440px and wider the content stays at 76rem, centered. |

Details:
- **Header:** `padding-block: 1rem` mobile / `3rem 0` desktop; `display: flex; justify-content: space-between; align-items: center`. Logo `height: 1.75rem` mobile, `2.5rem` from `md`.
- **Headline:** `margin-block: 3rem` mobile / `4rem` desktop (top) and `3rem` / `4rem` before the search bar; `max-width: 12ch` on mobile so it wraps like the design ("How’s the / sky looking / today?"), none from `md`.
- **Search bar:** input height `3.5rem`, padding-left `3.75rem` (room for the search icon at `1.5rem`), `gap: 0.75rem` mobile / `1rem` `md`; button padding `1rem 1.5rem`. Suggestions/progress popup: `position: absolute; top: calc(100% + 0.625rem)`, same width as the input, `z-index: 10`.
- **Results grid:** `margin-top: 2rem` mobile / `3rem` desktop; `gap: 2rem` between blocks (1.25rem between the metrics and "Daily forecast" title on mobile).
- **Today card:** `min-height: 17.875rem` (286px), padding `2.5rem 1.5rem` mobile / `0 1.5rem` `md`; `background: var(--blue-500) url(bg-today-small.svg) center / cover no-repeat`, `bg-today-large.svg` from `md`. Icon `7.5rem` square.
- **Metrics:** `display: grid; grid-template-columns: repeat(2, 1fr); gap: 1rem` → `repeat(4, 1fr); gap: 1.5rem` from `md`. Card padding `1.25rem`, `gap: 1.5rem` between label and value.
- **Daily:** title then `margin-top: 1.25rem`; grid `repeat(3, 1fr); gap: 1rem` → `repeat(7, 1fr)` from `md`. Card padding `1rem 0.625rem`, `display: grid; justify-items: center; gap: 1rem`, temps row `justify-content: space-between; width: 100%`. Icon `3.75rem`.
- **Hourly panel:** padding `1.25rem 1rem` mobile / `1.5rem` desktop; header row (title + DaySelect) `margin-bottom: 1rem`; list `display: grid; gap: 1rem; max-height: 37rem; overflow-y: auto` (8 rows visible, the rest scroll, as in both designs), `scrollbar-width: thin; scrollbar-color: var(--neutral-600) transparent`. Row height `3.75rem`, padding `0 1rem 0 0.75rem`, icon `2.5rem`, time after the icon, temperature pushed right.
- **Units menu panel:** `position: absolute; right: 0; top: calc(100% + 0.625rem); width: 13.375rem` (214px), padding `0.375rem 0.5rem`; items `min-height: 2.5rem`, padding `0 0.5rem`; separators between groups.
- **Day selector panel:** `position: absolute; right: 0; width: 13.375rem`, items like the Units menu.
- **Error / no results:** replace the results grid. Error state also hides the headline and search (as in the design): only the header and the centered error block remain (`margin-top: 4rem`, `gap: 1.5rem`, max-width 33rem).
- **Narrow screens (320px):** metric values and day temps must not overflow; day cards stay 3 columns with `padding-inline: 0.5rem`; the big temperature drops to `clamp(4.5rem, 22vw, 6rem)`.

## 8. Components
### App (`App.tsx`)
- **Purpose:** page layout and the switch between weather states.
- **Structure:** `<div className={styles.page}>` → `<Header />`, `<main>`: if `state.status !== 'error'`: `<h1>How’s the sky looking today?</h1>`, `<SearchBar onSelect={loadPlace} onSearch={searchCity} />`; then by status: `loading` / `success` → the results grid (`<CurrentWeather>`, `<WeatherMetrics>`, `<DailyForecast>`, `<HourlyForecast key={place.id}>`, each with `loading` true while loading); `no-results` → `<NoResults />`; `error` → `<ErrorState onRetry={retry} />`. A visually hidden `<p role="status" aria-live="polite">` announces "Loading weather…", "Showing weather for Berlin, Germany", "No search result found!".
- **State:** `const { state, loadPlace, searchCity, retry } = useWeather()`. Nothing else.
- **Content:** attribution at the bottom (`<footer>`), small and neutral-300, worded as in the other projects: "Challenge by Frontend Mentor. Coded by joseriosdev | Thank you Jesus my LORD!".

### Header (`Header/Header.tsx`)
- **Structure:** `<header>` → `<a href="./" aria-label="Weather Now home"><img src={logo} alt="" width="197" height="40" /></a>` and `<UnitsMenu />`.
- **States:** logo link focus ring.

### UnitsMenu (`UnitsMenu/UnitsMenu.tsx`)
- **Purpose:** change the units; menu button pattern.
- **Structure:**
  ```tsx
  <div className={styles.root} ref={rootRef}>
    <button aria-haspopup="menu" aria-expanded={open} aria-controls="units-menu" onClick={toggle}>
      <img src={iconUnits} alt="" /> Units <img src={iconDropdown} alt="" />
    </button>
    {open && (
      <div id="units-menu" role="menu" aria-label="Units" onKeyDown={onMenuKeyDown}>
        <button role="menuitem">{isImperial(units) ? 'Switch to Metric' : 'Switch to Imperial'}</button>
        <div role="group" aria-labelledby="units-temp"> <span id="units-temp">Temperature</span>
          <button role="menuitemradio" aria-checked={units.temperature === 'celsius'}>Celsius (°C) {checked && <img src={iconCheckmark} alt="" />}</button>
          <button role="menuitemradio" aria-checked={…}>Fahrenheit (°F)</button>
        </div>
        <hr />  … Wind Speed: km/h, mph  <hr />  … Precipitation: Millimeters (mm), Inches (in)
      </div>
    )}
  </div>
  ```
- **Local state:** `open` (boolean), `activeIndex` (roving focus across the 7 items).
- **Behavior:** opening focuses the first item. `ArrowDown`/`ArrowUp` move focus (wrapping), `Home`/`End` jump, `Escape` closes and returns focus to the button, `Tab` closes. Choosing an option calls `setUnits()` and **keeps the menu open** (several units are often changed together, and the design shows the checkmark move). "Switch to …" calls `setUnits(switchSystem(units))`. `useDismiss` closes it on outside pointerdown.
- **States:** button neutral-800 → hover neutral-700; focus ring. Items: transparent → hover / focus neutral-700; checked item neutral-700 with the checkmark on the right; group labels neutral-300, not focusable.

### SearchBar (`SearchBar/SearchBar.tsx`)
- **Purpose:** find a city; combobox pattern (list autocomplete).
- **Props:** `onSelect(place: Place)`, `onSearch(query: string)`.
- **Structure:**
  ```tsx
  <search>  {/* or <div role="search"> */}
    <form onSubmit={handleSubmit}>
      <label htmlFor="city" className="visually-hidden">Search for a place</label>
      <div className={styles.field}>
        <img src={iconSearch} alt="" />
        <input id="city" role="combobox" aria-autocomplete="list" aria-expanded={listOpen}
               aria-controls="city-suggestions" aria-activedescendant={active >= 0 ? `city-option-${active}` : undefined}
               autoComplete="off" placeholder="Search for a place..." value={query} onChange={…} onKeyDown={…} />
        {listOpen && (
          <ul id="city-suggestions" role="listbox" aria-label="Suggestions">
            {status === 'loading'
              ? <li aria-disabled="true"><img src={iconLoading} alt="" /> Search in progress</li>
              : suggestions.map((p, i) => <li id={`city-option-${i}`} role="option" aria-selected={i === active} onPointerDown={…}>{placeLabel(p)} <span>{p.admin1}</span></li>)}
          </ul>
        )}
      </div>
      <button type="submit">Search</button>
    </form>
  </search>
  ```
- **Local state:** `query`, `active` (index of the highlighted option, -1 for none), `listOpen`. Suggestions come from `useCitySearch(query)`.
- **Behavior:**
  - Typing 2+ characters (trimmed) opens the list; while the debounced request runs it shows the "Search in progress" row with the spinning `icon-loading.svg`; then up to 5 places. Fewer than 2 characters or zero suggestions → list closed (the "no results" message only appears after a submit).
  - `ArrowDown`/`ArrowUp` move `active` (focus stays in the input, `aria-activedescendant` points at the option), `Enter` with an active option selects it, `Escape` closes the list (a second `Escape` clears the input).
  - Selecting a place (click or Enter): `onSelect(place)`, set the input to `placeLabel(place)`, close the list.
  - Submitting with no active option (Search button or Enter): empty → do nothing (focus stays); otherwise `onSearch(query.trim())` and close the list.
  - The list closes on blur (`useDismiss` + `onBlur`); options use `onPointerDown` + `preventDefault()` so clicking one doesn't blur the input first.
- **States:** input neutral-800 → hover neutral-700; focus ring around the input; placeholder neutral-200. Search button blue-500 → hover blue-700; focus ring. Highlighted option: neutral-700 with a neutral-600 border (`dropdown-state.jpg`). Loading icon spins (`@media (prefers-reduced-motion: reduce)` stops it).
- **Responsive:** stacked on mobile, one row from `md` (section 7).

### CurrentWeather (`CurrentWeather/CurrentWeather.tsx`)
- **Props:** `place: Place | null`, `current: CurrentConditions | null`, `loading: boolean`.
- **Structure:** `<section aria-labelledby="current-title" className={styles.todayCard}>` → `<div>` with `<h2 id="current-title">{placeLabel(place)}</h2>` and `<p>{formatLongDate(current.time)}</p>`; `<div className={styles.reading}>` with `<WeatherIcon code={current.weatherCode} size="lg" />` and `<p className={styles.temp}>{formatTemperature(current.temperature, units.temperature)}</p>`.
- **Loading:** neutral-800 card with no background image, three bouncing dots and "Loading..." centered (`loading-state.jpg`); the `h2` becomes visually hidden "Loading current weather". Dots animate with a staggered `@keyframes` (off with reduced motion).
- **Content:** e.g. "Berlin, Germany", "Tuesday, Aug 5, 2025", "20°".
- **Responsive:** centered column on mobile; row with space-between from `md`.

### WeatherMetrics (`WeatherMetrics/WeatherMetrics.tsx`)
- **Props:** `current: CurrentConditions | null`, `loading: boolean`.
- **Structure:** `<dl className={styles.grid}>` with four `<div className={styles.card}><dt>Feels Like</dt><dd>18°</dd></div>` (a `div` around each `dt`/`dd` pair is valid in a `dl`).
- **Content:** Feels Like → `formatTemperature(feelsLike)`; Humidity → `` `${humidity}%` ``; Wind → `formatWind(windSpeed, units.windSpeed)` ("14 km/h" / "9 mph"); Precipitation → `formatPrecipitation(precipitation, units.precipitation)` ("0 mm" / "0 in").
- **Loading:** labels stay, values show "–" (`aria-hidden`, plus visually hidden "Loading").

### DailyForecast (`DailyForecast/DailyForecast.tsx`)
- **Props:** `days: DailyItem[] | null`, `loading: boolean`.
- **Structure:** `<section aria-labelledby="daily-title">` → `<h2 id="daily-title">Daily forecast</h2>`, `<ol className={styles.grid}>` of 7 `DayCard` `<li>`: `<p>{formatWeekday(date, 'short')}</p>`, `<WeatherIcon code size="md" />`, `<p className={styles.temps}><span>{max}</span><span>{min}</span></p>` with visually hidden "High" / "Low" labels.
- **Loading:** 7 empty cards (same size, no content).

### HourlyForecast (`HourlyForecast/HourlyForecast.tsx`)
- **Props:** `forecast: Forecast | null`, `loading: boolean`. Rendered with `key={place.id}` so the selected day resets on a new place.
- **Local state:** `const [selectedDate, setSelectedDate] = useState<string | null>(null)`; the effective date is `selectedDate ?? forecast.days[0].date`.
- **Structure:** `<section aria-labelledby="hourly-title" className={styles.panel}>` → header (`<h2 id="hourly-title">Hourly forecast</h2>`, `<DaySelect days value onChange disabled={loading} />`), `<ol className={styles.list} tabIndex={0} aria-label="Hours">` (focusable so keyboard users can scroll it) of `HourRow` `<li>`: `<WeatherIcon code size="sm" />`, `<span>{formatHour(time)}</span>`, `<span>{formatTemperature(t)}</span>`.
- **Data:** `hoursForDay(forecast.hourly, date, forecast.current.time)`.
- **Loading:** 8 empty rows; the selector shows "–".
- **States:** rows are not interactive (no hover).

### DaySelect (`DaySelect/DaySelect.tsx`)
- **Purpose:** choose the day for the hourly list; select-only combobox pattern.
- **Props:** `days: DailyItem[]`, `value: string` (ISO date), `onChange(date: string)`, `disabled?: boolean`.
- **Structure:** `<button role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls="day-listbox" aria-label="Day" aria-activedescendant=…>{formatWeekday(value, 'long')} <img src={iconDropdown} alt="" /></button>` + `<ul id="day-listbox" role="listbox">` of 7 `<li role="option" aria-selected>` with the long weekday names, in forecast order (today first).
- **Local state:** `open`, `active`.
- **Behavior:** `Enter`/`Space`/`ArrowDown` opens with the current day active; arrows move, `Enter` selects and closes, `Escape` closes, focus stays on the button; click outside closes (`useDismiss`).
- **States:** button neutral-600 → hover neutral-700; options hover / active neutral-700, selected neutral-700 (no checkmark in the design).

### WeatherIcon (`WeatherIcon/WeatherIcon.tsx`)
- **Props:** `code: number`, `size: 'sm' | 'md' | 'lg'` (40 / 60 / 120 px).
- **Structure:** `const { icon, label } = weatherIconFor(code)`; `<img src={ICONS[icon]} alt={label} width height loading="lazy" />` (the first, large one without `lazy`). The `alt` carries the condition ("Partly cloudy") because it is information, not decoration.

### NoResults (`NoResults/NoResults.tsx`)
- `<p className={styles.message}>No search result found!</p>`, centered, `margin-top: 3rem`.

### ErrorState (`ErrorState/ErrorState.tsx`)
- **Props:** `onRetry()`.
- **Structure:** `<section aria-labelledby="error-title" className={styles.error}>` → `<img src={iconError} alt="" width="42" />`, `<h2 id="error-title" tabIndex={-1}>Something went wrong</h2>`, `<p>We couldn’t connect to the server (API error). Please try again in a few moments.</p>`, `<button type="button" onClick={onRetry}><img src={iconRetry} alt="" /> Retry</button>`.
- **Behavior:** on mount, focus moves to the `h2` (the page content was replaced, so screen readers and keyboard users land on the message).
- **States:** Retry neutral-800 → hover neutral-700; focus ring.

## 9. Behavior & logic
### Types (`src/lib/types.ts`)
```ts
export type Place = { id: number; name: string; country: string; admin1?: string; latitude: number; longitude: number };
export type CurrentConditions = { time: string; temperature: number; feelsLike: number; humidity: number;
  windSpeed: number; precipitation: number; weatherCode: number };          // metric: °C, km/h, mm
export type DailyItem = { date: string; max: number; min: number; weatherCode: number };   // date "2025-08-05"
export type HourlyItem = { time: string; temperature: number; weatherCode: number };       // time "2025-08-05T15:00"
export type Forecast = { current: CurrentConditions; days: DailyItem[]; hourly: HourlyItem[] };
export type Units = { temperature: 'celsius' | 'fahrenheit'; windSpeed: 'kmh' | 'mph'; precipitation: 'mm' | 'inch' };
export type WeatherRequest = { type: 'place'; place: Place } | { type: 'search'; query: string } | { type: 'start' };
export type WeatherState =
  | { status: 'loading'; request: WeatherRequest; place: Place | null }
  | { status: 'success'; request: WeatherRequest; place: Place; forecast: Forecast }
  | { status: 'no-results'; request: WeatherRequest }
  | { status: 'error'; request: WeatherRequest };
```
All times are the **place's local time**, as Open-Meteo returns them with `timezone=auto` (strings without an offset). Never pass them to `new Date()` directly (that would apply the browser's time zone); `dates.ts` reads the parts and formats with `timeZone: 'UTC'`.

### Open-Meteo forecast (`src/lib/forecast.ts`, `src/lib/api.ts`)
- **Endpoint:** `GET https://api.open-meteo.com/v1/forecast` with `latitude`, `longitude`, `current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m`, `hourly=temperature_2m,weather_code`, `daily=weather_code,temperature_2m_max,temperature_2m_min`, `timezone=auto`, `forecast_days=7`. Metric is the default (°C, km/h, mm), so no unit parameters. No key; `Access-Control-Allow-Origin: *`; free for non-commercial use (10,000 calls/day).
- **Response (checked 2026-12-14):** `{ current: { time, temperature_2m, apparent_temperature, relative_humidity_2m, precipitation, weather_code, wind_speed_10m, … }, hourly: { time: [...168], temperature_2m: [...], weather_code: [...] }, daily: { time: [...7], weather_code, temperature_2m_max, temperature_2m_min } }`. Errors: HTTP 400 with `{ "error": true, "reason": "Latitude must be in range of -90 to 90°…" }`.
- `buildForecastUrl({ latitude, longitude }): string`: `new URL()` + `searchParams.set()` (never string concatenation).
- `parseForecast(json: unknown): Forecast | null`: checks every field is the expected type and the parallel arrays have equal lengths; zips `hourly.time[i]` with `temperature_2m[i]` and `weather_code[i]` into `HourlyItem[]` (same for daily). Anything missing or malformed → `null` (shown as the error state). Numbers are kept unrounded; rounding happens when formatting.
- `hoursForDay(hourly, date, nowTime): HourlyItem[]`: items whose `time` starts with `date`; if `date` is today (`nowTime.slice(0, 10)`), only from the current hour on (`time >= nowTime.slice(0, 13)`), so today starts at "3 PM" like the design; other days give all 24 hours.
- `fetchForecast(place, fetchFn = fetch, signal?): Promise<Forecast | null>`: `fetchFn(buildForecastUrl(place), { signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]) })`; non-2xx → `null`; `parseForecast(await res.json())`. Rethrows only `AbortError` (a cancelled request must not show the error page); every other failure → `null`.

### Geocoding (`src/lib/geocoding.ts`)
- **Search endpoint:** `GET https://geocoding-api.open-meteo.com/v1/search?name=<q>&count=5&language=en&format=json`. No results → `{ "generationtime_ms": … }` with **no `results` key**.
- `buildSearchUrl(query)`, `parsePlaces(json: unknown): Place[]`: missing `results` → `[]`; keeps items with numeric `id`, `latitude`, `longitude` and string `name`; `country` defaults to `''`.
- `placeLabel(place)`: `"Berlin, Germany"`; just `"Berlin"` when the country is empty.
- `BERLIN: Place = { id: 2950159, name: 'Berlin', country: 'Germany', admin1: 'State of Berlin', latitude: 52.52437, longitude: 13.41053 }`.
- **Reverse geocoding (first load only):** `GET https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=<lat>&longitude=<lon>&localityLanguage=en` (no key, CORS `*`). `parseReverseGeocode(json, coords): Place`: `name` = `city || locality || 'Your location'`, `country` = `countryName`, `id` = `-1` (not a geocoding id; only used as the React `key`). Failure → the same `'Your location'` place with the coordinates, so the weather still loads.

### Weather state (`src/lib/weather-state.ts`, `src/hooks/useWeather.ts`)
- `weatherReducer(state, action)` with actions `{ type: 'start', request, place? }` → `loading` (keeps the previous `place` for the header of the loading card if it is the same request); `{ type: 'succeed', place, forecast }` → `success`; `{ type: 'notFound' }` → `no-results`; `{ type: 'fail' }` → `error`. Every state keeps `request`, which is what Retry runs again.
- `useWeather()`:
  - `loadPlace(place)`: abort the previous controller, `dispatch(start)`, `fetchForecast(place, fetch, signal)` → `succeed` or `fail`.
  - `searchCity(query)`: `dispatch(start, { type: 'search', query })`, `searchPlaces(query)`: none → `notFound`; failure → `fail`; else `loadPlace(places[0])`.
  - `retry()`: runs `state.request` again (`start` → `getStartPlace()` then load).
  - First-load effect: `getStartPlace(signal).then(loadPlace)`, aborted on cleanup (StrictMode runs it twice in dev; the first run is aborted).
- `getStartPlace()` (`src/lib/start-place.ts`): no `navigator.geolocation` → `BERLIN`. Otherwise race `getCurrentPosition({ timeout: 8000, maximumAge: 600_000 })` against an 8 s timer (the permission prompt itself is not covered by the API's `timeout`); error, denial or timer → `BERLIN`; position → `reverseGeocode()`.

### City suggestions (`src/hooks/useCitySearch.ts`)
- `useCitySearch(query)` → `{ status: 'idle' | 'loading' | 'done', suggestions: Place[] }`. Trimmed query shorter than 2 → idle. Otherwise set `loading` at once (the "Search in progress" row), wait 300 ms (`setTimeout` cleared on the next keystroke), then `searchPlaces(query, fetch, signal)`; cleanup aborts it. A failure gives `done` with `[]` (the list just closes; errors only matter for a submit).

### Units (`src/lib/units.ts`, `src/hooks/useUnits.tsx`)
- `DEFAULT_UNITS = { temperature: 'celsius', windSpeed: 'kmh', precipitation: 'mm' }`; `IMPERIAL_UNITS` the other three.
- `formatTemperature(celsius, unit)`: `°F = °C × 9/5 + 32`, `Math.round`, normalise `-0` to `0`, append `°` → "20°" / "68°".
- `formatWind(kmh, unit)`: `mph = km/h ÷ 1.609344`, rounded → "14 km/h" / "9 mph".
- `formatPrecipitation(mm, unit)`: `in = mm ÷ 25.4`; up to 1 decimal for mm, 2 for inches, no trailing zeros (`Intl.NumberFormat('en-US', { maximumFractionDigits })`) → "0 mm", "0.2 mm", "0.01 in".
- `isImperial(units)`: all three imperial. `switchSystem(units)`: imperial → `DEFAULT_UNITS`, anything else (metric or mixed) → `IMPERIAL_UNITS`. Label: "Switch to Metric" when `isImperial`, else "Switch to Imperial".
- `parseStoredUnits(raw: string | null): Units`: bad JSON or unknown values → `DEFAULT_UNITS` (field by field).
- `UnitsProvider`: `useState(() => parseStoredUnits(safeGet('weather:units')))`; `setUnits` updates state and writes `localStorage` (in try/catch). `useUnits()` throws a clear error if used outside the provider.

### Weather codes (`src/lib/weather-codes.ts`)
`weatherIconFor(code): { icon: WeatherIconKey; label: string }` (WMO codes, as Open-Meteo documents them):

| Codes | Icon | Label |
| --- | --- | --- |
| 0 | `sunny` | Clear sky |
| 1, 2 | `partly-cloudy` | Mainly clear / Partly cloudy |
| 3 | `overcast` | Overcast |
| 45, 48 | `fog` | Fog |
| 51, 53, 55, 56, 57 | `drizzle` | Drizzle |
| 61, 63, 65, 66, 67, 80, 81, 82 | `rain` | Rain / Rain showers |
| 71, 73, 75, 77, 85, 86 | `snow` | Snow |
| 95, 96, 99 | `storm` | Thunderstorm |
| anything else | `overcast` | Unknown conditions |

### Dates (`src/lib/dates.ts`)
`formatLongDate('2025-08-05T15:30')` → "Tuesday, Aug 5, 2025"; `formatWeekday('2025-08-05', 'short' | 'long')` → "Tue" / "Tuesday"; `formatHour('2025-08-05T15:00')` → "3 PM". Each builds `new Date(Date.UTC(y, m - 1, d, h))` from the string's parts and formats with `Intl.DateTimeFormat('en-US', { …, timeZone: 'UTC' })`, so the result never depends on the browser's zone.

### Dismiss helper (`src/hooks/useDismiss.ts`)
`useDismiss(ref, open, onClose)`: while `open`, listens to `pointerdown` on `document` (outside `ref.current` → close) and `keydown` `Escape` (close). Shared by UnitsMenu, DaySelect and SearchBar.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `favicon-32x32.png` | `public/` | `index.html` | relative `./` path |
| `logo.svg` | `src/assets/images/` | `Header.tsx` | 197×40, includes the "Weather Now" wordmark; link has the accessible name |
| `icon-units.svg`, `icon-dropdown.svg`, `icon-checkmark.svg` | `src/assets/images/` | `UnitsMenu.tsx`, `DaySelect.tsx` | decorative, `alt=""` |
| `icon-search.svg`, `icon-loading.svg` | `src/assets/images/` | `SearchBar.tsx` | decorative; loading icon spins |
| `icon-error.svg`, `icon-retry.svg` | `src/assets/images/` | `ErrorState.tsx` | decorative |
| `icon-sunny/partly-cloudy/overcast/fog/drizzle/rain/snow/storm.webp` | `src/assets/images/` | `WeatherIcon.tsx` | 320×320, shown at 40/60/120px; `alt` = condition |
| `bg-today-small.svg` / `bg-today-large.svg` | `src/assets/images/` | `CurrentWeather.module.scss` | 343×286 / 800×286, `background-size: cover`; large from `md` |
| `dm-sans-variable.ttf`, `dm-sans-italic-variable.ttf` | `src/assets/fonts/` | `_fonts.scss` | renamed from the starter's `DM_Sans/` files |
| `bricolage-grotesque-bold.ttf` | `src/assets/fonts/` | `_fonts.scss` | from `Bricolage_Grotesque/static/` |
| `design/*.jpg`, `preview.jpg`, `style-guide.md`, starter `index.html`, `README-template.md`, `AGENTS.md`, `CLAUDE.md`, font `OFL.txt`/`README.txt`, other static font weights | not copied | n/a | reference only |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Files: `src/lib/*.test.ts`, `tests/e2e/weather.spec.ts`. Shared sample data: `src/test/fixtures.ts` (a Berlin forecast for Tue Aug 5 2025 whose `current.time` is `2025-08-05T15:30` and whose first values match the metric design: 20°, feels 18°, 46%, 14 km/h, 0 mm; a London geocoding result; an empty geocoding result).

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `formatTemperature` | `20` celsius; `20` fahrenheit; `-0.4` celsius | `"20°"`; `"68°"`; `"0°"` (not `"-0°"`) |
| 2 | `formatWind`, `formatPrecipitation` | `14` mph; `14` kmh; `0` mm; `2.54` inch | `"9 mph"`; `"14 km/h"`; `"0 mm"`; `"0.1 in"` |
| 3 | `weatherIconFor` | `0`, `2`, `45`, `63`, `81`, `95`, `1234` | `sunny`, `partly-cloudy`, `fog`, `rain`, `rain`, `storm`, `overcast` (fallback) |
| 4 | `parseForecast` | the fixture; the fixture with `hourly.temperature_2m` one item short; `{}` | `Forecast` with 7 days (first `{ date: '2025-08-05', max: 20, min: 14 }`) and 168 hours; `null`; `null` |
| 5 | `hoursForDay` | fixture, today `'2025-08-05'` with now `2025-08-05T15:30`; tomorrow `'2025-08-06'` | 9 items, first `2025-08-05T15:00`; 24 items, first `2025-08-06T00:00` |
| 6 | `parsePlaces` + `placeLabel` | the London fixture; `{ generationtime_ms: 0.1 }` | places with `placeLabel` `"London, United Kingdom"`; `[]` |
| 7 | `weatherReducer` | `start(place)` → `fail` → `start(same)` → `succeed` | `loading` → `error` that still holds the request (for Retry) → `loading` → `success` with the place and forecast |

### Browser tests (1-3)
Every test mocks the APIs with `page.route()` (`https://api.open-meteo.com/v1/forecast**`, `https://geocoding-api.open-meteo.com/v1/search**`) using `src/test/fixtures.ts`, so nothing hits the network. The context has no geolocation permission, so the app starts on Berlin. A fresh context per test (Playwright's default) means empty `localStorage`.

| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | See the weather and switch units (kept after reload) | Open `/`; wait for "Berlin, Germany"; open "Units", click "Switch to Imperial"; press Escape; `page.reload()` | Metric first: "20°" in the today card, "14 km/h", "0 mm", 7 day cards, Tuesday in the day selector. After the switch: "68°", "64°" feels like, "9 mph", "0 in", and the menu item now reads "Switch to Metric". After the reload the values are still imperial. |
| 2 | Search a city, change the day, and get "no results" | Type "Lon" → wait for the option "London, United Kingdom" (geocoding mocked) → click it; open the day selector, choose the 3rd day; then type "zzqx" and click "Search" (geocoding mocked with no results) | The card heading is "London, United Kingdom" and the forecast request used London's coordinates; after choosing the day, the first hour row reads "12 AM"; finally "No search result found!" shows and the results grid is gone. |
| 3 | API error and Retry | Make the forecast route answer `500` the first time and the fixture afterwards; open `/` | "Something went wrong" is visible and focused, the headline and search are hidden; click "Retry" → "Berlin, Germany" and "20°" show. |

## 12. Accessibility
- **Landmarks:** `<header>`, `<main>`, `<search>` (or `role="search"`) around the form, `<footer>` for the attribution. Results blocks are `<section>`s labelled by their headings.
- **Headings:** one `<h1>` (the headline) → `<h2>` for the place name (today card), "Daily forecast", "Hourly forecast", and "Something went wrong" in the error state. The metric labels are `<dt>`, not headings.
- **Images:** logo, UI icons and backgrounds are decorative (`alt=""`); weather icons carry the condition as `alt`. The logo link is named "Weather Now home".
- **Form:** the input has a real (visually hidden) `<label>`; the combobox uses `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-autocomplete="list"`, `aria-activedescendant`; options are `role="option"` with `aria-selected`.
- **Dropdowns:** Units = menu button (`aria-haspopup="menu"`, `aria-expanded`, `role="menu"`, `menuitem`, `menuitemradio` + `aria-checked` inside labelled `group`s, arrow/Home/End/Escape keys, focus returns to the button). Day selector = select-only combobox (`role="combobox"` button + `role="listbox"`, arrows/Enter/Escape). All close on outside click.
- **Live updates:** one polite status region in `App` announces loading, the loaded place and "No search result found!". The error state moves focus to its heading. Temperatures in day cards have visually hidden "High"/"Low" labels.
- **Keyboard:** everything reachable with Tab; the hourly list is a focusable scroll region (`tabIndex={0}`, `aria-label="Hours"`) so it can be scrolled without a mouse.
- **Focus:** `:focus-visible` ring (2px white, offset 3px) on every link, button, input and the scroll region, from `_base.scss`; dropdown items use offset 0 so the ring stays inside the panel.
- **Contrast:** white on neutral-800/900 and on blue-500 (≈ 5.6:1), neutral-200 and neutral-300 on neutral-800 (≥ 6:1) all pass AA. Check the white date text over the lighter parts of the today card's background.
- **Motion:** the loading dots and the search spinner stop under `prefers-reduced-motion: reduce`; hover transitions are color only.
- **Zoom / reflow:** works at 320px and at 200% zoom without horizontal scroll.
- **Language:** `lang="en"`; dates and numbers formatted with `en-US` to match the design.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `intermediate` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab:
```json
{
  "url": "./intermediate/weather-app/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/go73d9rjvzc8fsw13hy8.jpg",
  "name": "Weather App",
  "title": "REACT - TS - SASS",
  "subtitle": ""
}
```
And a matching row at the top of the Intermediate rows in the root `README.md` project table:
```markdown
| Weather App | React · TypeScript · SASS | [Code](docs/intermediate/weather-app/) · [Live](https://josechallenges.netlify.app/intermediate/weather-app/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches the mobile designs (metric and imperial) at 375px and the desktop designs at 1440px
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented: hover, focus-visible, units menu, day selector, suggestions, search in progress, loading, no results, API error
- [ ] All user stories in section 3 work against the real Open-Meteo API in the browser (and geolocation with BigDataCloud, or the Berlin fallback)
- [ ] Changing units never sends a new request; the choice survives a reload
- [ ] Accessible: keyboard operable (all three dropdowns), visible focus, valid semantic HTML, state changes announced
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (`npm run lint` and `npm run typecheck` clean; the build has no errors)
- [ ] Works when served with `npx serve docs` from its sub-path `/intermediate/weather-app/dist/`: no broken fonts, icons or backgrounds, API calls work
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); the JSON config files are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in the Intermediate tab) and README updated

## 15. Assumptions
1. **Today's hours:** the hourly list for today starts at the place's current hour (the design starts at "3 PM"); other days show 00:00-23:00. Late at night today's list can be short; that is accepted.
2. **Day selector order:** the 7 forecast days, today first (the design's dropdown lists Monday-Sunday with Tuesday selected; a fixed Monday-first list would offer past days with no data).
3. **Suggestions:** up to 5, shown from 2 typed characters after 300 ms; each shows "City, Country" plus the region in smaller text, since many cities share a name (Berlin, Germany / Berlin, New Hampshire). The design's "City Name" rows are placeholders.
4. **Search button:** loads the first geocoding match; no match → "No search result found!" (the design hides the results then). An empty input does nothing.
5. **Error page:** any failure of the forecast request, or of the geocoding request after a submit, shows it. A failed suggestions request just closes the list. Retry repeats the last request.
6. **Units menu stays open** after choosing an option (several are often changed together); Escape, Tab or an outside click closes it.
7. **Mixed units:** "Switch to Imperial" shows unless all three are imperial; it then sets all three at once.
8. **Precipitation format:** whole numbers when exact ("0 mm"), otherwise up to 1 decimal (mm) or 2 (in).
9. **Geolocation:** asked on every visit (the browser remembers the permission); if the reverse-geocoding call fails the card reads "Your location". The user's coordinates go only to Open-Meteo and BigDataCloud.
10. **Tablet:** no tablet design (it is in the Pro Figma file). The search bar, today card, metrics and day cards switch at `md`; the two-column layout waits until `lg` = 75rem (section 7).
11. **Colors not in the style guide:** dropdown shadow and the date text opacity are estimated. Hover = neutral-700 for dark controls and blue-700 for the Search button, as in `hover-state.jpg`.
12. **Attribution footer:** kept, small and neutral-300, below the results (not in the design).

## 16. Implementation plan
Tickets: 2 · one ticket would need about 11 steps, so it splits along the data source: T1 is the dashboard for one place (geolocation or Berlin) with units and all its states, T2 adds city search on top. Each leaves `main` deployable. Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Weather dashboard for the start place
- **Done when:** the page loads the weather for the user's location or Berlin and shows the current card, metrics, 7-day and hourly forecast with the day selector; units switch and persist; loading and API error (with Retry) states work; user stories 2-9 and 11, 13-15 in section 3; browser tests 1 and 3 pass.
- **Depends on:** none
- **Branch:** `feature/weather-app-t1-dashboard`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `weather app (T1): scaffold react ts with sass, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts`, `tsconfig.*.json`, `package.json` scripts, `.oxlintrc.json`, `playwright.config.ts`, `index.html`, `public/favicon-32x32.png`, `src/assets/**`, root `.gitignore` | `npm run dev` shows an empty page with no console errors; `npm run build` writes `dist/index.html`; `npm run lint` and `npm run typecheck` clean; the three `git check-ignore` checks print the expected rules |
| T1.2 | `weather app (T1): units, weather codes, forecast parsing, dates and state reducer with unit tests` | `src/lib/types.ts`, `units.ts`, `weather-codes.ts`, `forecast.ts`, `dates.ts`, `weather-state.ts`, `src/test/fixtures.ts`, tests 1-5 and 7 | `npm run test:run` passes 6 unit tests; `npm run typecheck` clean |
| T1.3 | `weather app (T1): scss tokens, fonts and base, header, headline and first build` | `src/styles/**`, `main.tsx`, `App.tsx`, `App.module.scss`, `Header/*` (Units button without its menu yet), `dist/` | DM Sans and Bricolage load from `src/assets/fonts` (DevTools → Network); neutral-900 page, logo and the headline match the top of both designs; focus ring on the logo link; `npx serve docs` shows it at `/intermediate/weather-app/dist/` |
| T1.4 | `weather app (T1): forecast api, start place and current weather, metrics and daily cards` | `src/lib/api.ts`, `geocoding.ts` (BERLIN, reverse geocoding), `start-place.ts`, `hooks/useWeather.ts`, `hooks/useUnits.tsx` (provider with defaults), `CurrentWeather/*`, `WeatherMetrics/*`, `DailyForecast/*`, `WeatherIcon/*` | denying location shows Berlin within a second, allowing it shows your city; values match the API (DevTools → Network); the loading skeleton shows on a throttled connection; 2 / 3 columns on mobile, 4 / 7 from `md` |
| T1.5 | `weather app (T1): hourly forecast panel with day selector` | `HourlyForecast/*`, `DaySelect/*`, `hooks/useDismiss.ts`, `App.module.scss` (lg grid) | today starts at the current hour; choosing another day lists 24 hours from 12 AM; the selector works with mouse and keyboard (arrows, Enter, Escape) and closes on outside click; panel sits right of the left column from 1200px, below it before |
| T1.6 | `weather app (T1): units menu with switch all, per-unit options and saved choice` | `UnitsMenu/*`, `hooks/useUnits.tsx` (localStorage) | "Switch to Imperial" turns 20° → 68°, 14 km/h → 9 mph, 0 mm → 0 in with no new request; single options change one unit; checkmarks move; reload keeps the choice; keyboard: arrows, Home/End, Escape returns focus |
| T1.7 | `weather app (T1): error state with retry, a11y polish, browser tests and build` | `ErrorState/*`, `App.tsx` (status region), components touched for fixes, `tests/e2e/weather.spec.ts` (tests 1 and 3), `dist/` | blocking `api.open-meteo.com` in DevTools shows the error page, Retry recovers after unblocking; no horizontal scroll at 320px; reduced motion stops the dots; `npm run test:e2e` passes tests 1 and 3; `npm run build` clean |

### T2 · City search
- **Done when:** users can search a city with suggestions, see "Search in progress" and "No search result found!", and every user story and acceptance criterion is met; the showcase card and README row exist.
- **Depends on:** T1
- **Branch:** `feature/weather-app-t2-search`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T2.1 | `weather app (T2): geocoding search parsing and api call with unit test` | `src/lib/geocoding.ts` (`buildSearchUrl`, `parsePlaces`, `placeLabel`), `api.ts` (`searchPlaces`), `geocoding.test.ts`, fixtures | `npm run test:run` passes all 7 unit tests |
| T2.2 | `weather app (T2): search bar combobox with debounced suggestions` | `SearchBar/*`, `hooks/useCitySearch.ts`, `App.tsx` | typing "Ber" shows "Search in progress" then up to 5 places; one request per pause in typing (Network tab); arrows + Enter or a click loads the place; Escape closes; stacked on mobile, one row from `md` |
| T2.3 | `weather app (T2): search submit and no results state` | `hooks/useWeather.ts` (`searchCity`), `NoResults/*`, `tests/e2e/weather.spec.ts` (test 2) | "Search" with "Paris" loads Paris; "zzqx" shows "No search result found!"; an empty input does nothing; `npm run test:e2e` passes all 3 tests |
| T2.4 | `weather app (T2): build, showcase card and readme row` | `dist/`, `docs/assets/rawProjectsData.json`, `README.md` | `npm run lint`, `npm run typecheck`, `npm run test:run` clean; `npm run build` clean; `npx serve docs` → the card is first in the Intermediate tab and opens `/intermediate/weather-app/dist/` with fonts, icons, backgrounds, search and units working; compare with all 11 design images at 375 / 768 / 1200 / 1440px |
