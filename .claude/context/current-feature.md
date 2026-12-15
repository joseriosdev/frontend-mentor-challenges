# Current Feature: Frontpage Feed Reader · T4 Bookmarks, search and layouts

## Status

Not Started

## Project

- Spec: `.claude/specs/advanced_frontpage_feed_reader.md`
- Ticket: T4 of 5 · Branch: `feature/frontpage-feed-reader-t4-saved-search-layouts`
- Source folder: `docs/advanced/frontpage-feed-reader/` (+ repo-root `netlify.toml`)
- Deploy folder: `docs/advanced/frontpage-feed-reader/dist/` (committed); function deployed by Netlify from `docs/advanced/frontpage-feed-reader/netlify/functions/`
- Tech: React 19 · TypeScript · SCSS Modules · Netlify Function · Category: Build step

## Goals

- Bookmarks: "Save"/"Saved" (`aria-pressed`) from the list and the reader; the Saved link in the nav shows the count; `#/app/saved` (Saved · Frontpage) sorts by date saved or published, searches within, removes; an item whose feed was removed stays saved
- Search: the search box in the top bar (full field from `md`, icon that expands on mobile), "/" focuses it; `#/app/search?q=&feed=&category=&range=` (Search: q · Frontpage) shows "N results for "q"" with every word highlighted in `<mark>`; special characters (`c++`) don't crash; feed, category and date filters narrow results; results in < 500 ms; a helpful no-results state; the last 5 recent searches show when the query is empty and can be cleared
- Layouts: a `<fieldset>` segmented control (Comfortable / Cards / Compact) in every list toolbar, one global setting persisted in prefs (default Comfortable); switching is instant and survives a reload
- Cards: 1 / 2 / 3 columns at 375 / 768 / 1440px (the list widens to 80rem in Cards at `xl`); feeds without images show the source block; images reserve their box with `aspect-ratio` (no CLS)
- Compact rows: one line, 2.5rem (2.75rem / 44px on touch): dot · letter tile · title (ellipsis) · source (from `md`) · time; no excerpt; only the bookmark action, from `md`
- `npm run lint`, `npm run typecheck` clean; the 7 unit tests still pass
- Browser tests 1-3 pass (`npm run test:e2e`): test 3 without the settings part (added in T5): Cards layout, search "container" with `<mark>`, save the first result, Saved count 1, and after a reload the card grid and the saved item remain
- The production build works from `/advanced/frontpage-feed-reader/dist/` under `netlify dev`

## Steps

- [ ] T4.1 `frontpage feed reader (T4): bookmarks with saved view, count, sort and search within` · check: saving from list and reader updates the nav count; Saved sorts by date saved/published; search-within filters; an item whose feed was removed stays saved
- [ ] T4.2 `frontpage feed reader (T4): search with highlights, filters, recent searches and no results state` · check: "/" focuses search; "container queries" highlights both words; `c++` doesn't crash; feed/category/date filters narrow results; results in < 500 ms (Performance panel); helpful no-results state; recent searches listed and clearable
- [ ] T4.3 `frontpage feed reader (T4): layout switcher with compact list and card grid` · check: the three layouts switch instantly and persist on reload; cards are 1 / 2 / 3 columns at 375 / 768 / 1440px; feeds without images show the source block; compact rows are 44px tall on touch
- [ ] T4.4 `frontpage feed reader (T4): browser test 3 core and build` · check: `npm run test:e2e` passes tests 1-3; build clean

## Commands

