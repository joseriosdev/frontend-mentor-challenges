# guru_personal_finance_app

> Frontend Mentor challenge · Level: **Guru** · Tech: **Svelte 5 (TypeScript) + Tailwind CSS v4** · Category: **Build step**

## 1. Overview
A personal finance dashboard with five pages. **Overview** shows the balance, income, expenses and a summary of every other page. **Transactions** lists 49 transactions, ten per page, with search, sort and a category filter. **Budgets** has a donut chart and one card per budget (spent, remaining, latest three transactions). **Pots** holds savings pots the user can add money to or withdraw from. **Recurring Bills** shows which monthly bills are paid, upcoming or due soon. Budgets and pots can be created, edited and deleted in modals, and moving money in or out of a pot changes the current balance.

It is one Svelte app with its own hash router. The page and the list filters live in the URL (`#/transactions?category=dining-out&page=2`). `data.json` seeds the first load, and the user's changes are saved in `localStorage`. The app's "today" is fixed at 19 August 2024, the newest day in the data.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-9): scaffold, install tools, write config, copy assets and add `.gitignore` rules, so every later command runs on a known setup.
2. **Develop** (row 10): in each ticket, write the pure functions and their unit test first, then the UI, mobile first. The money rules are proven before any component depends on them.
3. **Test** (rows 11-13): lint, type-check and unit tests run in seconds, so run them at every step. The browser tests run against the production build, so run them at the end of a ticket.
4. **Build** (row 14): writes `dist/`, which is committed because Netlify runs no build. Every ticket ends with a build, so `main` is always deployable.
5. **Verify** (rows 15-17): preview the build, then serve `docs/` and open the app from its showcase sub-path, including a deep link and a reload.

### Data flow
`data.json → buildSeed() (dollars → cents, hex → theme id) → transactions (constant) + initial FinanceState`

`localStorage → loadState() (valid? use it : use the seed) → finance.state ($state.raw) → selectors via $derived (spent, bills, totals) → pages`

`user submits a form → validate*() → errors shown, or finance.dispatch(action) → financeReducer(state, action) → new state → saved to localStorage → every page that reads it updates`

`location.hash → parseRoute() → router.route → page component → queryTransactions(transactions, route.query) → rows`

### Patterns used
- **Reducer:** every change to balance, budgets and pots is an action handled by `financeReducer()`. "Money never appears or disappears" is therefore enforced in one place.
- **Derived state, never stored twice:** amounts spent, total saved and bill status are calculated from transactions and state. Only what the user can change is stored.
- **Pure core, thin shell:** `src/lib/*.ts` has no Svelte and no browser globals, so Vitest runs it in Node. Two `.svelte.ts` modules connect it to the browser.
- **Parse at the boundary:** `data.json`, `localStorage`, the URL and form text are converted to trusted types once, on entry. Inside the app, money is always an integer number of cents.
- **URL as the source of truth:** search, sort, category and page number are read from the hash, not copied into component state.
- **Discriminated unions:** `Action`, `Route` and each page's `modal` state. TypeScript rejects impossible combinations.
- **Compound UI from small parts:** `Modal`, `Select`, `TextField` and `ActionMenu` know nothing about budgets or pots. The feature forms combine them.

### Things to practise
- No extra notes were given. Compared with `space-tourism`, this project adds shared writable state with a reducer, persistence with validation, forms with accessible errors, the ARIA combobox and menu patterns, an SVG chart, and work split across several tickets.
- The challenge asks AI assistants to act as a peer, not to write the solution silently. While building, discuss the trade-offs (reducer or class methods, own `Select` or native) and review code.

## 3. User stories
- [ ] See all of the personal finance app data at a glance on the overview page
- [ ] View all transactions on the transactions page with pagination for every ten transactions
- [ ] Search, sort and filter transactions
- [ ] Create, read, update and delete budgets and saving pots
- [ ] View the latest three transactions for each budget category created
- [ ] View progress towards each pot
- [ ] Add money to and withdraw money from pots
- [ ] View recurring bills and the status of each for the current month
- [ ] Search and sort recurring bills
- [ ] Receive validation messages if required form fields aren't completed
- [ ] Navigate the whole app and perform all actions using only the keyboard
- [ ] View the optimal layout depending on the device's screen size
- [ ] See hover and focus states for all interactive elements
- [ ] Keep changes after a reload, and reset the app to its starting data (implied by the persistence decision)
- [ ] Open a filtered list from its URL, and use Back/Forward between pages (implied by the routing decision)

The two bonus stories (database, account and login) are **out of scope**.

## 4. Tech stack & project setup
- **Tech:** Svelte 5 (Vite `svelte-ts` template, `mount()`, not SvelteKit), TypeScript, Vite 8, Tailwind CSS v4 through `@tailwindcss/vite`. No router, state, form, chart, UI or icon library.
- **Decisions:**
  - **Design source:** the PDF export of the Figma file (1440, 768 and 375px screens, modals, hover and active states). Measurements below come from it. It stays out of the repo, as the challenge requires.
  - **Persistence:** `localStorage`, seeded from `data.json`, with a "Reset demo data" action. No backend and no login screens.
  - **Routing:** own hash router, extended from `space-tourism` with query parameters. It works from the `dist/` sub-path with no server rules.
  - **Dropdowns:** one custom accessible `Select` component (ARIA select-only combobox + listbox) for sort, category and theme.
  - **Styling:** Tailwind utilities in the markup. `src/app.css` holds the `@theme` tokens, the text presets, the base layer and the verse tooltip. No Svelte `<style>` blocks.
  - **Modals:** native `<dialog>` with `showModal()`.
  - **Font:** the starter's Public Sans variable font, self-hosted.
