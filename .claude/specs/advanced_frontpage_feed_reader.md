# advanced_frontpage_feed_reader

> Frontend Mentor **Product Challenge** · Level: **Advanced** · Tech: **React 19 (TypeScript) + SASS (SCSS Modules) + one Netlify Function** · Category: **Build step**

## 1. Overview
**Frontpage** is a calm, reading-first RSS/Atom aggregator: "Your personalized front page for tech content." It opens on a **landing page** (hero, four feature highlights, one "Open your front page" CTA). The dashboard comes pre-loaded with the challenge's **19 curated feeds in 5 categories** (Frontend, Design, Backend & DevOps, General Tech, AI & ML). It shows their latest items in a scannable list grouped by day. The sidebar has categories, feeds and unread counts, and the user can filter by category or feed. Opening an item marks it read and shows it in a clean **reader view** when the feed carries the full article (otherwise the original opens in a new tab). Users can **add, edit and remove feeds** (validated against the real feed), **create, rename, reorder and delete categories**, see each feed's **health** (active / stale / error, last successful fetch, retry), **bookmark** items into a Saved list, **search** every item with highlighted matches, and switch the list **layout** between Comfortable, Compact and Cards. The **accessibility-first** differentiator adds reading settings (text size, line height, line length, a hyperlegible font), light/dark/system theme, a high-contrast mode, a reduced-motion switch and an accessibility statement page.

This is the challenge's **frontend-only path**: no accounts. All user data lives in the browser's **IndexedDB**, and the sample feeds are the default starting state. Browsers can't fetch most feeds directly (CORS), so a small **Netlify Function** in this project fetches the XML server-side. The XML is parsed in the browser with `DOMParser`.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-9): scaffold React + TS with Vite, add the runtime libraries (router, IndexedDB wrapper, sanitizer, icons, fonts), Sass, the test tools and Oxlint, write the config (relative base, `@` alias, the dev proxy plugin, test include, preview port 4280), add `netlify.toml` at the repo root and the `.gitignore` rules, and copy the sample data and tokens. Done once; every later command runs on a known setup.
2. **Develop** (row 10): `npm run dev`. The same feed-proxy code runs inside Vite as a middleware, so `/api/frontpage/feed` works locally without Netlify. Build bottom-up: pure logic in `src/lib/` and `server/` first, then storage, then hooks and providers, then screens.
3. **Test** (rows 11-13): lint and type-check, unit-test the parser, dates, charset decoding, fetch-status rules and the library reducer while writing them, then run Playwright against the production build with the proxy mocked by XML fixtures.
4. **Build** (row 14): `npm run build` type-checks and writes `dist/`, which is committed because Netlify runs no build. Netlify does bundle the function itself on deploy (esbuild, no dependencies to install).
5. **Verify** (rows 15-19): preview the build; then run `netlify dev` at the repo root, which serves `docs/` **and** the function exactly as production does, and open the project from its showcase sub-path. Check `git check-ignore`; run Lighthouse and note the scores in the project README.

### Data flow
`sample-feeds.json (first visit only) → seedLibrary() → IndexedDB (feeds, categories)`

`dashboard opens → LibraryProvider loads IndexedDB → useFeedRefresh: for each due feed (max 4 at a time) → GET /api/frontpage/feed?url=… → Netlify Function (fetch, 10 s timeout, redirects, charset → UTF-8) → XML text → parseFeed() (DOMParser) → normalizeItems() → IndexedDB (items, contents) → dispatch(feedFetched | feedFailed) → libraryReducer → selectors (visibleItems, unreadCounts, feedHealth) → Sidebar / ItemList`

`click item → dispatch(itemsMarkedRead) (optimistic) → IndexedDB readItems → BroadcastChannel tells other tabs → counts update` · `open reader → load contents[itemId] → cleanArticleHtml() (DOMPurify) → ReaderView`

`type in search → useDeferredValue(query) → searchItems(items, query, filters) → highlightSegments() → SearchResults`

`Settings / layout switcher → PrefsProvider (useReducer + IndexedDB prefs) → data-theme / data-contrast / data-motion on <html> + CSS custom properties → every screen restyles, no reload`

### Patterns used
- **Backend-for-frontend proxy:** one serverless function does what the browser can't (cross-origin fetch, charset decoding, timeouts, CDN caching); the client stays a static app.
- **Pure core, thin shell:** parsing, dates, charset, fetch-status rules, the reducer, selectors and search live in plain `.ts` modules with no React; the function and the hooks only wire them to I/O.
- **Adapter / normalizer:** `parseFeed()` turns three XML dialects (RSS 2.0, Atom 1.0, RSS 1.0/RDF) into one `ParsedFeed` type; nothing outside `src/lib/feed/` knows which format a feed uses.
- **Discriminated unions:** `FetchResult` (`ok` / error `kind`), `FeedHealth` and every reducer action are tagged unions, so TypeScript forces each case to be handled.
- **Reducer + Context:** `libraryReducer` is the one place state changes (feeds, categories, read state, bookmarks, fetch status); `PrefsProvider` does the same for preferences.
- **Repository:** `src/lib/db.ts` hides IndexedDB behind functions (`getAllFeeds`, `putItems`, `markRead`…); components never touch `idb` directly.
- **Optimistic UI with rollback:** read/bookmark changes update state first and write to IndexedDB after; a failed write reverts and shows a toast.
- **Derived state with selectors:** unread counts, visible items, health and search results are computed from state (memoized), never stored twice.
- **Exponential backoff:** temporary feed errors retry after 30 s, 1 min, 2 min… with jitter; permanent ones wait for the user.
- **Concurrency limit:** `runWithConcurrency()` fetches 4 feeds at a time so one slow feed never blocks the rest.
- **Dependency injection:** the proxy handler, `fetchFeed()` and the rate limiter take `fetchFn` / `now` as arguments, so tests pass fakes.
- **Design tokens + theming by attributes:** the brand kit's custom properties switch via `data-theme`, `data-contrast`, `data-motion` on `<html>`, with `prefers-*` media queries as defaults.
- **WAI-ARIA patterns:** disclosure (sidebar groups), modal dialog (mobile drawer, delete confirmation), radio group (layout switcher), toolbar, live regions, skip link.

### Things to practise
- Exploring the whole starter, not only the brief: the challenge's `spec/` (product definition, core requirements, design challenges, technical requirements, differentiators), `guidance/` (brand kit, UI patterns, WCAG checklist), `data/` (sample feeds and their edge cases) and `starter/` (tokens) all fed this spec.
- Product thinking without a Figma: the preview is a concept, the layout and states are your decisions. Record them in the project README (section 13).
- New in this repo: a serverless function, XML parsing, IndexedDB, client-side routing, sanitizing third-party HTML, and multi-tab sync.

## 3. User stories
From the challenge's core requirements, adapted to the frontend-only path (no auth, no guest mode, no database service), plus the chosen stretch, design and differentiator features.

**Landing & first run**
- [ ] Users should see a landing page with a clear value proposition, 3-4 feature highlights and one prominent "Open your front page" CTA, fast to load
- [ ] Users should land, on their first visit, on a dashboard already filled with the 19 curated feeds in 5 categories

**Feed management** (core 1, 8)
- [ ] Users should be able to add a feed by URL, which is validated as a real RSS/Atom feed before saving, then see its title, description and icon
- [ ] Users should be able to edit a feed's custom title and category, and remove a feed after confirming
- [ ] Users should see each feed's health (active / stale / error), with icon + text, and its last successful fetch time
- [ ] Users should see a specific error for a failing feed ("Feed not found (404)", "Timed out"), told apart as temporary or permanent, and be able to retry it manually; temporary errors retry by themselves with backoff
- [ ] Users should see how many feeds are healthy vs. failing (sidebar summary + Manage feeds dashboard)
- [ ] Users should keep using the app while a feed is slow or broken

**Browsing** (core 2, 3)
- [ ] Users should see items with title, source (icon + name), relative date and excerpt, newest first, grouped by day
- [ ] Users should be able to filter by category or by feed and see item/unread counts per feed and per category
- [ ] Users should be able to scroll smoothly through hundreds of items (more load as they scroll)
- [ ] Users should get correct titles, dates and text from feeds in any of the formats and quirks in the sample data (RSS 2.0, Atom, RDF, entities, encodings, missing fields, broken XML)

**Categories** (core 4)
- [ ] Users should be able to create, rename, reorder and delete categories (deleting moves their feeds to Uncategorized or to a chosen category)
- [ ] Users should see categories in the sidebar with unread counts, and an "Uncategorized" group for feeds without one

**Read / unread** (core 5)
- [ ] Users should have an item marked read when they open it, and be able to toggle read/unread by hand
- [ ] Users should be able to mark all as read for a feed, a category or everything, with an undo
- [ ] Users should see read items de-emphasized (not hidden), and unread counts per feed, category and total, kept across sessions

**Reading** (core 6)
- [ ] Users should be able to open the original article in a new tab
- [ ] Users should be able to read full-content items in a clean reader view (headings, lists, code, images; no scripts, ads or tracking pixels) with title, author, source and date, a link to the original, and previous/next navigation

**Bookmarks & search** (stretch 13, 14)
- [ ] Users should be able to bookmark items from the list or the reader, see them in "Saved" (with a count in the navigation), remove them, sort them by date saved or published, and search within them
- [ ] Users should be able to search every item's title and excerpt, see matches highlighted with source and date, filter by feed, category and date range, and get a helpful "no results" state

**Layouts** (design challenge 3)
- [ ] Users should be able to switch the list between Comfortable, Compact and Cards, and keep their choice

**Accessibility-first reading** (differentiator 5)
- [ ] Users should be able to choose the theme (system / light / dark), high contrast, reduced motion, and the reader's text size, line height, line length and font (including a hyperlegible font)
- [ ] Users should be able to use everything with a keyboard and a screen reader: skip link, landmarks, visible focus, announced updates
- [ ] Users should be able to read an accessibility statement page

**Always**
- [ ] Users should view the optimal layout for their device's screen size (collapsible navigation on small screens, persistent sidebar on large ones, no horizontal scroll)
- [ ] Users should see hover and focus states for all interactive elements
- [ ] Users should see skeletons while content loads and helpful empty states (no feeds, empty category, nothing saved, no results)
- [ ] Users should have their data kept across sessions, and in sync across open tabs

**Out of scope** (not chosen): accounts, password reset, guest mode, a database service, OPML import/export, auto-refresh intervals and "new items" banner, keyboard shortcuts / command palette, digest view, discovery/onboarding page. The preview's "Digest" and "Discover" top tabs are not built.

## 4. Tech stack & project setup
- **Tech:** React **19** + TypeScript, Vite (`react-ts` template) with `@vitejs/plugin-react`. Function components and hooks. Sass compiled by Vite (SCSS Modules). Runtime libraries, each for one job:
  - `react-router` (v7, data router: `createHashRouter` + `RouterProvider`), for routing
  - `idb`, a ~1 kB promise wrapper around IndexedDB
  - `dompurify`, which sanitizes feed HTML before it is rendered
  - `lucide-react`, the brand kit's icon set (tree-shaken, only the icons used ship)
  - `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono` and `@fontsource/atkinson-hyperlegible`: self-hosted fonts, no Google Fonts request

  No state, query or UI library.
- **Decisions** (asked before writing):
  - **Product path: frontend-only.** No sign-up, sign-in or password reset. All data (feeds, categories, items, read state, bookmarks, preferences) is stored in **IndexedDB** on this device. The 19 sample feeds are the starting state on the first visit. The landing page has one CTA ("Open your front page"). Data does not sync across devices; that limitation goes in the project README.
  - **Feed proxy: a Netlify Function** in this project folder (`netlify/functions/feed.mts`), served at **`/api/frontpage/feed`**. It has **no dependencies**: it fetches with the platform `fetch`, decodes the charset with `TextDecoder` and returns the XML as text in JSON. A root `netlify.toml` (new) tells Netlify where it is. Locally, a small Vite plugin mounts the same handler in `npm run dev` and `npm run preview`.
  - **Parsing: in the browser** with `DOMParser`, so the function stays dependency-free and the parser can be unit-tested (Vitest with `jsdom` for those files).
  - **Routing: React Router with a hash router** (`.../dist/#/app/category/frontend`). It works on the static sub-path without rewrite rules; deep links and reloads just work.
  - **Styling: SCSS Modules**, same structure as the weather app. Each component has its own `Component.module.scss` with its media queries through the `mq()` mixin. Global tokens (brand kit, light/dark/high-contrast), fonts and base styles live in `src/styles/`, and `src/styles/abstracts/` holds mixins and breakpoints that emit no CSS. Class names are camelCase.
  - **State: plain React.** `LibraryProvider` (Context + `useReducer(libraryReducer)`) and `PrefsProvider` (Context + `useReducer(prefsReducer)`), custom hooks for effects, and `src/lib/db.ts` over `idb`. No TanStack Query, no Dexie.
  - **Scope:** the 12 core features adapted to frontend-only, plus **Bookmarks + Search** (stretch), **Layout customization** (design challenge) and **Accessibility-first reading** (differentiator).