Node.js 24 LTS. Run from `docs/advanced/frontpage-feed-reader/` unless noted.

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest frontpage-feed-reader -- --template react-ts --no-eslint --no-interactive --no-immediate` | `docs/advanced/` | Scaffolds React + TS with Oxlint, without questions or auto-install; then do the clean-up |
| 2 | `npm install` | project | Installs the template's dependencies |
| 3 | `npm install react-router idb dompurify lucide-react @fontsource-variable/inter @fontsource-variable/jetbrains-mono @fontsource/atkinson-hyperlegible` | project | Runtime libraries: router, IndexedDB wrapper, sanitizer, icons, fonts |
| 4 | `npm install -D sass` | project | Vite compiles `.scss` / `.module.scss` |
| 5 | `npm install -D vitest jsdom @playwright/test @types/node` | project | Unit tests, a DOM for the parser tests, browser tests, Node types |
| 6 | `npx oxlint --init` | project | Only if the template has no `.oxlintrc.json` |
| 7 | `npx playwright install chromium` | project | Chromium for Playwright, once per machine |
| 8 | Config edits + `netlify.toml` + root `.gitignore` | project / repo root | Spec section 4 config |
| 9 | Copy `data/sample-feeds.json` → `src/data/`, token values → `src/styles/_tokens.scss` | project | Starter files |
| 10 | `npm run dev` | project | Vite dev server at :5173, with the feed proxy plugin at `/api/frontpage/feed` |
| 11 | `npm run lint` / `npm run typecheck` | project | Oxlint / `tsc -b` with no emit |
| 12 | `npm test` / `npm run test:run` | project | Vitest watch / single run |
| 13 | `npm run test:e2e` | project | Playwright on the production build (proxy mocked, fixed clock), port 4280 |
| 14 | `npm run build` | project | `tsc -b && vite build` → `dist/` (committed) |
| 15 | `npm run preview` | project | Serves `dist/` at :4280 with the proxy plugin |
| 16 | `npx netlify-cli@latest dev --offline` | repo root | Netlify locally (docs/ + the real function) at :8888 → `/advanced/frontpage-feed-reader/dist/` |
| 17 | `npx serve docs` | repo root | Static showcase check (no function: feeds show "proxy unavailable") |
| 18 | `git check-ignore -v --no-index <path>` | repo root | Shows which ignore rule decides a path (seed JSON, node_modules, dist) |
| 19 | `npx lighthouse http://localhost:8888/advanced/frontpage-feed-reader/dist/ --only-categories=performance,accessibility,best-practices,seo --view` | repo root (row 16 running) | Lighthouse audit; targets Perf > 85, A11y > 90, BP > 90 |

## Notes