- **Source location:** `docs/guru/personal-finance-app/`
- **Deploy location:** `docs/guru/personal-finance-app/dist/` (committed). Opening `/guru/personal-finance-app/` itself shows a blank dev page, which is expected.
- **File structure** (the ticket that creates each file is in brackets):
  ```
  docs/guru/personal-finance-app/
  ├── index.html, package.json, package-lock.json, svelte.config.js, tsconfig*.json
  ├── vite.config.ts                 # base './', plugins, Vitest include, preview port 4285
  ├── playwright.config.ts, .oxlintrc.json
  ├── public/
  │   ├── favicon-32x32.png
  │   └── assets/images/avatars/     # 30 avatars, at the paths data.json already uses
  ├── src/
  │   ├── main.ts, app.css
  │   ├── App.svelte                 # skip link, Sidebar/BottomNav, <main>, footer [T1]
  │   ├── data/data.json             # starter data, unchanged
  │   ├── assets/
  │   │   ├── fonts/PublicSans-VariableFont_wght.ttf
  │   │   └── icons/                 # the SVG icons and logos in section 10
  │   ├── lib/
  │   │   ├── types.ts               # Transaction, Budget, Pot, FinanceState, Action, Route, Bill
  │   │   ├── money.ts               # PURE: parseAmount, toCents, formatMoney, formatSigned [T1]
  │   │   ├── dates.ts               # PURE: dayOf, formatDate, ordinal [T1]
  │   │   ├── constants.ts           # CATEGORIES, THEMES, SORTS, PAGE_SIZE, STORAGE_KEY [T1]
  │   │   ├── seed.ts                # PURE: buildSeed(raw); exports transactions, initialState [T1]
  │   │   ├── transactions.ts        # PURE: queryTransactions, paginate, pageWindow [T1]
  │   │   ├── routes.ts              # PURE: PAGES, parseRoute, toHash, routeTitle [T1]
  │   │   ├── listbox.ts             # PURE: nextEnabledIndex, typeahead [T1]
  │   │   ├── bills.ts               # PURE: buildBills, summariseBills, queryBills [T2]
  │   │   ├── finance.ts             # PURE: financeReducer, parseStored [T3, T4]
  │   │   ├── budgets.ts             # PURE: spentByCategory, latestFor, donutSegments [T3]
  │   │   ├── validate.ts            # PURE: validateBudget [T3], validatePot, validateMove [T4]
  │   │   ├── router.svelte.ts       # reactive route [T1]
  │   │   ├── finance.svelte.ts      # reactive state + localStorage [T3]
  │   │   └── *.test.ts              # unit tests, next to the code
  │   ├── components/
  │   │   ├── Icon, Sidebar, BottomNav, PageHeader, Card, Avatar [T1]
  │   │   ├── SearchField, Select, Pagination, TransactionTable [T1]
  │   │   ├── Modal, TextField, ActionMenu, ConfirmDelete [T3]
  │   │   ├── Donut, BudgetCard, BudgetForm, SpendingSummary [T3]
  │   │   ├── PotCard, PotForm, PotMoneyForm [T4]
  │   │   ├── SectionLink, LegendItem [T5]
  │   │   └── Footer [T1, reset button in T5]
  │   └── pages/                     # Transactions [T1], RecurringBills [T2], Budgets [T3], Pots [T4], Overview [T5]
  ├── tests/e2e/                     # transactions [T1], budgets [T3], pots [T4] .spec.ts
  └── dist/                          # build output (committed)
  ```
- **Config:**
  - `vite.config.ts`: `base: './'`, `plugins: [tailwindcss(), svelte()]`, `preview: { port: 4285, strictPort: true }`, `test: { include: ['src/**/*.test.ts'], environment: 'node' }`, with `/// <reference types="vitest/config" />` on the first line. Keep the default `build.outDir: 'dist'`.
  - `src/app.css`: add `@source not "../dist";` after `@import "tailwindcss";`. `dist/` is committed, so without it Tailwind scans its own old build for class names.
  - `tsconfig.app.json`: keep the template's settings and make sure `strict` and `resolveJsonModule` are on. `tsconfig.node.json`: also include `playwright.config.ts` and `tests/**/*.ts`.
  - Scripts: `"dev": "vite"`, `"check": "svelte-check --tsconfig ./tsconfig.app.json && tsc -p tsconfig.node.json"`, `"build": "npm run check && vite build"`, `"preview": "vite preview"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`, `"lint": "oxlint"`.
  - `.oxlintrc.json`: plugins `typescript`, `import`, `unicorn`, `oxc`; `"categories": { "correctness": "error" }`; `"env": { "browser": true, "builtin": true }`; `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, `fullyParallel: true`, one `chromium` project, `use.baseURL: 'http://localhost:4285'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4285', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. Ports 4273-4284 belong to other projects.
- **Scaffold clean-up:** delete the generated `.gitignore` (it ignores `dist`), the template `README.md`, `.vscode/`, `src/lib/Counter.svelte` and the template's images in `src/assets/` and `public/`. Replace the demo `App.svelte` and `app.css`. In `index.html`: `<html lang="en">`, `<title>Personal finance app | Frontend Mentor</title>`, a meta description, and `<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">`.
- **Assets:** `public/` is copied as-is to `dist/`. `data.json` already points to `./assets/images/avatars/…`, so the avatars go to that path under `public/` and the data needs no edits. Icons and the font are imported from `src/assets/`, so Vite fingerprints or inlines them.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright folders are already covered):
  ```gitignore
  # personal-finance-app (Svelte + TS + Tailwind): keep config and seed data, build output in dist/ is committed
  !docs/guru/personal-finance-app/package.json
  !docs/guru/personal-finance-app/package-lock.json
  !docs/guru/personal-finance-app/tsconfig*.json
  !docs/guru/personal-finance-app/.oxlintrc.json
  !docs/guru/personal-finance-app/src/data/data.json
  # premium challenge design files must never be uploaded
  *.fig
  *.sketch
  *.xd
  ```
  Check from the repo root with `git check-ignore -v --no-index <path>` and read the printed rule, not the exit code:
  - `docs/guru/personal-finance-app/src/data/data.json` → prints a `!` rule (committed).
  - `docs/guru/personal-finance-app/node_modules/x.js` → prints `node_modules/` (ignored).
  - `docs/guru/personal-finance-app/dist/index.html` → prints nothing (committed).

