# Overview

A personal finance dashboard with five pages: an overview, 49 transactions, budgets, savings pots and recurring bills. You can create, edit and delete budgets and pots, and moving money in or out of a pot changes your balance. It is one Svelte 5 app with no router, state, form or chart library, built page by page in five tickets, with the Overview last because it reuses the logic of all the others.

## How it fits together

1. **T1 · App shell and Transactions**: money in cents, hash router, sidebar and bottom nav, searchable table
2. **T2 · Recurring Bills**: one bill per vendor, with a status worked out from the history
3. **T3 · Budgets**: reducer, saved state, donut chart, modals and validated forms
4. **T4 · Pots**: money that only moves, with a live preview
5. **T5 · Overview, polish and showcase**: summary of every page, demo data reset, accessibility polish

## Stack

- Svelte 5 (runes) + TypeScript, built with Vite
- Tailwind CSS v4 (CSS-first config, design tokens)
- `data.json` as the seed, `localStorage` for changes
- **Tests:** Vitest (7 unit tests) and Playwright (3 browser tests)
- **Linting:** Oxlint, with `svelte-check` for type checking
- Static hosting on Netlify, with `dist/` committed

## What you learn

- A pure core with a thin reactive shell
- The URL as the source of truth for lists
- A reducer that protects a rule: money only moves
- Parsing untrusted data at the boundary
- Hand-written accessible widgets: select, menu, modal

## Flow Diagram

```mermaid
flowchart TD
  json[("data.json")] -->|"buildSeed(), dollars to cents"| tx["transactions (constant)"]
  json -->|"first visit or broken data"| state["finance.state: balance, budgets, pots"]
  ls[("localStorage")] -->|"parseStored()"| state
  hash["URL hash"] -->|"parseRoute()"| route["router.route"]
  route --> app["App.svelte picks the page"]
  tx --> derived["Derived: lists, bills, totals, spending"]
  state --> derived
  route -->|"search, sort, category, page"| derived
  app --> pages["Pages: Overview, Transactions, Budgets, Pots, Recurring Bills"]
  derived --> pages
  pages -->|"filter or follow a link"| hash
  pages -->|"add, edit, delete, move money, reset"| modal["Form or confirmation in a modal"]
  modal --> valid{"Valid?"}
  valid -->|"no: show errors"| modal
  valid -->|"yes: dispatch(action)"| reducer["financeReducer"]
  reducer -->|"new state"| state
  reducer -->|"save"| ls
```

# T1 · App shell and Transactions

## Summary

T1 builds the foundation and the first page. The data is converted once into trusted types (**integer cents**, known categories). A small **hash router** turns the URL into a typed `Route`. The Transactions page has no list state at all: search, sort, category and page number live in the URL, and the rows are **derived** from it. The other big piece is a custom **select** that works fully from the keyboard.

## The Flow

```
data.json ── buildSeed() ──► transactions (constant), TODAY, first balance / budgets / pots

location.hash ── parseRoute() ──► router.route ──► App.svelte picks the page
                                       │
                                       ▼
                    queryTransactions(transactions, route.query)   filter → sort
                                       ▼
                    paginate(results, page, 10)  ──► TransactionTable + Pagination
```

1. **Load:** `main.ts` mounts `App`. Importing `seed.ts` converts `data.json`, and importing `router.svelte.ts` reads the hash.
2. **Render:** `App` shows the page named in `router.route`, inside the sidebar (from 1024px) or the bottom nav (below).
3. **Filter:** typing, sorting or choosing a category calls `router.filter()`, which **replaces** the hash and goes back to page 1.
4. **Page links** are ordinary `<a href="#/...">` links. The browser adds a history entry and fires `hashchange`, and the router updates its route.
5. **Page change:** `App` sets the title, scrolls to the top and focuses the new `<h1>`.

## Files Changed

**Config** (new): [package.json](docs/guru/personal-finance-app/package.json), [vite.config.ts](docs/guru/personal-finance-app/vite.config.ts), [playwright.config.ts](docs/guru/personal-finance-app/playwright.config.ts), [.oxlintrc.json](docs/guru/personal-finance-app/.oxlintrc.json), `tsconfig*.json`, `svelte.config.js`, [index.html](docs/guru/personal-finance-app/index.html), and the `!` rules in the root `.gitignore`.