- **Product Challenge, frontend-only path:** no auth, no database service. IndexedDB (`idb`) stores feeds, categories, items, contents, readItems, bookmarks, prefs and meta. The 19 sample feeds are the seed (the `edgeCases` block is not seeded).
- **Feed proxy:** a zero-dependency Netlify Function `netlify/functions/feed.mts` → `server/feed-proxy.ts`, path `/api/frontpage/feed`, with the same handler mounted in Vite dev/preview by `server/vite-feed-proxy.ts`. The app calls the absolute path `/api/frontpage/feed?url=…`.
- **New repo-root `netlify.toml`** (`publish = "docs"`, functions directory, `node_bundler = "esbuild"`, `[dev] framework = "#static"`). **Before T1.2, check in the Netlify UI** that the site publishes `docs` with no build command.
- **Parsing in the browser** with `DOMParser`. Parser tests use `// @vitest-environment jsdom`, everything else runs in Node.
- **Routing:** `createHashRouter`; `/app/*` routes are lazy-loaded.
- **Styling:** SCSS Modules (camelCase classes), globals in `src/styles/`, abstracts emit no CSS, `mq()` mixin. Breakpoints `md 48rem`, `lg 64rem` (persistent sidebar), `xl 90rem` (3 card columns).
- **Tokens:** the starter's names. Tertiary text adjusted for AA: `#656D76` light, `#7D8590` dark. Six category colors `--cat-0…5`. Theme via `data-theme` / `data-contrast` / `data-motion` with `prefers-*` defaults.
- **Fonts:** Fontsource (Inter Variable, JetBrains Mono Variable, Atkinson Hyperlegible); Georgia is a system font.
- **No Co-Authored-By lines in commits** (CLAUDE.md).
- **Done in T1:** scaffold, feed proxy (function + Vite plugin), parser, fetch-status rules, library reducer, IndexedDB repository, landing page and a first plain list. The showcase card and README row already exist (added in T1's build), so T5.4 only updates them.
- **Done in T2:** app shell (top bar, sidebar, <dialog> drawer, announcer, route focus), Comfortable list with day groups, filters, sort and paging, read state with undo and tab sync, sanitized reader view with prev/next, feed error states with backoff retries and health indicators, browser test 1. Reusable for T3: `HealthBadge`, `healthLabel()`/`feedHealth()`, `retryFeed`/`refreshAll` via the outlet context, `useAnnounce`, `useUndoToast`, `EmptyState`, the `Drawer` <dialog> pattern (for ConfirmDialog), `tests/e2e/mock-proxy.ts` (`DEAD_URL` already answers 404).
- **Done in T3:** Manage feeds route (`#/app/feeds`, `#add` focus), add feed with URL normalizing and duplicate checks, health dashboard, feed rows with inline edit / retry / remove (ConfirmDialog), category manager (create, rename, reorder, delete with reassignment), restore sample feeds, browser test 2. Reusable for T4: `ConfirmDialog`, `withUserFields`, `existingCategoryId`, the `getState` ref in `LibraryProvider` actions, `NEW_FEED_URL` in `mock-proxy.ts`. Bookmarks already outlive their feed (removing a feed keeps them).
- **Later tickets:** T4 bookmarks, search and layouts, T5 accessibility settings and ship.
- **Open questions:** none blocking; spec section 15 holds the assumptions.
- **Reader sanitizing:** DOMPurify (installed in T1) in `lib/sanitize.ts`; Assumption 6: the title opens the reader only when `hasFullContent`, otherwise the original.
- **Refresh policy (Assumption 4):** refresh on dashboard open if older than 15 min, plus manual Refresh/Retry; no timed auto-refresh. Keep 200 items per feed (Assumption 5).
- **Lint warnings carried from T1:** resolved in T2.1: `jsx-a11y/no-redundant-roles` and `prefer-tag-over-role` are off in `.oxlintrc.json`.
- **T2 decisions and deviations** (for review/explain):
  - A minimal `PrefsProvider` (sort, sidebarCollapsed, collapsedCategories) landed in T2.1; T4/T5 extend it. `collapsedCategories` instead of the spec's `expandedCategories`, so new categories start open.
  - Sidebar link names are one `aria-label` built by `navLabel()` ("Frontend, 14 unread"; problem feeds add their health): names computed from hidden spans got a stray space.
  - The list actions are `role="group"`, not `role="toolbar"` (that role promises arrow-key navigation). Read toggles change their name instead of using `aria-pressed`. "Mark all read in Frontend" starts with its visible words (WCAG 2.5.3) rather than the spec's "Mark all in Frontend as read".
  - First visit keeps the skeleton until every feed of the list has answered once: streaming gave CLS 3.0, now 0.
  - Web Lock per feed (`frontpage-feed:<id>`), re-reading the feed inside the lock, instead of one global refresh lock. `refreshAll`/`retryFeed` reach routes through the outlet context.
  - `listViewed` now carries `{ ids, path, title }` (`lastList`), for prev/next and "Back to …"; scroll position + pages restored from a module-level map.
  - Lint rules `jsx-a11y/no-redundant-roles` and `prefer-tag-over-role` turned off (`role="list"` is the Safari workaround; `<output>` is wrong for live regions).
  - Search box, add-feed and settings links, Saved and Manage feeds links are not in the shell yet: they arrive with their routes (T3-T5).
- **Live data notes (Dec 2026):** Figma Blog and Netlify Blog seed URLs now return 404 (shown as errors; fix in T3 with feed editing). The Pragmatic Engineer feed now ships 7-14k chars of article HTML, so its items open the reader (the `hasFullContent` rule follows the data; the spec assumed excerpt-only). Hugging Face sends 900+ items per fetch (pruned to 200).
- **Review fixes (commit `09da133`, after `/feature review`):** Refresh and "Mark all read" use `aria-disabled` instead of `disabled`, because disabling the focused button sent keyboard focus to `<body>`. "Back to …" with nothing stored to restore (after a reload or a direct link) scrolls to the top and focuses the list `h1`. The announcer has one timer per live region, so a polite message can't cancel a pending assertive one. The reader's sanitize `useMemo` depends on `link`/`hasFullContent`, not the whole item.
- **T3 decisions and deviations** (for review/explain):
  - Two writers per feed: the user owns `customTitle`/`categoryId`, fetching owns the rest (`withUserFields`). Applied in the reducer and inside the save transactions, so a fetch that lands after an edit can't undo it, and one that lands after a remove can't bring the feed back. `feedUpdated` is now a patch `{ id, patch }`; `putFeed` became `patchFeed` / `saveFetchFailure`.
  - Add feed: `normalizeFeedUrl` + `feedKey` (scheme, www, case and trailing slash don't make another feed), duplicate check before and after the fetch (redirects), `checkFeed` returns a Result, `db.addFeed` re-checks the unique url index inside its transaction. The form uses `noValidate` so our linked message replaces the browser tooltip. Extra wordings for kinds the spec doesn't word (timeout, network, blocked…).
  - `useRouteFocus` steps aside for URL fragments (`#add`): the page focuses its own target (a parent's effects run after its children's).
  - ConfirmDialog: `<form method="dialog">` + `returnValue`, Cancel focused first, one dialog per page (not per row: confirming removes the row). Destructive button text uses `--color-on-accent` (white fails AA on the dark theme's red).
  - Focus after Save/move/remove/delete is restored by id or to the section h2 (moving a row to another group remounts it).
  - Category actions read the latest state through a ref synced in a layout effect, and persist what `libraryReducer` returns. One justified `react/refs` disable.
  - New category color = least used, starting after the newest's. Names validated case-insensitively; "Uncategorized" reserved.
  - Restore sample feeds: `restoreSampleFeeds` (seed + reload); `useFeedRefresh` fetches feeds that appear never fetched, each id queued once (stacked runs would break the 4-at-a-time limit).
  - The categories list is an `<ol>` (order is the content). Feed rows use CSS `subgrid` from md for table-like columns.
  - No new unit tests: the 7 allowed are used; validate-url and category rules are covered by browser test 2 and the T3 checks.
- **T3 review fix (commit `c41a4c7`):** a form kept the id of a category deleted while it was open (same page or another tab), and the feed saved with it belonged to no group, so it vanished from the sidebar and the feeds list. The forms now derive the selected category from the current list (`existingCategoryId`, missing = Uncategorized) and `editFeed` re-checks against the latest state. Remaining tiny window: a category deleted during the add-feed fetch.

## History

<!-- Completed features, append only -->
- 2026-12-10 typing speed test (React · TypeScript · Vite, build step): pure useReducer with impure values passed in actions, drift-free timer (Date.now() reference + latest-ref hook), derived state, CSS Modules mobile first, accessible listbox dropdown and radio pills, localStorage with validation, Vitest unit tests, committed dist/ build with relative base
- 2026-12-10 calculator app (Angular 22 · TypeScript · signals, build step): pure reducer + two-pass precedence evaluator (no eval), signal store in a root service with computed display values, presentational vs container components with input()/output(), attribute-selector component (button[appKey]), themes as CSS custom properties on data-theme with prefers-color-scheme + localStorage and a no-flash inline script, radio-group theme switch, host keydown listener with a keyboard adapter, live region for screen readers, Vitest unit tests + Playwright e2e on the dist/ build, first ticket-based workflow (7 step commits)
- 2026-12-10 sunnyside agency landing page (Angular 22 · TypeScript · SASS, build step): SASS module system (@use, partials that output CSS loaded once vs mixin-only partials safe in every component, includePaths), tokens in two layers (CSS custom properties at runtime, Sass breakpoint map + mq() mixin), mobile-first grid with grid-template-areas, minmax(0, 1fr) vs 1fr min-content trap, aspect-ratio vs stretch (row-driven height), art direction with <picture>/<source media>, custom properties crossing Angular's emulated encapsulation, pure menuReducer + signal store with matchMedia cleanup via DestroyRef, accessible disclosure menu (aria-expanded, Escape returns focus), hover inside @media (hover: hover), WCAG contrast fixes for small text, content as typed data, Vitest + Playwright on the dist/ build
- 2026-12-11 product list with cart (SolidJS 2 · TypeScript · Tailwind v4 · SCSS, build step): fine-grained reactivity (components run once, lazy prop reads), createStore + reconcile by id, createMemo derived state, store + context provider exposing reads and actions, pure cart functions with cents math, normalized { id, quantity } lines, split createEffect syncing a native <dialog> (cancel/close events), flush() before focusing swapped elements, polite live region outside the inert page, <picture> art direction, Tailwind @theme tokens shared with SCSS through custom properties, cascade layers so utilities still win, Vitest + Playwright on the dist/ build
- 2026-12-14 multi-step form (Vue 3 · TypeScript · SASS, build step): Composition API with <script setup>, one composable owning reactive state + actions shared via provide/inject with a typed InjectionKey, computed derived pricing, pure validation/pricing functions unit-tested in Node, dynamic <component :is> step switching without a router, defineModel custom v-model, focus management (step h1 on mount, first invalid control after nextTick), accessible custom controls on native inputs (radio cards with :has(:focus-visible), appearance:none checkboxes, role=switch), Sass module system (@use/@forward abstracts emitting no CSS) with scoped SFC styles and CSS custom property tokens, sticky mobile nav, Vitest + Playwright on the dist/ build
- 2026-12-14 url shortening api (Svelte 5 · TypeScript · Tailwind v4, build step): runes ($state, $props, $effect cleanup) and a shared $state class in a .svelte.ts module, callback props instead of dispatch, pure core (URL validation with URL.canParse, is.gd adapter mapping HTTP-200 errors, defensive localStorage parsing with type guards) behind a thin shell, Result types instead of throwing, fetch with AbortSignal.timeout and CORS simple requests (no proxy), graceful degradation when storage is blocked, one copiedId as derived state for Copied!, clipboard API with a polite live region, accessible disclosure menu, Tailwind v4 CSS-first config (@theme tokens, @utility, aria-/data-/before: variants), flow-root and isolate layout tricks, Vitest + Playwright with page.route mocking on the dist/ build
- 2026-12-14 weather app T1 dashboard (React 19 · TypeScript · SCSS Modules, build step): pure parsers as adapters over Open-Meteo JSON (type guards from unknown), useReducer state machine whose states keep the request for Retry, exhaustive switch with never, AbortController per request with AbortError rethrown, geolocation raced against a timer with Berlin fallback, local times formatted via Date.UTC + timeZone UTC, units converted at render time from metric data, context provider with lazy localStorage init, useEffectEvent dismiss hook, menu button (roving focus) vs select-only combobox (aria-activedescendant, native Enter/Space click), key-based remount to reset state, Sass abstracts that emit no CSS with a mq() mixin, minmax(0, 1fr) and height-0 flex tricks, Vitest + Playwright on the dist/ build
- 2026-12-14 weather app T2 city search, challenge complete (React 19 · TypeScript · SCSS Modules, build step): pure geocoding adapter that keeps "failed" (null) apart from "no match" ([]), debounced suggestions in an effect whose cleanup clears the timer and aborts the request, derived loading status (answer for another query) instead of setState in the effect, combobox with list autocomplete (focus stays in the input, aria-activedescendant, onPointerDown preventDefault so blur does not win), blur as the single close point, submit mapped to fail / notFound / load actions, Retry completing the exhaustive switch, Playwright route mocks that answer by query and role-based locators for duplicated live-region text, real-API check from the sub-path
- 2026-12-15 frontpage feed reader T1 foundation (React 19 · TypeScript · SCSS Modules · Netlify Function, build step): zero-dependency serverless feed proxy shared by a Netlify Function and a Vite dev/preview plugin, SSRF guard (http(s) only, private hosts blocked), timeout + 5 MB body cap + in-memory rate limit + CDN cache headers, charset detection (BOM > header > XML prolog) with TextDecoder, DOMParser-based RSS 2.0 / Atom / RDF parser with entity decoding, tolerant date parsing and partial parsing of broken XML, Result types instead of throws, pure fetch-status rules (permanent vs temporary errors, capped exponential backoff with jitter, feed health), pure library reducer + unread-count selectors, IndexedDB repository with idb, bounded concurrency (4 at a time) and a 15-min freshness window, hash router with lazy routes, tokens + themes with prefers-* defaults, Fontsource fonts, Vitest in Node and jsdom
- 2026-12-15 frontpage feed reader T2 reading dashboard (React 19 · TypeScript · SCSS Modules, build step): app shell with a native <dialog> drawer (showModal: focus trap, inert page, Escape) synced from React state, useSyncExternalStore over matchMedia, adjusting state during render instead of an effect, route-change focus to the h1 plus polite/assertive live regions (one timer each), keyed remounts to reset paging per filter, IntersectionObserver infinite scroll with useEffectEvent and a state-held callback ref, waiting for every feed before first paint (CLS 3.0 → 0), optimistic actions with rollback and an Undo toast that pauses on hover/focus (WCAG 2.2.1), BroadcastChannel tab sync with debounced reloads, DOMPurify allow-list + DOM post-processing (URL resolution, tracking pixels, heading shift, scrollable code regions), scroll + focus restore with useLayoutEffect, capped exponential backoff timers and per-feed Web Locks across tabs, aria-label names over hidden spans, aria-disabled so busy buttons keep focus, Playwright with page.route mocks and a fixed clock
- 2026-12-15 frontpage feed reader T3 feed & category management (React 19 · TypeScript · SCSS Modules, build step): URL normalizing into a comparable key and duplicate checks before/after the fetch plus a unique index re-checked inside the IndexedDB transaction, Result-returning checkFeed, two writers per record (user fields vs fetched fields merged in the reducer and the save transaction, so late fetches can't undo edits or resurrect removed feeds), optimistic edits with inverse-patch rollback, native <dialog> confirm with form method="dialog" + returnValue and Cancel focused first, focus restored by id after remounts, noValidate forms with linked errors (aria-describedby/aria-invalid), latest-state ref read by actions and the reducer reused to decide what to persist, least-used color assignment, derived (not stored) form selections against stale ids, CSS subgrid table-like rows, minmax(0, 1fr) for ellipsis in grid, Playwright add/edit/remove flow on a mocked proxy