## 5. Commands
Node.js 24 LTS or newer assumed. In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest personal-finance-app -- --template svelte-ts --no-interactive --no-immediate` | `docs/guru/` (create the folder if missing) | Scaffolds the project. `--` passes the flags to the scaffolder, which then asks no questions and doesn't start a server. Do the clean-up from section 4 next. |
| 2 | `npm install` | `docs/guru/personal-finance-app/` | Installs the template's dependencies into `node_modules/` (git-ignored). Run it again after a clone. |
| 3 | `npm install -D tailwindcss @tailwindcss/vite` | `docs/guru/personal-finance-app/` | Installs Tailwind v4 and its Vite plugin, which generates only the classes the markup uses. |
| 4 | `npm install -D vitest @playwright/test oxlint @types/node` | `docs/guru/personal-finance-app/` | Installs the unit test runner, the browser test runner, the linter and Node's types for the config files. |
| 5 | `npx oxlint --init` | `docs/guru/personal-finance-app/` | Creates `.oxlintrc.json`. Then apply the settings from section 4. |
| 6 | `npx playwright install chromium` | `docs/guru/personal-finance-app/` | Downloads the browser Playwright drives. Once per machine, stored outside the repo. |
| 7 | Edit the config files | `docs/guru/personal-finance-app/` | Not a command: applies the config, scripts and `index.html` changes from section 4, which the first build needs. |
| 8 | Copy the starter assets and `data.json` | `docs/guru/personal-finance-app/` | Not a command: copies the files in section 10. `/feature load` asks for the starter path. |
| 9 | Add the root `.gitignore` rules | repo root | Not a command: without them Git silently skips every JSON file. |
| 10 | `npm run dev` | `docs/guru/personal-finance-app/` | Starts the dev server with hot reload at `http://localhost:5173`. |
| 11 | `npm run lint` / `npm run check` | `docs/guru/personal-finance-app/` | Oxlint reports likely bugs. `svelte-check` checks types and accessibility warnings in the markup, and `tsc` checks the config and test files. |
| 12 | `npm test` / `npm run test:run` | `docs/guru/personal-finance-app/` | Runs the unit tests, in watch mode while coding or once. |
| 13 | `npm run test:e2e` | `docs/guru/personal-finance-app/` | Builds, serves the build on port 4285 and runs the browser tests in Chromium. |
| 14 | `npm run build` | `docs/guru/personal-finance-app/` | Type-checks, then writes the minified production build to `dist/`. This is what gets committed and deployed. |
| 15 | `npm run preview` | `docs/guru/personal-finance-app/` | Serves `dist/` at `http://localhost:4285` to check it before committing. |
| 16 | `npx serve docs` | repo root | Serves the whole showcase. Open `/guru/personal-finance-app/dist/` and a deep link such as `…/dist/#/transactions?category=bills`, as on Netlify. |
| 17 | `git check-ignore -v --no-index <path>` | repo root | Shows which ignore rule decides a path. Run it for the three paths in section 4. |

## 6. Design tokens (measured from the design PDF)
### Colors
Set in `@theme` in `src/app.css`, after `--color-*: initial;`, which removes Tailwind's default palette.

| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-beige-500` | `#98908B` | field, select and pagination borders; pagination hover background |
| `--color-beige-100` | `#F8F4F0` | page background, inset panels, bar tracks, active nav item, secondary buttons |
| `--color-grey-900` | `#201F24` | text, sidebar, balance card, primary buttons, current page number |
| `--color-grey-500` | `#696868` | secondary text, labels, primary button hover |
| `--color-grey-300` | `#B3B3B3` | inactive nav text and icons, ellipsis icon |
| `--color-grey-100` | `#F2F2F2` | row dividers |
| `--color-white` | `#FFFFFF` | cards, modals, text on dark |
| `--color-green` | `#277C78` | income amounts, paid bills, active nav accent, focus ring |
| `--color-red` | `#C94736` | due soon, errors, destructive buttons |

**Themes** (`THEMES` in `constants.ts`, in this order). They are data, so apply them with `style:background-color` / `style:color`, not generated class names:

| id | Name | Value | id | Name | Value |
| --- | --- | --- | --- | --- | --- |
| `green` | Green | `#277C78` | `magenta` | Magenta | `#934F6F` |
| `yellow` | Yellow | `#F2CDAC` | `blue` | Blue | `#3F82B2` |
| `cyan` | Cyan | `#82C9D7` | `navy-grey` | Navy Grey | `#97A0AC` |
| `navy` | Navy | `#626070` | `army-green` | Army Green | `#7F9161` |
| `red` | Red | `#C94736` | `pink` | Pink | `#AF81BA` (see section 15) |
| `purple` | Purple | `#826CB0` | `gold` | Gold | `#CAB361` |
| `turquoise` | Turquoise | `#597C7C` | `orange` | Orange | `#BE6C49` |
| `brown` | Brown | `#93674F` | | | |

### Typography
| Token | Value |
| --- | --- |
| Font family | `'Public Sans', Arial, sans-serif`, one `@font-face` with `font-weight: 100 900; font-display: swap` |
| Weights | 400 and 700 |
| Base size | 14px body text; the root stays at 16px |

| `@utility` | Size / line height | Weight | Used for |
| --- | --- | --- | --- |
| `type-1` | 2rem / 1.2 | 700 | page titles, big amounts, modal titles from `md` |
| `type-2` | 1.25rem / 1.2 | 700 | card titles, modal titles on mobile |
| `type-3` | 1rem / 1.5 | 700 | nav items, "Summary", "Latest Spending", amounts in the spending summary |
| `type-4` | 0.875rem / 1.5 | 400 (`font-bold` for names, amounts, buttons) | body text, fields |
| `type-5` | 0.75rem / 1.5 | 400 (`font-bold` for field labels, tablet nav, percentages) | captions, dates, table headings |

### Spacing & radius
- Scale: 4, 8, 12, 16, 20, 24, 32, 40px.
- Radii: cards, modals and inset panels 12px; buttons, fields, dropdowns and page numbers 8px; sidebar right corners 16px; bottom nav top corners 8px; bars 4px.
- Shadows: only on dropdowns and menus, `0 4px 24px hsl(0 0% 0% / 0.25)`.
- Heights: field and select 45px, button 53px, page button 40px, nav item 56px.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries live in the markup as Tailwind's `md:`, `lg:` and `xl:` variants (all `min-width`, in `rem`).

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | One column, page padding `24px 16px`, card padding 20px. Fixed bottom nav, 52px high, icons only. Sort and category become icon buttons. Tables become two-line rows. |
| Tablet | `@media (width >= 48rem)` | Page padding `32px 40px`, card padding 32px. Bottom nav 74px high with labels. Three balance cards in a row. Full table columns and labelled selects. |
| Laptop | `@media (width >= 64rem)` | The bottom nav is replaced by the sidebar (300px, or 88px minimized). The content keeps its tablet layout, because only about 644px is left beside the sidebar. |
| Desktop | `@media (width >= 80rem)`, checked against the `1440px` design | The two-column layouts of Overview, Budgets, Pots and Recurring Bills. |

Details:
- **Shell:** the sidebar is `sticky top-0 h-dvh`. The content is centered with a maximum width of 80rem. While the bottom nav is visible, the shell has bottom padding equal to the nav height plus `env(safe-area-inset-bottom)`, so the nav never covers the footer.
- **Overview:** `xl:` grid of `1.42fr 1fr` (608 / 428px) with a 24px gap. Left: Pots, Transactions. Right: Budgets, Recurring Bills. Below `xl` the order is Pots, Transactions, Budgets, Recurring Bills. DOM order equals the left column followed by the right column, so no reordering is needed. The balance cards are stacked with a 12px gap on mobile and are three columns with a 24px gap from `md`.
- **Transactions:** one card. Table columns from `md`: name (flexible), category, date, amount (right-aligned). On mobile each row shows avatar (32px), name over category, amount over date. Long names are cut with an ellipsis.
- **Budgets:** `xl:` 428px summary card (`self-start`) beside a 608px column of budget cards. On tablet the summary card has the donut and the list side by side. On mobile they stack. Avatars in "Latest Spending" are hidden on mobile.
- **Pots:** one column, then two columns with a 24px gap from `xl`.
- **Recurring Bills:** `xl:` 337px left column (total, summary) beside the list. On tablet the total and summary sit side by side above the list. On mobile everything stacks, the total card puts its icon beside the text, and each bill shows its due date under the name.
- **Modals:** 560px wide with 32px padding from `md`. On mobile: viewport width minus 40px, 20px padding, 20px title.
- **Small phones (320px):** page buttons shrink to 36px with 4px gaps, and "Add New Budget" may wrap under the title.