**src/lib/** (new), the logic with no Svelte in it:
- [types.ts](docs/guru/personal-finance-app/src/lib/types.ts) and [constants.ts](docs/guru/personal-finance-app/src/lib/constants.ts): the vocabulary of the app. The types are derived from the constant lists, so they can't disagree.
- [money.ts](docs/guru/personal-finance-app/src/lib/money.ts) and [dates.ts](docs/guru/personal-finance-app/src/lib/dates.ts): parsing and formatting.
- [seed.ts](docs/guru/personal-finance-app/src/lib/seed.ts): `data.json` to trusted data.
- [transactions.ts](docs/guru/personal-finance-app/src/lib/transactions.ts): filter, sort and paginate.
- [routes.ts](docs/guru/personal-finance-app/src/lib/routes.ts): hash to `Route` and back.
- [listbox.ts](docs/guru/personal-finance-app/src/lib/listbox.ts): the select's movement and type-to-find rules.

**src/lib/router.svelte.ts** (new): the only place that touches `location` and `history`.

**src/components/** (new): `Sidebar`, `BottomNav`, `PageHeader`, `Footer`, `Card`, `Icon`, `Avatar`, `SearchField`, `Select`, `Pagination`, `TransactionTable`.

**src/App.svelte, src/app.css, src/main.ts, src/pages/Transactions.svelte** (new): the shell, the design tokens, the entry point and the page.

**Tests** (new): `money.test.ts`, `transactions.test.ts`, `routes.test.ts` and `tests/e2e/transactions.spec.ts`.

**dist/** is generated by `npm run build`.

## Code Walkthrough

### Money is an integer number of cents

- Where: [money.ts:4-21](docs/guru/personal-finance-app/src/lib/money.ts#L4-L21)
- `0.1 + 0.2` is `0.30000000000000004` in JavaScript, because decimals are stored in binary. Integers add up exactly, so every amount in the app is a whole number of cents and becomes text only when it is shown.

```ts
const [, whole, decimals = ''] = match;
const cents = Number(whole.replaceAll(',', '') + decimals.padEnd(2, '0'));
```

- Typed text is read **digit by digit** and never multiplied: `'1,234.5'` becomes `'1234' + '50'`. Multiplying looks simpler, but `1.15 * 100` is `114.99999999999999`.
- `toCents()` does multiply, with `Math.round`, because `data.json` already holds JavaScript numbers. It is used only in the seed.

### Parse at the boundary

- Where: [seed.ts:10-20](docs/guru/personal-finance-app/src/lib/seed.ts#L10-L20), [seed.ts:23-59](docs/guru/personal-finance-app/src/lib/seed.ts#L23-L59)
- `buildSeed()` turns dollars into cents and hex colors into theme ids, and it **throws** on an unknown category. A bad data file is a developer's mistake, so failing loudly is right.
- The URL and `localStorage` are different: users can break those, so they fall back to a safe value instead. The question to ask is *who can fix this error?*
- "Today" is the newest day in the data (19 August 2024), not the clock. With the real date, no bill would be paid and every budget would show $0 spent.

### Any URL becomes a valid route

- Where: [routes.ts:37-66](docs/guru/personal-finance-app/src/lib/routes.ts#L37-L66), [routes.ts:69-81](docs/guru/personal-finance-app/src/lib/routes.ts#L69-L81)

```ts
search: params.get('search') ?? DEFAULT_QUERY.search,
sort: SORTS.find(({ id }) => id === sort)?.id ?? DEFAULT_QUERY.sort,
```

- `parseRoute()` accepts any string. Unknown pages go home and unknown values become defaults, so no component ever has to handle a bad route. This is **parse, don't validate**: the result has a type that is always usable.
- `toHash()` does the reverse and leaves defaults out, so an unfiltered list is `#/transactions`. There is exactly **one canonical URL** for each view.
- **Why a hash:** the app is served from `/guru/personal-finance-app/dist/`, with no server rules. The server never sees what comes after `#`, so a reload on a deep link can't give a 404.

### The router: push or replace

- Where: [router.svelte.ts:10-34](docs/guru/personal-finance-app/src/lib/router.svelte.ts#L10-L34)

```ts
filter(changes: Partial<Omit<ListQuery, 'page'>>) {
  if (!('query' in this.route)) return;
  this.route = { ...this.route, query: { ...this.route.query, ...changes, page: 1 } };
```

- `$state` in a class field, in a `.svelte.ts` file, makes a **shared reactive object**. Any component that reads `router.route` updates when it changes.
- Links **push** a history entry, so Back returns to the previous page. Filters **replace** the entry, so Back doesn't undo a search letter by letter.
- `replaceState` doesn't fire `hashchange`. That is why `filter()` sets `route` itself.

### A list with no state of its own

- Where: [Transactions.svelte:24-25](docs/guru/personal-finance-app/src/pages/Transactions.svelte#L24-L25), [transactions.ts:11-30](docs/guru/personal-finance-app/src/lib/transactions.ts#L11-L30)

```ts
const results = $derived(queryTransactions(transactions, query));
const current = $derived(paginate(results, query.page, PAGE_SIZE));
```

- `$derived` recalculates when what it reads changes. Nothing is copied, so the table, the page numbers and the URL can't disagree. Reload, Back and shared links work without extra code.
- "Latest" compares **days**, not times. `Array.sort` is **stable**, so transactions of the same day keep the order of the data, as in the design.
- `COMPARE` is a lookup table from sort id to comparison function. `Record<SortId, Compare>` makes TypeScript complain if a sort option has no function.

### A select written by hand

- Where: [Select.svelte:77-118](docs/guru/personal-finance-app/src/components/Select.svelte#L77-L118), [Select.svelte:142-173](docs/guru/personal-finance-app/src/components/Select.svelte#L142-L173), [listbox.ts](docs/guru/personal-finance-app/src/lib/listbox.ts)
- A native `<select>` can't show color dots or "Already used". The replacement follows the ARIA **select-only combobox** pattern.
- **Focus never leaves the button.** `aria-activedescendant` holds the id of the highlighted option, so a screen reader reads it although it doesn't have the focus.
- The key rules (skip disabled options, type to find) are pure functions in `listbox.ts`. The component only turns key events into calls.
- **The price of a custom control:** Tab, Escape inside a modal, Safari's click focus and Firefox's Space key all needed their own line. Use the native element when its look is good enough.

### One table for two layouts

- Where: [TransactionTable.svelte:10-33](docs/guru/personal-finance-app/src/components/TransactionTable.svelte#L10-L33)
- On phones each `<tr>` becomes a two-line grid. In some browsers `display: grid` removes the table meaning for screen readers, so the roles are written out (`role="table"`, `row`, `cell`). They look redundant, and they are not.

### Pagination that keeps your place

- Where: [Pagination.svelte:18-38](docs/guru/personal-finance-app/src/components/Pagination.svelte#L18-L38)
- On the last page "Next" stops being a link. If it had the focus, the focus would be lost, so it moves to the current page number. After a click or tap the list also scrolls back into view.
- The component remembers **who asked** for the change. Browser Back asks for nothing, so it moves nothing.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| Runes: `$state`, `$derived`, `$effect`, `$props` | everywhere | Svelte 5's explicit reactivity. |
| `$state.raw` | router.svelte.ts | Reactive only when replaced as a whole. The route is never mutated, so deep tracking isn't needed. |
| `as const` + indexed types | constants.ts, types.ts | The list of values is also the type: `(typeof CATEGORIES)[number]`. |
| Discriminated union | `Route` in types.ts | Only list pages have a `query`. TypeScript checks it. |
| `URLSearchParams` | routes.ts | Reads and writes the query, with escaping. |
| `Intl.NumberFormat`, `Intl.DateTimeFormat` | money.ts, dates.ts | Formatting without a library. `timeZone: 'UTC'` keeps the day right everywhere. |
| CSS `mask-image` + `currentColor` | Icon.svelte | Recolors SVG files whose fill is fixed. |
| `aria-current="page"` | navs, Pagination | Says which link is the current one. |
| Live region (`role="status"`) | Transactions.svelte | Announces "8 transactions, page 1 of 1" after filtering. |
| Tailwind v4 `@theme`, `@utility` | app.css | Tokens and text presets in CSS. `--color-*: initial` removes the default palette. |
| `@source not "../dist"` | app.css | Stops Tailwind from scanning its own committed build. |

## Patterns & Principles

### Pure core, thin shell

- **What it is:** decisions live in pure functions (same input, same output), and a thin layer connects them to the browser.
- **Where it shows up here:** `src/lib/*.ts` has no Svelte and no browser objects. Only the `.svelte.ts` files and the components do.
- **Why it helps:** the unit tests run in Node in about a second, and moving to React would keep all of `lib/`.
- **Trade-off / alternative:** more files, and you have to pass things in (like `today`) that would be easy to read directly.

### Single source of truth

- **What it is:** each fact is stored in one place, and everything else is calculated from it.
- **Where it shows up here:** the URL for filters, the `PAGES` list for both navs and the router, the constant lists for the types.
- **Why it helps:** there is nothing to keep in sync.
- **Trade-off / alternative:** a filter in the URL is public and survives a reload. For a half-written form that would be wrong, so forms keep local state (T3).

### Accessibility as part of the component

- **What it is:** keyboard, focus and announcements are designed with the component, not added at the end.
- **Where it shows up here:** the skip link, focus on the `<h1>` after a page change ([App.svelte:24-29](docs/guru/personal-finance-app/src/App.svelte#L24-L29)), the select and the pagination.
- **Why it helps:** in a single-page app the browser announces no page load, so without this a screen-reader user hears nothing after a click.

# T2 · Recurring Bills

## Summary

T2 adds a page about data that **doesn't exist** in `data.json`: there are only transactions marked `recurring`. The page reduces that history to one bill per vendor and works out whether each is paid, due soon or upcoming. The main lessons are grouping with a `Map`, passing "today" in to keep the logic testable, and deciding when *not* to share a component.

## The Flow

```
transactions ── buildBills(transactions, TODAY) ──► 8 bills { name, amount, day, status }
                         │                                   │
                         ▼                                   ▼
              summariseBills(bills)              queryBills(bills, route.query)
              paid / upcoming / due soon         search + sort → BillTable
```

1. The bills and their totals are calculated **once**, because transactions never change.
2. Only the visible list is `$derived`, because it depends on the URL.
3. Search and sort reuse T1's `SearchField`, `Select` and `router.filter()`.

## Files Changed

- [bills.ts](docs/guru/personal-finance-app/src/lib/bills.ts) (new): build, total, search and sort. Pure, like the rest of `lib/`.
- [RecurringBills.svelte](docs/guru/personal-finance-app/src/pages/RecurringBills.svelte) (new): total card, summary and list.
- [BillTable.svelte](docs/guru/personal-finance-app/src/components/BillTable.svelte) (new): the table with a status per row.
- [routes.ts](docs/guru/personal-finance-app/src/lib/routes.ts) (modified): the page joins `PAGES`, and it accepts only the `search` and `sort` parameters.
- [types.ts](docs/guru/personal-finance-app/src/lib/types.ts) (modified): `Bill` and `BillStatus`.
- [App.svelte](docs/guru/personal-finance-app/src/App.svelte) (modified): one more branch.
- `bills.test.ts` (new), and `routes.test.ts` (modified).

## Code Walkthrough

### From a history to one bill per vendor

- Where: [bills.ts:19-36](docs/guru/personal-finance-app/src/lib/bills.ts#L19-L36)

```ts
const known = latest.get(transaction.name);
// ISO dates sort correctly as text
if (!known || transaction.date > known.date) latest.set(transaction.name, transaction);
```

- A `Map` keyed by name keeps the newest transaction of each vendor in a single pass.
- The dates are compared as **text**. ISO dates go from the largest unit to the smallest (`2024-08-19`), so alphabetical order is date order, and no `Date` object or time zone is involved.
- The amount becomes `Math.abs(amount)`: a transaction has a direction, a bill only has a size.

### Status, with today as a parameter

- Where: [bills.ts:10-16](docs/guru/personal-finance-app/src/lib/bills.ts#L10-L16)

```ts
if (lastPaid.slice(0, 7) === today.slice(0, 7)) return 'paid';
```

- Paid means "the latest payment is in the current month". Otherwise the day of the month decides between due soon (1 to 5 days away) and upcoming.
- `today` is an **argument**. With `new Date()` inside, the test would pass this month and fail the next.
- **A limit:** it only compares days of the same month. On the 29th, a bill due on the 2nd would say "upcoming" instead of "due soon". With this app's fixed date it can't happen.

### Groups that overlap on purpose

- Where: [bills.ts:43-50](docs/guru/personal-finance-app/src/lib/bills.ts#L43-L50)
- "Total Upcoming" is *every* unpaid bill, so it includes the ones due soon. Paid + upcoming is the total; due soon is a part of upcoming. A comment and a test record this, because the next reader would take it for a bug.

### Two tables instead of one

- Where: [BillTable.svelte](docs/guru/personal-finance-app/src/components/BillTable.svelte)
- It looks a lot like `TransactionTable`, but the columns, the phone layout and the status are different. One shared table would need a condition for each difference.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `Map` as a group-by | bills.ts | One entry per vendor, in one pass. |
| `Intl.PluralRules` with `type: 'ordinal'` | dates.ts | Gives 2nd, 11th and 23rd without special cases for 11 to 13. |
| `Record<BillStatus, ...>` | BillTable.svelte | Every status must have a label. A new one is a type error until it does. |
| `<dl>`, `<dt>`, `<dd>` | RecurringBills.svelte | The semantic list for name and value pairs. |
| Visually hidden text (`sr-only`) | BillTable.svelte | Says "Paid" or "Due soon", so color is never the only sign. |

## Patterns & Principles

### Derived data

- **What it is:** calculate what follows from other data instead of storing it.
- **Where it shows up here:** bills, statuses and totals are never saved.
- **Why it helps:** a bill can't be marked as paid while its transaction is missing.
- **Trade-off / alternative:** it costs a calculation. If the user could edit bills, they would need to be stored.

### Duplication is cheaper than the wrong abstraction

- **What it is:** two similar things should be merged only if they change for the same reason.
- **Where it shows up here:** the two tables, and a separate `COMPARE` in `bills.ts`. "Latest" means the newest day for transactions, but the earliest day of the month for bills.
- **Why it helps:** each table can change without breaking the other.
- **Trade-off / alternative:** the row styles are repeated, and so is a fix to them.

# T3 · Budgets

## Summary

T3 introduces data the user can change. Every change is an **action** handled by one pure **reducer**, and the result is saved in `localStorage`, which is checked on the way back in. On top of that come the reusable parts of every form in the app: a modal on the native `<dialog>`, a menu, a text field and validation that returns a **result** instead of throwing. The donut chart is plain SVG.

## The Flow

```
localStorage ── parseStored() ── valid? ──► finance.state   (otherwise: the seed)
                                                │
     ┌──────────────────────────────────────────┴───────────┐
     ▼                                                      ▼
 Budgets page: spent = spentByCategory(...)          BudgetForm (in a Modal)
 donut, summary, cards                                      │ submit
     ▲                                                      ▼
     │                                    validateBudget() ── errors → shown, first field focused
     │                                                      │ ok
     └── new state ◄── financeReducer(state, action) ◄── finance.dispatch(action) ──► saved
```

1. `finance.svelte.ts` loads the saved state, or the seed when there is none or it is broken.
2. The page derives what was spent and passes it to the donut, the summary and the cards.
3. The user opens a form and submits. Validation gives either a trusted value or messages.
4. `dispatch()` runs the reducer, replaces the state and saves it. Every page that reads it updates.
5. The modal closes, the browser returns the focus, and the live region says "Groceries budget added."

## Files Changed

- [finance.ts](docs/guru/personal-finance-app/src/lib/finance.ts) (new): the reducer and `parseStored()`.
- [finance.svelte.ts](docs/guru/personal-finance-app/src/lib/finance.svelte.ts) (new): the reactive state and the storage.
- [budgets.ts](docs/guru/personal-finance-app/src/lib/budgets.ts) (new): spending, latest transactions, donut arcs.
- [validate.ts](docs/guru/personal-finance-app/src/lib/validate.ts) (new): form rules and messages.
- [Budgets.svelte](docs/guru/personal-finance-app/src/pages/Budgets.svelte) (new): the page, which owns the open modal.
- **Generic components** (new): `Modal`, `TextField`, `ActionMenu`, `Button`, and `ConfirmDelete` (renamed `ConfirmModal` in T5). They know nothing about budgets.
- **Budget components** (new): `Donut`, `SpendingSummary`, `BudgetCard`, `BudgetForm`.
- [Select.svelte](docs/guru/personal-finance-app/src/components/Select.svelte) (modified): color dots, disabled options and an error message.
- `types.ts`, `constants.ts`, `routes.ts`, `App.svelte`, `Icon`, `Avatar` (modified): small additions for the page.
- `budgets.test.ts`, `finance.test.ts` and `tests/e2e/budgets.spec.ts` (new).

## Code Walkthrough

### The reducer

- Where: [finance.ts:27-49](docs/guru/personal-finance-app/src/lib/finance.ts#L27-L49)

```ts
case 'budget/add':
  if (clashes(budgets, action.budget)) return state;
  return { ...state, budgets: [...budgets, action.budget] };
```

- A reducer is a function `(state, action) => newState`. It never changes what it receives.
- An impossible action returns **the same object**. `dispatch()` then sees `next === this.#state` and skips the save, and tests can check it with `toBe`.
- `Action` is a **discriminated union**: inside `case 'budget/add'`, TypeScript knows `action.budget` exists.

### Reactive state around it

- Where: [finance.svelte.ts:24-38](docs/guru/personal-finance-app/src/lib/finance.svelte.ts#L24-L38)

```ts
dispatch(action: Action) {
  const next = financeReducer(this.#state, action);
  if (next === this.#state) return;
  this.#state = next;
  save(next);
}
```

- `#state` is private with a public getter, so a component can read the state but can only change it through an action.
- `$state.raw` is enough because the reducer always returns a new object. Plain `$state` would wrap everything in proxies for no benefit.
- Storage can be blocked or full, so reading and writing are in `try/catch`. The app then works, but forgets.

### Never trust what you saved

- Where: [finance.ts:151-172](docs/guru/personal-finance-app/src/lib/finance.ts#L151-L172)
- `JSON.parse` returns `any`, so the result is stored as `unknown` and has to earn its type. **Type guards** (`isBudget`, `isPot`) check each part, and then duplicates are refused.
- Without this, an old version's data or a hand edit would crash the app on every visit, and a reload wouldn't help.
- **The trade-off:** one bad value discards everything. That is simple and safe for a demo. A real app would try to repair or migrate it.

### Spending, and the odd case of -0

- Where: [budgets.ts:8-17](docs/guru/personal-finance-app/src/lib/budgets.ts#L8-L17)
- It adds `Math.abs(amount)`. Negating the final sum looks shorter, but with no spending it gives `-0`, which can print as "-$0.00".

### A donut from dashed circles

- Where: [Donut.svelte:18-32](docs/guru/personal-finance-app/src/components/Donut.svelte#L18-L32), [budgets.ts:34-42](docs/guru/personal-finance-app/src/lib/budgets.ts#L34-L42)

```svelte
pathLength="1"
stroke={themeColor(theme)}
stroke-dasharray={`${length} 1`}
stroke-dashoffset={-start}
```

- Each segment is a **whole circle** that shows one dash. `pathLength="1"` says "measure this circle as 1", so a budget that is 20% of the total is a dash of `0.2`. No trigonometry and no radius in the math.
- The SVG is `aria-hidden`, because the list beside it gives the same data as text.

### A modal on the native dialog

- Where: [Modal.svelte:19-49](docs/guru/personal-finance-app/src/components/Modal.svelte#L19-L49)
- `showModal()` gives a lot for free: focus stays inside, the page behind is inert, Escape closes it, and the focus returns to the opener.
- There is **one way out**. Every button calls `dialog.close()`, and only the browser's `close` event tells the parent. Removing the component directly would skip the focus return.
- The `<dialog>` is a transparent layer over the whole screen with the white panel inside it. A dropdown can then reach past the panel without being cut off.
- A click on the backdrop closes it only if the press **starts and ends** there. Otherwise, selecting text and letting go outside would throw the form away.

### Forms: errors are derived too

- Where: [BudgetForm.svelte:42-65](docs/guru/personal-finance-app/src/components/BudgetForm.svelte#L42-L65), [validate.ts:18-38](docs/guru/personal-finance-app/src/lib/validate.ts#L18-L38)

```ts
let submitted = $state(false);
const result = $derived(validateBudget(fields, others));
const errors = $derived(submitted && !result.ok ? result.errors : {});
```

- The form is always being validated, but messages show only after the first submit. After that they follow every key, so they disappear the moment the value is right.
- `await tick()` waits for the message to be in the page **before** focusing the field. Otherwise a screen reader would read the field without its error.

### A menu is not a select

- Where: [ActionMenu.svelte:19-69](docs/guru/personal-finance-app/src/components/ActionMenu.svelte#L19-L69)
- In the select, the focus stays on the button. In a menu, the **real focus moves** from item to item. They look alike, but they are two different ARIA patterns with different key rules.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `<dialog>` + `showModal()` | Modal.svelte | Focus, inert page and Escape handled by the browser. |
| `localStorage` | finance.svelte.ts | Keeps the changes without a backend. The key has a version (`:v1`) for future formats. |
| Type guards (`value is Budget`) | finance.ts | Checks at run time that also inform TypeScript. |
| SVG `stroke-dasharray` + `pathLength` | Donut.svelte | A donut chart without a library. |
| `$bindable` | TextField.svelte | Lets a parent write `bind:value`. |
| `$props.id()` | Modal, Select, TextField | A unique id per instance, for labels and descriptions. |
| `untrack()` | BudgetForm.svelte | Reads the first values once. After that the fields belong to the user. |
| `aria-invalid`, `aria-describedby` | TextField.svelte | Ties the message to its field. |
| `inputmode="decimal"` | TextField.svelte | The number keyboard on phones, without the problems of `type="number"`. |
| `style:` directive | cards, bars | Theme colors are data, so they are applied as values and not as class names. |

## Patterns & Principles

### Reducer

- **What it is:** all changes go through one pure function that receives the state and an action.
- **Where it shows up here:** `financeReducer()`.
- **Why it helps:** the rules are in one place, each change has a name, and a test needs no browser.
- **Trade-off / alternative:** more ceremony than methods on a class. It pays off in T4, when one action must change two things together.

### Result type instead of exceptions

- **What it is:** a function returns `{ ok: true, value }` or `{ ok: false, errors }`.
- **Where it shows up here:** `Validation` in `validate.ts`.
- **Why it helps:** TypeScript won't let you read `value` before checking `ok`. A wrong amount is normal, not exceptional.
- **Trade-off / alternative:** `throw` is better for real bugs, like the unknown category in `seed.ts`.

### Composition

- **What it is:** build specific things from generic parts.
- **Where it shows up here:** `BudgetForm` = `Modal` + `Select` + `TextField` + `Button`.
- **Why it helps:** T4 built two pot forms and a confirmation, and only `Button` needed a small change.

# T4 · Pots

## Summary

T4 is about one rule: **money only moves**. Whatever leaves the balance arrives in a pot, and the reverse. The reducer changes both in a single step, and a test checks that the sum never changes. The page adds progress cards and a form that **previews** the result while you type.

## The Flow

1. "+ Add Money" opens `PotMoneyForm` for that pot.
2. Each key runs `validateDeposit()`. If the amount would be accepted, the preview shows the new total, bar and percentage. If not, the preview stays at the current amount.
3. Submitting dispatches `pot/deposit`. The reducer lowers the balance and raises the pot in the **same** returned object.
4. The state is saved, the modal closes, and the live region says "$400.00 added to Savings."
5. Deleting a pot returns its money to the balance, and the message says how much.

## Files Changed

- [finance.ts](docs/guru/personal-finance-app/src/lib/finance.ts) (modified): five pot actions, and the checks for stored pots.
- [validate.ts](docs/guru/personal-finance-app/src/lib/validate.ts) (modified): `validatePot`, `validateDeposit`, `validateWithdrawal`.
- [pots.ts](docs/guru/personal-finance-app/src/lib/pots.ts) (new): percentages and comparing names.
- [Pots.svelte](docs/guru/personal-finance-app/src/pages/Pots.svelte) (new): the page and its modals.
- [PotCard.svelte](docs/guru/personal-finance-app/src/components/PotCard.svelte), [PotProgress.svelte](docs/guru/personal-finance-app/src/components/PotProgress.svelte), [PotForm.svelte](docs/guru/personal-finance-app/src/components/PotForm.svelte), [PotMoneyForm.svelte](docs/guru/personal-finance-app/src/components/PotMoneyForm.svelte) (new).
- `Button`, `types.ts`, `routes.ts`, `App.svelte` (modified): small additions.
- `finance.test.ts` (modified) and `tests/e2e/pots.spec.ts` (new, on a phone-sized screen).

## Code Walkthrough

### Two changes, one step

- Where: [finance.ts:76-96](docs/guru/personal-finance-app/src/lib/finance.ts#L76-L96)

```ts
return {
  ...state,
  balance: balance - amount,
  pots: replacePot(pots, { ...pot, total: pot.total + amount }),
};
```

- With two separate updates, a mistake or a crash between them would create or destroy money. One returned object makes the change **atomic**: both happen or neither does.
- `balance + all pots` is an **invariant**. The unit test calculates it before and after each action.

### Guards that say what is valid

- Where: [finance.ts:109-111](docs/guru/personal-finance-app/src/lib/finance.ts#L109-L111)

```ts
function isCents(value: unknown, minimum: number): value is number {
  return Number.isSafeInteger(value) && (value as number) >= minimum;
}
```

- The obvious guard, `if (amount <= 0) return state`, lets `NaN` through, because every comparison with `NaN` is false. Half cents would pass too. Describing what is **allowed** refuses everything you didn't think of.
- The same function checks stored data, so the app and the storage follow the same rule.

### The id comes from outside

- Where: [Pots.svelte:23-32](docs/guru/personal-finance-app/src/pages/Pots.svelte#L23-L32)
- A new pot needs an id, and `Date.now()` gives a different answer each time. It is called in the page and passed in the action, so the reducer stays **pure**.

### One message, the useful one

- Where: [validate.ts:81-97](docs/guru/personal-finance-app/src/lib/validate.ts#L81-L97)
- A deposit has two limits: the balance and what is left to the target. The message names the **tighter** one, because an amount that respects it respects both.

### The live preview

- Where: [PotMoneyForm.svelte:39-60](docs/guru/personal-finance-app/src/components/PotMoneyForm.svelte#L39-L60)

```ts
const amount = $derived(result.ok ? result.value : 0);
const newTotal = $derived(kind === 'deposit' ? pot.total + amount : pot.total - amount);
```

- The preview and the submit use the **same** validation result, so the preview can never show something the form would refuse.
- One form serves both directions. Its texts are data in a `TEXT` table, and only the sign and the color change.
- `PotProgress` receives a **list of bars** (what stays, what moves) instead of props like `isAdding`. It just draws what it is given.

### A percentage that doesn't lie

- Where: [pots.ts:16-19](docs/guru/personal-finance-app/src/lib/pots.ts#L16-L19)
- 99.999% rounds to "100.00%" while money is still missing. The text stops at 99.99% until the target is really reached.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `Number.isSafeInteger` | finance.ts | Refuses `NaN`, `Infinity`, decimals and numbers too big to be exact, in one check. |
| `$derived.by` | PotMoneyForm.svelte | A derived value that needs several lines. |
| `role="progressbar"` + `aria-valuetext` | PotProgress.svelte | Reads "$159.00 of $2,000.00" instead of "8 percent". |
| `aria-live="polite"` | PotProgress.svelte | Announces the new amount while typing. |
| `maxlength` + a live hint | PotForm.svelte | "16 characters left", tied to the field with `aria-describedby`. |

## Patterns & Principles

### Invariants

- **What it is:** something that must be true after every operation.
- **Where it shows up here:** balance plus pots is constant, and a pot never goes over its target.
- **Why it helps:** one property test covers many cases, even actions added later.
- **Trade-off / alternative:** an invariant needs a single door for changes. The reducer from T3 is what makes it possible.

### Defense in depth

- **What it is:** check in more than one layer, each for its own reason.
- **Where it shows up here:** the button is disabled for an empty pot, the form explains the problem, the reducer refuses, and `parseStored()` checks again.
- **Why it helps:** the form helps people, and the reducer catches bugs.
- **Trade-off / alternative:** rules can drift apart. `sameName()` and `isCents()` are shared to prevent it.

# T5 · Overview, polish and showcase

## Summary

The Overview adds almost no logic: it reads what the other pages already calculate. That is the reward for deriving everything. The rest of the ticket is about quality: a demo data reset, an upper limit for amounts, shared modal code, and an audit that found problems no unit test would. The new CSS idea is the **container query**.

## The Flow

1. `#/`, and any unknown hash, now opens the Overview, because it is first in `PAGES`.
2. It reads `finance.state` for the balance, budgets and pots. It works out bills and latest transactions once, because those never change.
3. "Reset demo data" opens a confirmation and dispatches `reset`. The reducer returns the seed, which is saved like any other change.

The whole app is now one loop:

```
 URL ───────────► router.route ──────┐
 data.json ─────► transactions ──────┼──► $derived ──► pages
 localStorage ──► finance.state ─────┘                   │
       ▲                ▲                                │ user acts
       │                │                                ▼
       └──── save ◄── reducer ◄── action ◄── validate ◄── form
```

## Files Changed

- [Overview.svelte](docs/guru/personal-finance-app/src/pages/Overview.svelte) (new): the page.
- [SectionLink.svelte](docs/guru/personal-finance-app/src/components/SectionLink.svelte) and [LegendItem.svelte](docs/guru/personal-finance-app/src/components/LegendItem.svelte) (new): markup taken out of `BudgetCard`, now used by both.
- [modal.svelte.ts](docs/guru/personal-finance-app/src/lib/modal.svelte.ts) (new): what Budgets and Pots repeated about their modals.
- `ConfirmDelete` → [ConfirmModal.svelte](docs/guru/personal-finance-app/src/components/ConfirmModal.svelte) (renamed): its title and button are now props, so the reset can use it.
- [Footer.svelte](docs/guru/personal-finance-app/src/components/Footer.svelte) (modified): the reset button.
- [finance.ts](docs/guru/personal-finance-app/src/lib/finance.ts), [validate.ts](docs/guru/personal-finance-app/src/lib/validate.ts), [constants.ts](docs/guru/personal-finance-app/src/lib/constants.ts), [money.ts](docs/guru/personal-finance-app/src/lib/money.ts) (modified): the `reset` action and the amount limit.
- [budgets.ts](docs/guru/personal-finance-app/src/lib/budgets.ts) (modified): `totalSpent()`, used by both donuts.
- [app.css](docs/guru/personal-finance-app/src/app.css) and several components (modified): the bottom nav's height as a variable, and high-contrast fixes.
- `finance.test.ts`, `routes.test.ts` and the three browser tests (modified).
- `README.md`: the project's row.

## Code Walkthrough

### Components that look at their own width

- Where: [Overview.svelte:68-93](docs/guru/personal-finance-app/src/pages/Overview.svelte#L68-L93), [Overview.svelte:118-131](docs/guru/personal-finance-app/src/pages/Overview.svelte#L118-L131)

```svelte
<div class="@container mt-5">
  <div class="grid items-center gap-5 @lg:grid-cols-[minmax(15.4375rem,max-content)_minmax(0,1fr)]">
```

- The sidebar is 300px or 88px wide, so at the same window width a card can be wide or narrow. A **media query** can't see the difference. `@container` makes the card the reference, and `@lg:` means "when *this box* is at least 32rem wide".
- The balance uses `min(2rem, 19cqi)`. `cqi` is 1% of the container's width, so the amount shrinks a little on narrow cards instead of breaking.
- **A bug found in review:** the donut's column was `minmax(0, 1fr)`, so a very long amount pushed the legend over the ring. `0` as a minimum is right for text, which can wrap. For a fixed-size item the minimum is the item's size: `minmax(15rem, 1fr)`.

### Shared modal logic

- Where: [modal.svelte.ts:5-39](docs/guru/personal-finance-app/src/lib/modal.svelte.ts#L5-L39)

```ts
onclose = () => {
  this.#current = null;
  this.#announcement = this.#result;
```

- Three places needed the same thing: remember which modal is open, announce the result **after** closing (a screen reader can't hear the page behind a modal), and rescue the focus when the opener is gone or disabled.
- It was written twice in T3 and T4, and extracted at the third use. By then it was clear which parts are really common.
- `onclose` is an **arrow function property**, so `this` is still right when it is passed around as `onclose={modal.onclose}`.

### Reading digits and allowing amounts are two jobs

- Where: [validate.ts:47-51](docs/guru/personal-finance-app/src/lib/validate.ts#L47-L51), [finance.ts:114-116](docs/guru/personal-finance-app/src/lib/finance.ts#L114-L116)
- `parseAmount()` only answers "what number is this?". How much is *too* much depends on the field, so it belongs to the validation, with its own message. The same limit is checked in stored data.

### Focus hidden under the nav

- Where: [app.css:61-75](docs/guru/personal-finance-app/src/app.css#L61-L75)

```css
/* Tab scrolls a control into view: this keeps it from stopping under the nav */
scroll-padding-bottom: calc(var(--bottom-nav) + 1rem);
```

- On phones, Tab could stop on a button that was *behind* the fixed bottom nav. For the browser it was in view. `scroll-padding` tells it which part of the screen is covered (WCAG 2.4.11, Focus Not Obscured).
- The nav's height is now one variable, used here and for the page's bottom padding.

### High-contrast mode

- Where: [LegendItem.svelte](docs/guru/personal-finance-app/src/components/LegendItem.svelte), [PotProgress.svelte:32-40](docs/guru/personal-finance-app/src/components/PotProgress.svelte#L32-L40), [Sidebar.svelte:52-59](docs/guru/personal-finance-app/src/components/Sidebar.svelte#L52-L59)
- Windows high contrast replaces every background color. The progress bars and color dots vanished, and the *transparent* borders of the inactive nav links became visible, so every page looked selected.
- `forced-color-adjust: none` keeps a color where the color **is the information**. Everything else gets a border or a system color like `Highlight`, so the user's choice is respected.
- The automatic audit (axe) reported none of this. Only looking at screenshots did.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| Container queries (`@container`, `cqi`) | Overview.svelte | Layout that depends on the box and not on the window. |
| `grid-auto-flow: column` | Overview.svelte | Fills the pots by column, as in the design. The reading order doesn't change. |
| `scroll-padding` | app.css | Keeps focused controls out from under the fixed nav. |
| `forced-colors`, `forced-color-adjust` | many components | Support for high-contrast mode. |
| `aria-label` that starts with the visible text | SectionLink.svelte | "See Details: Pots" is unique, and voice control still finds "See Details". |
| Generic class (`ModalState<Kind>`) | modal.svelte.ts | Each page keeps its own typed list of modals. |

## Patterns & Principles

### DRY, at the third repetition

- **What it is:** each rule lives in one place. The **rule of three** says to wait until you have seen it three times.
- **Where it shows up here:** `ModalState`, `SectionLink`, `LegendItem`, `totalSpent()`.
- **Why it helps:** both donuts must show the same number, and now they can't differ.
- **Trade-off / alternative:** compare T2, where the two tables stayed separate. The question is whether they change for the same reason.

### Build the summary last

- **What it is:** order the work so each part can use finished ones.
- **Where it shows up here:** Overview reuses `buildBills`, `summariseBills`, `queryTransactions`, `Donut` and the reducer.
- **Why it helps:** the page is mostly layout. Built first, it would have needed fake numbers and a rewrite.

# Tooling & Commands

This is a **build-step** project. The source lives in `docs/guru/personal-finance-app/`, and Vite builds it into `dist/`, which is committed because Netlify runs no build. "Project folder" below means that folder. Node.js 24 LTS or newer is assumed.

## Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest personal-finance-app -- --template svelte-ts --no-interactive --no-immediate` | `docs/guru/` | Scaffolds Svelte + TypeScript without questions. The lone `--` passes the flags on to the scaffolder. |
| Delete the scaffold's `.gitignore`, `README.md`, `.vscode/` and demo files | project folder | Its `.gitignore` ignores `dist`, which must be committed here. |
| `npm install` | project folder | Installs the template's packages (`svelte`, `vite`, `typescript`, `svelte-check`) into `node_modules/`. |
| `npm install -D tailwindcss @tailwindcss/vite` | project folder | **Dev:** Tailwind v4 and its Vite plugin. |
| `npm install -D vitest @playwright/test oxlint @types/node` | project folder | **Dev:** unit tests, browser tests, the linter, and Node's types for the config files. |
| `npx oxlint --init` | project folder | Creates `.oxlintrc.json`. |
| `npx playwright install chromium` | project folder | Downloads the browser for the tests. Once per machine, outside the repo. |
| Copy the starter's `data.json`, icons, font and avatars | project folder | The avatars go to `public/`, at the paths that `data.json` already uses. |
| Add `!` rules to the root `.gitignore` | repo root | The repo ignores every `*.json`, so `package.json`, `package-lock.json`, `tsconfig*.json`, `.oxlintrc.json` and `src/data/data.json` must be let back in. |
| `git check-ignore -v --no-index <path>` | repo root | Shows which rule decides a path. `!` means it will be committed. |

