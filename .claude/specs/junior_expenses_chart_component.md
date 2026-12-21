# junior_expenses_chart_component

> Frontend Mentor challenge · Level: **Junior** · Tech: **Svelte 5 (JavaScript) + Vite, scoped styles** · Category: **Build step**

## 1. Overview
A small finance widget made of two stacked cards on a cream page. The top card shows "My balance" ($921.48) and a logo. The bottom card shows a bar chart, "Spending - Last 7 days", with one bar per day, followed by the month's total ($478.33) and its change (+2.4% from last month). The bars are generated from `data.json`, which is fetched when the page loads. The bar for today's weekday is cyan and the rest are red. Hovering or focusing a bar lightens it and shows its amount in a dark tooltip above it.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-7): scaffold with Vite, add the test tools and the linter, write the config, copy the assets. Done once, so that every later command runs on a known setup.
2. **Develop** (row 8): write the pure data functions first, then the cards from top to bottom, with hot reload. Style for mobile first, then add the one `min-width` query.
3. **Test** (rows 9-11): lint, unit-test the data functions while writing them, then run Playwright against the production build to check what a user sees.
4. **Build** (row 12): produce the deployable `dist/`, which is committed because Netlify runs no build.
5. **Verify** (rows 13-15): preview the build, then serve all of `docs/` and open the project from its sub-path, the way Netlify serves it.

### Data flow
`public/data.json → loadExpenses(url, fetch) → parseExpenses() → promise held in SpendingCard ($state) → {#await} → toBars(expenses, today) → Bar × 7`

`the request fails → {:catch} → error message + "Try again" → new promise assigned → {#await} runs again`

`hover / focus a bar → CSS only (:hover, :focus-visible) → lighter bar + tooltip` (no JavaScript state)

### Patterns used
- **Pure core, thin shell:** the data logic lives in `src/lib/*.js` with no Svelte and no DOM, so Vitest runs it in Node.
- **Dependency injection:** `loadExpenses(url, fetchFn)` and `toBars(expenses, today)` receive `fetch` and the date as arguments, so tests choose the response and the day.
- **View model:** `toBars()` turns raw data into exactly what a bar needs (label, height, amount text, `isToday`). `Bar.svelte` only displays it.
- **Declarative async UI:** one `{#await}` block covers the loading, success and error states.
- **Presentational components:** `BalanceCard` and `Bar` only receive props and hold no state.
- **CSS custom property as the bridge from data to style:** each bar gets `--bar-height` from its data, and the stylesheet decides what to do with it.
- **Design tokens:** colors are defined once as custom properties in `app.css`; the scoped component styles use them.

### Things to practise
N/A in the arguments. This project naturally exercises Svelte's scoped `<style>` blocks (the two earlier Svelte projects used Tailwind), `{#await}`, `{#each}` with keys, `$props`, `$state` and the `style:` directive.

## 3. User stories
- [ ] Users should be able to view the bar chart and hover over the individual bars to see the correct amounts for each day
- [ ] Users should be able to see the current day's bar highlighted in a different colour to the other bars
- [ ] Users should be able to view the optimal layout for the content depending on their device's screen size
- [ ] Users should be able to see hover states for all interactive elements on the page
- [ ] **Bonus:** users should be able to see dynamically generated bars based on the data provided in the local JSON file
- [ ] (Implied) Keyboard users can reach each bar and see its amount
- [ ] (Implied) If the data can't be loaded, users see a message and can try again

## 4. Tech stack & project setup
- **Tech:** Svelte 5 (Vite `svelte` template, `mount()`), JavaScript, Vite 8. No router, state library, chart library or HTTP library: the chart is seven CSS boxes.
- **Decisions** (chosen by the user):
  - **Language:** JavaScript (`svelte` template), not TypeScript.
  - **Styling:** Svelte scoped `<style>` blocks in plain CSS, plus one global `src/app.css` for tokens, base styles and the attribution footer.
  - **Data:** `data.json` is fetched at runtime from `public/`, with loading and error states. It can change without rebuilding the JavaScript.
  - **Cyan bar:** today's real weekday, from the visitor's local date. It therefore matches the design screenshot (Wednesday) only on Wednesdays.