## 8. Components
### App shell (`App.svelte`, `Sidebar`, `BottomNav`, `PageHeader`)
- **Structure:** skip link → `<div class="lg:flex">` → `<header>` with the nav → column with `<main id="main" tabindex="-1">` and the footer. The current page is chosen with an `{#if}` chain on `route.page`.
- **Nav:** one `<nav aria-label="Main">` list built from `PAGES`. `Sidebar` is shown from `lg`, `BottomNav` below; the hidden one uses `display: none`, so screen readers meet only one. Links are `<a href={toHash(...)}>` with `aria-current="page"`.
- **Sidebar:** logo (`logo-large.svg`, or `logo-small.svg` minimized), nav items from 124px down, and a "Minimize Menu" button at the bottom. Minimized: 88px wide, icons only, labels kept for screen readers with `sr-only`, the arrow icon rotated 180°. The button has `aria-expanded`, and its accessible name is "Minimize menu" or "Expand menu". The choice is saved in `localStorage` under `personal-finance-app:sidebar`.
- **States:** default `grey-300`; hover white; active `beige-100` background, `grey-900` text, green icon and a 4px green edge (left in the sidebar, bottom in the bottom nav).
- **PageHeader:** `<h1 tabindex="-1">` plus an optional action snippet ("+ Add New Budget").
- **On page change:** set `document.title`, scroll to the top and focus the `<h1>`. Skip this on first load and when only the query changes.
- **Skip link:** call `preventDefault()` and focus `<main>`, because `#main` would be read as a route.

### Icon (`Icon.svelte`)
- Renders a `<span aria-hidden="true">` with `mask-image: url("…")` and `background-color: currentColor`. The starter's icons have fixed fills, and this lets the nav and hover states recolor them. Colored status icons (`bill-paid`, `bill-due`, `selected`) and logos stay as `<img alt="">`.

### Select (`Select.svelte`)
- **Purpose:** every dropdown: sort, category filter, budget category, theme.
- **Props:** `label`, `options: { value, label, color?, disabled?, note? }[]`, `value`, `onchange`, `icon?` (mobile icon-only trigger), `labelHidden?`, `invalid?`, `describedby?`.
- **Structure:** `<button type="button" role="combobox" aria-haspopup="listbox" aria-expanded aria-controls aria-activedescendant aria-labelledby>` and `<ul role="listbox">` with `<li role="option" aria-selected aria-disabled>`. Focus stays on the button, and `aria-activedescendant` marks the active option.
- **Look:** white, 45px high, caret that flips when open. The list has 45px rows with `grey-100` dividers, a 300px maximum height and scrolls. The selected filter option is bold. A theme option shows a 16px color dot and `icon-selected.svg` when chosen. Used themes and categories are dimmed, disabled and labelled "Already used". On mobile the list is headed "Sort by" or "Category".
- **Keyboard:** Enter, Space or arrow keys open it. Arrows, Home and End move and skip disabled options. Typing letters jumps to a match. Enter or Space selects, Escape closes the list only (call `preventDefault()` so a surrounding dialog stays open), and Tab selects and moves on.
- **States:** border `beige-500`, then `grey-900` on hover, focus and while open; red when invalid.

### SearchField (`SearchField.svelte`)
- `<input type="search">` with a visually hidden label, the search icon on the right and the placeholder "Search transaction" or "Search bills". Border `grey-900` on hover and focus.

### Transactions page
- **TransactionTable:** a real `<table>` with a visually hidden caption and the headings "Recipient / Sender", "Category", "Transaction Date", "Amount". Below `md` the head is `sr-only`, the rows use grid, and explicit `role="table"`, `row` and `cell` attributes keep the semantics that `display: grid` removes in some browsers.
- **Amounts:** `+$75.50` in green and bold; `-$55.50` in `grey-900` and bold.
- **Pagination:** `<nav aria-label="Pagination">` with real links. "Prev" and "Next" become icon-only on mobile, and at either end they are a disabled `<span aria-disabled="true">`. The current page has a `grey-900` background and `aria-current="page"`. Hover: `beige-500` background and white content.
- **Result count:** a polite live region says "49 transactions, page 1 of 5" when the query changes.
- **Empty state:** "No transactions match your search." with a "Clear filters" link.

### Recurring Bills page
- **Total card:** `grey-900`, `icon-recurring-bills.svg`, "Total Bills", **$384.98**.
- **Summary card:** "Paid Bills **4 ($190.00)**", "Total Upcoming **4 ($194.98)**", "Due Soon **2 ($59.98)**" in red.
- **List:** columns "Bill Title", "Due Date", "Amount". The due date reads "Monthly - 2nd". Paid: green text and `icon-bill-paid.svg`. Due soon: `icon-bill-due.svg` and a red amount. Upcoming: grey text, no icon. Each status is also given as visually hidden text ("Paid", "Due soon", "Upcoming").
- **Empty state:** "No bills match your search."

### Modal (`Modal.svelte`)
- **Props:** `title`, `description?`, `onclose`, `children`.
- **Structure:** `<dialog aria-labelledby aria-describedby>` opened with `showModal()` when it mounts. The dialog fills the viewport, is transparent and scrolls; the white panel sits inside it. A dropdown can then extend past the panel without being cut off, and tall forms still scroll on short screens. The backdrop is `hsl(0 0% 0% / 0.5)`.
- **Closing:** the close button (`icon-close-modal.svg`, `aria-label="Close"`), Escape, or a press that starts **and** ends on the backdrop, so dragging a text selection outside doesn't close it. The page scroll is locked while open.
- **Focus:** native focus containment and return. After a deletion the opener no longer exists, so focus the page `<h1>`.

### ActionMenu (`ActionMenu.svelte`)
- The "…" button on budget and pot cards: `aria-label="Options for Entertainment"`, `aria-haspopup="menu"`, `aria-expanded`. It opens a `role="menu"` with "Edit Budget" and "Delete Budget" (red), or the pot versions. Arrow keys move, Escape closes and returns focus, and an outside click closes.