- **Source location:** `docs/advanced/frontpage-feed-reader/`
- **Deploy location:** `docs/advanced/frontpage-feed-reader/dist/` (committed), live at `/advanced/frontpage-feed-reader/dist/`. Opening `/advanced/frontpage-feed-reader/` itself shows the dev `index.html` (a blank page), which is expected. The function is deployed by Netlify from `docs/advanced/frontpage-feed-reader/netlify/functions/`.
- **File structure:**
  ```
  netlify.toml                        # (repo root, NEW) publish = docs, functions dir, esbuild bundler, dev = static
  docs/advanced/frontpage-feed-reader/
  ├── index.html                      # <html lang="en">, <title>Frontpage</title>, favicon.svg, meta description, #root
  ├── package.json                    # scripts: dev, build, preview, lint, typecheck, test, test:run, test:e2e
  ├── package-lock.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
  ├── vite.config.ts                  # base './', react(), feedProxy() plugin, @ alias, Vitest include, preview 4280
  ├── .oxlintrc.json
  ├── playwright.config.ts
  ├── README.md                       # project README from the challenge's README-template (decisions, Lighthouse, limits)
  ├── netlify/
  │   └── functions/
  │       └── feed.mts                # Netlify Function v2: default export (req) => handleFeedRequest(req, deps); config.path
  ├── server/                         # runs on Node (function + Vite plugin); no DOM, no React
  │   ├── feed-proxy.ts               # handleFeedRequest(request, { fetchFn, now, limiter }) → Response (JSON)
  │   ├── charset.ts                  # PURE: detectCharset(contentType, bytes), decodeFeedBytes(bytes, contentType)
  │   ├── charset.test.ts             # unit test 5
  │   ├── url-guard.ts                # PURE: parseTargetUrl(), isPublicHost() (blocks localhost / private IPs)
  │   ├── rate-limit.ts               # PURE: createRateLimiter({ limit, windowMs, now })
  │   └── vite-feed-proxy.ts          # Vite plugin: mounts handleFeedRequest on /api/frontpage/feed (dev + preview)
  ├── public/
  │   └── favicon.svg                 # Frontpage mark (blue rounded square, two white blocks)
  ├── src/
  │   ├── main.tsx                    # createRoot → <StrictMode><PrefsProvider><LibraryProvider><RouterProvider/>…; imports styles/main.scss + fonts
  │   ├── router.tsx                  # createHashRouter: routes in section 9
  │   ├── data/
  │   │   └── sample-feeds.json       # copied from the starter's data/ (seed for first visit)
  │   ├── lib/
  │   │   ├── types.ts                # Feed, Category, Item, ItemContent, Bookmark, Prefs, FetchResult, FeedHealth, Layout…
  │   │   ├── feed/
  │   │   │   ├── parse-feed.ts       # PURE (DOM): parseFeed(xml, feedUrl) → ParseResult; RSS 2.0 / Atom / RDF
  │   │   │   ├── entities.ts         # PURE: fixXmlEntities(xml) (HTML named entities → numeric), textFromHtml(), toExcerpt()
  │   │   │   ├── dates.ts            # PURE: parseFeedDate(raw) → ISO | null
  │   │   │   ├── normalize.ts        # PURE: normalizeItems(parsed, feedId, fetchedAt) → { items, contents }; itemId()
  │   │   │   ├── parse-feed.test.ts  # unit tests 1-3 (// @vitest-environment jsdom)
  │   │   │   └── dates.test.ts       # unit test 4
  │   │   ├── fetch-status.ts         # PURE: classifyFetchError(), retryDelay(), feedHealth()
  │   │   ├── fetch-status.test.ts    # unit test 6
  │   │   ├── library.ts              # PURE: initialLibrary, libraryReducer, selectors (visibleItems, unreadCounts, groupByDay…)
  │   │   ├── library.test.ts         # unit test 7
  │   │   ├── search.ts               # PURE: searchItems(items, query, filters), highlightSegments(text, terms)
  │   │   ├── format.ts               # PURE: formatRelativeTime(), formatCount() ("99+"), sourceColor(), letterFor()
  │   │   ├── validate-url.ts         # PURE: normalizeFeedUrl(input) → { ok, url } | { ok: false, message }
  │   │   ├── sanitize.ts             # DOM: cleanArticleHtml(html, baseUrl) (DOMPurify + heading shift + pixel removal)
  │   │   ├── api.ts                  # effectful: fetchFeed(url, fetchFn) → FetchResult (never throws)
  │   │   ├── concurrency.ts          # runWithConcurrency(tasks, limit)
  │   │   ├── db.ts                   # repository over idb: openFrontpageDb, get/put/delete per store, seedLibrary()
  │   │   └── sync.ts                 # BroadcastChannel('frontpage') post/subscribe
  │   ├── state/
  │   │   ├── LibraryProvider.tsx     # useReducer(libraryReducer) + load from db + optimistic actions + cross-tab sync
  │   │   ├── PrefsProvider.tsx       # useReducer(prefsReducer); applies data-* attributes to <html>; persists prefs
  │   │   └── AnnouncerProvider.tsx   # one polite + one assertive live region; announce(message)
  │   ├── hooks/
  │   │   ├── useLibrary.ts / usePrefs.ts / useAnnounce.ts
  │   │   ├── useFeedRefresh.ts       # refresh due feeds (4 at a time), backoff timers, refreshAll(), retryFeed(id)
  │   │   ├── useVisibleItems.ts      # route params → selector → paged slice (30 per page)
  │   │   ├── useInfiniteScroll.ts    # IntersectionObserver on a sentinel → loadMore()
  │   │   └── useUndoToast.ts         # 5 s undo window for bulk actions
  │   ├── routes/
  │   │   ├── LandingPage/            # hero, features, CTA, footer
  │   │   ├── AppLayout/              # AppShell: TopBar + Sidebar + <Outlet/>; skip link
  │   │   ├── FeedView/               # All items / category / feed list (ListToolbar + ItemList)
  │   │   ├── SavedView/              # bookmarks: sort, search within, remove
  │   │   ├── SearchView/             # search box results, filters, highlights
  │   │   ├── ReaderView/             # article, metadata, prev/next, bookmark, open original
  │   │   ├── ManageFeedsView/        # AddFeedForm, FeedTable (health dashboard), CategoryManager
  │   │   ├── SettingsView/           # appearance + reading settings (differentiator)
  │   │   ├── AccessibilityView/      # accessibility statement
  │   │   └── NotFoundView/
  │   ├── components/
  │   │   ├── Logo/  TopBar/  SearchBox/  Sidebar/  CategoryNav/  HealthSummary/
  │   │   ├── ListToolbar/  LayoutSwitcher/  SortMenu/  ItemList/  ItemRow/  ItemCard/  DayHeading/
  │   │   ├── FeedIcon/  CategoryTag/  UnreadDot/  HealthBadge/  CountBadge/
  │   │   ├── AddFeedForm/  FeedRow/  CategoryManager/  ConfirmDialog/  Drawer/
  │   │   ├── Toast/  Skeleton/  EmptyState/  VisuallyHidden/
  │   ├── styles/
  │   │   ├── main.scss               # @use tokens, themes, base, reader
  │   │   ├── _tokens.scss            # brand kit custom properties (from starter tokens.css, adjusted, section 6)
  │   │   ├── _themes.scss            # dark, high-contrast, reduced-motion blocks driven by data-* + prefers-*
  │   │   ├── _base.scss              # reset, body, focus ring, .visually-hidden, skip link, links, buttons
  │   │   ├── _reader.scss            # typography for sanitized article HTML (global: classes come from feed HTML)
  │   │   └── abstracts/
  │   │       ├── _index.scss         # @forward 'breakpoints'; @forward 'mixins';
  │   │       ├── _breakpoints.scss   # $breakpoints: (md: 48rem, lg: 64rem, xl: 90rem)
  │   │       └── _mixins.scss        # mq($bp), focus-ring(), visually-hidden(), dark-tokens(), tap-target()
  │   └── test/
  │       └── fixtures/               # rss2.xml, atom.xml, rdf.xml, broken.xml, windows-1252.bin (+ fixtures.ts helpers)
  ├── tests/
  │   └── e2e/
  │       ├── mock-proxy.ts           # page.route('**/api/frontpage/feed?**') → fixtures by url; one feed → 404 error
  │       └── frontpage.spec.ts
  └── dist/                           # build output (committed)
  ```
  Each component folder holds `Name.tsx` and `Name.module.scss`. Small helpers live in their parent's file.
- **Config:**
  - `netlify.toml` (repo root; it does not exist yet). Before adding it, check in the Netlify UI that the site's publish directory is `docs` and that no build command is set, so the file only restates them:
    ```toml
    [build]
      publish = "docs"

    [functions]
      directory = "docs/advanced/frontpage-feed-reader/netlify/functions"
      node_bundler = "esbuild"

    [dev]
      framework = "#static"
    ```
    Netlify bundles `feed.mts` and its relative imports from `server/` with esbuild on every deploy, even without a build command. Nothing needs installing, because the function has no npm dependencies. The function file sits inside `docs/`, so its source is also served as a static file; that is harmless for open-source code. If the showcase is ever served from GitHub Pages, the function doesn't exist there and every feed shows the "proxy unavailable" error state.
  - `netlify/functions/feed.mts`: `export default (req: Request) => handleFeedRequest(req, { fetchFn: fetch, now: Date.now, limiter })` and `export const config = { path: '/api/frontpage/feed' }`. The limiter is module-level, so it lives as long as the warm instance. There is no `@netlify/functions` import; the types are local.
  - `vite.config.ts`:
    ```ts
    /// <reference types="vitest/config" />
    import { fileURLToPath, URL } from 'node:url';
    import { defineConfig } from 'vite';
    import react from '@vitejs/plugin-react';
    import { feedProxy } from './server/vite-feed-proxy';

    export default defineConfig({
      base: './',                                 // works under /advanced/frontpage-feed-reader/dist/
      plugins: [react(), feedProxy()],            // /api/frontpage/feed in dev and preview
      resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
      preview: { port: 4280, strictPort: true },  // 4275-4279 are other projects' previews
      test: {
        include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
        environment: 'node',                      // parse-feed.test.ts opts into jsdom with a file comment
      },
    });
    ```
    `server/vite-feed-proxy.ts` exports a plugin with `configureServer` and `configurePreviewServer`. Both add a middleware for `/api/frontpage/feed`: it builds a `Request` from the Node request, awaits `handleFeedRequest()`, and writes the `Response` status, headers and body back.
  - The app calls the proxy at the **absolute** path `/api/frontpage/feed?url=<encoded>`, which is the same origin in dev, preview, `netlify dev` and production.
  - `tsconfig.app.json`: template settings (`strict`, `jsx: react-jsx`) + `"paths": { "@/*": ["./src/*"] }`, `"resolveJsonModule": true` (seed import). `tsconfig.node.json`: include `vite.config.ts`, `playwright.config.ts`, `server/**/*.ts`, `netlify/**/*.mts`, `tests/**/*.ts`; `"lib": ["ES2023", "DOM"]` (Request/Response/TextDecoder types, Playwright callbacks), `"types": ["node"]`.
  - `package.json` scripts: `"dev": "vite"`, `"build": "tsc -b && vite build"`, `"preview": "vite preview"`, `"lint": "oxlint"`, `"typecheck": "tsc -b"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`.
  - `.oxlintrc.json` (the template's, adjusted): `"plugins": ["react", "typescript", "oxc", "import", "jsx-a11y"]`, `"rules": { "react/rules-of-hooks": "error", "react/exhaustive-deps": "warn", "react/only-export-components": ["warn", { "allowConstantExport": true }], "react/no-danger": "warn" }`. The one `dangerouslySetInnerHTML` (ReaderView, sanitized) gets an inline disable comment explaining why. `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4280'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4280', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. Every test mocks the proxy (no network) and fixes the clock with `page.clock.setFixedTime('2026-03-10T12:00:00Z')`.
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`); all rules live in the root `.gitignore`.
  - Delete the template `README.md` (replaced at the end by the project README), `public/vite.svg` / `public/favicon.svg` from the template, `src/assets/react.svg`, `src/App.css`, `src/index.css`, `src/App.tsx` (routes replace it). Point `main.tsx` at `./styles/main.scss`.
  - If ESLint was installed anyway (`eslint.config.js`, `eslint*`, `typescript-eslint`, a `lint` script calling eslint), remove all of it.
  - `index.html`: `<html lang="en">`, `<title>Frontpage</title>` (each route then sets `document.title`, e.g. "Frontend · Frontpage"), `<link rel="icon" type="image/svg+xml" href="./favicon.svg">`, `<meta name="description" content="Your personalized front page for tech content: RSS and Atom feeds in one calm reading dashboard.">`, `<meta name="color-scheme" content="light dark">`, `<meta name="theme-color" …>` for both schemes.
- **Assets:**
  - `public/favicon.svg` is copied as-is to `dist/`. Hand-drawn from the preview's mark: a 32×32 rounded square in `#2563EB` with two white rounded blocks.
  - The logo is an inline SVG React component (`Logo.tsx`) plus the word "Frontpage" as text, so it themes with `currentColor`.
  - Fonts come from `@fontsource*` packages, imported in `main.tsx` (`import '@fontsource-variable/inter'`, `…/jetbrains-mono`, `@fontsource/atkinson-hyperlegible/400.css` and `700.css`). Vite fingerprints the woff2 files under the relative base. Georgia is a system font.
  - Feed favicons: the feed's own `<image><url>` (RSS) or `<icon>`/`<logo>` (Atom) when present; otherwise a **letter tile** (first letter of the feed, background from `sourceColor(title)`), as in the preview. There are no requests to third-party favicon services.
  - Article images stay remote (from the feed), with `loading="lazy"` and `decoding="async"`.
  - Copied from the starter: `data/sample-feeds.json` → `src/data/sample-feeds.json`; `starter/tokens.css` → the values in `src/styles/_tokens.scss` (rewritten as SCSS, see section 6). Not copied: `spec/`, `guidance/`, `AGENTS.md`, `CLAUDE.md`, `preview.jpg`, `starter/tailwind.css` (no Tailwind), `data/sample-feeds.opml` and `data/README.md` (OPML is out of scope; the edge-case notes are summed up in section 9).
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright report folders are already covered at any depth; `netlify.toml` is not JSON, so it needs no rule):
  ```gitignore
  # frontpage-feed-reader (React + TS + SASS + Netlify Function): keep config and seed data, build output in dist/ is committed
  !docs/advanced/frontpage-feed-reader/package.json
  !docs/advanced/frontpage-feed-reader/package-lock.json
  !docs/advanced/frontpage-feed-reader/tsconfig*.json
  !docs/advanced/frontpage-feed-reader/.oxlintrc.json
  !docs/advanced/frontpage-feed-reader/src/data/sample-feeds.json
  # local Netlify CLI state
  .netlify/
  ```
  Verify from the repo root. Read the printed rule (`!` means the file is committed), not the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/advanced/frontpage-feed-reader/src/data/sample-feeds.json`: prints the `!…/sample-feeds.json` rule.
  - `git check-ignore -v --no-index docs/advanced/frontpage-feed-reader/node_modules/x.js`: prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/advanced/frontpage-feed-reader/dist/index.html`: prints nothing (not ignored, so it is committed).

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports; Netlify's function runtime is Node 22+). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest frontpage-feed-reader -- --template react-ts --no-eslint --no-interactive --no-immediate` | `docs/advanced/` | Scaffolds the React + TypeScript project with Oxlint instead of ESLint. `--` passes the flags through npm; `--no-interactive` stops the questions; `--no-immediate` stops it installing and starting the dev server. Then do the scaffold clean-up in section 4. |
| 2 | `npm install` | `docs/advanced/frontpage-feed-reader/` | Installs the template's dependencies into `node_modules/` (git-ignored). Run again after every clone. |
| 3 | `npm install react-router idb dompurify lucide-react @fontsource-variable/inter @fontsource-variable/jetbrains-mono @fontsource/atkinson-hyperlegible` | `docs/advanced/frontpage-feed-reader/` | Runtime libraries: hash routing, the IndexedDB wrapper, the HTML sanitizer for the reader view, icons and the three self-hosted fonts. They end up in the bundle. |
| 4 | `npm install -D sass` | `docs/advanced/frontpage-feed-reader/` | Lets Vite compile `.scss` and `.module.scss` imports. No separate sass command. |
| 5 | `npm install -D vitest jsdom @playwright/test @types/node` | `docs/advanced/frontpage-feed-reader/` | Vitest (unit tests), jsdom (a DOM for the parser tests, which need `DOMParser`), Playwright (browser tests) and Node types (`node:url`, the Vite plugin, the function). |
| 6 | `npx oxlint --init` | `docs/advanced/frontpage-feed-reader/` | Only if the template did not create `.oxlintrc.json`. Then set the plugins, rules and `ignorePatterns` from section 4. |
| 7 | `npx playwright install chromium` | `docs/advanced/frontpage-feed-reader/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 8 | Edit `vite.config.ts`, `tsconfig.*.json`, `package.json`, `index.html`, write `playwright.config.ts`, `netlify.toml` (repo root), root `.gitignore` | project folder / repo root | Applies section 4's config: relative base, proxy plugin, `@` alias, test include, preview port, scripts, title, Netlify publish/functions folders, ignore rules. Not a command, but it must happen before the first build. |
| 9 | Copy `data/sample-feeds.json` and the token values | project folder | Starter files listed in section 4 "Assets" (`/feature load` asks for the starter path). |
| 10 | `npm run dev` | `docs/advanced/frontpage-feed-reader/` | Vite dev server with hot reload at `http://localhost:5173/`. The `feedProxy()` plugin answers `/api/frontpage/feed?url=…` with the real feeds, so the app works fully offline from Netlify. |
| 11 | `npm run lint` / `npm run typecheck` | `docs/advanced/frontpage-feed-reader/` | Oxlint reports likely bugs (hooks rules, missing deps, a11y slips) / `tsc -b` checks app, server, function, config and test types without emitting files. |
| 12 | `npm test` / `npm run test:run` | `docs/advanced/frontpage-feed-reader/` | Vitest runs the unit tests in `src/**/*.test.ts` and `server/**/*.test.ts`: watch mode while coding / a single run. |
| 13 | `npm run test:e2e` | `docs/advanced/frontpage-feed-reader/` | Playwright builds, starts `vite preview` on port 4280 and runs `tests/e2e/` in Chromium against the production build, with the proxy mocked by the XML fixtures and a fixed clock. |
| 14 | `npm run build` | `docs/advanced/frontpage-feed-reader/` | `tsc -b && vite build`: type check, then the production build into `dist/`. This is what gets committed; the function is bundled by Netlify on deploy. |
| 15 | `npm run preview` | `docs/advanced/frontpage-feed-reader/` | Serves `dist/` at `http://localhost:4280/` with the proxy plugin, to check the build before committing. |
| 16 | `npx netlify-cli@latest dev --offline` | repo root | Runs Netlify locally from `netlify.toml`: serves `docs/` and the real function at `http://localhost:8888`. Open `/advanced/frontpage-feed-reader/dist/` to check the app exactly as deployed (sub-path, hash routes, `/api/frontpage/feed`). `--offline` needs no Netlify login. |
| 17 | `npx serve docs` | repo root | Plain static check of the showcase and the card. The function doesn't exist here, so feeds show the "proxy unavailable" error, which is a useful check of that state. |
| 18 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path. Run it for the three paths in section 4. |
| 19 | `npx lighthouse http://localhost:8888/advanced/frontpage-feed-reader/dist/ --only-categories=performance,accessibility,best-practices,seo --view` | repo root (with row 16 running) | Audits the landing page; targets: Performance > 85, Accessibility > 90, Best Practices > 90. Repeat on `#/app` and on the live URL after deploy; record the scores in the project README. |