- **Default:** plain Svelte + Vite, not SvelteKit. It is one page with no routing and no server.
- **Source location:** `docs/junior/expenses-chart-component/`
- **Deploy location:** `docs/junior/expenses-chart-component/dist/` (committed), live at `/junior/expenses-chart-component/dist/`. Opening `/junior/expenses-chart-component/` itself shows the dev `index.html` (a blank page); that is expected.
- **File structure:**
  ```
  docs/junior/expenses-chart-component/
  ├── index.html                    # title, favicon, DM Sans <link>, <div id="app">
  ├── package.json                  # scripts: dev, build, preview, test, test:run, test:e2e, lint
  ├── package-lock.json
  ├── jsconfig.json                 # from the template: editor hints and type checks for JS
  ├── svelte.config.js              # from the template (empty config)
  ├── vite.config.js                # base './', svelte(), preview port, Vitest include
  ├── playwright.config.js          # tests/e2e, chromium, webServer on 4284
  ├── .oxlintrc.json                # Oxlint config
  ├── public/                       # copied as-is to the root of dist/
  │   ├── data.json                 # the 7 days, fetched at runtime
  │   └── favicon-32x32.png
  ├── src/
  │   ├── main.js                   # mount(App); imports app.css
  │   ├── app.css                   # GLOBAL: tokens, reset, body, focus ring, attribution + verse tooltip
  │   ├── App.svelte                # <main> with the two cards, then the attribution footer
  │   ├── assets/
  │   │   └── logo.svg              # imported by BalanceCard
  │   ├── components/
  │   │   ├── BalanceCard.svelte    # props: balance
  │   │   ├── SpendingCard.svelte   # title, {#await} around the chart, month total; props: total, change
  │   │   ├── Chart.svelte          # <ol> of Bar; props: bars
  │   │   ├── Bar.svelte            # one bar, tooltip and day label; props: bar
  │   │   └── Attribution.svelte    # the footer; styled from app.css
  │   └── lib/
  │       ├── expenses.js           # PURE: parseExpenses, getDayKey, formatMoney, getBarHeight, toBars
  │       ├── expenses.test.js      # unit tests 1-6
  │       ├── load-expenses.js      # loadExpenses(url, fetchFn)
  │       └── load-expenses.test.js # unit test 7
  ├── tests/
  │   └── e2e/
  │       └── expenses-chart.spec.js
  └── dist/                         # build output (committed)
  ```
- **Config:**
  - `vite.config.js`:
    ```js
    import { svelte } from '@sveltejs/vite-plugin-svelte';
    import { defineConfig } from 'vitest/config'; // Vite's defineConfig plus the `test` key

    export default defineConfig({
      base: './', // relative URLs: the build is served from /junior/expenses-chart-component/dist/
      plugins: [svelte()],
      preview: { port: 4284, strictPort: true }, // 4273-4283 are other projects' previews
      test: { include: ['src/**/*.test.js'], environment: 'node' },
    });
    ```
    Keep the default `build.outDir: 'dist'`. The unit tests cover pure functions only, so no jsdom is needed.
  - `package.json` scripts: `"dev": "vite"`, `"build": "vite build"`, `"preview": "vite preview"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`, `"lint": "oxlint"`.
  - `.oxlintrc.json`: `"plugins": ["import", "unicorn", "oxc"]`, `"categories": { "correctness": "error" }`, `"env": { "browser": true, "builtin": true }`, `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`. Oxlint reads the `<script>` blocks of `.svelte` files. Markup and accessibility warnings come from the Svelte compiler, in the `dev` and `build` output.
  - `playwright.config.js`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4284'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4284', reuseExistingServer: !process.env.CI, timeout: 120_000 }`.
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`; all rules live in the root `.gitignore`).
  - Delete `README.md`, `.vscode/`, `src/lib/Counter.svelte`, `src/assets/hero.png`, `src/assets/svelte.svg`, `src/assets/vite.svg`, `public/favicon.svg` and `public/icons.svg`.
  - Empty the demo content of `src/App.svelte` and `src/app.css`.
  - In `index.html`: title `Expenses chart component | Frontend Mentor`, the favicon as `./favicon-32x32.png`, and the font:
    ```html
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;700&display=swap" rel="stylesheet" />
    ```