### TextField (`TextField.svelte`)
- **Props:** `label`, `value` (bindable), `prefix?` ("$"), `placeholder`, `maxlength?`, `error?`, `hint?`.
- Bold 12px label, field, then the hint ("16 characters left", right-aligned) or the error in red. The error sets `aria-invalid="true"` and `aria-describedby`, and the border turns red. Money fields use `type="text" inputmode="decimal"`.

### Budgets page
- **Header action:** "+ Add New Budget" (hover: `grey-500` background). Disabled when all 10 categories have a budget.
- **Donut:** SVG, 240px, hole 162px, with a 25% white ring (188px) over the inner edge. Each segment's angle is the budget's share of the total **maximum**. The center reads "**$338**" and "of $975 limit". The SVG is `aria-hidden`, because the list beside it gives the same data as text.
- **SpendingSummary:** "Spending Summary", then for each budget a 4px color bar, its name, "**$15.00** of $50.00".
- **BudgetCard:** color dot and name (`<h2>`), menu, "Maximum of $50.00", a 32px bar (full when overspent), "Spent" and "Remaining" ($0.00 when overspent), and the "Latest Spending" panel with three transactions and a "See All" link to `#/transactions?category=…`.
- **BudgetForm:** title "Add New Budget" / "Edit Budget", the starter's descriptions, fields "Budget Category", "Maximum Spend" (placeholder "e.g. 2000") and "Theme", and the button "Add Budget" / "Save Changes". A new budget preselects the first unused category and theme.
- **ConfirmModal** (shared with pots and the demo data reset; called ConfirmDelete until T5): "Delete ‘Entertainment’?", the starter's warning text, "Yes, Confirm Deletion" (red, 80% opacity on hover) and "No, Go Back" (grey text, `grey-900` on hover).
- **Empty state:** "No budgets yet. Add one to start tracking your spending."

### Pots page
- **Header action:** "+ Add New Pot". Disabled when all 15 themes are used.
- **PotCard:** color dot and name, menu, "Total Saved" with a large amount, an 8px progress bar, "7.95%" and "Target of $2,000", then "+ Add Money" and "Withdraw" (`beige-100`; hover: white with a `beige-500` border). "Withdraw" is disabled when the pot is empty.
- **PotForm:** "Add New Pot" / "Edit Pot", the starter's descriptions, "Pot Name" (placeholder "e.g. Rainy Days", 30 characters, live "n characters left"), "Target" and "Theme".
- **PotMoneyForm:** "Add to ‘Savings’" / "Withdraw from ‘Savings’", with the descriptions from the starter's `pots.html` (the PDF has placeholder text). It previews the result while typing: "New Amount", the bar, the new percentage and the target. The bar shows the part that stays in `grey-900`, then the change in green (add) or red (withdraw). Button: "Confirm Addition" / "Confirm Withdrawal".
- **Empty state:** "No pots yet. Create one to start saving."

### Overview page
- **Balance cards:** "Current Balance" (dark), "Income", "Expenses".
- **Pots:** "Total Saved" panel with `icon-pot.svg`, and the first four pots. They fill by column on tablet and desktop, as in the design.
- **Transactions:** the five latest, with "View All".
- **Budgets:** the donut and the first four budgets with their maximums.
- **Recurring Bills:** "Paid Bills", "Total Upcoming" and "Due Soon", with a 4px green, yellow and cyan left edge.
- **SectionLink:** "See Details" / "View All" with a caret; hover `grey-900`. Each has a unique accessible name, such as "See details: Pots".

### Attribution footer
- **Verse (picked at random):** Romans 8:1, "There is therefore now no condemnation for those who are in Christ Jesus."
- **Structure:** `<footer class="attribution">` after `<main>`: "Challenge by Frontend Mentor. Coded by joseriosdev | Romans 8:1".
  ```html
  <footer class="attribution">
    Challenge by <a href="https://www.frontendmentor.io?ref=challenge" target="_blank" rel="noopener">Frontend Mentor</a>.
    Coded by <a href="https://joseriosdev.github.io/" target="_blank" rel="noopener">joseriosdev</a> |
    <a class="verse" href="https://www.biblegateway.com/passage/?search=Romans%208%3A1&amp;version=ESV" target="_blank" rel="noopener">Romans 8:1<span class="verse-tip">“There is therefore now no condemnation for those who are in Christ Jesus.”</span></a>
  </footer>
  ```
- **Styles:** 12px, centered, `grey-500` on `beige-100`, links underlined on hover. The `.verse` / `.verse-tip` tooltip CSS from the `/create-spec` skill goes unchanged into `src/app.css`.
- **Reset:** a "Reset demo data" text button sits on its own line above the attribution, outside `<footer class="attribution">` so the tooltip is still positioned against the attribution line. It opens a confirmation modal first.

## 9. Behavior & logic
### Types (`types.ts`)
```ts
type Cents = number;                                   // always an integer
type Transaction = { id: string; avatar: string; name: string; category: Category; date: string; amount: Cents; recurring: boolean };
type Budget = { category: Category; maximum: Cents; theme: ThemeId };          // category is its unique key
type Pot = { id: string; name: string; target: Cents; total: Cents; theme: ThemeId };
type FinanceState = { balance: Cents; budgets: Budget[]; pots: Pot[] };
type Action =
  | { type: 'budget/add'; budget: Budget }
  | { type: 'budget/edit'; category: Category; budget: Budget }
  | { type: 'budget/delete'; category: Category }
  | { type: 'pot/add'; pot: Pot }
  | { type: 'pot/edit'; id: string; name: string; target: Cents; theme: ThemeId }
  | { type: 'pot/delete'; id: string }
  | { type: 'pot/deposit' | 'pot/withdraw'; id: string; amount: Cents }
  | { type: 'reset' };
type ListQuery = { search: string; sort: SortId; category: Category | null; page: number };
type Route = { page: 'overview' | 'budgets' | 'pots' } | { page: 'transactions' | 'recurring-bills'; query: ListQuery };
```

### Money and dates
- `toCents(dollars)` is `Math.round(dollars * 100)` and is used only in `seed.ts`. Decimal dollars drift when added (`0.1 + 0.2`), integers don't.
- `parseAmount(text): Cents | null` trims, accepts digits with optional thousands commas and up to two decimals (`"1,234.5"` → 123450), and returns `null` for everything else, including zero and negatives.
- `formatMoney(cents, 'full' | 'short')`: `$4,836.00`; `short` drops `.00` from whole amounts (`$159`). Use `short` for the donut, targets and the Overview pots.
- `formatSigned(cents)`: `+$75.50` / `-$55.50`.
- **Dates use the UTC day** (`date.slice(0, 10)`) and are formatted with `timeZone: 'UTC'`. Local time would move some transactions to another day.
- `TODAY` is the newest transaction day, `2024-08-19`, and the current month is `2024-08`. Both come from the data, not the clock.