There are **no runtime packages**: every dependency is dev-only. Svelte is a compiler, so the small part of it that the app needs ends up inside the bundle.

## Everyday commands (run the project)

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | project folder | After a clone: restores `node_modules/`. |
| `npm run dev` | project folder | Dev server with hot reload at `http://localhost:5173`. |
| `npm run lint` | project folder | Oxlint: finds likely bugs, fast enough to run at every step. |
| `npm run check` | project folder | `svelte-check` checks the types and accessibility of the components, and `tsc` checks the config and test files. |
| `npm run build` | project folder | Runs `check`, then writes `dist/`. Commit the result. |
| `npm run preview` | project folder | Serves `dist/` at `http://localhost:4285`. |
| `npx serve docs` | repo root | Serves the whole showcase. Open `/guru/personal-finance-app/dist/`, then a deep link such as `/guru/personal-finance-app/dist/#/transactions?category=bills`. |

## Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | project folder | Vitest in watch mode, while you code. |
| `npm run test:run` | project folder | Runs the 7 unit tests once. |
| `npx vitest run src/lib/bills.test.ts` | project folder | Runs one file. Add `-t "bills"` to choose by name. |
| `npm run test:e2e` | project folder | Builds, serves the build and runs the 3 browser tests. |
| `npx playwright test pots` | project folder | Runs one browser test file. Add `--headed` to watch it, or `--ui` to step through it. |