## 6. Design tokens (from the brand kit)
There is no `style-guide.md`. The brand kit (`guidance/brand-kit.md`) and `starter/tokens.css` are the source of truth, and the preview image shows them applied. All values become `:root` custom properties in `src/styles/_tokens.scss`, with the **same names as the starter**, so the brand kit reads one to one. SCSS adds only mixins and breakpoints.

### Colors
| Token | Light | Dark | Usage |
| --- | --- | --- | --- |
| `--color-bg-primary` | `#FFFFFF` | `#0D1117` | main background, list area |
| `--color-bg-secondary` | `#F8F9FA` | `#161B22` | sidebar, card backgrounds, landing feature cards |
| `--color-bg-tertiary` | `#F1F3F5` | `#21262D` | hover of rows, nav items and buttons; skeletons |
| `--color-surface` | `#FFFFFF` | `#161B22` | cards, drawer, dialogs, toasts, search box |
| `--color-border` | `#E1E4E8` | `#30363D` | top bar / sidebar borders, inputs, buttons |
| `--color-border-subtle` | `#ECEEF0` | `#21262D` | separators between items |
| `--color-text-primary` | `#1A1D21` | `#E6EDF3` | headings, item titles, nav labels |
| `--color-text-secondary` | `#57606A` | `#8B949E` | excerpts, body, read item titles |
| `--color-text-tertiary` | **`#656D76`** (kit: `#8B949E`) | **`#7D8590`** (kit: `#6E7681`) | metadata, timestamps, counts, section labels |
| `--color-accent` | `#2563EB` | `#58A6FF` | links, active nav, primary buttons, focus ring |
| `--color-accent-hover` | `#1D4ED8` | `#79C0FF` | hover on accent elements |
| `--color-accent-subtle` | `#EFF6FF` | `#1A2332` | active nav background, selected layout button, highlight `<mark>` |
| `--color-success` | `#16A34A` | `#3FB950` | healthy icon |
| `--color-warning` | `#CA8A04` | `#D29922` | stale icon |
| `--color-error` | `#DC2626` | `#F85149` | error icon, destructive buttons, field errors |
| `--color-unread-indicator` | `#2563EB` | `#58A6FF` | unread dot |

**Deviation, for the accessibility differentiator:** the kit's tertiary text fails WCAG AA for small text (`#8B949E` on white ≈ 3.0:1; `#6E7681` on `#0D1117` ≈ 4.1:1), and it is used at 11-13px for timestamps. The darker light value and the lighter dark value above reach ≈ 5.0:1 on both backgrounds of each theme. Status colors are never used as text on their own: status is always icon + text in `--color-text-secondary`.