### Transactions
- `queryTransactions(list, query)`: filter by category, then by a case-insensitive name match, then sort.
  - **Latest / Oldest** compare by **day**, and a stable sort keeps the data order within a day. The brief and the design put Emma Richardson (14:23) before Savory Bites Bistro (20:23) on 19 August, so sorting by full time would be wrong.
  - **A to Z / Z to A** use `localeCompare`.
  - **Highest / Lowest** compare signed amounts, so income comes first in Highest.
- `paginate(list, page, 10)` returns `{ items, page, pageCount }` and clamps the page, so `page=99` shows the last page.
- `pageWindow(page, pageCount)` returns the short mobile list, at most four slots: near the start `1 2 … 5`, near the end `1 … 4 5`, in the middle `… 3 …`. With four pages or fewer it returns all of them. From `md` every page is shown.

### Recurring bills
- `buildBills(transactions, today)` takes recurring transactions, keeps the **latest** per vendor and adds `day` (from that transaction) and `status`:
  - `paid`: it has a transaction in the current month.
  - `due-soon`: not paid, and due 1 to 5 days after today.
  - `upcoming`: any other unpaid bill.
- `summariseBills(bills)`: "Total Upcoming" covers every unpaid bill, including those due soon.
- Expected: paid Spark Electric 2nd, Serenity Spa 3rd, Elevate Education 4th, Pixel Playground 11th; due soon Nimbus 21st, ByteWise 23rd; upcoming EcoFuel 29th, Aqua Flow 30th.
- Sorting: "Latest" is earliest in the month first, "Oldest" the reverse, and Highest / Lowest compare the bill's size without its sign.

### Budgets
- `spentByCategory(transactions, category, month)` adds up **outgoing** amounts in the current month and returns a positive number. Income in the category (Liam Hughes, +$65.75 in Groceries) doesn't reduce what was spent. Add up `Math.abs(amount)` instead of negating the sum: `-0` is not `0` for `toBe`, and it can print as "-$0.00".
- `latestFor(transactions, category)`: the three latest, from any month.
- Expected: Entertainment $15.00, Bills $150.00, Dining Out $133.00, Personal Care $40.00. Total $338 of $975.
- `donutSegments(budgets)` returns the start and length of each arc. One budget draws a full ring; no budgets draw a `beige-100` ring with "$0".

### Money rules (`financeReducer`)
- **Deposit:** pot total up, balance down by the same amount. **Withdraw:** the reverse.
- **Delete a pot:** its total returns to the balance. **Add a pot:** it starts at $0.
- **Invariant:** apart from `reset`, no action changes `balance + sum of pot totals`.
- An impossible action (unknown id, more than is available) returns the same state object. Forms validate first, so this only guards against bugs.
- Income and expenses are the fixed values from `data.json`.

### Validation (`validate.ts`)
Each function returns `{ ok: true, value } | { ok: false, errors }`. Errors appear on submit, and focus moves to the first invalid field. After that, a field's error updates as the user types.

| Field | Rule | Message |
| --- | --- | --- |
| Pot name | required after trimming | "Enter a name for this pot." |
| Pot name | not used by another pot (ignoring case) | "You already have a pot with this name." |
| Maximum, target, amount | a valid positive amount | "Enter an amount greater than 0, for example 50 or 49.99." |
| Maximum, target | at most $999,999,999.99 | "Enter an amount of $999,999,999.99 or less." |
| Pot target | at least the total already saved (edit) | "The target can't be lower than the $159.00 already saved." |
| Deposit | no more than the balance | "You only have $4,836.00 available." |
| Deposit | no more than is left to the target | "Only $1,841.00 is left to reach this target." |
| Withdrawal | no more than the pot holds | "This pot only holds $159.00." |
| Category, theme | required and unused | prevented by the `Select`, checked again on submit |

### Persistence (`finance.svelte.ts`)
- Key `personal-finance-app:v1`, value `{ balance, budgets, pots }`. Transactions are never stored.
- `parseStored(text): FinanceState | null` checks the shape: integer amounts, known categories and theme ids, no duplicates. Broken or old data gives `null`, and the app starts from the seed.
- `dispatch(action)` runs the reducer, updates `$state.raw` and saves. Reads and writes are wrapped in `try/catch`, so the app still works for the session when storage is blocked or full.

### Routes (`routes.ts`, `router.svelte.ts`)
- `#/`, `#/transactions?search=…&sort=…&category=dining-out&page=2`, `#/budgets`, `#/pots`, `#/recurring-bills?search=…&sort=…`.
- `parseRoute(hash)` accepts any string. An unknown page goes home, and unknown parameters or values fall back to their defaults. `toHash(route)` leaves defaults out, so an unfiltered list is just `#/transactions`.
- Page links and pagination **push** a history entry. Search, sort and category **replace** it and return to page 1, so Back doesn't step through every typed letter.
- `PAGES` lists only pages that exist, and each ticket adds its own. Until T5 the home route is Transactions.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `favicon-32x32.png` | `public/` | `index.html` | relative path |
| `avatars/*.jpg` (30) | `public/assets/images/avatars/` | `Avatar` | 160×160, shown at 40 or 32px, round, `alt=""` |
| `data.json` | `src/data/` | `seed.ts` | unchanged copy, un-ignored |
| `PublicSans-VariableFont_wght.ttf`, `OFL.txt` | `src/assets/fonts/` | `app.css` | keep the license file next to the font |
| `logo-large.svg`, `logo-small.svg` | `src/assets/icons/` | `Sidebar` | `<img alt="">` in a link named "Personal finance home" |
| `icon-nav-*.svg` (5), `icon-minimize-menu.svg` | `src/assets/icons/` | `Sidebar`, `BottomNav` | through `Icon`, recolored |
| `icon-caret-down/left/right.svg`, `icon-search.svg`, `icon-sort-mobile.svg`, `icon-filter-mobile.svg`, `icon-ellipsis.svg`, `icon-close-modal.svg` | `src/assets/icons/` | controls | through `Icon` |
| `icon-bill-paid.svg`, `icon-bill-due.svg`, `icon-selected.svg`, `icon-pot.svg`, `icon-recurring-bills.svg` | `src/assets/icons/` | bills, `Select`, cards | `<img alt="">`, original colors |
| `illustration-authentication.svg`, `icon-show/hide-password.svg`, italic and static fonts | not copied | n/a | login screens are out of scope |
| Design PDF, `preview.jpg`, starter HTML and Markdown files | not copied | n/a | reference only; design files must never be committed |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Files: `src/lib/*.test.ts`, `tests/e2e/*.spec.ts`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `parseAmount` | `'1,234.5'`, `' 20 '`; then `''`, `'0'`, `'-5'`, `'12.345'`, `'abc'` | `123450`, `2000`; then `null` for each |
| 2 | `queryTransactions` + `paginate` | real data: Latest, page 1; Highest; category Dining Out; `page: 99` | Emma Richardson then Savory Bites Bistro first; Buzz Marketing Group first; 8 results; clamped to page 5 with 9 items |
| 3 | `parseRoute` / `toHash` | `'#/transactions?category=dining-out&page=2'`; `'#/transactions?sort=nope&page=-1'`; `'#/nope'` | parses and round-trips; falls back to `#/transactions`; goes to the home page |
| 4 | `buildBills` + `summariseBills` | real data | 8 vendors; paid 4 / 19000, upcoming 4 / 19498, due soon 2 / 5998; Elevate Education is due on the 4th |
| 5 | `spentByCategory` | real data: Dining Out, Groceries, Shopping | 13300; 7850 (income ignored); 0 (no August spending) |
| 6 | `financeReducer` | deposit 40000 into Savings, then delete it; a deposit above the balance | balance 443600 and total 55900, then balance 499500 (483600 + the seeded 15900); the same state object is returned |
| 7 | `parseStored` | a valid saved state; broken JSON; a budget with a decimal amount | the state; `null`; `null` |

