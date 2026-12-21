# guru_expense_splitter

> Frontend Mentor **Product Challenge** · Level: **Guru** · Tech: **Svelte 5 + TypeScript + Tailwind CSS v4 + Supabase** · Category: **Build step**

## 1. Overview
**Expense Splitter** ("Split expenses. Settle up. Stay friends.") is a shared-cost tracker for roommates, trips and friend groups. A user creates groups, adds members by name, and logs expenses in any supported currency, split equally, by exact amounts, by percentage or by shares. The app shows who owes whom, suggests the fewest payments that square everyone up, and records payments with one tap. Each group also has charts, reports with CSV export, and an activity log.

This is the challenge's **full-stack path**: real accounts and a Postgres database, both on Supabase. The app itself is a static single-page app, so it still deploys as `dist/` like the other projects. **Guest mode** opens the whole product with 5 sample groups and 43 expenses, without an account and without touching Supabase.

There is no Figma file and no `style-guide.md`. The brand kit is the design source, and the preview image (group page, dark theme, 1280px) is the visual reference, not a pixel target.

## 2. Learning goals
### Development workflow
1. **Set up the environment:** section 5, rows 1-9. Scaffold, install, configure and copy the starter files, so every later step has types, lint and tests from the start.
2. **Develop the product without a backend:** rows 10-12. Guest mode needs no server, so the money logic and the whole interface are built and tested first (T1-T3).
3. **Add the backend:** rows 13-19. Create the Supabase project, describe the database in migration files, push them, and generate TypeScript types from the result (T4).
4. **Test:** rows 12 and 20. Unit tests protect the money math; browser tests walk the main user stories on the production build.
5. **Build:** rows 21-22. Type check plus production build into `dist/`, which is what gets committed.
6. **Verify:** rows 23-25. Open the app from its real sub-path, check what git will commit, and audit it.

### Data flow
`Supabase or sample-groups.json → Repo (one interface, two implementations) → stores ($state classes) → pure functions (balances, settlements, filters, charts) through $derived → components`

- A user action calls a store method. The store updates its state at once (optimistic), then calls the repo.
- If the repo fails, the store restores the previous state, shows the error, and the form keeps what was typed.
- Money is stored as **integers in minor units** (cents, or whole yen). Each expense keeps its original amount, the exchange rate of that moment, and the converted amount in the group's currency.
- Balances are never stored. They are always derived from expenses and payments.

### Patterns used
- **Repository / adapter:** `Repo` has a guest and a Supabase implementation; components never know which one is active.
- **Functional core, imperative shell:** all money logic is pure functions in `src/lib/domain/`; stores and repos do the I/O.
- **Result types:** parsing, validation and repo calls return `{ ok, value } | { ok, error }` instead of throwing.
- **Optimistic update with rollback:** adding an expense and recording a payment.
- **Discriminated unions:** routes, session state (`loading | signedOut | guest | signedIn`), split input, activity events.
- **Row-level security:** the database itself decides which rows an account can read or write.
- **Transactional functions:** an expense and its splits are saved together or not at all.
- **Event log:** the activity feed is written by database triggers, not by the client.
- **View model:** `toTimelineRow()`, `toChartSeries()` turn domain data into what a component draws.

### Things to practise
- Relational modelling, row-level security and SQL views on a real Postgres database.
- Integer money math, deterministic rounding and currency conversion.
- An exact algorithm (subset dynamic programming) with a greedy fallback.
- Accessible, hand-made SVG charts.

## 3. User stories
### From the brief (core)
- [ ] Create, edit and delete groups (name, description, default currency); delete only when all debts are settled
- [ ] Add members by name (email optional), edit them, and remove them only at a zero balance
- [ ] See each group's member avatars, expense count and total spent
- [ ] Add, edit and delete expenses: description, amount, currency, date, category, payer, notes
- [ ] Split equally (default), excluding members when needed, with correct rounding
- [ ] Split by exact amounts, percentages or shares, with clear errors when they don't add up
- [ ] See balances as text ("You owe Alex $45.00"), total spent, what you paid and your share
- [ ] See "All settled up!" when nobody owes anything
- [ ] Record full and partial payments from suggestions, undo them, and see them in the timeline
- [ ] Be stopped from paying a debt that doesn't exist
- [ ] Use at least 10 currencies with real exchange rates, see original and converted amounts, and override a rate
- [ ] Create custom categories that work in filters and breakdowns
- [ ] Combine filters by category, date range and member
- [ ] Sign up, sign in, sign out and reset the password; stay signed in across browser sessions
- [ ] Open a professional landing page with "Sign up" and "Try as guest"
- [ ] Explore everything as a guest in one click, with gentle prompts to sign up
- [ ] Use light and dark themes, following the system by default, with a saved manual choice

### Added scope (chosen)
- [ ] **Debt simplification:** compare direct debts with the simplified payments
- [ ] **Data visualization:** four interactive charts, exportable as images
- [ ] **Smart suggestions:** description and category suggestions, quick re-add, duplicate warning, monthly insight
- [ ] **Export & reports:** CSV and a spending summary for a date range
- [ ] **Activity feed:** everything that happened in a group

### Implied
- [ ] Keep the guest's data when signing up
- [ ] View the optimal layout for the device's screen size
- [ ] See hover, focus and active states for all interactive elements
- [ ] Do everything with the keyboard and a screen reader