- **Assets:**
  - `public/` files keep their name and are reached by URL: `data.json` and the favicon. Build the data URL with `` `${import.meta.env.BASE_URL}data.json` ``: it is `/data.json` in dev and `./data.json` in the build. A hard-coded `/data.json` would work in dev and return 404 on the live site.
  - `src/assets/logo.svg` is imported (`import logo from '../assets/logo.svg'`), so Vite handles its URL.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright reports are already covered at any depth):
  ```gitignore
  # expenses-chart-component (Svelte + JS): keep config and data, build output in dist/ is committed (including its copy of data.json)
  !docs/junior/expenses-chart-component/package.json
  !docs/junior/expenses-chart-component/package-lock.json
  !docs/junior/expenses-chart-component/jsconfig.json
  !docs/junior/expenses-chart-component/.oxlintrc.json
  !docs/junior/expenses-chart-component/public/data.json
  !docs/junior/expenses-chart-component/dist/data.json
  ```
  **The last line matters most:** without it the build copies `data.json` into `dist/`, everything works locally, and the live site shows the error state because the file was never committed.

  Verify from the repo root with `git check-ignore -v --no-index <path>`. Read the printed rule, not the exit code:
  - `docs/junior/expenses-chart-component/dist/data.json` → prints the `!…/dist/data.json` rule (committed).
  - `docs/junior/expenses-chart-component/package.json` → prints the `!…/package.json` rule (committed).
  - `docs/junior/expenses-chart-component/node_modules/x.js` → prints `node_modules/` (ignored).
  - `docs/junior/expenses-chart-component/dist/index.html` → prints nothing (not ignored, so committed).

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports). In the order they are run. **Project folder** = `docs/junior/expenses-chart-component/`.

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest expenses-chart-component -- --template svelte --no-interactive --no-immediate` | `docs/junior/` | Scaffolds the Svelte + JavaScript project. `--` passes the flags through npm to the scaffolder; `--no-interactive` stops it asking questions; `--no-immediate` stops it installing and starting the dev server. Then do the clean-up from section 4. |
| 2 | `npm install` | project folder | Installs the template's dependencies (`svelte`, `vite`, `@sveltejs/vite-plugin-svelte`) into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install -D vitest @playwright/test oxlint` | project folder | Installs Vitest (unit tests), Playwright (browser tests) and Oxlint (the linter). |
| 4 | `npx oxlint --init` | project folder | Creates `.oxlintrc.json`, the linter's config. Then apply the settings from section 4. |
| 5 | `npx playwright install chromium` | project folder | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 6 | (edit) config files and root `.gitignore` | project folder, repo root | Not a command: apply the config, scripts, `index.html` changes and ignore rules from section 4 before the first build. |
| 7 | (copy) starter assets | project folder | Not a command: copy the three files in section 10. `/feature load` asks for the starter folder. |
| 8 | `npm run dev` | project folder | Starts the Vite dev server with hot reload at `http://localhost:5173`. |
| 9 | `npm run lint` | project folder | Runs Oxlint and reports likely bugs, such as unused variables. |
| 10 | `npm test` / `npm run test:run` | project folder | Runs the unit tests: in watch mode while coding / once. |
| 11 | `npm run test:e2e` | project folder | Builds, starts `vite preview` on port 4284 and runs the browser tests in Chromium against the production build. |
| 12 | `npm run build` | project folder | Writes the production build to `dist/`, minified and with hashed file names. This is what gets committed and deployed. |
| 13 | `npm run preview` | project folder | Serves `dist/` at `http://localhost:4284` to check the build before committing. |
| 14 | `npx serve docs` | repo root | Serves the whole showcase. Open the card on the Junior tab and check that the project works from `/junior/expenses-chart-component/dist/`, as on Netlify. |
| 15 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path; a rule starting with `!` means the file will be committed. Run it for the four paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--red-500` | `hsl(10 79% 65%)` | balance card, bars |
| `--blue-300` | `hsl(186 34% 65%)` | today's bar |
| `--brown-950` | `hsl(25 47% 15%)` | title, amounts, tooltip background, focus ring |
| `--brown-400` | `hsl(28 10% 53%)` | style guide's secondary text color; see `--text-muted` |
| `--red-100` | `hsl(26 66% 93%)` | page background, divider |
| `--card` | `hsl(38 100% 98%)` | chart card background (not in the style guide, sampled from the design) |
| `--white` | `hsl(0 0% 100%)` | text on the balance card and in tooltips |
| `--red-500-hover` | `hsl(10 100% 76%)` | hovered or focused bar (sampled from `active-states`) |
| `--blue-300-hover` | `hsl(187 49% 80%)` | hovered or focused bar for today (sampled) |
| `--text-muted` | `hsl(28 10% 41%)` | day labels, "Total this month", "from last month", footer text |

`--text-muted` is Brown 400 made darker. The original has a contrast of only 3.4:1 on the card and 3.0:1 on the page; the darker one reaches 5.2:1 and 4.7:1, above the 4.5:1 that WCAG AA asks of small text. The style guide itself asks for WCAG compliance.

### Typography
| Token | Value |
| --- | --- |
| Font family | `'DM Sans', Arial, sans-serif` (Google Fonts) |
| Weights | 400, 700 |
| Base size | 18px body copy (`1.125rem`) at the desktop size |

Sizes estimated from the designs, in `rem`:

| Text | Mobile | Desktop | Weight |
| --- | --- | --- | --- |
| "My balance", "Total this month", "from last month", "+2.4%" | 0.9375rem (15px) | 1.125rem (18px) | 400 ("+2.4%": 700) |
| $921.48 | 1.5rem (24px) | 2rem (32px) | 700 |
| "Spending - Last 7 days" | 1.5rem (24px) | 2rem (32px) | 700 |
| Day labels | 0.75rem (12px) | 0.9375rem (15px) | 400 |
| Tooltip | 0.75rem (12px) | 1.125rem (18px) | 700 |
| $478.33 | 1.875rem (30px) | 3rem (48px) | 700 |

### Spacing & radius
| | Mobile | Desktop |
| --- | --- | --- |
| Column width | page minus 1rem on each side (343px at 375px) | 33.75rem (540px) |
| Gap between the cards | 1rem | 1.5rem |
| Card radius | 0.625rem (10px) | 1.25rem (20px) |
| Balance card padding | 1.25rem | 1.5rem 2rem |
| Chart card padding | 1.5rem 1.25rem | 2rem 2.5rem 2.5rem |
| Logo | 60 × 40px | 72 × 48px |
| Gap between bars | 0.75rem (8px below 360px) | 1.125rem |
| Tallest bar | 9.375rem (150px) | 9.375rem (150px) |

Bar radius 0.25rem, tooltip radius 0.3125rem, tooltip padding 0.5rem, tooltip 0.5rem above its bar, divider 2px. No shadows in the designs.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries live in **each component's `<style>` block**, next to the rules they change; `app.css` holds the one for the page container. CSS custom properties can't be used inside a media query condition, so write `40rem` literally in each file.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | One column, 1rem side margins, capped at 33.75rem and centered. Mobile sizes from section 6. |
| Tablet | N/A | Not needed: the desktop card is only 540px wide, so it already fits on tablets. |
| Desktop | `@media (min-width: 40rem)`, checked against the `1440px` design | Same structure, with the desktop sizes from section 6. |

- **Why 40rem (640px):** it is the first round width where the 540px card fits with comfortable margins. Waiting until 64rem would show the small mobile type on tablets for no reason.
- **Page:** `#app` is a column with `min-height: 100svh`. `<main>` grows and centers the cards vertically, and the footer follows it. On short screens the page scrolls and nothing overlaps.
- **Chart:** the `<ol>` is a grid of 7 equal columns (`repeat(7, 1fr)`), so the bars get wider with the card. The plot area is 9.375rem tall at every size.
- **Space for the tooltip:** leave at least 3rem between the title and the tallest bar (about 4rem in the design), so the tooltip never covers the title.
- **Narrow screens (320px):** the amounts row may wrap (`flex-wrap: wrap`) instead of overflowing.