### Browser tests (1-3)
| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Search, sort, filter and page through transactions | open Transactions; click "Next"; choose "Dining Out" with the **keyboard only**; search "ella"; reload | page 2 is current; the filter returns to page 1 and the URL has `category=dining-out`; two Ella Phillips rows, still there after the reload |
| 2 | Create, edit and delete a budget | submit the Add form empty; add Groceries at 200; reload; "See All"; go back; delete it | the amount error is shown and focused; the card shows $78.50 spent and survives the reload; Transactions is filtered to Groceries; the card is gone after deleting |
| 3 | Move money between a pot and the balance (375px viewport) | try to withdraw 500 from Savings; add 400; open Overview (from T5) | "This pot only holds $159.00."; Savings shows $559.00 and 27.95%; the balance is $4,436.00; the page has no horizontal scroll |

Test 3 is written in T4 and checks the balance from T5 on, when Overview exists.

## 12. Accessibility
- **Landmarks and headings:** skip link, one `<nav aria-label="Main">`, `<main>`, `<footer>`. One `<h1>` per page, `<h2>` per card, `<h3>` for "Latest Spending".
- **Keyboard:** every action works without a mouse, using the `Select`, `ActionMenu` and `Modal` keys in section 8. Nothing depends on hover.
- **Focus:** `:focus-visible` shows a 2px green outline with a 2px offset, and a white one on the dark sidebar and bottom nav. Focus moves to the `<h1>` on page change and to the first invalid field on a failed submit.
- **Color is never the only sign:** amounts have + and −, bills have a status text, budgets and pots have names next to their dots.
- **Contrast:** measured on the design's colors. `grey-500` is 5.6:1 on white and 5.1:1 on beige, green 5.0:1, red 4.7:1, `grey-300` on `grey-900` 7.8:1: all pass AA. The design's placeholder color (`beige-500`, 3.1:1) fails, so placeholders use `grey-500`.
- **Progress bars:** `role="progressbar"` with a label and `aria-valuetext` such as "$15.00 of $50.00".
- **Announcements:** polite live regions report the result count and saved changes ("Budget added").
- **Motion and zoom:** transitions are `motion-safe:` only. The layout works at 320px and at 200% zoom.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `guru` in `docs/assets/rawProjectsData.json` (it is empty today, so this is the first Guru card):
```json
{
  "url": "./guru/personal-finance-app/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/dwt5ev1gzfkpc9opax77.jpg",
  "name": "Personal Finance App",
  "title": "SVELTE - TS - TAILWIND",
  "subtitle": ""
}
```
In the root `README.md`, replace "Coming soon 🧰" under Guru with a table that has the same header as the other levels and this row:
```markdown
| Personal Finance App | Svelte · TypeScript · Tailwind | [Code](docs/guru/personal-finance-app/) · [Live](https://josechallenges.netlify.app/guru/personal-finance-app/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches the design at 375px, 768px and 1440px, with the values from `data.json`
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px), with the sidebar open and minimized
- [ ] All interactive states implemented (nav, buttons, fields, pagination, dropdowns, menus, errors, empty states)
- [ ] All user stories in section 3 work, including reload, deep links and Back/Forward
- [ ] The figures in section 9 are shown: $338 of $975 spent; bills $190.00, $194.98 and $59.98
- [ ] Deposits, withdrawals and deleted pots keep `balance + pots` constant
- [ ] Attribution footer shows Romans 8:1, its three links work, and hovering or focusing the verse shows its text
- [ ] Accessible: every action works with the keyboard, focus is visible, HTML is valid and semantic
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors, and `npm run check` reports no warnings
- [ ] Works with `npx serve docs` from `/guru/personal-finance-app/dist/`, with no broken asset paths
- [ ] Only source and deploy files are committed: no `node_modules/`, test reports or design files; needed JSON files are un-ignored; `dist/` is committed
- [ ] Showcase JSON (first card in Guru) and README updated

## 15. Assumptions
1. **Data wins over the design.** This `data.json` has the Gift pot at $110 of $150, while the design shows $40 of $60. With the file unchanged, "Total Saved" is **$920**, not the design's $850. To match the design instead, change that pot in `data.json`.
2. **Mock figures in the design are ignored** where they disagree with the data: the $407 donut, "2 ($320.00)" paid bills, dates with times, and "Free" instead of "Remaining". Copy comes from the desktop screens and the starter HTML.
3. **Pink** has the same color as Purple in the design, so two themes would look identical. The spec uses `#AF81BA` for Pink.
4. **Minimized sidebar:** the PDF doesn't show it. The 88px icon-only version is based on the starter's small logo.
5. **Error and empty states** aren't designed. They use the red token, and the wording in sections 8 and 9.
6. **Percentages** always show two decimals (7.95%, 73.33%), because the design mixes one and two.
7. **Themes** are unique among budgets and, separately, among pots, as in the seed data.
8. **Deposits stop at the target**, so a pot never goes over 100%.
9. **Search** matches names only, as the brief asks.
10. **Amount limit:** budgets and pot targets stop at $999,999,999.99. Far larger amounts break the layout, and past about $90 trillion cents are no longer exact.
11. **Two open tabs** don't sync; the last one to save wins.