**Out of scope:** recurring expenses (the sample's `recurring` flag shows only as a small badge), receipt scanning, several payers on one expense (log one expense per payer), shared groups between accounts, deleting an account from inside the app.

## 4. Tech stack & project setup
- **Tech:**
  - **Svelte 5** with runes, plain Vite template (not SvelteKit), TypeScript as set by the template.
  - **Tailwind CSS v4** through `@tailwindcss/vite`, CSS-first configuration.
  - **Supabase:** Postgres, Auth and the auto-generated Data API, through `@supabase/supabase-js`.
  - **Lucide** icons (`@lucide/svelte`), self-hosted fonts (Fontsource).
  - No router, chart, form or state library.
- **Decisions** (asked before writing):
  - **Path:** full-stack with Supabase, plus guest mode.
  - **Differentiators:** debt simplification, data visualization, smart suggestions.
  - **Stretch:** export & reports, activity feed.
  - **Expense entry:** one adaptive form. A dialog on desktop, a full-height sheet on mobile.
  - **Group page:** tabs. *Expenses* follows the preview; *Insights* holds charts and reports; *Activity* holds the log.
  - **Settle up:** one tap records the full suggested amount and offers **Undo**. **Other amount** opens a small form for partial payments.
  - **Ownership:** each group belongs to one account. Members are names managed by the owner, so there are no invites or concurrent editors.
  - **Emails:** a free SMTP service (such as Brevo) delivers password resets. Email confirmation on sign-up is **off**: visitors get in at once, and a mistyped address is not detected.
- **Defaults chosen here:**
  - **Exchange rates:** `https://open.er-api.com/v6/latest/USD` (ExchangeRate-API open access). No key, allows browser requests, updated daily, includes all required currencies. Its terms require a visible attribution link and forbid redistributing the data, so **no rates are bundled** in the repo.
  - **Routing:** a small hash router of our own, as in Space Tourism. It works on the static sub-path without rewrite rules.
  - **Charts:** hand-made SVG.
- **Source location:** `docs/guru/expense-splitter/`
- **Deploy location:** `docs/guru/expense-splitter/dist/` (committed), live at `/guru/expense-splitter/dist/`. Opening `/guru/expense-splitter/` itself shows the dev `index.html` (a blank page), which is expected. `docs/guru/` is new.

### File structure
```
docs/guru/expense-splitter/
├── index.html                    # lang="en", title, favicon.svg, no-flash theme script, #app
├── package.json                  # dev, build, preview, check, lint, test, test:run, test:e2e
├── vite.config.ts                # base './', plugins, Vitest include, port 4286, env check
├── svelte.config.js, tsconfig*.json, .oxlintrc.json, playwright.config.ts
├── .env.example                  # the two VITE_ variables, empty (committed)
├── .env.local                    # real values (git-ignored)
├── README.md                     # from the challenge's README-template.md
├── public/favicon.svg            # "÷" mark on the accent color
├── supabase/
│   ├── config.jsonc              # created by the CLI
│   ├── migrations/               # tables, security, views, functions, triggers
│   └── templates/recovery.html   # password-reset email, pasted into the dashboard
├── tests/e2e/
│   ├── mocks.ts                  # exchange rates and Supabase answers
│   └── expense-splitter.spec.ts
├── src/
│   ├── main.ts, App.svelte       # mounts the app; picks the page from route + session
│   ├── app.css                   # Tailwind, @theme, base styles, .verse tooltip
│   ├── styles/tokens.css         # brand tokens, adjusted (section 6)
│   ├── data/sample-groups.json   # guest data, loaded on demand
│   ├── lib/
│   │   ├── domain/               # PURE: no DOM, no fetch, no Svelte
│   │   │   ├── types.ts          # Group, Member, Expense, Split, Settlement, Category...
│   │   │   ├── money.ts          # currencies, parseAmount, formatMoney, spokenMoney
│   │   │   ├── allocate.ts       # shares an integer total by weights
│   │   │   ├── splits.ts         # computeSplits for the four split types
│   │   │   ├── rates.ts          # crossRate, toBase, parseRates
│   │   │   ├── balances.ts       # member balances, direct debts, maxPayment
│   │   │   ├── simplify.ts       # fewest payments
│   │   │   ├── filters.ts        # filterTimeline
│   │   │   ├── insights.ts       # chart series, report totals, monthly insight
│   │   │   ├── suggest.ts        # suggestions, usual split, duplicates
│   │   │   ├── csv.ts            # toCsv with escaping
│   │   │   ├── activity.ts       # describeActivity
│   │   │   └── *.test.ts         # the 7 unit tests
│   │   ├── data/
│   │   │   ├── repo.ts           # the Repo interface and RepoError
│   │   │   ├── guest-repo.ts     # memory + sessionStorage
│   │   │   ├── sample.ts         # sample JSON → domain types
│   │   │   ├── supabase-client.ts, supabase-repo.ts   # imported on demand
│   │   │   └── database.types.ts # generated, do not edit
│   │   ├── stores/               # $state classes in .svelte.ts modules
│   │   │   ├── session, groups, group, rates, prefs, toasts
│   │   ├── routes.ts, router.svelte.ts   # parseRoute/toHash (pure) and the live route
│   │   └── theme.ts
│   ├── components/
│   │   ├── ui/                   # Button, Field, Dialog, Tabs, Select, Avatar, Money, Toast, Skeleton, EmptyState
│   │   ├── shell/                # AppShell, Sidebar, GroupNav, ThemeSwitch, GuestBanner, Footer
│   │   ├── expenses/             # Timeline, ExpenseRow, SettlementRow, ExpenseForm, SplitEditor, MemberPicker, Filters
│   │   ├── balances/             # BalanceCard, Suggestions, MemberBalances, PaymentForm, DebtCompare
│   │   ├── groups/               # GroupCard, GroupForm, MemberList, CategoryManager
│   │   └── insights/             # ChartCard, SpendingChart, CategoryDonut, MemberBars, BalanceLines, Report
│   └── pages/                    # Landing, auth pages, Groups, Group (tabs), GroupSettings, Account, NotFound
└── dist/                         # build output, committed
```

### Config
- **`vite.config.ts`**
  - `base: './'` so assets load under `/guru/expense-splitter/dist/`; default `outDir: 'dist'`.
  - Plugins: `tailwindcss()`, `svelte()`.
  - `test: { include: ['src/**/*.test.ts'], environment: 'node' }`.
  - `preview: { port: 4286, strictPort: true }`: 4273-4285 belong to other projects.
  - From T4 on, a production build **stops with a clear message** when either `VITE_` variable is missing, so a build without accounts can't be committed by mistake.
- **Tailwind:** `@import "tailwindcss" source(none)` plus `@source "./"` and `@source "../index.html"`, so the committed `dist/` is never scanned for class names.
- **`package.json` scripts:** `"build": "npm run check && vite build"`, `"check": "svelte-check --tsconfig ./tsconfig.app.json && tsc -p tsconfig.node.json"`, `"lint": "oxlint"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`.
- **`tsconfig.app.json`:** strict, plus `resolveJsonModule`.
- **`.oxlintrc.json`:** plugins `typescript`, `import`, `unicorn`, `oxc`; `correctness: error`; ignores `dist/**`, `test-results/**`, `playwright-report/**`, `src/lib/data/database.types.ts`.
- **`playwright.config.ts`:** `testDir: 'tests/e2e'`, one `chromium` project, `baseURL: http://localhost:4286`, `webServer` runs `npm run build && npm run preview`.

### Environment variables
| Variable | Value | Secret? |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Project URL | No |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` | No. Vite writes it into `dist/`, which is how Supabase intends it: security comes from row-level security, not from hiding this key |

Never put these in the repo, in a `VITE_` variable or in `dist/`: the `sb_secret_...` key, the database password, and the SMTP password (it lives only in the Supabase dashboard). Use the publishable key, not the older `anon` key, which Supabase is retiring in early 2027.

### Supabase project setup (dashboard, once)
1. Create a free project and save the database password in a password manager.
2. Authentication → Email provider: keep email + password on, turn **Confirm email off**, minimum password length 8.
3. Authentication → SMTP settings: enter the email service's host, port, user and password, and a verified sender. Turn link tracking off in that service, because it rewrites the links.
4. Authentication → URL configuration: Site URL `https://josechallenges.netlify.app/guru/expense-splitter/dist/`; also allow `http://localhost:5173/` and `http://localhost:4286/`.
5. Authentication → Email templates → Reset password: paste `supabase/templates/recovery.html`. Its link is `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`.

**Why a custom reset link:** the default link only works in the browser that asked for it, or puts tokens in the URL hash, which the router already uses. A `token_hash` in the query string works on any device and doesn't collide with the router.

### Scaffold clean-up
Delete the generated `.gitignore` (it ignores `dist`), `README.md`, `public/` demo files, `src/assets/*`, `src/lib/Counter.svelte`, and the demo content of `App.svelte` and `app.css`.

### Assets
- `data/sample-groups.json` → `src/data/`; imported with `import()` so only guests download it.
- `starter/tokens.css` → `src/styles/tokens.css`, then adjusted (section 6). `starter/tailwind.css` is the base of `src/app.css`.
- `README-template.md` → `README.md` in the last ticket.
- The brief's `spec/`, `guidance/` and `AGENTS.md` are **not** copied.

### .gitignore rules
Add to the root `.gitignore`:
```
# expense-splitter (Svelte + TS + Tailwind + Supabase): keep config and sample data, build output in dist/ is committed
!docs/guru/expense-splitter/package.json
!docs/guru/expense-splitter/package-lock.json
!docs/guru/expense-splitter/tsconfig*.json
!docs/guru/expense-splitter/.oxlintrc.json
!docs/guru/expense-splitter/src/data/sample-groups.json
# local values and Supabase CLI state, never committed
docs/guru/expense-splitter/.env
docs/guru/expense-splitter/.env.local
docs/guru/expense-splitter/supabase/.temp/
docs/guru/expense-splitter/supabase/.branches/
```
The Playwright output rules already exist. Check with `git check-ignore -v --no-index <path>` and read the printed rule:

| Path (under the project folder) | Expected |
| --- | --- |
| `package.json`, `src/data/sample-groups.json` | a rule starting with `!` (committed) |
| `node_modules/svelte/package.json`, `.env.local` | an ignore rule |
| `dist/index.html`, `.env.example` | no output (committed) |

`supabase/` sits inside `docs/`, so Netlify serves its SQL files publicly. That is harmless: the repo is public and the files hold no secrets.

## 5. Commands
Node.js 24 LTS or newer assumed. In the order they are run. "Project folder" is `docs/guru/expense-splitter/`.

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest expense-splitter -- --template svelte-ts --no-interactive --no-immediate` | `docs/guru/` (create it first) | Scaffolds Svelte + TypeScript. `--` passes the flags through npm; the flags stop it asking questions and starting the dev server. Then do the clean-up in section 4. |
| 2 | `npm install` | project folder | Installs the template's dependencies into `node_modules/` (git-ignored). Run again after every clone. |
| 3 | `npm install @supabase/supabase-js @lucide/svelte @fontsource-variable/manrope @fontsource/ibm-plex-mono` | project folder | Runtime libraries: database and auth client, icons, and the two self-hosted fonts. |
| 4 | `npm install -D tailwindcss @tailwindcss/vite` | project folder | Tailwind v4 and its Vite plugin. No separate CSS command is needed. |
| 5 | `npm install -D vitest @playwright/test oxlint @types/node` | project folder | Unit tests, browser tests, linter, and Node types for the config files. |
| 6 | `npx oxlint --init` | project folder | Creates `.oxlintrc.json` if the template has none. Then apply section 4's settings. |
| 7 | `npx playwright install chromium` | project folder | Downloads the browser Playwright drives. Once per machine, stored outside the repo. |
| 8 | Edit the config files and the root `.gitignore` | project folder / repo root | Applies section 4. Not a command, but needed before the first build. |
| 9 | Copy the starter files | project folder | Files listed under "Assets" (`/feature load` asks for the starter path). |
| 10 | `npm run dev` | project folder | Dev server with hot reload at `http://localhost:5173/`. |
| 11 | `npm run lint` / `npm run check` | project folder | Reports likely bugs / checks the types in `.svelte` and `.ts` files. |
| 12 | `npm test` / `npm run test:run` | project folder | Unit tests in watch mode / once. |
| 13 | `npx supabase@latest login` | project folder | Signs the Supabase command-line tool in to your account through the browser. Once per machine. |
| 14 | `npx supabase@latest init` | project folder | Creates `supabase/config.jsonc`. |
| 15 | `npx supabase@latest link --project-ref <ref>` | project folder | Connects this folder to the hosted project. `<ref>` is the 20-letter ID in the dashboard URL. |
| 16 | `npx supabase@latest migration new <name>` | project folder | Creates an empty, dated SQL file in `supabase/migrations/`. One per database change. |
| 17 | `npx supabase@latest db push --remote --dry-run` | project folder | Lists the migrations that would run on the hosted database, without running them. |
| 18 | `npx supabase@latest db push --remote` | project folder | Runs the pending migrations on the hosted database. Asks for the database password. |
| 19 | `npx supabase@latest gen types typescript --remote > src/lib/data/database.types.ts` | project folder | Generates TypeScript types from the real tables. Run after every push. |
| 20 | `npm run test:e2e` | project folder | Builds, starts the preview on port 4286 and runs the browser tests in Chromium, with every outside request mocked. |
| 21 | `npm run build` | project folder | Type check, then the production build into `dist/`. This is what gets committed. |
| 22 | `npm run preview` | project folder | Serves `dist/` at `http://localhost:4286/` for a last look. |
| 23 | `npx serve docs` | repo root | Serves the whole showcase. Open the Guru card and check the app at `/guru/expense-splitter/dist/`. |
| 24 | `git check-ignore -v --no-index <path>` | repo root | Shows which rule decides a path. Run it for the paths in section 4. |
| 25 | `npx lighthouse http://localhost:4286/ --only-categories=performance,accessibility,best-practices,seo --view` | project folder, with row 22 running | Audits the landing page. Repeat for `#/guest` and for the live URL; record the scores in the project README. |

- Rows 13-19 follow version 3 of the Supabase tool, where commands target a **local** database unless `--remote` is passed. Local databases need Docker, which this project doesn't use.
- Run Supabase commands one at a time: two at once can fail on a port conflict.
- Without the tool, the same SQL can be pasted into the dashboard's SQL editor, in file order.

## 6. Design tokens (from the brand kit)
Mood: cool, precise, trustworthy. Hairline borders instead of shadows, tight radii, and monospaced figures. Dark is the showcase theme; both are fully supported.

### Colors
Values marked **adj.** differ from the brand kit. The kit says every pairing meets WCAG AA, but measuring them found some below 4.5:1, so those are corrected here.

| Token | Light | Dark | Usage |
| --- | --- | --- | --- |
| `--color-bg-primary` | `#F6F8FB` | `#0A0D13` | page |
| `--color-bg-secondary` | `#EDF1F6` | `#0C0F16` | sidebar |
| `--color-bg-tertiary` | `#E3E9F1` | `#151A24` | hover, raised rows |
| `--color-surface` | `#FFFFFF` | `#10141C` | cards, panels |
| `--color-border` | `#DBE1EA` | `#212935` | borders |
| `--color-border-subtle` | `#E7ECF3` | `#1A202B` | row separators |
| `--color-text-primary` | `#131A26` | `#E7EBF2` | headings, main text |
| `--color-text-secondary` | `#566073` | `#8B94A6` | body, descriptions |
| `--color-text-tertiary` | `#5C6573` **adj.** | `#838DA0` **adj.** | metadata, dates |
| `--color-accent` | `#2A62D6` | `#5B8DEF` | links, active states, icons |
| `--color-accent-hover` | `#2156C9` | `#7FA6F5` | hover on accent text |
| `--color-accent-solid` **new** | `#2A62D6` | `#3B6FD9` | primary button background, with white text |
| `--color-accent-solid-hover` **new** | `#2156C9` | `#2F62CC` | primary button hover |
| `--color-accent-subtle` | `#E7EEFC` | `#15203A` | selected items |
| `--color-success` | `#086C49` **adj.** | `#36D29A` | confirmations |
| `--color-warning` | `#8F5F06` **adj.** | `#E3B341` | warnings, old rates |
| `--color-error` | `#BE1F30` **adj.** | `#F2606A` | errors, destructive actions |
| `--color-owe` | `#BE1F30` **adj.** | `#FB7185` | "you owe" |
| `--color-owed` | `#086C49` **adj.** | `#36D29A` | "you are owed" |
| `--color-owe-subtle` | `#FCE7EA` | `#2A171C` | "you owe" background |
| `--color-owed-subtle` | `#DCF1E9` | `#102A22` | "you are owed" and payment rows |
| `--color-focus` | `#2A62D6` | `#5B8DEF` | focus ring |

Why each was adjusted:
- Light warning text was 3.68:1 on white.
- Light owe and owed text was about 4.3:1 on their own tinted backgrounds.
- Tertiary text fell to 3.9-4.4:1 on tinted and hover backgrounds.
- White text on the dark accent is 3.2:1, so solid buttons get their own darker blue (4.7:1), as the preview image shows.

**Category colors** (icon tiles and charts; each is at least 4.9:1 on the card surface):

| Category | Lucide icon | Light | Dark |
| --- | --- | --- | --- |
| Food & Drink | `utensils-crossed` | `#C2410C` | `#FB923C` |
| Transport | `train-front` | `#1D6FA5` | `#60A5FA` |
| Accommodation | `bed-double` | `#6D4AD6` | `#A78BFA` |
| Housing | `house` | `#0F766E` | `#2DD4BF` |
| Entertainment | `film` | `#BE2D78` | `#F472B6` |
| Shopping | `shopping-bag` | `#94650A` | `#FBBF24` |
| Utilities | `zap` | `#4D7C0F` | `#A3E635` |
| Groceries | `shopping-cart` | `#15803D` | `#4ADE80` |
| Other | `circle-ellipsis` | `#5B6475` | `#94A3B8` |

Custom categories use the `tag` icon and pick one of these colors. Before T5.1, run the set through the `dataviz` skill's palette validator: neighbours such as Utilities and Groceries may be hard to tell apart for color-blind users. Labels and gaps between slices are required in any case.

**Member colors** come from the sample's `avatarColor`; new members take the next unused one: `#6366F1 #F59E0B #EC4899 #14B8A6 #8B5CF6 #F97316 #06B6D4 #10B981 #F43F5E #A855F7 #EF4444 #3B82F6`. Initials are dark (`#0A0D13`) on all of them, as in the preview, and are decorative: the name always appears as text.

### Typography
| Token | Value |
| --- | --- |
| UI font | `Manrope Variable`, `system-ui`, `sans-serif` |
| Figures font | `IBM Plex Mono` 400/500/600, `ui-monospace`, `monospace`, always with `tabular-nums`: amounts, dates, tags, counts |
| `--text-xs` | 11px / 1.45: timestamps, currency codes |
| `--text-sm` | 13px / 1.45: secondary text, tags |
| `--text-base` | 16px / 1.55: body, expense names, **every input** (smaller inputs make iPhones zoom in) |
| `--text-lg` | 20px / 1.4 / 600: section headings |
| `--text-xl` | 25px / 1.3 / 600: balance amounts |
| `--text-2xl` | 31px / 1.25 / 800: page titles |
| `--text-3xl` | 39px / 1.2 / 800: landing hero, `clamp()` up to 3.5rem on wide screens |

### Spacing, radius and shadow
- 4px unit: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80px. Card padding 24px (16px on mobile).
- Radius: 4px tags, 8px buttons and inputs, 10px cards, 14px dialogs, full for avatars.
- Shadows only on floating surfaces (menus, dialogs, toasts), with the brand kit's values.
- Layout: sidebar 16rem, content 42rem, side column 20rem (22rem maximum), page 80rem.

### Theme strategy
- `theme` is `system | light | dark` in `localStorage['expense-splitter:theme']`.
- A small inline script in `<head>` resolves it and sets `data-theme="light|dark"` on `<html>` before the first paint. So `tokens.css` needs **one** dark block (`:root[data-theme='dark']`); the starter's duplicated media-query block is removed.
- With `system`, a `matchMedia` listener keeps following the system.
- Tailwind's default palette is removed (`--color-*: initial`), so only brand colors exist as utilities.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries are Tailwind variants (`md:`, `lg:`, `wide:`) in the components' markup, plus `src/app.css` for base styles. Breakpoints are declared in `@theme`; `--breakpoint-wide: 75rem` is a custom one.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` | One column. Top bar with menu button, group name and theme. Navigation in a drawer. Forms are full-height sheets. **Add expense** sticks to the bottom. |
| Tablet | `min-width: 48rem` (`md`) | Group cards in 2 columns. Forms become centered dialogs. Expense rows show the split tag. Landing features in 2 columns. |
| Desktop | `min-width: 64rem` (`lg`) | Permanent 16rem sidebar, collapsible to icons; the drawer and sticky bottom button go away; actions sit in the page header. |
| Wide | `min-width: 75rem` (`wide`) | The Expenses tab becomes two columns: timeline (`minmax(0, 1fr)`) and a 20rem side column, as in the preview. Charts in 2 columns. |

Check at 1440px and above: content stops at 80rem and the sidebar stays on the left edge.

**What changes in the Expenses tab**
- **Below `wide`:** your balance, suggested payments, filters, timeline, member balances. Your balance is visible without scrolling at 375×667.
- **From `wide`:** the timeline on the left; balance, suggestions and member balances on the right, sticky.
- The source order is the mobile order, and `grid-template-areas` places the columns, so keyboard order still makes sense.
- **Small rows:** amount, description, payer and date. The category stays as its icon.

**Always:** no horizontal scroll down to 320px; touch targets of at least 44×44px; amounts never truncated (the description wraps instead); layout holds at 200% zoom.

## 8. Components
### Landing page (`#/`)
- **Header:** logo (`÷` tile + "Expense Splitter"), theme switch, "Sign in".
- **Hero:** `h1` "Split expenses. Settle up. Stay friends."; text "Log who paid, split it any way you like, and see exactly who owes whom, in any currency."; **Try as guest** (primary) and **Sign up** (secondary, same size). Below: "No account needed. Explore 5 sample groups."
- **Product visual:** a real, static balance card and three expense rows built with the app's components, not an image. It stays sharp, follows the theme and adds no download. Hidden from screen readers.
- **Features (4):** "Split it your way", "Any currency, real rates", "Fewer payments", "See where it goes". Icon, heading and one sentence each.
- **Closing call to action**, then the attribution footer.
- Someone signed in sees "Open my groups" instead of the two buttons. Until T4 the page only offers the guest button.

### Auth pages
- **Sign up:** name, email, password (8+ characters, show/hide). In guest mode, a checked option: "Keep my guest groups".
- **Sign in:** email, password, "Forgot password?".
- **Forgot password:** always answers "If that email has an account, we sent a link", so nobody can test which emails exist.
- **Reset password:** opened from the email. Asks for the new password, then signs in. An expired link offers to send another.
- **Errors:** wrong credentials, email already used, too many attempts (wait and retry), service unavailable (offers guest mode).
- Real `<form>`s with `autocomplete="email | new-password | current-password"`.

### App shell and sidebar
- **Structure:** skip link, `<aside>` with `<nav aria-label="Groups">`, `<main>`, footer. Below `lg`, the sidebar is a native `<dialog>` drawer.
- **Group item:** name and your balance (`+$216.46`, `-$45.00`, or `$0.00` muted). Active item: accent background, left bar and `aria-current="page"`.
- **Bottom:** "New group", theme switch (system, light, dark), account or "Guest" with "Sign up".
- **Guest banner:** one quiet, dismissible line: "You're exploring as a guest. Sign up to keep your groups on every device." It never blocks a feature.

### Groups overview (`#/app`)
- Overall balance per currency; amounts in different currencies are never added together.
- **Group cards:** name, description, avatars, expense count, total spent, your balance.
- Settled groups get a "Settled" tag and go last.
- **Empty state:** "Create your first group", with steps for adding members and an expense.

### Group page header
- Breadcrumb "Groups / Trip to Japan", `h1`, description, total spent, expense count, avatars (up to 5, then "+3").
- Actions: **Add expense** (primary), **Settle up** (opens the payment form), settings.
- **Tabs:** Expenses, Insights, Activity. They are links (`aria-current`), because each has its own URL.

### Timeline (`Timeline`, `ExpenseRow`, `SettlementRow`)
- `<ul>`, newest first, 30 at a time with a "Show more" button.
- **Expense row:** category icon tile, description, payer avatar and name, date, split tag only when it isn't equal, amount in its own currency, converted amount below when it differs, chevron.
- **Payment row:** green tint, handshake icon, "Sam Rivera paid Taylor Kim", tag "Settlement", amount.
- **Expanded:** the row is a disclosure button (`aria-expanded`). It shows each person's share, both currencies, the rate used ("set by you" when overridden), full date, category, notes, and **Edit** and **Delete**.
- **Dates:** "today", "yesterday", "3 days ago" within a week, then "Mar 27, 2024". The full date is always in the expanded view, so it never depends on hovering.
- Deleting an expense asks for confirmation. Payments can also be deleted here after Undo has gone.
- **States:** skeleton rows, empty ("No expenses yet. Add your first one."), no filter results ("Clear filters").

### Filters
- "Filters" disclosure with category (several), date range, and member with "paid or included" / "paid" / "included".
- Active filters appear as removable chips. The result count and total are announced.
- Filters live in the URL query of the hash, so reload and Back keep them.

### Balance card
- **Owed:** down-left arrow, "You are owed", `$216.46` large, green tint. **Owe:** up-right arrow, "You owe", rose tint.
- **Settled:** check icon, "All settled up!", accent tint and a short, quiet animation.
- Below: "You paid" and "Your share".
- Screen readers get one sentence, such as "You are owed 216 dollars and 46 cents in Trip to Japan".

### Suggested payments (`Suggestions`, `DebtCompare`)
- **Simplified** (default) / **Direct** switch, with "3 payments instead of 6". *Direct* shows who owes whom from the expenses themselves.
- Your payments first ("Jordan Park owes you $216.46"), then "Others in this group".
- Each row: avatars, a sentence, amount, **Record**, **Other amount**. The accessible name says it all: "Record: Jordan Park paid you $216.46".
- **Record** saves the full amount at once. The row shows a check and leaves, balances update, and a toast says "Recorded: Jordan Park paid you $216.46" with **Undo**.
- **Undo** lasts 8 seconds and pauses while hovered or focused.
- "Where does this come from?" lists the expenses and payments behind a direct debt. For a simplified payment it explains that the amount comes from everyone's final balance.
- **Under one unit of currency** (such as $0.32): listed as "Small amounts", without a nudge, and still recordable.

### Payment form (`PaymentForm`)
- Opened by **Other amount** (pre-filled) and **Settle up** (choose payer and receiver).
- Fields: from, to, amount, currency, date. Shows "Left after this: $25.00" live.
- **Errors:** "Alex doesn't owe Sam anything"; "That's more than is owed. The most you can record is $45.00".

### Member balances
Each member with avatar, name and signed balance with "owes" or "is owed". A diverging bar shows the size. Works for 10+ members: "Show all" after 8.

### Expense form (`ExpenseForm`, `SplitEditor`, `MemberPicker`)
Native `<dialog>`; a full-height sheet on mobile with the save button always visible. The page address changes, so Back closes it.

1. **Amount**, large and focused first, with the currency beside it ("$ USD").
2. **Description**, with suggestions while typing.
3. **Category**, guessed from the description until changed by hand.
4. **Summary line:** "Paid by **you**, split **equally** between **4**", and the live result "$15.00 each".
5. **Paid by:** avatar chips (radio group).
6. **Split:** Equally, Amounts, Percent, Shares (radio group), with one row per member:
   - Equally: checkboxes, "3 of 4 members", All / None.
   - Amounts: one input each and "$5.00 left to assign".
   - Percent: "95% of 100%".
   - Shares: a − / + stepper and each result.
7. **More:** date (today by default) and notes.
8. **Rate:** appears when the currency differs from the group's: "1 JPY = 0.0062 USD", its date, and an edit button. Editing marks it "set by you", with "Use current rate" to go back.

- **Fast path:** amount, description, save. Everything else is filled in.
- **Switching split type** keeps the selected members and starts from the current result, so nothing is typed twice.
- **Against mistakes:** the payer and the result are always visible in words; a likely duplicate shows a warning that doesn't block saving.
- **Validation** on leaving a field and on save; the first wrong field gets focus. A failed save keeps everything typed.
- Closing with unsaved changes asks first.

### Group form, settings and categories
- **New group:** name, description, currency, members (name, optional email). "You" is already in the list.
- **Settings** (`#/app/g/<id>/settings`): group details, members, custom categories, delete group.
- **Blocked actions explain why:** "Sam still owes $315.09. Settle up first."
- **Changing the currency** shows the rate and explains that past amounts will be converted again at today's rate.

### Insights
- **Range:** all time (default), this month, last month, custom. It applies to the charts and the report.
- **Four charts** (section 9), each in a `ChartCard`: heading, chart, legend, "Show as table", "Save image".
- **Report:** total, average per expense, a table per member (paid, share, balance) and per category (amount, %), and **Export CSV**.
- **Monthly insight:** one sentence, such as "Other went up from $34.50 to $275.00 between January and February 2024".

### Activity
Events grouped by day, newest first, 30 at a time: icon, sentence ("You changed Izakaya dinner from ¥42,000 to ¥42,600"), relative time. Refreshes when the window gets focus again.

### Account
Name, default currency, number format (`1,234.56`, `1.234,56`, `1 234,56`), theme, change password, sign out.

### Shared UI
- `Money`: formats an amount in mono, and gives screen readers the spoken version.
- `Dialog`: native `<dialog>`, focus returned on close. `Tabs`, `Select`, `Field` (label, hint, error).
- `Toast`: polite live region. `Skeleton`: same size as the content. `EmptyState`. `NotFound`.

### Attribution footer
- **Verse (picked at random):** Revelation 20:15, "And if anyone's name was not found written in the book of life, he was thrown into the lake of fire."
- **Structure:** `<footer class="attribution">` after `<main>`: "Challenge by Frontend Mentor. Coded by joseriosdev | Revelation 20:15". Three links, all `target="_blank" rel="noopener"`:
  - `https://www.frontendmentor.io?ref=challenge`
  - `https://joseriosdev.github.io/`
  - `https://www.biblegateway.com/passage/?search=Revelation%2020%3A15&version=ESV`, with `class="verse"` and the verse text in quotes inside `<span class="verse-tip">`
- **Styles:** 13px, centered, tertiary text with underlined links. The `.verse` / `.verse-tip` tooltip CSS from the `create-spec` skill goes in `src/app.css`, because Svelte's component styles are scoped.
- On mobile group pages it needs bottom padding, so the sticky button never covers it.
- A second line carries the attribution the rates service requires: "Rates by ExchangeRate-API", linking to `https://www.exchangerate-api.com`.

## 9. Behavior & logic
### Routes
| Hash | Page | Access |
| --- | --- | --- |
| `#/` | Landing | everyone |
| `#/guest` | Starts guest mode, then goes to `#/app`. **This is the URL to submit and share.** | everyone; a signed-in user keeps their session |
| `#/sign-up`, `#/sign-in`, `#/forgot-password` | Auth pages | signed-in users go to `#/app` |
| `#/reset-password` | New password | only with a valid link |
| `#/app` | Groups | session or guest |
| `#/app/new` | New group form | session or guest |
| `#/app/g/<id>`, `/insights`, `/activity`, `/settings` | Group | session or guest |
| `#/app/g/<id>/add`, `/edit/<expenseId>` | Expense form over the group | session or guest |
| `#/app/account` | Account | signed in |
| anything else, or an unknown group | Not found | everyone |

- `parseRoute(hash)` and `toHash(route)` are pure. A protected page without a session goes to `#/sign-in?next=<route>`; `next` is parsed as a route, so it can never point outside the app.
- On a page change: update `document.title` ("Trip to Japan · Expense Splitter"), focus the `h1`, scroll to the top. Changing tabs keeps the scroll position.

### Money (`money.ts`)
- Amounts are **integers in minor units**; no calculation ever uses decimal amounts.
- **Currencies:** USD, EUR, GBP, JPY, CAD, AUD, CHF, CNY, INR, MXN, plus BRL, KRW, NZD, SEK, SGD, THB. JPY and KRW have 0 decimals; the rest have 2.
- `parseAmount(text, currency, numberFormat)` → `Result<number>`. It uses the separators of the user's number format, so `1,234.56` and `1.234,56` are each read correctly. Rejects empty, zero, negative, non-numeric, too many decimals (any decimals in JPY) and amounts above 999,999,999.99.
- `formatMoney` uses `Intl.NumberFormat` with the user's number format, `en-US` by default and not the browser's.

### Splits (`allocate.ts`, `splits.ts`)
`allocate(total, weights, priority)` is the one rounding function. It gives everyone their rounded-down part, then hands out the leftover units one by one to the largest remainders. **Ties go to the payer first, then in member order.** The result always sums to the total.

| Type | Weights | Must hold |
| --- | --- | --- |
| Equal | 1 per selected member | at least one member |
| Exact | none; amounts are used as typed | they sum to the total; $0 is allowed |
| Percent | hundredths of a percent | they sum to exactly 100% |
| Shares | whole numbers, 0 or more | at least one above 0 |

- `$100.00 / 3` → payer $33.34, others $33.33. `¥4,850 / 4` → 1,213 + 1,213 + 1,212 + 1,212.
- Errors carry the numbers: "Percentages must add up to 100%. Currently: 95%."
- The sample's stored splits are kept as they are, not recalculated.

### Currency conversion (`rates.ts`, `stores/rates`)
- One table based on USD. `crossRate(from, to) = usd[to] / usd[from]`.
- `toBase(amount, rate, from, to)` converts and rounds once, half up, correcting for the different number of decimals.
- Each expense stores `amount`, `rate` and `baseAmount`. `baseAmount` is then shared between members with `allocate`, using their split amounts as weights. So **both** currencies always add up.
- **Cache:** `localStorage['expense-splitter:rates']`, kept until the service's own `time_next_update_unix`, and never requested more than once an hour. 8-second timeout.
- **Failure with a saved table:** use it, with "Couldn't update exchange rates. Using rates from Dec 20."
- **Failure with none:** the rate field opens for typing. Saving an expense is never blocked.
- **Past dates** use today's rate, because the service has no history. The form says so and lets the user edit it.

### Balances (`balances.ts`)
- `net = paid − share + payments made − payments received`, all in the group's currency.
- The sum of a group's balances is always exactly 0, because everything is an integer and every split sums to its total. No "close to zero" threshold is needed.
- `directDebts()` adds up each pair: what each member's shares owe the payers, minus payments between them.
- `maxPayment(from, to)` is the larger of the direct debt and the simplified limit `min(−net(from), net(to))`. When it is 0, the payment is refused.
- **"Settled" means every net is 0.** Direct debts can still form circles at that point (A→B→C→A); the Direct view says they cancel out.
- Changing an expense after a payment can flip a balance. That is correct and needs no special handling.

**Expected results for the sample data** (computed from the file; "you" is the first member of each group):

| Group | Total | Your net | Direct debts | Simplified payments |
| --- | --- | --- | --- | --- |
| Trip to Japan | $2,751.25 | +$216.46 (paid $1,123.04, share $756.58) | 6 | 3: Sam→Taylor $315.09, Jordan→Alex $216.46, Jordan→Taylor $3.03 |
| Apartment 4B | $8,367.98 | +$2,267.09 | 3 | 2 |
| Office Lunch Crew | $367.45 | +$19.50 | 6 | 3 |
| Sarah's Birthday Present | $357.49 | $0.00 | 6 | 1: Chloe→Ben $14.37 |
| Camping Weekend | $553.44 | +$177.79 | 10 | 4 (one is $0.32) |

The preview image shows $2,751.24, $216.47, $315.10 and $3.02 for Japan. One-cent differences are expected: this spec rounds each expense once, as an integer.

### Debt simplification (`simplify.ts`)
1. Take the members whose net isn't 0.
2. **Up to 15 of them:** find the largest number of subgroups that each sum to 0, with dynamic programming over subsets. Every such subgroup saves one payment, so this gives the true minimum.
3. **More than 15:** treat everyone as one subgroup.
4. Inside each subgroup, repeatedly match the largest debtor with the largest creditor.

The result has `members − subgroups` payments, is deterministic (ties follow member order), and always leaves every balance at 0. Document in the README why the exact version is limited to 15 members: the work doubles with each member.

### Charts (`insights.ts`, `components/insights/`)
| Chart | Form | Data |
| --- | --- | --- |
| Spending over time | area, or bars with fewer than 4 points | per week for ranges up to 90 days, otherwise per month; empty periods count as 0 |
| By category | donut, total in the middle | up to 6 slices, the rest as "Other categories" |
| Who paid for what | one stacked bar per member | amount paid, by category |
| Balance history | step line per member | running net after each day, payments included |

- Read the **`dataviz` skill** before writing any chart code.
- Series are computed by pure functions; components only draw. Sizes follow the container (`bind:clientWidth`).
- **Tooltip** on hover, touch and keyboard: each chart is one tab stop, and the arrow keys move between points.
- **Table view** with the same numbers for every chart.
- **Save image:** clone the SVG with its colors and fonts resolved, draw it on a canvas at 2x with title and background, and download a PNG.

### Smart suggestions (`suggest.ts`)
All local, from the group's own expenses plus a small built-in word list (uber → Transport, netflix → Entertainment...).
- **Description:** up to 5 past descriptions that match, ranked by how often and how recently. Choosing one fills in the category.
- **Usual split:** when the last 3 expenses of a category used the same split type and members, the form starts with it and says "Usual split for Housing". Exact amounts are never copied.
- **Quick re-add:** up to 3 chips on an empty form, from descriptions used at least twice.
- **Possible duplicate:** same currency and amount, similar description, dates at most 1 day apart.
- **Monthly insight:** the category whose amount changed most between the group's two latest months with expenses. Hidden with less than two months, or when the change is under 10%.

### CSV (`csv.ts`)
- Columns: date, description, amount, currency, rate, amount in the group's currency, category, paid by, split type, one per member, notes.
- Fields are quoted when needed. Text starting with `=`, `+`, `-` or `@` gets a leading `'`, so a spreadsheet doesn't run it as a formula. UTF-8 with BOM, so Excel shows `¥` correctly.

### Data layer (`repo.ts`)
```
Repo: listGroups · getGroup · getTimeline(page) · getLedger · getActivity(page)
      saveExpense · deleteExpense · addSettlement · deleteSettlement
      createGroup · updateGroup · changeCurrency · deleteGroup
      saveMember · removeMember · saveCategory · deleteCategory
```
- **`listGroups`** and **`getGroup`** read balances from SQL views and load no expenses.
- **`getTimeline`** loads 30 rows. **`getLedger`** loads all of a group's rows once (in pages of 1,000) and only when filters, Insights, Direct debts or suggestions need them.
- **After a change**, the store updates balances with the same pure functions, then replaces them with the server's.
- IDs are created in the browser (`crypto.randomUUID()`), so repeating a request can't create a duplicate.
- `RepoError` kinds: `offline | unauthorized | notFound | rejected | unavailable`, each with its own message.

**Guest repo:** loads the sample once, keeps everything in memory and copies it to `sessionStorage`. Reloading keeps the changes; closing the tab discards them. It enforces the same rules as the database.

**Sample → domain:** amounts to minor units; `date` split into a calendar day (first 10 characters) and the full timestamp, used only for ordering. This way a day never shifts with the visitor's time zone.

### Database (Supabase)
| Table | Main columns |
| --- | --- |
| `profiles` | `id` (the auth user), `display_name`, `default_currency`, `number_format`, `theme` |
| `groups` | `id`, `owner_id`, `name`, `description`, `currency`, `created_at` |
| `members` | `id`, `group_id`, `name`, `email?`, `color`, `position`, `is_self`, `removed_at?` |
| `categories` | `id`, `group_id`, `name`, `color` (custom ones only) |
| `expenses` | `id`, `group_id`, `description`, `amount`, `currency`, `rate`, `rate_is_custom`, `base_amount`, `paid_by`, `split_type`, `preset_category?` or `category_id?`, `spent_on`, `notes?`, `recurring?`, `created_at` |
| `splits` | `expense_id`, `group_id`, `member_id`, `amount`, `base_amount`, `input?` (the percentage or shares typed) |
| `settlements` | `id`, `group_id`, `from_member`, `to_member`, `amount`, `currency`, `rate`, `base_amount`, `paid_on`, `created_at` |
| `activity` | `id`, `group_id`, `kind`, `details` (JSON snapshot), `created_at` |

- **Types:** amounts are `bigint`, rates `numeric`, days `date`. Checks: amounts above 0 (splits 0 or more), known currency and split type, exactly one kind of category, payer and receiver different.
- **Members belong to their group:** foreign keys use `(group_id, member_id)`, so an expense can't point to another group's member.
- **Views** (`security_invoker = true`, otherwise a view ignores row-level security): `member_balances`, `group_summaries`, `timeline` (expenses with their splits, and payments, in one ordered list).
- **Functions**, each one transaction: `create_group`, `save_expense`, `change_group_currency`, `delete_group`, `delete_category` (moves its expenses to Other), `import_groups` (keeps guest data).
  - `save_expense` rejects splits that don't sum to the total in both currencies.
  - It also rejects a change that would leave a removed member with a balance.
- **Triggers** write `activity` when expenses, payments, members or the group change. They must skip when the group itself is being deleted, or the insert fails on the foreign key. Another trigger creates the profile on sign-up.
- **Indexes:** `(group_id, spent_on desc, created_at desc)` on expenses and settlements; `(group_id, created_at desc)` on activity; every foreign key.

**Security**
- Row-level security is on for every table: a row is visible and editable only when its group's `owner_id` is `(select auth.uid())`.
- Explicit grants for `authenticated`; **nothing** for `anon`. New Supabase projects are moving to no automatic grants, so migrations must not rely on them.
- `expenses` can be read and deleted directly but written only through `save_expense`; `splits` and `activity` are read-only.
- Functions that run with elevated rights set an empty `search_path`, check ownership themselves, and have the default public `execute` right revoked.

**Removing a member:** with no history, the row is deleted. With history and a zero balance, `removed_at` is set: the member stays in past expenses and is no longer offered in new ones.

**Changing a group's currency:** the app converts every expense and payment again at today's rate with the same pure functions, and `change_group_currency` saves them together.

### Session (`stores/session`)
- `loading | signedOut | guest | signedIn`. The Supabase library is downloaded only on auth pages, or when a saved session exists. Landing and guest mode never load it.
- Client options: `storageKey: 'expense-splitter-auth'` (every showcase project shares the same origin) and `detectSessionInUrl: false`.
- **Reset link:** `main.ts` reads `token_hash` from the query, removes it from the address bar, and opens `#/reset-password`. The token is used only when the user submits, so an email scanner that opens the link can't spend it.
- **Keep my guest groups:** after sign-up, `import_groups` saves all guest groups in one transaction. If it fails, the guest data stays and the user can try again.
- An expired session keeps the open form, asks to sign in again, and returns to the same place.
- **Free Supabase projects may pause after about a week without use.** Sign-in then shows "Accounts are resting right now. You can still try everything as a guest." Resuming takes one click in the dashboard.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `data/sample-groups.json` | `src/data/` | guest mode, unit tests | 39 KB, loaded on demand |
| `starter/tokens.css` | `src/styles/` | everywhere | adjusted (section 6) |
| `starter/tailwind.css` | merged into `src/app.css` | everywhere | self-referencing colors replaced by one source of truth |
| Favicon | `public/favicon.svg` | browser tab, logo | made for this project |
| Manrope, IBM Plex Mono | npm (Fontsource) | everywhere | Latin subset; preload Manrope |
| Icons | npm (`@lucide/svelte`) | everywhere | imported one by one, stroke 1.75; 16px inline, 20px actions |
| `preview.jpg` | not copied | design reference | the showcase card uses the Cloudinary image |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Files: `src/lib/domain/*.test.ts`, `tests/e2e/`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `computeSplits` | $100.00 between 3; ¥4,850 between 4 | payer 3334, others 3333; 1213, 1213, 1212, 1212 |
| 2 | `computeSplits` | percentages that sum to 95%; exact amounts $5 short | errors that carry `95%` and the missing 500 |
| 3 | `toBase` + `allocate` | ¥42,600 at 0.0067, shares 2:2:1:1 | 28542 cents, and the members' parts sum to 28542 |
| 4 | `memberBalances` | the five sample groups | the nets in section 9; each group sums to 0 |
| 5 | `simplifyDebts` | the sample groups, a circular debt, two independent pairs | 3, 2, 3, 1 and 4 payments; 0; 2; paying them all leaves every net at 0 |
| 6 | `parseAmount` | `1,234.56` (en-US), `1.234,56` (de-DE), `12.50` JPY, `-5`, `abc` | 123456, 123456, and three errors |
| 7 | `filterTimeline` | Food & Drink + March 2024 + paid by Jordan, in Trip to Japan | only Sushi Dai and Fushimi Inari |

### Browser tests (1-3)
Rates and every Supabase request are answered by `mocks.ts`; any other outside request fails the test. The clock is fixed.

| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Try as a guest and log an expense | Landing → Try as guest → Trip to Japan → Add expense: `60`, "Ramen" → save | "$15.00 each" while typing; the row is first in the timeline; "You are owed" goes from $216.46 to $261.46; it survives a reload |
| 2 | Settle a debt | Trip to Japan → Record Jordan's payment → Undo → Other amount `100` | $0.00 after Record; $216.46 after Undo; $116.46 after the partial payment; an amount that is too high is refused with the maximum |
| 3 | Accounts protect data | Open `#/app/account` signed out → sign in with a wrong password → sign in correctly | sent to sign-in; a clear error with the email kept; then back to the account page |

**Manual checks for the database** (local tests need Docker, so these are done by hand in T4 and noted in the README):
- Sign up from guest mode keeping the groups: all balances match the table in section 9. This proves the SQL views and the TypeScript functions agree.
- With a second account, open the first account's group URL: "Not found".
- Without signing in, request the `groups` table with only the publishable key: refused.

## 12. Accessibility
Target: WCAG 2.1 AA, following the brief's checklist.
- **Structure:** landmarks, one `h1` per page, no skipped levels, unique page titles, skip link, `lang="en"`.
- **Never color alone:** balances always have a sign, an arrow and words.
- **Amounts:** screen readers get natural language ("You owe Alex 45 dollars"); currency codes are expanded.
- **Announcements** (one polite live region): expense saved, payment recorded with the new balance, undo, filter results, rates loading or outdated, "All settled up".
- **Forms:** visible labels, `aria-describedby` for hints and errors, `aria-invalid`, focus on the first error, native radios and checkboxes inside chips.
- **Focus:** always visible; returned to the opening button when a dialog closes. When a recorded suggestion disappears, focus moves to the toast's Undo button, then back to the list heading.
- **Undo** isn't a trap: the toast pauses on hover and focus, and a payment can be deleted from the timeline at any time.
- **Charts:** a one-sentence summary, arrow-key navigation, and a table with the same data.
- **Reduced motion:** no slide, count-up or celebration animation.
- **High contrast (Windows):** charts, bars and selected chips stay visible in `forced-colors`.
- **Shortcut:** `n` opens the expense form, except while typing. It can be turned off in Account.
- **Checks:** keyboard only, NVDA, 200% zoom, 320px, Lighthouse.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `guru` in `docs/assets/rawProjectsData.json` (it is the first Guru project; the array is empty today):
```json
{
  "url": "./guru/expense-splitter/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/jevrqwe64mqi5lqob6sa.jpg",
  "name": "Expense Splitter",
  "title": "Svelte - TS - Tailwind - SUPABASE",
  "subtitle": "Product Challenge"
}
```
In the root `README.md`, replace "Coming soon 🧰" under **🟥 Guru** with the same table the other levels use:
```markdown
| Project | Stack | Links |
| --- | --- | --- |
| Expense Splitter | Svelte · TypeScript · Tailwind · Supabase | [Code](docs/guru/expense-splitter/) · [Live](https://josechallenges.netlify.app/guru/expense-splitter/dist/) |
```
Also correct the lines in `.claude/CLAUDE.md` that say `guru/` has no projects yet.

**Project README** (`docs/guru/expense-splitter/README.md`), from the challenge's `README-template.md`: tech stack, the three design decisions (expense entry, dashboard, settlement), the three differentiators, the rounding and simplification rules, Lighthouse scores, the manual database checks, known limitations and how to run it.

## 14. Acceptance criteria
- [ ] Matches the brand kit, and the preview image's group page at 1280px in dark mode
- [ ] Works at 375px and 1440px, and adapts at every breakpoint in section 7 without horizontal scroll (down to 320px)
- [ ] Both themes complete, no flash of the wrong theme on load, all text at least 4.5:1
- [ ] All interactive states implemented
- [ ] Attribution footer shows the chosen verse, its three links work and hovering the verse shows its text; the exchange-rate attribution is visible
- [ ] All user stories in section 3 work, for guests and for accounts
- [ ] Sample balances and payment counts match the table in section 9
- [ ] Every group's balances always sum to 0, and every split sums to its total in both currencies
- [ ] An expense can be added with only amount and description
- [ ] The app stays usable when the rates service or Supabase is down
- [ ] The three manual database checks in section 11 pass
- [ ] Password reset works for an address outside the Supabase team, opened on another device
- [ ] `#/guest` works on the live site in a private window
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML
- [ ] Lighthouse: Performance > 85, Accessibility > 90, Best Practices > 90
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors; the build has no type errors
- [ ] Works with `npx serve docs` from `/guru/expense-splitter/dist/`, no broken asset paths
- [ ] Only source and deploy files are committed: no `node_modules/`, no test reports, no `.env.local`, no secret key anywhere; needed JSON files are un-ignored; `dist/` is committed
- [ ] Showcase JSON (first in the Guru tab) and README updated

## 15. Assumptions
- **Who is "you" in the samples:** the first member of each group. It matches the balances in the preview's sidebar.
- **Preview amounts** differ from ours by one cent in places (section 9).
- **Sample dates stay in 2024**, so "This month" is empty for guests. Insights opens on "All time" for that reason.
- **Tablet and mobile designs** aren't provided. The layouts in section 7 are ours.
- **Activity in the samples** is generated from the data: each item appears as added by you on its own date.
- **"Near real time for other members"** doesn't apply with one owner per group. Data refreshes when the window gets focus.
- **Free email services** may land in spam or rewrite the sender when it is a personal address. A domain of your own would fix it.
- **Automatic pausing** of the free Supabase project isn't prevented; guest mode covers portfolio visitors.
- **The number of visitors** stays within the free limits of Supabase, the email service and the rates service.

## 16. Implementation plan
Tickets: 6 · the app has several screens that work on their own, a data layer with accounts, and features that are projects in themselves (charts, suggestions). One ticket would need 35 steps. The whole product is built on guest mode first, so `main` is deployable after every ticket and Supabase only arrives in T4. Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Foundation: money logic, theme and landing
- **Done when:** the project builds and works from its sub-path; the money rules pass their unit tests; the landing page is complete in both themes; `#/guest` lists the 5 sample groups with correct balances.
- **Depends on:** none
- **Branch:** `feature/expense-splitter-t1-foundation`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `expense splitter (T1): scaffold svelte ts with tailwind, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, configs, `index.html`, `favicon.svg`, root `.gitignore` | `npm run dev` shows an empty page without console errors; build, lint and check are clean; the `git check-ignore` table in section 4 matches |
| T1.2 | `expense splitter (T1): money, splits and currency conversion with unit tests` | `types.ts`, `money.ts`, `allocate.ts`, `splits.ts`, `rates.ts` + tests | unit tests 1, 2, 3 and 6 pass |
| T1.3 | `expense splitter (T1): balances, direct debts and debt simplification with unit tests` | `balances.ts`, `simplify.ts`, `sample.ts`, `sample-groups.json` + tests | unit tests 4 and 5 pass, with the numbers of section 9 |
| T1.4 | `expense splitter (T1): design tokens, themes without flash, fonts and base components` | `tokens.css`, `app.css`, `theme.ts`, `components/ui/*` | both themes follow the system; reloading in dark never flashes light |
| T1.5 | `expense splitter (T1): hash router, guest session and groups overview` | `routes.ts`, `router.svelte.ts`, `repo.ts`, `guest-repo.ts`, `stores/*`, `Groups`, `GroupCard`, `NotFound` | `#/guest` lists 5 groups with the right balances; reload keeps them; a wrong hash shows Not found |
| T1.6 | `expense splitter (T1): landing page, attribution footer and first build` | `Landing`, `Footer`, `dist/` | right at 375, 768 and 1440px; the verse tooltip works; works from `/guru/expense-splitter/dist/` with `npx serve docs` |

### T2 · Group page: timeline, balances and settling up
- **Done when:** a guest can browse a group as in the preview, filter it, compare direct and simplified debts, and record, undo and partially pay debts; browser test 2 passes.
- **Depends on:** T1
- **Branch:** `feature/expense-splitter-t2-group-page`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T2.1 | `expense splitter (T2): app shell with sidebar, mobile drawer and group tabs` | `components/shell/*`, `Group` | permanent sidebar from 1024px, drawer below; Escape closes it and focus returns; active group and tab marked |
| T2.2 | `expense splitter (T2): timeline with expandable expenses and payments` | `Timeline`, `ExpenseRow`, `SettlementRow` | Trip to Japan shows 13 expenses and 2 payments, newest first; the izakaya shows its shares in ¥ and $ |
| T2.3 | `expense splitter (T2): balance card, suggestions and direct vs simplified debts` | `BalanceCard`, `Suggestions`, `DebtCompare`, `MemberBalances` | matches the preview at 1280px; Japan shows "3 payments instead of 6"; no scroll needed for your balance at 375×667 |
| T2.4 | `expense splitter (T2): one tap payments with undo and partial payment form` | `PaymentForm`, `Toast`, `stores/group` | Record and Undo update every balance; an amount that is too high is refused; settling Sarah's Birthday Present shows "All settled up!" |
| T2.5 | `expense splitter (T2): combined filters kept in the url` | `filters.ts` + test, `Filters` | unit test 7 passes; filters survive reload and Back |
| T2.6 | `expense splitter (T2): settle up browser test and build` | `mocks.ts`, `expense-splitter.spec.ts` (test 2), `dist/` | `npm run test:e2e` passes; build clean |

### T3 · Expense entry, currencies and group management
- **Done when:** a guest can add, edit and delete expenses with every split type and currency, and manage groups, members and categories; browser test 1 passes.
- **Depends on:** T2
- **Branch:** `feature/expense-splitter-t3-expense-entry`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T3.1 | `expense splitter (T3): expense form with the equal split fast path` | `ExpenseForm`, `MemberPicker`, `Dialog` | amount + description + Enter saves; a sheet at 375px and a dialog at 768px; Back closes it |
| T3.2 | `expense splitter (T3): exact, percentage and share splits` | `SplitEditor` | switching types keeps the members; "Currently: 95%" appears; saving is refused until it adds up |
| T3.3 | `expense splitter (T3): live exchange rates with cache, fallback and manual override` | `stores/rates`, rate field | a ¥ expense shows both amounts; offline shows the date of the saved rates; with no saved rates the field opens for typing |
| T3.4 | `expense splitter (T3): edit and delete expenses` | `ExpenseForm`, `ExpenseRow` | editing the ryokan updates balances at once; delete asks first; unsaved changes are protected |
| T3.5 | `expense splitter (T3): create and edit groups, members and custom categories` | `components/groups/*`, `GroupSettings` | a member with a balance can't be removed and the reason is shown; a custom category works in the filters; changing the currency converts everything and still sums to 0 |
| T3.6 | `expense splitter (T3): expense entry browser test and build` | `expense-splitter.spec.ts` (test 1), `dist/` | `npm run test:e2e` passes tests 1-2; build clean |

### T4 · Accounts and database
- **Done when:** visitors can sign up, sign in, reset their password and keep their guest groups; every feature works on Supabase; the manual database checks and browser test 3 pass.
- **Depends on:** T3, and the Supabase project and email service created by the owner (section 4)
- **Branch:** `feature/expense-splitter-t4-accounts`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T4.1 | `expense splitter (T4): database tables with row level security` | `supabase/config.jsonc`, first migration, `.env.example` | dry run lists it and the push succeeds; reading `groups` with only the publishable key is refused |
| T4.2 | `expense splitter (T4): balance views, save functions and activity triggers` | second migration, `database.types.ts` | in the SQL editor, `save_expense` refuses splits that don't add up; deleting a group leaves no error from the triggers |
| T4.3 | `expense splitter (T4): sign up, sign in, sign out and protected routes` | `supabase-client.ts`, `stores/session`, auth pages, `vite.config.ts` (env check) | the session survives closing the browser; a protected URL returns after sign-in; guest mode doesn't download the Supabase library |
| T4.4 | `expense splitter (T4): supabase repository with optimistic updates and rollback` | `supabase-repo.ts`, `stores/*` | every T2-T3 action works and survives a reload; going offline while saving restores the balance and keeps the form |
| T4.5 | `expense splitter (T4): keep guest groups on sign up, guest prompts and account page` | `import_groups`, `GuestBanner`, `Account` | imported balances match section 9; a second account can't open the first one's group |
| T4.6 | `expense splitter (T4): password reset by email` | `recovery.html`, `Forgot`, `Reset`, `main.ts` | the email reaches an address outside the team; the link works on another device; an old link offers a new one |
| T4.7 | `expense splitter (T4): accounts browser test, landing sign up and build` | `expense-splitter.spec.ts` (test 3), `Landing`, `dist/` | `npm run test:e2e` passes all 3 tests; no secret key in `dist/` |

### T5 · Insights, reports and activity
- **Done when:** the Insights and Activity tabs are complete for guests and accounts.
- **Depends on:** T4
- **Branch:** `feature/expense-splitter-t5-insights`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T5.1 | `expense splitter (T5): spending over time and category charts` | `insights.ts`, `ChartCard`, `SpendingChart`, `CategoryDonut` | the category palette passes the `dataviz` validator; donut total equals the group's total; arrow keys move between points |
| T5.2 | `expense splitter (T5): member contribution and balance history charts` | `MemberBars`, `BalanceLines` | the last point of each line equals the member's balance; readable with 5 members at 375px |
| T5.3 | `expense splitter (T5): chart tables and image export` | `ChartCard`, `lib/chart-image.ts` | the table matches the chart; the PNG has the right colors and fonts in both themes |
| T5.4 | `expense splitter (T5): report by date range and csv export` | `Report`, `csv.ts` | opens in Excel with `¥` intact; a description starting with `=` stays text |
| T5.5 | `expense splitter (T5): activity feed and build` | `activity.ts`, activity tab, `dist/` | adding, editing, deleting and paying each appear with their details; "Show more" works; build clean |

### T6 · Smart suggestions, polish and ship
- **Done when:** every user story and acceptance criterion is met, and the showcase card and README row exist.
- **Depends on:** T5
- **Branch:** `feature/expense-splitter-t6-ship`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T6.1 | `expense splitter (T6): description, category and usual split suggestions` | `suggest.ts`, `ExpenseForm` | typing "ub" offers Uber with Transport; the list works with the keyboard; a category changed by hand is never overwritten |
| T6.2 | `expense splitter (T6): quick re-add, duplicate warning and monthly insight` | `suggest.ts`, `ExpenseForm`, Insights | adding the same expense twice warns without blocking; Apartment 4B shows a January to February insight |
| T6.3 | `expense splitter (T6): accessibility pass` | components touched by fixes | full keyboard and NVDA pass; 200% zoom, 320px, reduced motion and high contrast hold; Lighthouse Accessibility > 90 on landing and group page |
| T6.4 | `expense splitter (T6): performance pass` | lazy pages, fonts, `Skeleton` | Lighthouse Performance > 85; no layout shift; a group with 200 expenses scrolls smoothly |
| T6.5 | `expense splitter (T6): build, project readme, showcase card and readme row` | `dist/`, project `README.md`, `rawProjectsData.json`, root `README.md`, `.claude/CLAUDE.md` | lint, check, unit and browser tests pass; the card is first in the Guru tab and opens the app; after deploy, `#/guest`, sign-up and password reset work on the live site |