**Category colors** (not in the kit; from the preview's dots and tags). They are assigned in creation order (`colorIndex` 0-5, then they repeat):

| Token | Light dot / tag text | Light tag bg | Dark dot / tag text | Dark tag bg |
| --- | --- | --- | --- | --- |
| `--cat-0` (blue, Frontend) | `#1D4ED8` | `#DBEAFE` | `#79C0FF` | `#1A2332` |
| `--cat-1` (pink, Design) | `#BE185D` | `#FCE7F3` | `#F778BA` | `#2D1726` |
| `--cat-2` (amber, Backend & DevOps) | `#92400E` | `#FEF3C7` | `#E3B341` | `#2B2111` |
| `--cat-3` (indigo, General Tech) | `#4338CA` | `#E0E7FF` | `#A5B4FC` | `#1E1B3A` |
| `--cat-4` (violet, AI & ML) | `#6D28D9` | `#EDE9FE` | `#C4B5FD` | `#251A3A` |
| `--cat-5` (teal) | `#0F766E` | `#CCFBF1` | `#5EEAD4` | `#0F2A28` |

**High contrast** (`[data-contrast='more']`, and `@media (prefers-contrast: more)` when the setting is "system"): text secondary and tertiary become the primary text color; borders become `#57606A` light / `#8B949E` dark; accent `#1E40AF` light / `#A5D6FF` dark; links are always underlined; focus ring 3px. Body text reaches AAA (≥ 7:1).

**Theming mechanics** (`_themes.scss`): light values on `:root`; a `dark-tokens()` mixin holds the dark values and is included in both `@media (prefers-color-scheme: dark) { :root:not([data-theme='light']) { … } }` and `:root[data-theme='dark'] { … }`, so "system" follows the OS and a manual choice wins. `color-scheme: light dark` is set the same way, so native scrollbars and form controls follow.

### Typography
| Token | Value |
| --- | --- |
| Font family | `--font-sans: 'Inter Variable', 'Inter', system-ui, -apple-system, sans-serif` (UI, headings) · `--font-serif: Georgia, Charter, serif` (reader view, default) · `--font-mono: 'JetBrains Mono Variable', 'SF Mono', 'Fira Code', monospace` (code in articles) · `--font-hyperlegible: 'Atkinson Hyperlegible', system-ui, sans-serif` (reader option). All self-hosted via Fontsource. |
| Weights | `--font-regular` 400 (body, excerpts, read titles) · `--font-medium` 500 (nav items, feed names) · `--font-semibold` 600 (item titles unread, section headings, buttons) · `--font-bold` 700 (hero) |
| Base size | 16px (`--text-base: 1rem`, line height `--leading-loose` 1.55). Root stays 16px. |

Type scale (the kit's, major third): `--text-xs` 0.6875rem / 1.45, `--text-sm` 0.8125rem / 1.45, `--text-base` 1rem / 1.55, `--text-lg` 1.25rem / 1.4, `--text-xl` 1.5625rem / 1.3, `--text-2xl` 1.9375rem / 1.25, `--text-3xl` 2.4375rem / 1.2.

| Element | Size / weight |
| --- | --- |
| Logo word "Frontpage" | `--text-lg` 600, letter-spacing -0.01em |
| Hero `h1` (landing) | `--text-2xl` 700 mobile → `--text-3xl` from `md`, max-width 18ch |
| Page title `h1` in the app ("All Items", "Frontend") | `--text-lg` 600, plus "47 unread" `--text-sm` tertiary beside it |
| Sidebar section label ("CATEGORIES") | `--text-xs` 600, uppercase, letter-spacing 0.06em, tertiary |
| Sidebar items | `--text-sm` 500; counts `--text-xs` tertiary, tabular numbers |
| Day heading ("TODAY") | `--text-xs` 600 uppercase, tertiary |
| Item: title | `--text-base` 600 unread / 400 read (secondary color) |
| Item: meta (source · time), excerpt, tag | `--text-sm` (only 2 sizes per item, as `patterns.md` asks); tag 500 |
| Compact layout row | title `--text-sm` 500/400, meta `--text-xs` |
| Reader title `h1` | `--text-xl` mobile → `--text-2xl` from `md`, `--font-sans` 700 |
| Reader body | `--font-serif` (or the chosen font), `1.125rem` default (S 1rem / M 1.125rem / L 1.25rem / XL 1.4375rem), line height 1.7 default (1.5 / 1.7 / 1.9) |
| Buttons, inputs | `--text-sm` 500 (toolbar), `--text-base` (forms) |

### Spacing & radius
- **Spacing:** the kit's 4px scale `--space-1` … `--space-20` (0.25rem … 5rem). Most used: `--space-2` (inline gaps), `--space-3` (nav item padding), `--space-4` (item gaps), `--space-6` (list padding, card padding), `--space-8` / `--space-12` (sections), `--space-16` / `--space-20` (landing).
- **Layout tokens:** `--sidebar-width: 16.25rem`, `--content-max-width: 45rem` (reader "normal" line length; narrow 36rem, wide 55rem), `--feed-max-width: 60rem` (list column), `--page-max-width: 80rem` (landing container), `--topbar-height: 3.5rem` (new).
- **Radii:** `--radius-sm` 0.25rem (tags, letter tiles, kbd hint) · `--radius-md` 0.5rem (buttons, inputs, nav items, segmented control) · `--radius-lg` 0.75rem (cards, dialogs, toasts) · `--radius-xl` 1rem (landing feature cards, app screenshot) · `--radius-full` (unread dot, count pills).
- **Shadows:** the kit's `--shadow-sm` (card hover), `--shadow-md` (dropdowns, toast), `--shadow-lg` (dialogs, drawer), with the stronger dark-mode values.
- **Focus ring:** `outline: 2px solid var(--color-accent); outline-offset: 2px` via `:focus-visible` (3px in high contrast). Inside the list rows the offset is `-2px`, so the ring stays inside the row.
- **Tap targets:** at least 2.75rem (44px) square on touch layouts (below `lg`) for icon buttons, nav items and row actions.
- **Motion:** transitions 150ms ease-out on color/background/opacity only (read fade, hover). The drawer slides 200ms. Everything drops to `0ms` under `prefers-reduced-motion: reduce` or `[data-motion='reduce']`.

## 7. Layout & responsive behavior (media queries)
Mobile first, with breakpoints chosen from the content, as the challenge asks: `md: 48rem` (a full search field fits in the top bar; cards fit 2 columns), `lg: 64rem` (a 16.25rem sidebar plus a comfortable ~45rem reading column fits) and `xl: 90rem` (3 card columns). They are used through `mq($bp)` (`@media (min-width: $value)`). Media queries live in **each component's `*.module.scss`** (TopBar, Sidebar, AppLayout, ListToolbar, ItemList, ItemCard, ReaderView, ManageFeedsView, LandingPage). `_reader.scss` (global, for feed HTML) holds only fluid rules.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, checked at 320-375px | **Top bar** (3.5rem, sticky): menu button (opens the sidebar as a modal drawer), logo mark + word, then the search icon button (it expands into a full-width search field that overlays the bar), the "+" add-feed link and the settings link. **No persistent sidebar.** **List** full width, padding-inline `--space-4`. The toolbar wraps: the title + unread count on one line, then the action row (layout switcher, sort, refresh, mark all read as an icon button with a label in its tooltip and an accessible name). Comfortable rows hide the category tag. Cards: 1 column. Compact rows show title + time only. **Reader:** full width, padding `--space-4`, prev/next fixed in a bottom bar. **Manage feeds:** feed rows stack (name + health on top, actions below). **Landing:** single column, hero then the app screenshot then the features stacked. |
| Tablet | `@include mq(md)` → `(min-width: 48rem)` | Top bar shows the full **search field** (max 20rem) with the "/" hint, instead of the icon. The toolbar fits on one line. Comfortable rows show the category tag. **Cards: 2 columns** (`grid-template-columns: repeat(2, minmax(0, 1fr))`, gap `--space-4`). List padding-inline `--space-6`. The reader's prev/next sit at the end of the article. Manage feeds becomes a table-like grid (name, category, health, last fetched, actions). Landing: features in 2×2. |
| Desktop | `@include mq(lg)` → `(min-width: 64rem)`, checked against the 1280px preview | **Persistent sidebar** (`--sidebar-width`, `bg-secondary`, right border, sticky below the top bar, own scroll). The menu button becomes **"Collapse sidebar"** (the collapsed state is kept in prefs; when collapsed, main takes the full width). App grid: `grid-template-columns: var(--sidebar-width) minmax(0, 1fr)`. List column `max-width: var(--feed-max-width)`, padding `--space-6 --space-8`. Tap-target minimums relax to 2rem for toolbar buttons (pointer). Landing: hero text left, screenshot right; features in 4 columns. |
| Wide | `@include mq(xl)` → `(min-width: 90rem)` | **Cards: 3 columns** (the list column widens to `80rem` in the Cards layout only). Comfortable and compact keep `--feed-max-width`, left-aligned next to the sidebar as in the preview. The landing container stays at `--page-max-width`, centered. |

Details:
- **Top bar:** `display: flex; align-items: center; gap: --space-3; padding-inline: --space-4` (`--space-6` from `lg`), bottom border, `position: sticky; top: 0; z-index: 20`, `background: --color-bg-primary`.
- **Sidebar content** (drawer and persistent): "All Items" and "Saved" with counts; a "CATEGORIES" label; each category is a disclosure (`button[aria-expanded]` with a chevron, a colored dot, the name and its unread count) with its feeds below (letter tile 1rem, name, count, and a health icon only when not healthy). "Uncategorized" comes last when it has feeds. A footer holds the health summary ("All feeds healthy" ✓ / "2 feeds need attention" ⚠, which links to Manage feeds), then "Manage feeds", "Settings" and "Accessibility". Item height 2.125rem on desktop and 2.75rem in the drawer.
- **Drawer (below lg):** a native `<dialog>` opened with `showModal()`, 85vw (max 20rem), sliding from the left, with a backdrop. It closes on Escape, a backdrop click or navigation.
- **Comfortable row** (the preview): padding `--space-4 --space-6`. The unread dot (0.375rem) sits in a left gutter of `--space-4`, aligned with the title. Then the meta line (letter tile 0.875rem · source · time), the title, a 2-line excerpt (`line-clamp: 2`) and the tag. Row separator `--color-border-subtle`. Hover: `bg-tertiary`, and the row actions (read toggle, bookmark, open original) appear on the right. The actions are always visible on touch and when focused within the row.
- **Compact row:** one line, height 2.5rem (2.75rem touch): dot · letter tile · title (ellipsis) · source (from `md`) · time, right-aligned. No excerpt.
- **Card:** `bg-surface`, border, `--radius-lg`, overflow hidden. The image sits at the top in a 16:9 box (`aspect-ratio: 16 / 9; object-fit: cover`); without an image, a 16:9 block in the source color holds the big letter tile and the source name, so there is no empty gap. Below it: meta, title (3-line clamp), excerpt (3-line clamp), tag. Hover: `--shadow-sm`, border `--color-border`.
- **No layout shift:** skeleton rows/cards have the exact heights of real ones; images reserve their box with `aspect-ratio`; counts use `font-variant-numeric: tabular-nums`.
- **Reader:** `max-width: var(--reader-measure)` (the line-length setting), centered in main, padding-block `--space-8`. Article images `max-width: 100%; height: auto`; `pre` scrolls horizontally *inside itself* (`overflow-x: auto`), never the page; tables get a scroll wrapper; embedded media is responsive.
- **320px:** no horizontal scroll anywhere. Long URLs and words in titles and articles wrap (`overflow-wrap: anywhere` on titles, `break-word` in articles), and the toolbar wraps.

## 8. Components
Screens (routes) first, then the shared components, top of the page down.

### LandingPage (`routes/LandingPage`)
- **Purpose:** first impression; communicate the value, send people into the app in one click.
- **Structure:** `<header>` (Logo link, "Open app" text link) → `<main>`: hero `<section aria-labelledby>` with `<h1>`, lead `<p>`, primary CTA `<Link to="/app">Open your front page</Link>` (styled as a button) and the note "No sign-up. Everything stays in your browser." Below it, an app screenshot (`<img>` webp with width/height and `fetchpriority="high"`, alt "The Frontpage dashboard showing articles grouped by day"). Then the features `<section>` with an `<h2>` and 4 `<article>`s (Lucide icon, `<h3>`, one sentence) → `<footer>` with the attribution.
- **Content** (proposed copy):
  - h1: "Your personalized front page for tech content"
  - lead: "Frontpage pulls the blogs, newsletters and changelogs you follow into one calm, organized reading dashboard."
  - Features:
    - "All your sources, one feed": RSS and Atom from any site, newest first.
    - "Organized by category": Frontend, Design, DevOps, AI… with unread counts.
    - "Read now or save for later": a distraction-free reader view and a Saved list.
    - "Read your way": three layouts, dark mode, text size, contrast and a hyperlegible font.
  - Footer: "Challenge by Frontend Mentor. Coded by joseriosdev | Thank you Jesus my LORD!"
- **States:** CTA `--color-accent` background, white text, hover `--color-accent-hover`, focus ring. On a returning visit the CTA reads "Continue reading" (there is a library in IndexedDB).
- **Performance:** the landing route is in the main chunk. Every `/app` route is `lazy()` (React Router `lazy`), so the landing page ships no dashboard code.

### AppLayout / AppShell (`routes/AppLayout`)
- **Structure:** skip link "Skip to content" (first focusable element, targets `#main`) → `<TopBar>` → `<Sidebar>` (`<nav aria-label="Feeds">`, persistent from `lg`, in a `<Drawer>` below) → `<main id="main" tabIndex={-1}>` with `<Outlet/>` → `<Toast>` region. It runs `useFeedRefresh()` once (refreshes due feeds on mount) and seeds the library on the first visit.
- **Local state:** `drawerOpen`. The collapsed sidebar comes from prefs.
- **Route focus:** after each navigation, focus moves to the page `h1` (or `#main`) and `document.title` updates. The announcer says "Frontend, 14 unread".

### TopBar (`components/TopBar`)
- **Structure:** `<header>`: menu/collapse button (`aria-expanded`, `aria-controls`), `<Link to="/app" aria-label="Frontpage, all items"><Logo/></Link>`, `<SearchBox>`, add-feed `<Link to="/app/feeds#add" aria-label="Add feed">` (Plus icon), settings `<Link aria-label="Settings">` (Settings icon). There is no avatar (no accounts).
- **States:** icon buttons 2rem (2.75rem touch), `--radius-md`, hover `bg-tertiary`, active route `aria-current="page"` + accent color.

### SearchBox (`components/SearchBox`)
- **Structure:** `<search>` → `<form role="search">` with a visually hidden `<label for>` "Search articles", `<input type="search" placeholder="Search articles…">`, a decorative "/" `<kbd>` hint (from `md`, `aria-hidden`). Submit navigates to `/app/search?q=…`. Typing on the search page updates `q` in place (`replace: true`).
- **Behavior:** pressing `/` anywhere outside a text field focuses it (the one shortcut kept, as the hint promises). Escape clears the field.
- **States:** border `--color-border`, focus ring, `bg-secondary` → `bg-surface` on focus.

### Sidebar, CategoryNav, HealthSummary (`components/Sidebar`, `CategoryNav`, `HealthSummary`)
- **Structure:** `<nav aria-label="Feeds">` → `<ul>` of `NavLink`s ("All Items" Inbox icon + count, "Saved" Bookmark icon + count) → `<h2 class="label">Categories</h2>` → `<ul>` of categories. Each `<li>` holds a disclosure button (expand/collapse; expanded state saved in prefs), a `NavLink` to the category with a colored dot, its name and a `CountBadge`, and a nested `<ul>` of feeds (`NavLink` with `FeedIcon`, name, `CountBadge`, and a `HealthBadge` icon only if stale/error). Last comes `HealthSummary` (`<p>` with icon + text, linking to Manage feeds) and the links Manage feeds / Settings / Accessibility.
- **States:** active `NavLink`: `bg accent-subtle`, accent text, `aria-current="page"`; hover `bg-tertiary`. Counts: `formatCount(n)`, so 0 is hidden, 1-99 shows the number and 100+ shows "99+". Each link's accessible name includes it ("Frontend, 14 unread").

### ListToolbar, LayoutSwitcher, SortMenu (`components/ListToolbar`…)
- **Structure:** `<div class="toolbar">`: the `<h1>` (view title) with `<span>` "47 unread", then `<div role="toolbar" aria-label="List actions">` with:
  - **LayoutSwitcher:** `<fieldset>` with a visually hidden `<legend>` "Layout" and 3 radio inputs styled as a segmented control, with icons (Rows, LayoutGrid, List) and accessible labels "Comfortable", "Cards", "Compact" (the preview's three buttons)
  - **SortMenu:** a native `<select>` labelled "Sort" with "Newest" / "Oldest", styled as the preview's button
  - **Refresh:** a button (RefreshCw icon; spins while any feed is fetching; `aria-busy`). The announcer says "Refreshing 19 feeds…" and then "Feeds updated, 6 new items".
  - **Mark all read:** a button, with its scope in the name ("Mark all in Frontend as read")
- **States:** segmented selected = `bg-surface` + border + `--shadow-sm` (light) / `bg-tertiary` (dark); hover `bg-tertiary`; disabled "Mark all read" when the view has no unread items.

### ItemList, DayHeading, ItemRow, ItemCard (`components/ItemList`…)
- **Structure:** day groups: `<section aria-labelledby>` with `<h2>` day heading ("Today", "Yesterday", "Monday", "3 March 2026"), then a `<ul>` (Comfortable/Compact) or `<ul class="grid">` (Cards) of `<li>`. Each item is an `<article aria-labelledby={titleId}>`:
  - `<h3 id={titleId}>` with the title link. Full-content items get a `<Link to="/app/read/:id">`, which opens the reader view. Excerpt-only items get `<a href={item.link} target="_blank" rel="noopener noreferrer">`, opening the original, with a visually hidden "(opens in new tab)".
  - Meta: `<FeedIcon>`, the source name, `·`, `<time dateTime={iso} title={full date}>2h ago</time>`.
  - `<p>` excerpt; `<CategoryTag>` (Comfortable/Cards in mixed views only, hidden when already filtered by category).
  - `<UnreadDot>`: visible dot plus a visually hidden "Unread, " at the start of the title link's name.
  - Actions: `<button aria-pressed>` "Mark as read/unread", `<button aria-pressed>` "Save"/"Saved" (Bookmark / BookmarkCheck icon), `<a>` "Open original" (ExternalLink icon) in Comfortable and Cards. In Compact only the bookmark shows, from `md`.
- **Paging:** 30 items rendered at first. A sentinel `<div>` after the list triggers `loadMore()` (`useInfiniteScroll`), and a visible "Load more" button stays as a keyboard/AT fallback. Loading more announces "Showing 60 of 214 items".
- **States:** unread (dot, title 600, primary color) / read (no dot, title 400, secondary color; the change fades over 150ms) / hover (`bg-tertiary`, actions shown) / focus-within (actions shown, ring on the focused control) / loading (`Skeleton` rows in the same layout) / empty (`EmptyState`).
- **Empty states:** a category with no feeds shows "No feeds in Design yet" plus a link to Manage feeds. A view where everything is read shows "You're all caught up" plus a "Show read items" note. With no feeds at all: "Your front page is empty", with a "Add a feed" button and "Restore the 19 sample feeds".

### FeedIcon, CategoryTag, UnreadDot, HealthBadge, CountBadge
- **FeedIcon:** `<img alt="">` of the feed icon (1rem; `onError` falls back to the tile), or a letter tile `<span aria-hidden>` with `letterFor(title)` on a `sourceColor(title)` background with white text. It is always decorative: the source name is printed next to it.
- **CategoryTag:** `<span>` with `--cat-n` text and background, `--radius-sm`, `--text-sm` 500, padding `0.0625rem 0.375rem`.
- **HealthBadge:** an icon + label pair. CheckCircle2 (success) "Active"; Clock (warning) "Stale: no new items in 45 days"; AlertTriangle (error) "Error: Feed not found (404)". It is never color alone: in the sidebar the icon has a `title` and visually hidden text.
- **CountBadge:** `formatCount(n)`, `aria-hidden` (the count is in the link's name).

### ReaderView (`routes/ReaderView`)
- **Structure:** `<article lang={feed.language}>`: a "Back to Frontend" link (to the list it came from), `<header>` with `<p>` (FeedIcon + source link), `<h1>` title, `<p>` "By {author} · <time>" (author omitted when missing), and actions (Save, Mark unread, "Open original" `<a target="_blank">`). Then `<div className="readerContent">` with the sanitized HTML (`_reader.scss` styles), and a `<footer>` with "Read the original on {host}" and `<nav aria-label="Article">` holding Previous / Next links with the neighbor titles.
- **Behavior:** marks the item read on open. Previous/Next walk the list the reader was opened from (kept in `LibraryProvider` as `lastListIds`; a direct link walks All Items). Content loads from the `contents` store; while it loads, a skeleton of title and lines shows. An excerpt-only item opened by URL shows the excerpt and "This feed only shares a summary: Read the full article on {host}".
- **Sanitizing (`cleanArticleHtml`):**
  - DOMPurify, allow-listing text, headings, lists, `pre/code`, `blockquote`, `figure/img/figcaption`, tables, `a`, `em/strong`, `picture/source`, `video` (controls, no autoplay)
  - drops `script`, `style`, `iframe`, `form`, `nav`, `aside`, `footer`, `button`, inline event handlers and `style` attributes
  - removes tracking pixels (`img` with width/height ≤ 2, or known feed-tracker hosts such as `medium.com/_/stat`, `feeds.feedburner.com/~r`)
  - shifts headings so the article starts at `h2` under the page `h1`
  - resolves relative `src`/`href` against the item link
  - adds `loading="lazy" decoding="async"` to images, `target="_blank" rel="noopener noreferrer"` to links, and `tabindex="0"` plus `role="region"` with `aria-label="Code"` to `pre`, so scrolling code is keyboard-reachable
- **States:** prev/next disabled at the ends; saved toggle `aria-pressed`.

### ManageFeedsView, AddFeedForm, FeedRow, CategoryManager, ConfirmDialog (`routes/ManageFeedsView`…)
- **Structure:** `<h1>` "Manage feeds" → health dashboard `<p>` ("17 active · 1 stale · 1 error · last refreshed 5 min ago") + "Refresh all" → `<section id="add">` `AddFeedForm` → `<section>` "Your feeds" with a `<ul>` of `FeedRow` grouped by category → `<section>` `CategoryManager`.
- **AddFeedForm:** a visible `<label>` "Feed URL" + `<input type="url" inputMode="url" aria-required="true" aria-describedby="feed-url-hint feed-url-error">`, a category `<select>` (default Uncategorized), and a submit button "Add feed". Hint: "Paste the RSS or Atom address, e.g. https://css-tricks.com/feed/".
  - On submit: `normalizeFeedUrl()` (adds `https://`, rejects non-http(s)) → duplicate check ("You already follow CSS-Tricks") → `fetchFeed()` → `parseFeed()`. On success it saves the feed and its first items, shows a preview card (icon, title, description, "12 items") and announces "Added CSS-Tricks".
  - Errors go inline, specific and plain: "This doesn't look like a web address", "We couldn't find a feed at this address (404)", "This page is HTML, not a feed. Try the site's /feed or /rss address", "The site took too long to answer. Try again". The entered text is kept; focus goes to the input.
  - The button shows "Checking feed…" while it works.
- **FeedRow:** `FeedIcon`, title (custom title if set, with the original under it), URL (truncated), `HealthBadge` with "Last fetched 5 min ago" / "Last success 2 days ago", "123 items · 4 unread", and actions:
  - "Edit": inline form with title + category, Save/Cancel; no modal, as `patterns.md` asks for routine actions
  - "Retry now" (only on error)
  - "Remove": opens `ConfirmDialog` "Remove CSS-Tricks? Its 123 items and read history will be deleted. Saved articles stay in Saved."
- **CategoryManager:** a `<ul>` of categories in order. Each one has an inline rename input, "Move up" / "Move down" buttons (manual ordering, accessible without drag-and-drop) and "Delete". Delete opens a `ConfirmDialog` with a choice: "Move its 6 feeds to: [Uncategorized ▾ / other categories]". At the end, an "Add category" form (`<label>` "New category", duplicate names rejected case-insensitively).
- **ConfirmDialog:** native `<dialog>` + `showModal()` (focus trapped by the browser, restored on close), `aria-labelledby` its heading; the destructive button uses `--color-error`, Cancel gets initial focus.

### SavedView (`routes/SavedView`)
- **Structure:** `<h1>` "Saved" + count; a toolbar with a search-within `<input type="search">` (label "Search saved"), a sort `<select>` ("Date saved" / "Date published") and the layout switcher; then the list from bookmark snapshots (the same ItemRow/ItemCard, plus "Saved 3 days ago" in the meta).
- **Empty:** "Nothing saved yet. Use the bookmark button on any article to read it later."

### SearchView (`routes/SearchView`)
- **Structure:** `<h1>` "Search" + `<p role="status">` "12 results for "container queries"". Filters (`<fieldset>`): Feed `<select>`, Category `<select>`, Date `<select>` (Any time / Past 24 hours / Past week / Past month). Results list in the Comfortable layout, with matches wrapped in `<mark>` (title and excerpt), source and date always shown.
- **No results:** "No articles match "contaner queries"." followed by suggestions: check the spelling, try fewer words, clear the filters (a button), and search Saved instead.
- **Recent searches:** the last 5, shown when the query is empty. They are stored in prefs, and a "Clear" button removes them.

### SettingsView (`routes/SettingsView`): accessibility-first reading
- **Structure:** `<h1>` "Settings" with two `<section>`s.
  - **Appearance:** Theme radio group (System / Light / Dark), Contrast (System / Standard / High), Motion (System / Reduce), Default layout (same 3 options as the switcher).
  - **Reading:** Text size (S / M / L / XL), Line height (Compact / Comfortable / Spacious), Line length (Narrow / Normal / Wide), Font (Serif: Georgia · Sans: Inter · Hyperlegible: Atkinson Hyperlegible), plus a **live preview paragraph** that uses the chosen settings.
  - A "Reset to defaults" button.
- **Behavior:** every control applies at once (no Save button) and persists to IndexedDB prefs. Each change is announced ("Dark theme on").
- **Structure details:** every group is a `<fieldset>` + `<legend>` with native radios styled as a segmented control. Each has a visible focus ring and visible text (no icons alone).

### AccessibilityView (`routes/AccessibilityView`)
- An accessibility statement covering the target (WCAG 2.1 AA), what was implemented (the list in section 12), how it was tested (keyboard only, NVDA on Windows, axe/Lighthouse, 200% zoom, reduced motion), the known limitations (third-party feed HTML quality, images without alt text in feeds) and a feedback contact via the GitHub repo issues link.

### Drawer, Toast, Skeleton, EmptyState, NotFoundView
- **Drawer:** `<dialog>` wrapper, used for the mobile sidebar.
- **Toast:** bottom-center (bottom-right from `lg`), `bg-surface`, `--shadow-md`, inside a polite live region. Example: "Marked 14 items as read. [Undo]". The Undo window is 5 s; it pauses on hover and on focus.
- **Skeleton:** blocks in `bg-tertiary`, with a shimmer that is disabled under reduced motion.
- **EmptyState:** a Lucide icon (decorative), an `h2`, a sentence and an optional action.
- **NotFoundView:** "This page doesn't exist", with links to All Items and the landing page.

## 9. Behavior & logic
### Routes (`src/router.tsx`, hash router)
| Path | Screen | `document.title` |
| --- | --- | --- |
| `#/` | LandingPage | "Frontpage: your front page for tech content" |
| `#/app` | FeedView, All Items | "All items · Frontpage" |
| `#/app/category/:categoryId` | FeedView, one category (`uncategorized` included) | "Frontend · Frontpage" |
| `#/app/feed/:feedId` | FeedView, one feed | "CSS-Tricks · Frontpage" |
| `#/app/saved` | SavedView | "Saved · Frontpage" |
| `#/app/search?q=&feed=&category=&range=` | SearchView | "Search: q · Frontpage" |
| `#/app/read/:itemId` | ReaderView | "{title} · Frontpage" |
| `#/app/feeds` | ManageFeedsView (`#add` focuses the URL input) | "Manage feeds · Frontpage" |
| `#/app/settings` | SettingsView | "Settings · Frontpage" |
| `#/accessibility` | AccessibilityView | "Accessibility · Frontpage" |
| `*` | NotFoundView | "Not found · Frontpage" |

`/app/*` routes share `AppLayout` and are lazy-loaded. An unknown `categoryId`/`feedId`/`itemId` shows an in-place "not found" empty state.

### Storage (`src/lib/db.ts`, IndexedDB via `idb`, database `frontpage`, version 1)
| Store | Key | Indexes | Value |
| --- | --- | --- | --- |
| `feeds` | `id` (uuid) | `url` (unique) | `{ id, url, siteUrl, title, customTitle?, description, iconUrl?, language?, categoryId \| null, addedAt, lastFetchedAt?, lastSuccessAt?, lastError?: { kind, status?, at }, errorCount, nextRetryAt? }` |
| `categories` | `id` | — | `{ id, name, order, colorIndex }` |
| `items` | `id` | `feedId`, `publishedAt` | `{ id, feedId, title, link, author?, publishedAt: ISO \| null, sortDate: ISO, fetchedAt, excerpt, hasFullContent, imageUrl? }` (no HTML: keeps the in-memory list small) |
| `contents` | `itemId` | — | `{ itemId, html }` (raw feed HTML, sanitized only at render time) |
| `readItems` | `itemId` | — | `{ itemId, readAt }` |
| `bookmarks` | `itemId` | `savedAt` | `{ itemId, savedAt, snapshot: { title, link, feedTitle, excerpt, publishedAt, hasFullContent } }` |
| `prefs` | `'prefs'` | — | `Prefs` (theme, contrast, motion, layout, sort, reader settings, sidebarCollapsed, expandedCategories, recentSearches) |
| `meta` | key | — | `{ seededAt, lastVisitAt }` |

- **Seed** (`seedLibrary()`): if `meta.seededAt` is missing, it creates the 5 categories (in the JSON's order, `colorIndex` 0-4) and the 19 feeds from `sample-feeds.json` `categories[*].feeds` (title, feedUrl, siteUrl, description). The JSON's `edgeCases` block is **not** seeded. "Restore the 19 sample feeds" (in the empty state) re-runs it, skipping URLs already there.
- **Item ids:** `itemId(feedId, item)` = `feedId + ':' + (guid ‖ link ‖ hash(title + publishedAt))`, so a re-fetch updates the same item instead of duplicating it (dedupe). An existing item keeps its `fetchedAt`; title/excerpt/content are overwritten with the newer version.
- **`sortDate`:** `publishedAt ?? fetchedAt`. Items without a date sort by when they were first seen and show "Date unknown" on hover.
- **Pruning:** after each successful fetch, keep the **200 newest items per feed**. Older items are deleted with their `contents` and `readItems`. Bookmarks survive because they hold a snapshot, so the read-state store can't grow without bound.
- **Deleting a feed** removes its items, contents and read rows in one transaction and keeps the bookmarks (they show "source removed"). **Deleting a category** reassigns its feeds (chosen target or `null`).
- **Multi-tab:** every write posts `{ type: 'changed', stores: [...] }` on `BroadcastChannel('frontpage')`. Other tabs reload those stores and dispatch `libraryLoaded`. Writes are idempotent `put`s, so the last write wins. `useFeedRefresh` takes a **Web Lock** (`navigator.locks.request('frontpage-refresh', { ifAvailable: true })`) so only one tab fetches at a time.

### State (`src/lib/library.ts`, `LibraryProvider`)
- `LibraryState = { status: 'loading' | 'ready', feeds: Record<id, Feed>, categories: Category[], items: Record<id, Item>, readIds: Set<string>, bookmarks: Record<itemId, Bookmark>, fetching: Record<feedId, true>, lastListIds: string[] }`.
- Actions (discriminated union):
  - library: `libraryLoaded`, `feedAdded`, `feedUpdated`, `feedRemoved`
  - categories: `categoryAdded`, `categoryRenamed`, `categoryMoved` (`direction: 'up' | 'down'`), `categoryDeleted` (`moveFeedsTo: id | null`)
  - fetching: `fetchStarted`, `feedFetched` (`items`), `feedFailed` (`error`, `at`)
  - read state: `itemsMarkedRead` (`ids`), `itemsMarkedUnread` (`ids`)
  - bookmarks: `bookmarkToggled` (`snapshot`, `at`)
  - lists: `listViewed` (`ids`)
- **Optimistic actions** in the provider: `dispatch` first, then the `db` write. If the write fails, dispatch the inverse action and show a toast ("Couldn't save. Your change was undone").
- **Selectors** (pure, memoized with `useMemo` in hooks):
  - `visibleItems(state, filter, sort)` filters by `{ kind: 'all' | 'category' | 'feed', id }`, then sorts by `sortDate` desc/asc
  - `unreadCounts(state)` returns `{ total, byFeed, byCategory, uncategorized }`
  - `groupByDay(items, now)`
  - `healthSummary(state, now)` returns `{ active, stale, error }`
- **Mark all read** (`markAllRead(scope)`): collects the unread ids in the current scope, dispatches `itemsMarkedRead`, and shows an undo toast that dispatches `itemsMarkedUnread` with the same ids.

### Feed fetching (client)
- **`fetchFeed(url, fetchFn)`** → `FetchResult`:
  - `{ ok: true, xml, finalUrl, movedTo, fetchedAt }`
  - `{ ok: false, kind: 'invalid-url' | 'blocked' | 'rate-limited' | 'timeout' | 'network' | 'http' | 'not-xml' | 'too-large' | 'proxy-unavailable', status? }`

  It never throws. A proxy 404 or a non-JSON answer maps to `proxy-unavailable`.
- **`useFeedRefresh()`:**
  - On dashboard mount, it refreshes every feed whose `lastFetchedAt` is older than **15 min** and whose `nextRetryAt` has passed. "Refresh" forces all; "Retry now" forces one.
  - It runs `runWithConcurrency(tasks, 4)`. Each task: `fetchStarted` → `fetchFeed` → `parseFeed` → `normalizeItems` → `db.putItems` + prune → `feedFetched`. Any failure goes through `classifyFetchError` and ends in `feedFailed`.
  - Results stream in per feed; the UI never waits for all of them.
  - When `movedTo` is set, it updates `feed.url` to it. The feed's own title only fills an empty `feed.title`: the seed's or the user's name wins.
- **`classifyFetchError(kind, status)`** → `{ temporary: boolean, message }`:
  - temporary: `timeout`, `network`, `rate-limited`, `http` 408/429/5xx, `proxy-unavailable`
  - permanent: `http` 404/410/401/403, `not-xml`, `not-a-feed`, `unparseable`, `invalid-url`, `blocked`, `too-large`
  - messages are plain language: "Feed not found (404). It may have moved.", "The site took too long to answer.", "This address returns a web page, not a feed."…
- **`retryDelay(attempt, random = Math.random)`** = `min(30 s × 2^attempt, 30 min) × (0.8 + 0.4 × random())`. Only temporary errors auto-retry (a `setTimeout` per feed while the app is open), for at most 5 attempts per session. After that the feed waits for a manual retry.
- **`feedHealth(feed, newestItemDate, now)`** → `'active' | 'stale' | 'error'`:
  - error: the last fetch failed (`lastError` newer than `lastSuccessAt`)
  - stale: fetched fine, but the newest item is more than **30 days** old (A List Apart): a warning, never "dead"
  - active: otherwise

  A feed with permanent errors on 3+ consecutive fetches is labelled "Feed looks dead. Check the address or remove it."

### Feed proxy (`server/feed-proxy.ts`, Netlify Function + Vite plugin)
`GET /api/frontpage/feed?url=<encoded feed URL>`
1. **Validate:** `parseTargetUrl()` accepts only `http:`/`https:`. `isPublicHost()` rejects `localhost`, `*.local`, IP literals in private/loopback/link-local ranges (`10/8`, `172.16/12`, `192.168/16`, `127/8`, `169.254/16`, `::1`, `fc00::/7`), to block SSRF. → `400 { error: { kind: 'invalid-url' | 'blocked' } }`.
2. **Rate limit:** `createRateLimiter({ limit: 60, windowMs: 60_000, now })` per client IP (`x-nf-client-connection-ip` / `x-forwarded-for`), held in memory per warm instance (basic, as the brief asks) → `429` with `Retry-After`.
3. **Fetch:** `fetchFn(url, { redirect: 'manual', signal: AbortSignal.timeout(10_000), headers: { 'User-Agent': 'FrontpageReader/1.0 (+https://josechallenges.netlify.app/advanced/frontpage-feed-reader/dist/)', Accept: 'application/rss+xml, application/atom+xml, application/rdf+xml, application/xml;q=0.9, text/xml;q=0.9, */*;q=0.5' } })`.
   - It follows up to 5 redirects by hand, re-validating each host. `movedTo` is the target of the unbroken run of 301/308 hops from the start (`301 → 302` gives the 301's target), else `null`. Only `http(s)` URLs from the feed are kept by the parser.
   - Timeout → `504 { kind: 'timeout' }`; network error → `502 { kind: 'network' }`; upstream non-2xx → `502 { kind: 'http', status }`.
4. **Read:** stream the body with a **5 MB** cap (→ `413 { kind: 'too-large' }`), then `decodeFeedBytes(bytes, contentType)`. A body that doesn't start (after an optional BOM/whitespace) with `<?xml`, `<rss`, `<feed` or `<rdf:RDF` gets `422 { kind: 'not-xml' }`. HTML pages land here.
5. **Respond** `200 { url, finalUrl, movedTo, status, xml, fetchedAt }` with `Content-Type: application/json`, `Cache-Control: public, max-age=300` and `Netlify-CDN-Cache-Control: public, durable, s-maxage=900, stale-while-revalidate=86400`. The CDN serves repeated requests for 15 min without touching the source, which is the "cache, don't hammer" requirement. Error responses get `Cache-Control: no-store`.

**Charset (`server/charset.ts`):** `detectCharset(contentType, bytes)` checks, in order:
1. a BOM (UTF-8/UTF-16)
2. the `charset=` parameter of `Content-Type`
3. the `encoding="…"` in the XML prolog (read as ASCII from the first 200 bytes)
4. the default `utf-8`

Labels are lowercased; `iso-8859-1`, `latin1` and `windows-1252` all decode with `TextDecoder('windows-1252')` (the WHATWG mapping browsers use). An unknown label falls back to UTF-8 with `fatal: false`. The output is always a JS string, sent to the client as JSON (UTF-8).

### Parsing (`src/lib/feed/`, browser)
- **`parseFeed(xml, feedUrl)`** → `{ ok: true, feed: ParsedFeed, partial: boolean } | { ok: false, error: 'not-a-feed' | 'unparseable' }`.
  1. **`fixXmlEntities(xml)`**: replaces HTML named entities that XML doesn't define (`&nbsp; &mdash; &ndash; &hellip; &rsquo; &lsquo; &ldquo; &rdquo; &copy; &reg; &trade; &eacute;` … a table of ~40) with numeric references, and bare `&` not followed by an entity with `&amp;`.
  2. `new DOMParser().parseFromString(fixed, 'application/xml')`. If the result has a `<parsererror>`, **partial mode**: re-parse as `text/html` (lenient; keeps everything up to the break) and query the same elements case-insensitively, with `partial: true`. If that finds no items and no channel title, the result is `unparseable`.
  3. **Detect the format** from the root: `rss` → RSS 2.0 (`channel > item`); `feed` (Atom namespace) → Atom 1.0 (`entry`); `rdf:RDF` → RSS 1.0 (`item` as siblings of `channel`). Anything else is `not-a-feed`. Lookups use `localName` plus namespace-agnostic helpers (`child(el, 'encoded')` for `content:encoded`, `creator` for `dc:creator`, `date` for `dc:date`).
- **Field mapping:**

  | Field | RSS 2.0 | Atom 1.0 | RSS 1.0 / RDF |
  | --- | --- | --- | --- |
  | feed title / link / description | `channel > title / link / description` | `title / link[rel=alternate] / subtitle` | `channel > title / link / description` |
  | feed icon | `channel > image > url` | `icon` ‖ `logo` | `image > url` |
  | language | `channel > language` | `xml:lang` on the root | `dc:language` |
  | item id | `guid` ‖ `link` | `id` | `rdf:about` ‖ `link` |
  | link | `link` (text) | `link[rel=alternate]` ‖ the first `link` `href` | `link` |
  | title | `title` (decoded with `textFromHtml`, because many feeds put entity-escaped HTML in it) | `title` (`type="html"` decoded) | `title` |
  | author | `author` ‖ `dc:creator` | `author > name` | `dc:creator` |
  | date | `pubDate` ‖ `dc:date` | `published` ‖ `updated` | `dc:date` |
  | full content | `content:encoded` | `content` (html/xhtml) | `content:encoded` |
  | summary | `description` | `summary` | `description` |
  | image | `enclosure[type^=image]` ‖ `media:content` / `media:thumbnail` ‖ the first `<img>` in content | `media:thumbnail` ‖ `link[rel=enclosure][type^=image]` ‖ the first `<img>` | the first `<img>` |

  Relative links resolve against the feed's site URL (or the feed URL).
- **`hasFullContent`** is true when the full content (or, when there is none, a summary) has more than ~600 characters of text **and** contains block markup (`<p>`, `<pre>`, `<h2>`…). So excerpt-only feeds (The Pragmatic Engineer, Hacker News) open the original, and full-content feeds (Cloudflare, Simon Willison, Josh Comeau) open the reader.
- **`toExcerpt(html, 280)`**: text only (tags stripped through `DOMParser` `text/html`, whitespace collapsed, Medium's "Continue reading on…" and HN's "Comments" tails removed), cut at a word boundary with "…".
- **`parseFeedDate(raw)`** → ISO string or `null`. It handles:
  - ISO 8601 with and without a timezone; a missing timezone is taken as UTC
  - RFC 822/2822 with numeric (`+0100`) and named zones (`GMT`, `UT`, `EST/EDT/CST/CDT/MST/MDT/PST/PDT`, `Z`)
  - two-digit years
  - a missing weekday, or a wrong one (Sun vs. Mon is ignored)
  - `2024-01-15 10:30:00`
  - extra spaces

  Empty or unparseable input returns `null`, never `Invalid Date`. Dates more than 1 day in the future are clamped to `fetchedAt`.

### Search (`src/lib/search.ts`)
- **`searchItems(items, query, { feedId?, categoryId?, range?, now })`**:
  - The query is lowercased, accents are stripped (`normalize('NFD')`) and it is split into terms. An item matches when **every** term appears in title + excerpt + feed title.
  - Ranking: title matches first, then `sortDate` desc.
  - The input uses `useDeferredValue`; on ~2,000 items it runs in a few ms (target < 500 ms).
- **`highlightSegments(text, terms)`** returns `[{ text, match: boolean }]`, rendered with `<mark>`. Terms are regex-escaped (`c++`, `.net`) and overlapping matches are merged.
- Saved's "search within" reuses `searchItems` on the bookmark snapshots.

### Layouts & preferences
- `Layout = 'comfortable' | 'compact' | 'cards'`; the default is **comfortable** (the preview's, best balance of scan and context). The layout is one global setting, persisted per device (IndexedDB is per device anyway), and the switcher sits in every list toolbar. Compact hides excerpts, tags and images; Cards emphasize images and fall back to a source block.
- `PrefsProvider` applies `data-theme`, `data-contrast` and `data-motion` to `<html>`, and `--reader-size`, `--reader-leading`, `--reader-measure` and `--reader-font` as inline custom properties on `<html>`, before first paint: a tiny inline script in `index.html` reads a `localStorage` mirror of those prefs, because IndexedDB is async. Without it, the page would flash the wrong theme.
- `meta.lastVisitAt` is saved on unload. It is not used for a banner (auto-refresh is out of scope), but it keeps the door open for a digest later.

### Formatting (`src/lib/format.ts`)
`formatRelativeTime(iso, now)` gives "just now", "5m ago", "2h ago", "yesterday", "3d ago", then "3 Mar" (same year) or "3 Mar 2025", with `Intl.RelativeTimeFormat`/`DateTimeFormat('en')`. `formatCount(n)` gives "" / "1"…"99" / "99+". `sourceColor(title)` hashes the title to one of 8 accessible tile colors (white text ≥ 4.5:1). `letterFor(title)` returns the first letter or digit, uppercased, skipping "The ".

### Data edge cases (from the starter's `data/README.md`)
| Case | Feeds | Handling |
| --- | --- | --- |
| Atom vs RSS 2.0 vs RDF | web.dev, Vercel, Simon Willison, Sidebar, Hugging Face are Atom | format detection + field table above |
| Full HTML content | Cloudflare, Simon Willison | `hasFullContent` → reader view, sanitized |
| Excerpt only | The Pragmatic Engineer | opens the original; reader shows the summary + link |
| Medium markup / tracking | UX Collective | pixel removal, "Continue reading" tail stripped |
| High volume (100+) | Hacker News Best, Sidebar | paging 30 at a time, prune to 200 per feed |
| Infrequent | A List Apart | "stale" warning only, never "dead" |
| Code-heavy | Josh Comeau, web.dev | `pre/code` kept, JetBrains Mono, scroll inside the block |
| Entities, encodings, date formats, missing fields | any | `fixXmlEntities`, `decodeFeedBytes`, `parseFeedDate`, optional fields |
| Dead URL (404) | added by hand (e.g. `https://example.com/this-feed-does-not-exist.xml`) | AddFeedForm error "We couldn't find a feed at this address (404)" |
| Duplicate | added by hand | "You already follow …" before any request |

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `sample-feeds.json` | `src/data/` | `db.ts` `seedLibrary()` | from the starter's `data/`; un-ignored in `.gitignore`; only `categories` is read |
| Token values from `tokens.css` | `src/styles/_tokens.scss` | everywhere | rewritten as SCSS custom properties + the deviations in section 6 |
| `favicon.svg` | `public/` | `index.html` | hand-made SVG of the preview's mark; relative `./favicon.svg` |
| Logo mark | `components/Logo/Logo.tsx` | TopBar, LandingPage | inline SVG, `aria-hidden`; the link carries the name |
| `app-screenshot.webp` (+ `-dark.webp`) | `src/assets/images/` | LandingPage hero | captured from the finished dashboard at 1280×800, ≤ 120 kB each; `<picture>` with `prefers-color-scheme` sources; width/height set |
| Inter, JetBrains Mono, Atkinson Hyperlegible | `node_modules/@fontsource*` | `main.tsx` imports | woff2 fingerprinted by Vite into `dist/assets/` |
| Lucide icons | `lucide-react` | all icon buttons | 16px inline/meta, 20px actions, 24px nav (brand kit); `aria-hidden`, buttons carry names |
| `rss2.xml`, `atom.xml`, `rdf.xml`, `broken.xml`, `windows-1252.bin` | `src/test/fixtures/` | unit tests, Playwright mock | small hand-written fixtures (3-6 items each) covering the edge cases; not JSON, so no ignore rule |
| `spec/`, `guidance/`, `AGENTS.md`, `CLAUDE.md`, `preview.jpg`, `tailwind.css`, `sample-feeds.opml`, `data/README.md`, `README-template.md` | not copied | n/a | reference only; the README template's sections are reused in the project README |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Unit files: `src/lib/**/*.test.ts`, `server/**/*.test.ts` (parser tests start with `// @vitest-environment jsdom`). Browser files: `tests/e2e/frontpage.spec.ts` with `tests/e2e/mock-proxy.ts`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `parseFeed` (RSS 2.0) | `rss2.xml`: one item with `content:encoded`, one with only a `description`, one with no `pubDate` and no author, a title containing `&amp;#8217;` and `&mdash;` | `format: 'rss2'`, 3 items; titles decoded ("Don’t — stop"); item 1 `hasFullContent: true`, item 2 `false`; item 3 `publishedAt: null`, `author` undefined; links absolute |
| 2 | `parseFeed` (Atom + RDF) | `atom.xml` (`link rel=alternate` + `rel=self`, `content type="html"`, `updated` only); `rdf.xml` (items outside `channel`, `dc:date`, `dc:creator`) | Atom: link = the alternate href, `publishedAt` from `updated`, `iconUrl` from `<icon>`; RDF: `format: 'rss1'`, 2 items with author and ISO dates |
| 3 | `parseFeed` (broken) | `broken.xml` (bare `&` and an unclosed tag after item 2); `"<html><body>Not a feed</body></html>"`; `""` | first: `ok: true, partial: true`, the 2 items before the break; second: `{ ok: false, error: 'not-a-feed' }`; third: `{ ok: false, error: 'unparseable' }` |
| 4 | `parseFeedDate` | `"Mon, 15 Jan 2024 10:30:00 GMT"`, `"Mon, 15 Jan 2024 10:30:00 PST"`, `"2024-01-15T10:30:00+01:00"`, `"2024-01-15 10:30:00"`, `"15 Jan 24 10:30 +0000"`, `"garbage"`, `""` | `2024-01-15T10:30:00.000Z`, `…T18:30:00.000Z`, `…T09:30:00.000Z`, `…T10:30:00.000Z` (no zone = UTC), `…T10:30:00.000Z`, `null`, `null` |
| 5 | `decodeFeedBytes` / `detectCharset` | `windows-1252.bin` (bytes `0x92` and `0xE9`) with header `text/xml; charset=ISO-8859-1`; the same bytes with no header but the prolog `encoding="windows-1252"`; UTF-8 bytes with a BOM and a wrong header | `"’"` and `"é"` decoded in both; charset `windows-1252`; the BOM wins → UTF-8 text without the BOM character |
| 6 | `classifyFetchError` + `retryDelay` + `feedHealth` | `('http', 404)`, `('http', 503)`, `('timeout')`; `retryDelay(0…7, () => 0.5)`; health for: last fetch failed; OK but newest item 45 days old; OK and fresh | permanent / temporary / temporary with plain messages; 30 s, 60 s, 120 s … capped at 1 800 s; `'error'`, `'stale'`, `'active'` |
| 7 | `libraryReducer` + `unreadCounts` | state with 2 categories, 3 feeds, 5 items (2 read); `categoryDeleted(Frontend, moveFeedsTo: null)`; `itemsMarkedRead` for a category scope; then `itemsMarkedUnread` (undo) | the deleted category's feeds have `categoryId: null` and count under `uncategorized`; totals per feed / category / total are correct after each step; undo restores the exact previous counts |

### Browser tests (1-3)
Every test: `mock-proxy.ts` routes `**/api/frontpage/feed?**` and answers by the `url` parameter. CSS-Tricks → `rss2.xml`, web.dev → `atom.xml`, Cloudflare → a full-content fixture, `https://example.com/this-feed-does-not-exist.xml` → `502 { error: { kind: 'http', status: 404 } }`, every other seeded feed → a tiny one-item RSS fixture. `page.clock.setFixedTime('2026-03-10T12:00:00Z')`. Each test gets a fresh context, so IndexedDB is empty.

| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | First visit → browse → read | Open `/#/`; click "Open your front page"; wait for the list; click "Frontend" in the sidebar; note its unread count; open the Cloudflare item from All Items (full content); click "Next" | The landing h1 is visible. The dashboard shows the 5 categories and 19 feeds, items grouped under "Today"/"Yesterday", and "All feeds healthy" after loading. The Frontend view shows only Frontend sources. The reader shows the article `h1`, the source, the date and "Open original" with `target=_blank`, and no `<script>` inside `.readerContent`. Next opens the following item. Back in the list, both items appear read and the unread counts went down by 2. |
| 2 | Manage feeds: add (error + success), edit, remove | Go to Manage feeds. Add `not a url`; add the dead example.com URL; add `https://css-tricks.com/feed/` (a duplicate); add a new mocked URL `https://example.org/feed.xml` (RSS fixture) into "Design"; edit its title to "Example"; remove it and confirm | Error "This doesn't look like a web address", linked by `aria-describedby`. The dead URL gives "We couldn't find a feed at this address (404)" and keeps the input. The duplicate gives "You already follow CSS-Tricks". The new feed shows its title, description, icon tile and item count, and appears under Design in the sidebar. The renamed title "Example" shows in the sidebar. After the confirm dialog it disappears from the sidebar and its items are gone. |
| 3 | Search, bookmark, layout and settings persist | In All Items, choose the "Cards" layout. Type "container" in the search box and press Enter. Save the first result. Open Settings and choose Dark theme and text size L. Reload the page. | Search shows "N results for "container"" with `<mark>container</mark>` in a title. The Saved count in the nav reads 1 and Saved lists the item. After the reload: `<html data-theme="dark">`, the list renders as a card grid, Saved still has 1 item, and the reader body uses the L size (`--reader-size: 1.25rem`). |

## 12. Accessibility
Targets WCAG 2.1 AA everywhere, plus the **accessibility-first** extras (the differentiator). Checklist from `guidance/accessibility.md`:
- **Landmarks:** `<header>` (top bar), `<nav aria-label="Feeds">` (sidebar), `<main id="main">`, `<footer>` (landing), `<search>` around the search form. There is one `<main>` per page.
- **Skip link:** "Skip to content", the first focusable element, visible on focus.
- **Headings:** one `<h1>` per view (view title / article title / landing hero). Day groups and sidebar sections are `<h2>`, items are `<h3>`. Feed HTML headings are shifted to start at `<h2>`, so the hierarchy never skips.
- **Titles:** a unique `document.title` per route (section 9). Focus moves to the `h1` after navigation, and the route change is announced.
- **Lists:** items, feeds, categories and nav are `<ul>/<li>`; each item is an `<article>` labelled by its title.
- **Images:** feed icons and letter tiles are decorative (`alt=""`/`aria-hidden`), with the source name in text. Article images keep the feed's `alt`; missing alt becomes `alt=""` (decorative), and the statement says so. The landing screenshot has a descriptive alt.
- **Read/unread:** the dot plus font weight plus color (never color alone), and a visually hidden "Unread, " prefix in the title link's name. Toggle buttons use `aria-pressed`.
- **Health:** icon + color + text, e.g. `aria-label="Feed status: error. Last fetch failed 2 hours ago"`.
- **Forms:** visible `<label>`s (the search label is visually hidden but present), `aria-required`, errors linked with `aria-describedby` and `aria-invalid`, focus moved to the field with the error, input kept on error. Settings use `<fieldset>`/`<legend>` radio groups.
- **Dialogs:** native `<dialog>` with `showModal()` (focus trap, Escape, focus restored to the opener), labelled by their heading.
- **Disclosure:** category groups use `button[aria-expanded][aria-controls]`.
- **Live regions** (`AnnouncerProvider`):
  - polite: route changes, "Refreshing 19 feeds…" / "Feeds updated", "Marked 14 items as read", search result counts, "Added CSS-Tricks", settings changes
  - assertive: only save failures

  Loading regions get `aria-busy="true"`.
- **Keyboard:** everything is reachable with Tab in reading order, and there are no traps. "/" focuses search. Row actions appear on `:focus-within`. Scrollable `pre` blocks and the sidebar can be focused. The "Load more" button is the keyboard fallback for infinite scroll.
- **Focus:** a `:focus-visible` ring on every interactive element (2px accent, offset 2px; 3px in high contrast). There is no ring on mouse click.
- **Contrast:** the adjusted tertiary text (section 6) passes AA in both themes; the high-contrast mode reaches AAA body text. Links in articles and on the landing page are underlined.
- **Motion:** honors `prefers-reduced-motion`, and the Settings "Reduce" option sets `data-motion="reduce"`, which removes the drawer slide, shimmer, spin and fades. Auto-refresh never moves the reading position: new items are merged below the current scroll anchor, without jumping.
- **Reading comfort (differentiator):** text size, line height, line length and font (Georgia / Inter / Atkinson Hyperlegible) in Settings, with a live preview. Zoom to 200% and reflow at 320px without horizontal scroll.
- **Language:** `<html lang="en">`; the reader's `<article lang>` comes from the feed's language when present.
- **Testing** (recorded on the Accessibility page and in the README): keyboard-only pass of every route, NVDA + Chrome on Windows (browse, open item, bookmark, search), Lighthouse/axe on landing, list, reader and settings, 200% zoom, reduced motion, high contrast.

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `advanced` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab:
```json
{
  "url": "./advanced/frontpage-feed-reader/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_475/Challenges/i7jadhxqxallmkdkm4yc.jpg",
  "name": "Frontpage Feed Reader",
  "title": "REACT - TS - SASS",
  "subtitle": "Product Challenge"
}
```
And a matching row at the top of the Advanced rows in the root `README.md` project table:
```markdown
| Frontpage Feed Reader | React · TypeScript · SASS · Netlify Functions | [Code](docs/advanced/frontpage-feed-reader/) · [Live](https://josechallenges.netlify.app/advanced/frontpage-feed-reader/dist/) |
```
**Project README** (`docs/advanced/frontpage-feed-reader/README.md`): the challenge's `README-template.md` structure, filled in:
- Overview and tech stack table (React 19 + TS, IndexedDB, Netlify Functions, SCSS Modules)
- Design decisions: the layout customization in full; onboarding and digest marked "not built, and why"; navigation and item design
- Development journey and AI collaboration reflection
- The differentiator
- Self-assessment, Lighthouse scores, known limitations (no accounts or sync, per-instance rate limit, GitHub Pages has no proxy)
- Running locally (rows 2, 10, 16)
- Environment variables: none

## 14. Acceptance criteria
- [ ] Follows the brand kit (colors, type scale, spacing, radii) and the preview's feed-view structure at 1280px; works from 320px up to 1440px and wider (there are no fixed mobile/desktop designs: the challenge leaves layout to us)
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px, and at 200% zoom)
- [ ] All interactive states implemented: hover, focus-visible, active nav, unread/read, loading skeletons, empty states, feed errors (temporary/permanent), form errors, dialogs, toasts with undo
- [ ] All user stories in section 3 work against the **real feeds** (through `npm run dev` and `netlify dev`): the 19 sample feeds load, parse and show
- [ ] Data survives reloads (IndexedDB) and stays in sync between two open tabs
- [ ] The function rejects non-http(s), private hosts and bodies over 5 MB, and times out at 10 s; successful responses are CDN-cached
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML, announced updates, AA contrast in light, dark and high contrast; the accessibility page exists
- [ ] Lighthouse on the deployed site: Performance > 85, Accessibility > 90, Best Practices > 90 (recorded in the project README)
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (`npm run lint` and `npm run typecheck` clean; the build has no errors)
- [ ] Works from the sub-path `/advanced/frontpage-feed-reader/dist/` under `netlify dev` and on the live site: hash routes, deep links, reload, fonts and the proxy all work
- [ ] Only source and deploy files are committed (no `node_modules/`, `.netlify/` or test reports); the JSON config and seed are un-ignored; `dist/` is committed; `netlify.toml` is at the repo root
- [ ] Showcase JSON (card first in the Advanced tab), root README row and project README done

## 15. Assumptions
1. **Netlify site settings:** the current site publishes `docs/` with no build command (as `CLAUDE.md` describes). The new `netlify.toml` restates that and adds the functions folder; check the Netlify UI before the first deploy (T1.2).
2. **Function name and path:** `/api/frontpage/feed`, namespaced so later projects can add their own functions without clashing.
3. **Rate limit:** 60 requests/min per IP per warm function instance (in memory). Good enough as "basic rate limiting"; the CDN cache does most of the protection.
4. **Refresh policy:** feeds refresh when the dashboard opens if they're older than 15 min, plus the manual Refresh / Retry. There is no timed auto-refresh and no "N new items" banner (the stretch "Refresh and polling" was not chosen).
5. **Item limit:** 200 per feed kept in IndexedDB. Hacker News Best and Sidebar never grow without bound.
6. **Reader vs original:** the title opens the reader only when the feed carries full content (`hasFullContent`); otherwise the original opens in a new tab. "Open original" is always available.
7. **Default layout:** Comfortable (the preview's). The setting is global, not per category.
8. **Hyperlegible font:** Atkinson Hyperlegible (on npm via Fontsource, SIL OFL) stands in for "OpenDyslexic or similar", so no font files are downloaded by hand. OpenDyslexic can be added later as a fourth option.
9. **Category colors:** six extra color pairs (section 6) taken from the preview's dots/tags. Tertiary text is darkened/lightened for AA.
10. **Landing screenshot:** captured from the finished app in T5 (light and dark), compressed to webp. Until then the hero shows a CSS placeholder of the same size, so there is no layout shift.
11. **Copy:** landing, empty states and error messages use the wording proposed in sections 8-9.
12. **Not built** (documented in the README as product decisions): Digest and Discover (the preview's top tabs), onboarding beyond the empty state with "Restore sample feeds", OPML, keyboard shortcuts beyond "/", accounts.
13. **Attribution:** the landing footer carries "Challenge by Frontend Mentor. Coded by joseriosdev | Thank you Jesus my LORD!" like the other projects; inside the app, the line sits at the bottom of Settings.
14. **Showcase subtitle:** "Product Challenge", to mark it apart from the usual design challenges.

## 16. Implementation plan
Tickets: 5 · the app has several screens that each work on their own, a data layer (proxy + parser + storage) under them, and features that are projects in themselves (feed management, bookmarks/search/layouts, the accessibility differentiator). One ticket would need ~25 steps. Each ticket leaves `main` deployable. Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Foundation: setup, feed proxy, parser, storage
- **Done when:** the project builds and deploys under its sub-path; the Netlify Function returns real feeds; RSS 2.0 / Atom / RDF / broken feeds parse; the library seeds into IndexedDB; the landing page and a first plain list of the 19 feeds' items render; unit tests 1-7 pass.
- **Depends on:** none
- **Branch:** `feature/frontpage-feed-reader-t1-foundation`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `frontpage feed reader (T1): scaffold react ts with sass, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts` (without the plugin yet), `tsconfig.*.json`, `package.json`, `.oxlintrc.json`, `playwright.config.ts`, `index.html`, `public/favicon.svg`, `src/data/sample-feeds.json`, root `.gitignore` | `npm run dev` shows an empty page, no console errors; `npm run build` writes `dist/index.html`; lint + typecheck clean; the three `git check-ignore` checks print the expected rules |
| T1.2 | `frontpage feed reader (T1): netlify feed proxy function with charset decoding and dev plugin` | `server/feed-proxy.ts`, `charset.ts`, `url-guard.ts`, `rate-limit.ts`, `vite-feed-proxy.ts`, `charset.test.ts`, `netlify/functions/feed.mts`, `vite.config.ts`, root `netlify.toml`, `src/test/fixtures/windows-1252.bin` | `npm run test:run` passes test 5; in `npm run dev`, `/api/frontpage/feed?url=https://css-tricks.com/feed/` returns JSON with `xml`; `?url=http://localhost` gives 400 `blocked`; the example.com dead URL gives 502 `http` 404; `npx netlify-cli@latest dev --offline` at the root serves the same endpoint |
| T1.3 | `frontpage feed reader (T1): rss, atom and rdf parser with entity, date and excerpt handling` | `src/lib/types.ts`, `src/lib/feed/*`, fixtures `rss2.xml`, `atom.xml`, `rdf.xml`, `broken.xml`, `parse-feed.test.ts`, `dates.test.ts` | `npm run test:run` passes tests 1-5 |
| T1.4 | `frontpage feed reader (T1): fetch status rules, library reducer, selectors and indexeddb repository` | `fetch-status.ts`, `library.ts`, `format.ts`, `concurrency.ts`, `api.ts`, `db.ts`, `sync.ts`, tests 6-7 | `npm run test:run` passes all 7 unit tests; typecheck clean |
| T1.5 | `frontpage feed reader (T1): tokens, themes, fonts, router, landing page and first feed list` | `src/styles/**`, `main.tsx`, `router.tsx`, `state/LibraryProvider.tsx`, `hooks/useFeedRefresh.ts`, `routes/LandingPage/*`, a minimal `routes/FeedView` (plain list of titles + sources), `Logo/*`, `dist/` | Landing matches the brand kit in light and dark (OS setting); "Open your front page" goes to `#/app`, where the 19 feeds load 4 at a time and their items appear newest first; DevTools → Application → IndexedDB shows the stores; reload keeps the data with no refetch within 15 min; `npx netlify-cli@latest dev --offline` → `/advanced/frontpage-feed-reader/dist/` works |

### T2 · Reading dashboard
- **Done when:** the app shell (top bar, sidebar, mobile drawer), the Comfortable item list with day groups, category/feed filters, counts, infinite scroll and skeletons, read/unread with mark-all + undo, the reader view with prev/next, and the health summary all work; browser test 1 passes.
- **Depends on:** T1
- **Branch:** `feature/frontpage-feed-reader-t2-dashboard`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T2.1 | `frontpage feed reader (T2): app shell with top bar, sidebar, category nav, drawer and announcer` | `routes/AppLayout/*`, `TopBar/*`, `Sidebar/*`, `CategoryNav/*`, `HealthSummary/*`, `CountBadge/*`, `Drawer/*`, `state/AnnouncerProvider.tsx` | sidebar persistent from 1024px, a `<dialog>` drawer below it (Escape and backdrop close it, focus returns to the menu button); categories expand/collapse; counts show "99+" past 99; the skip link works; focus moves to the `h1` on route change |
| T2.2 | `frontpage feed reader (T2): comfortable item list with day groups, filters, paging and skeletons` | `routes/FeedView/*`, `ListToolbar/*`, `SortMenu/*`, `ItemList/*`, `ItemRow/*`, `DayHeading/*`, `FeedIcon/*`, `CategoryTag/*`, `UnreadDot/*`, `Skeleton/*`, `EmptyState/*`, `hooks/useVisibleItems.ts`, `useInfiniteScroll.ts` | the layout matches the preview at 1280px; `#/app/category/<id>` and `#/app/feed/<id>` filter; Newest/Oldest sort; scrolling Hacker News loads 30 more each time without jank; skeletons have no layout shift (Lighthouse CLS ≈ 0); empty category message |
| T2.3 | `frontpage feed reader (T2): read state, mark all read with undo and multi-tab sync` | `LibraryProvider.tsx` (optimistic actions), `ItemRow` actions, `Toast/*`, `hooks/useUndoToast.ts` | clicking an item marks it read (dot gone, counts drop); toggling works; "Mark all in Frontend as read" + Undo restores the counts; a second tab updates within a second; reload keeps the state |
| T2.4 | `frontpage feed reader (T2): reader view with sanitized content, metadata and prev next` | `routes/ReaderView/*`, `lib/sanitize.ts`, `styles/_reader.scss` | a Cloudflare/Simon Willison article renders headings, code (scrolls inside), images (lazy, responsive) and no scripts/pixels; Pragmatic Engineer items open the original in a new tab; prev/next follow the list it came from; "Back to Frontend" returns to the same scroll position |
| T2.5 | `frontpage feed reader (T2): feed error states, retry with backoff and health indicators` | `useFeedRefresh.ts` (timers, Web Lock, redirects), `HealthBadge/*`, sidebar feed icons, toolbar Refresh | with a feed URL changed by hand to a 404 in IndexedDB: the sidebar shows the error icon and the summary "1 feed needs attention"; a timeout (DevTools offline) retries after ~30 s, then ~1 min; Refresh spins and announces; the rest of the UI keeps working |
| T2.6 | `frontpage feed reader (T2): proxy mock, browser test 1 and build` | `tests/e2e/mock-proxy.ts`, `frontpage.spec.ts` (test 1), `dist/` | `npm run test:e2e` passes test 1; `npm run build` clean; `netlify dev` check at the sub-path |

### T3 · Feed & category management
- **Done when:** users can add (validated, specific errors), edit and remove feeds, see the health dashboard with retry, and create, rename, reorder and delete categories; browser test 2 passes.
- **Depends on:** T2
- **Branch:** `feature/frontpage-feed-reader-t3-manage`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T3.1 | `frontpage feed reader (T3): add feed form with url validation, duplicate check and feed preview` | `routes/ManageFeedsView/*`, `AddFeedForm/*`, `lib/validate-url.ts`, `db.ts` | adding `https://www.smashingmagazine.com/feed/` after removing it shows the preview card and announces it; `not a url`, the dead 404 URL, an HTML page (`https://example.com/`) and a duplicate show the four specific messages, keep the input and focus it; the "+" in the top bar lands with focus in the URL field |
| T3.2 | `frontpage feed reader (T3): feed rows with health dashboard, inline edit, retry and remove dialog` | `FeedRow/*`, `ConfirmDialog/*`, `HealthBadge` | the dashboard counts active/stale/error (A List Apart = stale); inline edit of title/category updates the sidebar at once; Retry now refetches one feed; Remove asks first, deletes its items, keeps its bookmarks |
| T3.3 | `frontpage feed reader (T3): category manager with create, rename, reorder and delete with reassignment` | `CategoryManager/*`, `library.ts` actions, `db.ts` | new category gets the next color; rename is reflected everywhere; Move up/down changes the sidebar order; delete asks where its feeds go; Uncategorized appears only when it has feeds; "Restore the 19 sample feeds" works from the empty state |
| T3.4 | `frontpage feed reader (T3): browser test 2 and build` | `frontpage.spec.ts` (test 2), `mock-proxy.ts`, `dist/` | `npm run test:e2e` passes tests 1-2; build clean |

### T4 · Bookmarks, search and layouts
- **Done when:** Saved (count, sort, search within, remove), full search with filters and highlights, and the three layouts (Comfortable / Compact / Cards, persisted) work; browser test 3 passes (minus the settings part, added in T5).
- **Depends on:** T3
- **Branch:** `feature/frontpage-feed-reader-t4-saved-search-layouts`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T4.1 | `frontpage feed reader (T4): bookmarks with saved view, count, sort and search within` | `routes/SavedView/*`, bookmark buttons in `ItemRow`/`ReaderView`, `PrefsProvider` (sort) | saving from list and reader updates the nav count; Saved sorts by date saved/published; search-within filters; an item whose feed was removed stays saved |
| T4.2 | `frontpage feed reader (T4): search with highlights, filters, recent searches and no results state` | `lib/search.ts`, `SearchBox/*`, `routes/SearchView/*` | "/" focuses search; "container queries" highlights both words; `c++` doesn't crash; feed/category/date filters narrow results; results in < 500 ms (Performance panel); helpful no-results state; recent searches listed and clearable |
| T4.3 | `frontpage feed reader (T4): layout switcher with compact list and card grid` | `LayoutSwitcher/*`, `ItemCard/*`, `ItemRow` (compact variant), `ItemList` | the three layouts switch instantly and persist on reload; cards are 1 / 2 / 3 columns at 375 / 768 / 1440px; feeds without images show the source block; compact rows are 44px tall on touch |
| T4.4 | `frontpage feed reader (T4): browser test 3 core and build` | `frontpage.spec.ts` (test 3 without settings), `dist/` | `npm run test:e2e` passes tests 1-3; build clean |

### T5 · Accessibility-first reading and ship
- **Done when:** Settings (theme, contrast, motion, reader typography with preview), the accessibility statement, the final a11y and performance pass, the landing screenshot, and the project README are done; every user story and acceptance criterion is met; the showcase card and root README row exist.
- **Depends on:** T4
- **Branch:** `feature/frontpage-feed-reader-t5-a11y-ship`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T5.1 | `frontpage feed reader (T5): settings for theme, contrast, motion and reader typography` | `routes/SettingsView/*`, `state/PrefsProvider.tsx`, `styles/_themes.scss`, `index.html` (no-flash script) | each option applies instantly with a live preview and is announced; the dark theme survives a reload with no light flash; high contrast underlines links and reaches AAA on body text (DevTools contrast); Reduce motion stops the drawer slide, shimmer and spinner; Atkinson Hyperlegible loads only when chosen |
| T5.2 | `frontpage feed reader (T5): accessibility statement, focus and live region audit` | `routes/AccessibilityView/*`, components touched by fixes | keyboard-only pass of every route; NVDA reads items as "Unread, title, source, time"; Lighthouse Accessibility ≥ 95 on landing, list, reader and settings; 320px and 200% zoom without horizontal scroll |
| T5.3 | `frontpage feed reader (T5): landing screenshot, performance pass and browser test 3 settings` | `src/assets/images/app-screenshot*.webp`, `LandingPage`, lazy routes, `frontpage.spec.ts` (settings part) | Lighthouse on `netlify dev`: Performance > 85 (landing TTI < 2 s), Best Practices > 90; no CLS from the hero image; `npm run test:e2e` passes all 3 tests |
| T5.4 | `frontpage feed reader (T5): build, project readme, showcase card and readme row` | `dist/`, `docs/advanced/frontpage-feed-reader/README.md`, `docs/assets/rawProjectsData.json`, `README.md` | `npm run lint`, `npm run typecheck`, `npm run test:run` clean; `npm run build` clean; `npx netlify-cli@latest dev --offline` → the card is first in the Advanced tab and opens `/advanced/frontpage-feed-reader/dist/` with real feeds, deep links and reload working; after deploy, the live URL loads the feeds through the function (incognito) and the Lighthouse scores go into the README |