## 16. Implementation plan
Tickets: 5 · one per page, because each page works on its own and the whole app is far more than 8 steps. The order follows the brief's advice to build Overview last, since it reuses the logic of the other pages. The nav shows only finished pages, so `main` is deployable after every ticket. Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · App shell and Transactions
- **Done when:** transactions can be viewed, paged, searched, sorted and filtered, with the state in the URL, inside the responsive shell.
- **Depends on:** none
- **Branch:** `feature/personal-finance-app-t1-transactions`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `personal finance (T1): scaffold svelte ts with tailwind, test tools, assets and gitignore` | config files, `public/`, `src/assets/`, `src/data/data.json`, root `.gitignore` | `npm run build`, `lint` and `check` are clean; the three `git check-ignore` results match section 4 |
| T1.2 | `personal finance (T1): money, dates, seed and transaction queries with unit tests` | `types.ts`, `constants.ts`, `money.ts`, `dates.ts`, `seed.ts`, `transactions.ts` | `npm run test:run` passes unit tests 1 and 2 |
| T1.3 | `personal finance (T1): hash router with query parameters` | `routes.ts`, `router.svelte.ts` | unit test 3 passes; a bad hash is corrected in the address bar |
| T1.4 | `personal finance (T1): theme tokens, sidebar, bottom nav and footer` | `app.css`, `App.svelte`, `Icon`, `Sidebar`, `BottomNav`, `PageHeader`, `Footer` | the nav changes at 1024px; the minimized sidebar survives a reload; the verse tooltip shows on hover and focus |
| T1.5 | `personal finance (T1): transactions table with pagination` | `TransactionTable`, `Avatar`, `Card`, `Pagination`, `Transactions` | 5 pages, 9 rows on the last; matches the design at 375, 768 and 1440px |
| T1.6 | `personal finance (T1): accessible select, search, sort and category filter` | `Select`, `SearchField`, `listbox.ts` | every key in section 8 works; the URL follows each change; the empty state appears |
| T1.7 | `personal finance (T1): transactions browser test and first build` | `tests/e2e/transactions.spec.ts`, `dist/` | `npm run test:e2e` passes; the page loads from `/guru/personal-finance-app/dist/` with `npx serve docs` |

### T2 · Recurring Bills
- **Done when:** bills show their status for August 2024 and can be searched and sorted.
- **Depends on:** T1
- **Branch:** `feature/personal-finance-app-t2-recurring-bills`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T2.1 | `personal finance (T2): recurring bill status and summary with unit test` | `bills.ts` | unit test 4 passes |
| T2.2 | `personal finance (T2): recurring bills page with totals, summary and list` | `RecurringBills`, `routes.ts` (nav entry) | the figures match the 1440px design; the list reads well at 375px |
| T2.3 | `personal finance (T2): search and sort bills, new build` | `RecurringBills`, `dist/` | "Latest" starts with the 2nd; search, sort and the empty state work; `npm run test:e2e` still passes |

### T3 · Budgets
- **Done when:** budgets can be created, edited and deleted with validation, survive a reload, and link to their filtered transactions.
- **Depends on:** T1
- **Branch:** `feature/personal-finance-app-t3-budgets`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T3.1 | `personal finance (T3): budget calculations and reducer with unit test` | `budgets.ts`, `finance.ts` | unit test 5 passes |
| T3.2 | `personal finance (T3): save state in localstorage and check it on load` | `finance.svelte.ts`, `finance.ts` | unit test 7 passes; breaking the stored value by hand loads the seed |
| T3.3 | `personal finance (T3): budgets page with donut, summary and cards` | `Donut`, `SpendingSummary`, `BudgetCard`, `Budgets` | $338 of $975; Dining Out's bar is full; "See All" opens the filtered list |
| T3.4 | `personal finance (T3): modal, text field and action menu` | `Modal`, `TextField`, `ActionMenu` | Escape closes only the top layer; focus returns to the opener |
| T3.5 | `personal finance (T3): add, edit and delete budgets with validation` | `BudgetForm`, `ConfirmDelete`, `validate.ts` | errors appear and get focus; used categories and themes are disabled; changes survive a reload |
| T3.6 | `personal finance (T3): budgets browser test and new build` | `tests/e2e/budgets.spec.ts`, `dist/` | `npm run test:e2e` passes |

### T4 · Pots
- **Done when:** pots can be created, edited and deleted, and money moves in and out of the balance.
- **Depends on:** T3
- **Branch:** `feature/personal-finance-app-t4-pots`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T4.1 | `personal finance (T4): pot actions in the reducer and pot validation with unit test` | `finance.ts`, `validate.ts` | unit test 6 passes |
| T4.2 | `personal finance (T4): pots page with progress cards` | `PotCard`, `Pots` | matches the design at all three widths |
| T4.3 | `personal finance (T4): add, edit and delete pots` | `PotForm`, `Pots` | the character counter updates; a duplicate name is rejected; a deleted pot's money returns to the balance |
| T4.4 | `personal finance (T4): add and withdraw money with a live preview` | `PotMoneyForm` | adding 400 to Savings previews $559.00 and 27.95%; every limit shows its message |
| T4.5 | `personal finance (T4): pots browser test and new build` | `tests/e2e/pots.spec.ts`, `dist/` | `npm run test:e2e` passes |

### T5 · Overview, polish and showcase
- **Done when:** the Overview summarises every page, the demo data can be reset, and every criterion in section 14 is checked.
- **Depends on:** T2, T3, T4
- **Branch:** `feature/personal-finance-app-t5-overview`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T5.1 | `personal finance (T5): overview page as the home route` | `Overview`, `SectionLink`, `LegendItem`, `routes.ts` | matches the design at all three widths (with Total Saved $920); every link opens its page |
| T5.2 | `personal finance (T5): reset demo data` | `Footer`, `finance.ts` | after a confirmation, budgets, pots and balance return to the seed |
| T5.3 | `personal finance (T5): upper limit for budgets and pot targets` | `validate.ts`, `finance.ts`, `constants.ts` | an amount above $999,999,999.99 shows its own message; stored data above it is refused |
| T5.4 | `personal finance (T5): responsive and accessibility polish` | components as needed | no horizontal scroll at 320, 375, 768, 1024, 1280 and 1440px, sidebar open and minimized; a full keyboard-only run works |
| T5.5 | `personal finance (T5): check the balance in the pots browser test` | `tests/e2e/pots.spec.ts` | all 7 unit tests and 3 browser tests pass |
| T5.6 | `personal finance (T5): build, showcase card and readme row` | `dist/`, `rawProjectsData.json`, `README.md`, `.claude/CLAUDE.md` (Guru now has a project) | with `npx serve docs`, the Guru tab shows the card, and it opens the app with working deep links |
