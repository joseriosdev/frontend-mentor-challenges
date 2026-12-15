# Current Feature: Frontpage Feed Reader · T2 Reading dashboard

## Status

Not Started

## Project

- Spec: `.claude/specs/advanced_frontpage_feed_reader.md`
- Ticket: T2 of 5 · Branch: `feature/frontpage-feed-reader-t2-dashboard`
- Source folder: `docs/advanced/frontpage-feed-reader/` (+ repo-root `netlify.toml`)
- Deploy folder: `docs/advanced/frontpage-feed-reader/dist/` (committed); function deployed by Netlify from `docs/advanced/frontpage-feed-reader/netlify/functions/`
- Tech: React 19 · TypeScript · SCSS Modules · Netlify Function · Category: Build step

## Goals

- App shell: top bar, persistent sidebar from 1024px (`lg`), and below it a `<dialog>` drawer that closes on Escape and on a backdrop click, with focus returning to the menu button
- The sidebar lists the 5 categories (expand/collapse) and their feeds, with unread counts per feed, per category and in total ("99+" past 99); the skip link works; focus moves to the page `h1` on every route change, and updates are announced through one live region
- The Comfortable item list shows title, source (icon + name), relative date and excerpt, grouped by day ("Today", "Yesterday", …), and matches the preview's feed view at 1280px
- `#/app/category/<id>` and `#/app/feed/<id>` filter the list; Newest/Oldest sort works; an empty category shows a helpful empty state
- Infinite scroll loads 30 more items at a time (Hacker News) without jank; skeletons cause no layout shift (CLS ≈ 0)
- Opening an item marks it read (dot gone, counts drop, read items de-emphasized, not hidden); read/unread toggles by hand; "Mark all as read" for a feed, a category or everything comes with an Undo toast that restores the exact counts
- Read state survives a reload and reaches a second open tab within a second
- The reader view shows sanitized full content (headings, lists, code that scrolls inside, lazy responsive images; no scripts or tracking pixels) with title, author, source, date and "Open original" (`target=_blank`); items without full content open the original in a new tab
- Previous/Next follow the list the reader was opened from; "Back to <list>" returns to the same scroll position
- A failing feed shows its error icon and a specific message (temporary vs permanent); the sidebar summary reads "All feeds healthy" or "N feeds need attention"; temporary errors retry by themselves with backoff (~30 s, ~60 s, …); toolbar Refresh spins and is announced; the rest of the UI keeps working
- `npm run lint`, `npm run typecheck` clean and the 7 unit tests still pass
- Browser test 1 passes (`npm run test:e2e`): first visit → browse Frontend → read the Cloudflare item → Next; both items read and unread counts down by 2; proxy mocked with `tests/e2e/mock-proxy.ts`, clock fixed at `2026-03-10T12:00:00Z`
- The production build works from `/advanced/frontpage-feed-reader/dist/` under `netlify dev` (hash routes, deep links, reload, proxy)

## Steps

- [ ] T2.1 `frontpage feed reader (T2): app shell with top bar, sidebar, category nav, drawer and announcer` · check: sidebar persistent from 1024px, a `<dialog>` drawer below it (Escape and backdrop close it, focus returns to the menu button); categories expand/collapse; counts show "99+" past 99; the skip link works; focus moves to the `h1` on route change
- [ ] T2.2 `frontpage feed reader (T2): comfortable item list with day groups, filters, paging and skeletons` · check: the layout matches the preview at 1280px; `#/app/category/<id>` and `#/app/feed/<id>` filter; Newest/Oldest sort; scrolling Hacker News loads 30 more each time without jank; skeletons have no layout shift (Lighthouse CLS ≈ 0); empty category message
- [ ] T2.3 `frontpage feed reader (T2): read state, mark all read with undo and multi-tab sync` · check: clicking an item marks it read (dot gone, counts drop); toggling works; "Mark all in Frontend as read" + Undo restores the counts; a second tab updates within a second; reload keeps the state
- [ ] T2.4 `frontpage feed reader (T2): reader view with sanitized content, metadata and prev next` · check: a Cloudflare/Simon Willison article renders headings, code (scrolls inside), images (lazy, responsive) and no scripts/pixels; Pragmatic Engineer items open the original in a new tab; prev/next follow the list it came from; "Back to Frontend" returns to the same scroll position
- [ ] T2.5 `frontpage feed reader (T2): feed error states, retry with backoff and health indicators` · check: with a feed URL changed by hand to a 404 in IndexedDB, the sidebar shows the error icon and the summary "1 feed needs attention"; a timeout (DevTools offline) retries after ~30 s, then ~1 min; Refresh spins and announces; the rest of the UI keeps working
- [ ] T2.6 `frontpage feed reader (T2): proxy mock, browser test 1 and build` · check: `npm run test:e2e` passes test 1; `npm run build` clean; `netlify dev` check at the sub-path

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
- **Later tickets:** T3 manage feeds and categories, T4 bookmarks, search and layouts, T5 accessibility settings and ship.
- **Open questions:** none blocking; spec section 15 holds the assumptions.
- **Reader sanitizing:** DOMPurify (installed in T1) in `lib/sanitize.ts`; Assumption 6: the title opens the reader only when `hasFullContent`, otherwise the original.
- **Refresh policy (Assumption 4):** refresh on dashboard open if older than 15 min, plus manual Refresh/Retry; no timed auto-refresh. Keep 200 items per feed (Assumption 5).
- **Lint warnings carried from T1:** `role="list"` on styled `<ul>` (kept on purpose: Safari/VoiceOver drops list semantics with `list-style: none`) and `role="status"` vs `<output>`; decide in T2.1/T2.2 whether to keep or silence them.
- **Work mode:** Claude implements and explains each step; the user reviews with `/feature review` and `/feature explain`.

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