Unit tests sit next to the code (`src/lib/*.test.ts`), and browser tests are in `tests/e2e/`. On Windows, start Vitest from a path with an uppercase drive letter (`C:\`). From `c:\` it fails with "failed to find the current suite".

**What each tool does here:**

- **Vite** in dev serves each file as the browser asks for it, with hot reload. The build bundles and minifies everything and puts a hash in the file names, so browsers can cache them forever. `base: './'` makes the asset URLs relative. Without it, `/assets/...` would be looked up at the root of the site and not under the sub-path.
- **Svelte's compiler** turns each component into plain JavaScript that updates exactly the parts that changed.
- **Tailwind** scans the source and generates only the classes it finds. The config is in `app.css`.
- **Vitest** uses the same config as Vite. `environment: 'node'` is enough, because only pure functions are unit-tested.
- **Playwright's `webServer`** runs the build and the preview before the tests, so they check the **production build**. If a preview is already running on port 4285 it is reused, so stop it after changing code.
- **Oxlint** does the job of ESLint, much faster.

# Wrap-up

## Possible Improvements

- **Share the submit logic of the three forms** (DRY). `BudgetForm`, `PotForm` and `PotMoneyForm` repeat `submitted`, the derived errors, `await tick()` and focusing the first invalid field. That is three uses, so by the rule of three it is time to extract it.
- **Let the reducer check the amount limit** (defense in depth). The forms and `parseStored()` refuse more than $999,999,999.99, but the reducer accepts it. The next load would then find the saved data invalid and start from the seed.
- **Repair saved data instead of discarding it** (graceful degradation). One bad budget resets everything. `parseStored()` could keep the valid parts, or move old data to a new format using the version in the key.
- **Sync two open tabs** (single source of truth). Today the last tab to save wins. Listening to the `storage` event in `finance.svelte.ts` and loading the new state would fix it.
- **Run the accessibility audit as a test** (automation). It was run by hand in T5. Adding `@axe-core/playwright` to the existing browser tests would catch regressions, although not the high-contrast problems.