## 8. Components
### App
- **Purpose:** page shell. Holds the values that are not in `data.json` as constants: balance `921.48`, month total `478.33`, change `+2.4%`.
- **Structure:** `<main>` with `BalanceCard` and `SpendingCard`, then `Attribution`.

### BalanceCard
- **Purpose:** shows the current balance.
- **Structure:** `<section aria-label="Balance">`, a flex row with `space-between` and centered items: two `<p>` on the left, the logo `<img alt="">` on the right (decorative). Prop: `balance` (number), displayed with `formatMoney()`.
- **Content:** "My balance", "$921.48", `logo.svg`.
- **States:** none; it isn't interactive.

### SpendingCard
- **Purpose:** the chart card. Owns the request.
- **Structure:** `<section>` labelled by its `<h1>`; the chart area with `{#await}`; a 2px divider (border, not an `<hr>`); a flex row aligned to the bottom with the total on the left and the change on the right (right-aligned text). Props: `total`, `change`. State: the promise, `$state(...)`, so that "Try again" can replace it.
- **Content:** "Spending - Last 7 days", "Total this month", "$478.33", "+2.4%", "from last month".
- **States:**
  - *loading:* the chart area keeps its full height (so the card doesn't jump) and shows "Loading chart…" in the muted color.
  - *success:* `Chart`.
  - *error:* `<p role="alert">` "We couldn't load your spending." and a "Try again" `<button>` (brown-950 background, white text; brown at 85% opacity on hover). The rest of the card stays visible.

### Chart
- **Purpose:** lays out the bars.
- **Structure:** `<ol>` with an `aria-label` of "Spending per day" and no list markers, and `{#each bars as bar (bar.day)}` → `Bar`. Prop: `bars`, the output of `toBars()`.

### Bar
- **Purpose:** one day.
- **Structure:** an `<li>` grid with two rows, the 9.375rem plot area and the label. In the plot area, a `<button type="button" class="bar">` aligned to the bottom, with `style:--bar-height="{bar.height}%"` and `height: var(--bar-height)`. Inside the button, `<span class="tooltip" aria-hidden="true">` with the amount. Under it, the day label, also `aria-hidden` because the button's name already says the day.
- **Accessible name:** `aria-label="Wednesday, $52.36"`, plus `aria-current="date"` on today's bar.
- **Content:** labels `mon` … `sun` exactly as in the data.
- **States:**
  - *default:* red-500; today: blue-300. Tooltip hidden (`opacity: 0; visibility: hidden`).
  - *hover / focus-visible:* red-500-hover or blue-300-hover, `cursor: pointer`, tooltip visible, centered above the bar.
  - *focus-visible:* also the global focus ring.
  - *active / disabled:* N/A; clicking does nothing more.
- **Notes:** on touch screens a tap triggers `:hover`, so the tooltip works with no extra code; don't wrap the rule in `@media (hover: hover)`. The tooltip is wider than the bar, so give it `white-space: nowrap` and position it with `left: 50%` and `translateX(-50%)`.

### Attribution footer
- **Verse (picked at random):** Matthew 10:38, "And whoever does not take his cross and follow me is not worthy of me."
- **Structure**: `<footer class="attribution">` after `<main>`: "Challenge by Frontend Mentor. Coded by joseriosdev | Matthew 10:38". Three links, all with `target="_blank" rel="noopener"`; the reference shows the verse text in a styled tooltip:
  ```html
  <footer class="attribution">
    Challenge by <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener">Frontend Mentor</a>.
    Coded by <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener">joseriosdev</a> |
    <a class="verse" href="https://www.biblegateway.com/passage/?search=Matthew%2010%3A38&amp;version=ESV" target="_blank" rel="noopener">Matthew 10:38<span class="verse-tip">“And whoever does not take his cross and follow me is not worthy of me.”</span></a>
  </footer>
  ```
- **Styles**: in the **global** `src/app.css`, not in the component. Centered text at 0.75rem, `--text-muted`, links in `--brown-950` with an underline on hover, `padding: 1.5rem 1rem`. The verse tooltip:
  ```css
  /* Verse tooltip: the verse text shows above the footer on hover and keyboard focus */
  :where(:has(> .verse)) {
    position: relative;
  }

  .verse-tip {
    position: absolute;
    bottom: calc(100% + 8px);
    left: 50%;
    z-index: 1100;
    width: max-content;
    max-width: min(320px, calc(100vw - 32px));
    padding: 10px 14px;
    border: 1px solid hsl(0 0% 100% / 0.15);
    border-radius: 8px;
    background-color: hsl(222 24% 14%);
    box-shadow: 0 8px 24px hsl(0 0% 0% / 0.25);
    color: hsl(0 0% 100%);
    font-size: 13px;
    font-style: italic;
    font-weight: 400;
    line-height: 1.5;
    letter-spacing: normal;
    text-align: center;
    text-transform: none;
    white-space: normal;
    pointer-events: none;
    opacity: 0;
    visibility: hidden;
    transform: translate(-50%, 4px);
    transition: opacity 0.15s, transform 0.15s, visibility 0.15s;
  }

  .verse:hover .verse-tip,
  .verse:focus-visible .verse-tip {
    opacity: 1;
    visibility: visible;
    transform: translate(-50%, 0);
  }

  @media (prefers-reduced-motion: reduce) {
    .verse-tip {
      transition: none;
    }
  }
  ```

## 9. Behavior & logic
**Data shape** (`public/data.json`): an array of 7 `{ "day": "mon", "amount": 17.45 }`, Monday to Sunday.

**Pure functions, `src/lib/expenses.js`:**
| Function | Returns |
| --- | --- |
| `parseExpenses(json)` | The array, if it is one and every item has a known `day` and a finite `amount` of 0 or more. Otherwise throws an `Error`. |
| `getDayKey(date)` | `'sun'` … `'sat'`. `Date.getDay()` starts at **Sunday = 0**, while the data starts on Monday, so look the key up in an array that starts with `'sun'`; never use `getDay()` as an index into the data. |
| `formatMoney(amount)` | `'$31.07'`, using `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })`. |
| `getBarHeight(amount, max)` | The percentage of the tallest bar, 0-100. Returns 0 when `max` is 0, to avoid dividing by zero. |
| `toBars(expenses, today)` | `[{ day, dayName, amount, height, isToday }]`: `dayName` is the full name for screen readers ("Wednesday"), `amount` is the formatted text. Keeps the order of the data. |

With the real data the heights are 33.3, 66.7, 100, 59.3, 44.7, 82.7 and 48.7%. On a 150px plot that is 50, 100, 150, 89, 67, 124 and 73px, which matches the bars measured in the design.

**`src/lib/load-expenses.js`:** `async loadExpenses(url, fetchFn = fetch)` requests the URL, throws when `response.ok` is false (`fetch` does not reject on a 404 or 500), then returns `parseExpenses(await response.json())`.

**State:** one `$state` in `SpendingCard`, the current promise. "Try again" assigns a new `loadExpenses(...)` promise and `{#await}` starts over. `today` is `new Date()`, read once when the bars are built.

**Persistence, forms:** N/A.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `images/logo.svg` | `src/assets/logo.svg` | BalanceCard | 72 × 48; decorative, `alt=""`; set `width` and `height` |
| `images/favicon-32x32.png` | `public/favicon-32x32.png` | `index.html` | relative URL |
| `data.json` | `public/data.json` | `loadExpenses()` | fetched at runtime, unchanged |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Files: `src/lib/*.test.js`, `tests/e2e/`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `getDayKey` | Sunday `new Date(2026, 11, 20)` and Monday `new Date(2026, 11, 21)` (local dates, so the time zone doesn't matter) | `'sun'` and `'mon'` |
| 2 | `formatMoney` | `31.07` and `5` | `'$31.07'` and `'$5.00'` |
| 3 | `getBarHeight` | `26.18` with a max of `52.36`, and the max itself | `50` and `100` (`toBeCloseTo`) |
| 4 | `getBarHeight` | everything is 0: `getBarHeight(0, 0)` | `0`, not `NaN` |
| 5 | `toBars` | the real data on Wednesday `new Date(2026, 11, 23)` | 7 bars in data order; only `wed` has `isToday: true`; its `amount` is `'$52.36'` and its `dayName` is `'Wednesday'` |
| 6 | `parseExpenses` | invalid: `{}`, an unknown day, `amount: "17"` | throws for each |
| 7 | `loadExpenses` | a fake fetch that returns `{ ok: false, status: 404 }` | the promise rejects |

### Browser tests (1-3)
| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | See dynamic bars and today's highlight | Set the browser clock to a Wednesday with `page.clock.setFixedTime(new Date(2026, 11, 23, 12))`, open the page | 7 bars; only "Wednesday, $52.36" has `aria-current="date"`, and its background color differs from Thursday's |
| 2 | See the amount of a day | Hover Thursday's bar; move the mouse away; focus the bar by keyboard (`Tab`) | "$31.07" is visible on hover, hidden after leaving, and a bar's tooltip is visible when it has keyboard focus |
| 3 | Recover from a failed request | `page.route('**/data.json', …)` answers 500; open the page; remove the route; click "Try again" | the error message shows first, then the 7 bars |

## 12. Accessibility
- **Landmarks and headings:** `<main>` and `<footer>`; one `<h1>`, "Spending - Last 7 days", the only heading in the design.
- **Chart:** an ordered list whose buttons are named "Monday, $17.45" and so on, so screen readers get every amount without hovering.
- **Today's bar is not marked by color alone:** `aria-current="date"` conveys it to screen readers.
- **Keyboard:** Tab moves through the 7 bars; focus shows the same tooltip as hover. Global focus ring: 2px brown-950, `outline-offset: 2px`.
- **Error state:** `role="alert"`, so it is announced.
- **Contrast:** muted text uses the darker `--text-muted` (section 6). Known exception: the white text on the red balance card is 2.9:1, below AA; see section 15.
- **Reduced motion:** the only motion is short color and opacity transitions (0.15s); turn them off under `prefers-reduced-motion: reduce`.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `junior` in `docs/assets/rawProjectsData.json`:
```json
{
  "url": "./junior/expenses-chart-component/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/qqz8vfg0jzmrtk2liteo.jpg",
  "name": "Expenses Chart Component",
  "title": "SVELTE - JS",
  "subtitle": ""
}
```
And a row at the end of the Junior table in the root `README.md` (that table lists the newest last):
```markdown
| Expenses Chart Component | Svelte · JavaScript | [Code](docs/junior/expenses-chart-component/) · [Live](https://josechallenges.netlify.app/junior/expenses-chart-component/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px (apart from the darker muted text and which bar is cyan)
- [ ] Layout adapts at the 40rem breakpoint without horizontal scroll (down to 320px)
- [ ] All interactive states implemented: bars, "Try again", footer links
- [ ] Tooltips show the correct amount, and none is cut off or covers the title, including `mon` and `sun` at 320px
- [ ] Loading and error states work, and the card keeps its height while loading
- [ ] Attribution footer shows Matthew 10:38, its three links work and hovering the verse shows its text
- [ ] All user stories in section 3 work
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors, and the build shows no Svelte warnings
- [ ] Works when served with `npx serve docs` from `/junior/expenses-chart-component/dist/`, with no broken asset paths and `data.json` loading
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); needed JSON files are un-ignored; `dist/` is committed, **including `dist/data.json`**
- [ ] Showcase JSON (card first in its level) and README updated

## 15. Assumptions
- **White text on the balance card** stays as designed, although its contrast is 2.9:1. Brown-950 would reach 5.2:1, but it would visibly change the design. Switch it if strict AA matters more than matching.
- **Today's bar color:** the design image shows a slightly darker cyan (about `hsl(186 34% 60%)`) than the style guide (65%). The style guide wins.
- **Balance, total and change** are fixed text from the design: `data.json` only has the seven days. Those add up to $227.94, so they are not the month's $478.33.
- **"Last 7 days" keeps the order of the data** (Monday to Sunday) and is not rotated to end today.
- **Today's bar doesn't change at midnight** if the page is left open; a reload updates it.
- **Bars are `<button>`s** even though a click does nothing more, because they need to receive keyboard focus to show the amount.
- **Loading and error states** are not in the designs; their copy and look are defined in section 8.
- **No tablet design:** tablets use the desktop sizes (section 7).

## 16. Implementation plan
Tickets: 1 · single ticket (one page with one small data request). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Expenses chart with dynamic bars
- **Done when:** every user story in section 3 works and every acceptance criterion in section 14 is checked.
- **Depends on:** none
- **Branch:** `feature/expenses-chart-component`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `expenses chart: scaffold svelte with vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.js`, `playwright.config.js`, `.oxlintrc.json`, `package.json`, `index.html`, `public/`, `src/assets/logo.svg`, root `.gitignore` | `npm run dev` shows an empty page with no console errors; `npm run lint` is clean; `npm run build` writes `dist/index.html` and `dist/data.json`; the four `git check-ignore` checks print the expected rules |
| T1.2 | `expenses chart: expense data logic and loader with unit tests` | `src/lib/expenses.js`, `load-expenses.js` and their tests | `npm run test:run` passes all 7 tests |
| T1.3 | `expenses chart: design tokens, page layout, balance card and footer` | `src/app.css`, `App.svelte`, `BalanceCard.svelte`, `Attribution.svelte` | the balance card matches the design at 375px and 1440px; text renders in DM Sans; hovering the verse shows its tooltip |
| T1.4 | `expenses chart: spending card with bars from data.json` | `SpendingCard.svelte`, `Chart.svelte`, `Bar.svelte` | 7 bars with the design's heights; today's is cyan; editing an amount in `public/data.json` and reloading changes its bar |
| T1.5 | `expenses chart: bar tooltips and loading and error states` | `Bar.svelte`, `SpendingCard.svelte` | hover and Tab show the right amounts; blocking `data.json` in DevTools shows the message, and unblocking it and clicking "Try again" brings the chart back |
| T1.6 | `expenses chart: responsive and accessibility polish plus playwright tests` | components touched for fixes, `tests/e2e/expenses-chart.spec.js` | compared with the three designs at 375px and 1440px; no horizontal scroll at 320px; keyboard-only run works; `npm run test:e2e` passes all 3 tests |
| T1.7 | `expenses chart: build, showcase card and readme row` | `dist/`, `docs/assets/rawProjectsData.json`, `README.md` | `npm run build` shows no warnings; `git status` lists `dist/data.json`; with `npx serve docs` the card is first on the Junior tab and opens the working chart |
