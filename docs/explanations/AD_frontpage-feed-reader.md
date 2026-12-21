# Overview

Frontpage is an RSS/Atom reader: it gathers 19 tech blogs (or any feed you add) into one calm reading dashboard that works offline from IndexedDB. It was built in five tickets: a data layer first (server proxy, parser, storage), then reading, managing feeds, finding things, and finally the accessibility settings that are the project's differentiator.

## How it fits together

1. **T1 · Foundation**: a Netlify Function proxy, a parser for three feed formats, a pure reducer and IndexedDB
2. **T2 · Reading dashboard**: app shell, day-grouped list, read state with undo, sanitized reader view
3. **T3 · Feed management**: add a feed by URL, edit and remove feeds, manage categories
4. **T4 · Bookmarks & search**: saved items with snapshots, accent-insensitive search, three layouts
5. **T5 · Accessibility & ship**: theme, contrast, motion and reader typography, audit, performance pass

## Stack

- React 19 + TypeScript, built with Vite, hash router (React Router)
- SCSS Modules on design tokens (CSS custom properties)
- IndexedDB via `idb`, cross-tab sync with `BroadcastChannel` and Web Locks
- A Netlify Function (the feed proxy) and DOMPurify for untrusted HTML
- Self-hosted fonts (Fontsource) and Lucide icons
- **Tests:** Vitest (unit) and Playwright (browser, Chromium)
- **Linting:** Oxlint

## What you learn

- Keeping logic pure: reducer, selectors and rules with no React, DOM or clock inside
- Treating feed XML and HTML as untrusted input (SSRF guard, URL allow-list, sanitizer)
- Optimistic updates with rollback, and keeping several tabs in sync
- Accessibility as design: live regions, focus management, native `<dialog>` and radio groups

## Flow Diagram

```mermaid
flowchart TD
  subgraph browser["Browser"]
    open["Open #/app"] --> load["LibraryProvider: loadLibrary()"]
    idb[("IndexedDB")] --> load
    load -->|"libraryLoaded"| state["Library state (reducer)"]
    state --> list["Feed, category, saved and search lists"]
    state -->|"feeds older than 15 min, 4 at a time"| fetchFeed["fetchFeed(url)"]
    parse["parseFeed() and normalizeItems()"] -->|"saveFetchedItems()"| idb
    parse -->|"feedFetched"| state
    parse -->|"postChange()"| tabs["Other open tabs reload"]
    list -->|"open an item"| reader["ReaderView: sanitized HTML"]
    idb -->|"item content"| reader
    list -->|"mark read, save, edit feeds"| action["Optimistic action, with rollback"]
    action --> state
    action -->|"persist"| idb
    add["Add a feed by URL"] --> fetchFeed
  end
  subgraph server["Netlify Function (feed proxy)"]
    guard["Guard the URL (SSRF)"] --> rate["Rate limit"]
    rate --> get["Fetch, cap size, decode"]
  end
  fetchFeed -->|"GET /api/frontpage/feed"| guard
  get <-->|"RSS, Atom"| blogs(["Blog servers"])
  get -->|"JSON with the XML"| parse
```

# T1 · Foundation: setup, feed proxy, parser, storage

## Summary

T1 builds everything under the screens. Browsers can't read most feeds directly (the sites send no CORS header), so a small **server proxy** fetches them. A **parser** turns RSS 2.0, Atom and RSS 1.0/RDF into one shape. A **pure reducer** holds the library state, and **IndexedDB** keeps it between visits. By the end, the landing page and a plain list of the 19 sample feeds work, and unit tests 1-7 pass. The big lessons: keep side effects at the edges, and never trust data from the network.

## The Flow

```
Browser                                   Netlify (or the Vite dev server)
───────                                   ───────────────────────────────
main.tsx → router (hash) → LandingPage
"Open your front page" → #/app
  AppLayout (lazy chunk) → LibraryProvider
    loadOnce(): seed sample feeds on first visit → loadLibrary() from IndexedDB
    dispatch(libraryLoaded) → list renders from storage at once
  useFeedRefresh: feeds older than 15 min, 4 at a time
    fetchFeed(url) ──GET /api/frontpage/feed?url=…──► handleFeedRequest
                                                     guard URL → rate limit → fetch
                                                     (manual redirects) → cap size
                                                     → decode charset → JSON {xml}
    parseFeed(xml) → normalizeItems() → saveFetchedItems() (one transaction)
    dispatch(feedFetched) → that feed's items appear
    postChange() → other open tabs reload
```

## Files Changed

**server/feed-proxy.ts** (new)
The proxy itself, written only with web-standard `Request`/`Response`/`fetch`, so the same function runs on Netlify and inside Vite.

**server/url-guard.ts**, **server/charset.ts**, **server/rate-limit.ts** (new)
Pure helpers for the proxy: which URLs are allowed, how bytes become text, how many requests one client may make.

**server/vite-feed-proxy.ts**, **netlify/functions/feed.mts**, root **netlify.toml** (new)
Two thin adapters that mount the same handler: a Vite plugin for `npm run dev`/`preview`, and the Netlify Function for production.

**src/lib/feed/** (new): `parse-feed.ts`, `normalize.ts`, `dates.ts`, `entities.ts`
The parser (adapter pattern: nothing outside this folder knows the feed format), ids and excerpts, date parsing.

**src/lib/types.ts**, **library.ts**, **fetch-status.ts**, **format.ts** (new)
The data model, the reducer and its selectors, the fetch rules (errors, backoff, health).

**src/lib/db.ts**, **sync.ts**, **api.ts**, **concurrency.ts** (new)
The IndexedDB repository, cross-tab messages, the client side of the proxy, a small worker pool.

**src/state/LibraryProvider.tsx**, **src/hooks/useFeedRefresh.ts** (new)
Where React meets the pure code: load once, provide state and actions, fetch due feeds.

**src/router.tsx**, **src/main.tsx**, **src/styles/** (new)
Hash router with lazy routes, providers, design tokens and themes.

**vite.config.ts**, **tsconfig*.json**, **.oxlintrc.json**, **playwright.config.ts**, **package.json** (new)
Tooling (see the Tooling & Commands page). `dist/` is generated by `npm run build`.

## Code Walkthrough

### One handler, two hosts

- Where: [feed.mts:13-19](docs/advanced/frontpage-feed-reader/netlify/functions/feed.mts#L13-L19), [vite-feed-proxy.ts:11-39](docs/advanced/frontpage-feed-reader/server/vite-feed-proxy.ts#L11-L39)
- The handler takes a `Request` and its dependencies, and returns a `Response`. Netlify calls it directly; the Vite plugin converts Node's `req`/`res` into a `Request` and back.

```ts
export default (request: Request): Promise<Response> =>
  handleFeedRequest(request, { fetchFn: fetch, now: Date.now, limiter });

export const config = { path: '/api/frontpage/feed' };
```

- Why: the app always calls the same-origin path `/api/frontpage/feed`, so there is no CORS and no environment switch in the client. Note the comment: `config` must be a **literal**, because Netlify reads it from the source without running it.

### The proxy, step by step

- Where: [feed-proxy.ts:57-161](docs/advanced/frontpage-feed-reader/server/feed-proxy.ts#L57-L161)
- 1) validate the target URL, 2) rate limit per client IP, 3) fetch with `redirect: 'manual'` so **every hop is checked again** by the URL guard, 4) read the body with a 5 MB cap, decode it and check that it looks like a feed, 5) answer JSON with cache headers.

```ts
stillPermanent &&= response.status === 301 || response.status === 308;
if (stillPermanent) movedTo = next.url;
```

- Why manual redirects: an allowed public URL could redirect to `http://169.254.169.254/` (cloud metadata). Following redirects by hand means each `Location` goes through [parseTargetUrl](docs/advanced/frontpage-feed-reader/server/url-guard.ts#L18-L38). The `movedTo` logic only remembers a new address when the chain starts with permanent redirects, so the app can update a feed's URL (T1 review fix).
- [readCapped](docs/advanced/frontpage-feed-reader/server/feed-proxy.ts#L179-L208) reads the stream chunk by chunk and stops as soon as the size passes the cap, instead of trusting `Content-Length`.
- The success response is cached 5 min in browsers and 15 min at Netlify's CDN ([lines 154-160](docs/advanced/frontpage-feed-reader/server/feed-proxy.ts#L154-L160)), which protects the feed sites more than the rate limiter does.

### SSRF guard

- Where: [url-guard.ts:40-91](docs/advanced/frontpage-feed-reader/server/url-guard.ts#L40-L91)
- Only `http(s)`, standard ports, no `user:pass@`, and a host that is a public name or a public IP (private ranges, loopback, link-local, CGNAT and IPv6 local ranges are blocked).
- Honest limitation, documented in the file: a public hostname whose DNS points to a private IP is not caught (that needs a DNS lookup per fetch).

### Bytes → text (charset)

- Where: [charset.ts:27-77](docs/advanced/frontpage-feed-reader/server/charset.ts#L27-L77)
- BOM, then the `Content-Type` charset, then the XML prolog, then UTF-8. Decoding UTF-8 with `fatal: true` and falling back to Windows-1252 fixes feeds that say UTF-8 but aren't ("Caf�" → "Café").

### The parser: one shape from three formats

- Where: [parse-feed.ts:16-43](docs/advanced/frontpage-feed-reader/src/lib/feed/parse-feed.ts#L16-L43)
- Strict XML parse first (`DOMParser`, `application/xml`). If it reports a `<parsererror>`, re-parse with the HTML parser, which never fails, and return what it could read with `partial: true`.
- `readRss` / `readAtom` ([lines 167-231](docs/advanced/frontpage-feed-reader/src/lib/feed/parse-feed.ts#L167-L231)) map each format to `ParsedFeed`.
- Every URL goes through [absolute()](docs/advanced/frontpage-feed-reader/src/lib/feed/parse-feed.ts#L102-L111), which resolves relative links and **drops anything that isn't http(s)**:

```ts
const url = new URL(value, base);
return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : undefined;
```

- Why here: checking at the point where data enters makes every screen safe without its own check (a `javascript:` link can never reach an `href`).

### Stable ids and dates

- Where: [normalize.ts:13-54](docs/advanced/frontpage-feed-reader/src/lib/feed/normalize.ts#L13-L54), [dates.ts:26-51](docs/advanced/frontpage-feed-reader/src/lib/feed/dates.ts#L26-L51)
- An item's id is `feedId:` + its guid, else its link, else a hash of title + date. A re-fetch then **updates** the same item instead of adding a duplicate. Dates far in the future are clamped to "now".
- `parseFeedDate` parses RFC 822 and ISO 8601 by regex instead of `Date.parse`, whose result depends on the browser and the user's time zone.

### Fetch rules: temporary vs permanent errors

- Where: [fetch-status.ts:20-126](docs/advanced/frontpage-feed-reader/src/lib/fetch-status.ts#L20-L126)
- `classifyFetchError` decides if an error can fix itself (timeout, 5xx: retry automatically) or needs the user (404, not a feed: don't hammer the server).
- `retryDelay` is exponential backoff with jitter: 30 s, 1 min, 2 min… capped at 30 min, ±20% so 19 feeds don't retry in the same second.

### The reducer and selectors

- Where: [library.ts:70-190](docs/advanced/frontpage-feed-reader/src/lib/library.ts#L70-L190), selectors from [line 286](docs/advanced/frontpage-feed-reader/src/lib/library.ts#L286)
- `libraryReducer` is the only place the state changes. Counts, lists, day groups and health are **derived** by selectors (`unreadCounts`, `visibleItems`, `groupByDay`), never stored.
- `withUserFields` ([line 225](docs/advanced/frontpage-feed-reader/src/lib/library.ts#L225-L227)) solves a race: a fetch that started before the user renamed the feed carries the old name, so when its result lands, the user's fields are taken from the latest copy.

### IndexedDB as a repository

- Where: [db.ts:37-61](docs/advanced/frontpage-feed-reader/src/lib/db.ts#L37-L61), [saveFetchedItems:185-224](docs/advanced/frontpage-feed-reader/src/lib/db.ts#L185-L224)
- Eight stores. Items have no HTML; the HTML lives in `contents` and is read only by the reader, so loading the list stays light.
- A fetch is saved in **one transaction**: feed, merged items (dedupe by id, keep the newest 200), their HTML, and deletion of pruned items' content and read rows. Storage can't grow forever, and a half-written fetch can't exist.
- After each write, [postChange](docs/advanced/frontpage-feed-reader/src/lib/sync.ts#L14-L16) tells other tabs which stores changed.

### Refreshing feeds without stepping on each other

- Where: [useFeedRefresh.ts:131-179](docs/advanced/frontpage-feed-reader/src/hooks/useFeedRefresh.ts#L131-L179), [concurrency.ts:7-27](docs/advanced/frontpage-feed-reader/src/lib/concurrency.ts#L7-L27)
- `runWithConcurrency` keeps 4 fetches in flight: each worker takes the next feed as soon as its current one settles, so one slow feed never blocks the rest.
- Each feed is fetched under a **Web Lock** named after it, and re-read from IndexedDB inside the lock. Two tabs never fetch the same feed, and a tab skips a feed another tab refreshed a moment ago.

```ts
return navigator.locks.request(`frontpage-feed:${feedId}`, { ifAvailable: true }, (lock) => (lock ? task() : 'busy'));
```

### Loading once, even in StrictMode

- Where: [LibraryProvider.tsx:18-32](docs/advanced/frontpage-feed-reader/src/state/LibraryProvider.tsx#L18-L32)
- A module-level promise makes the seed and first load run once per page. StrictMode runs effects twice in development, and two seeds racing would break the unique `url` index.

### Lazy routes and a hash router

- Where: [router.tsx:14-53](docs/advanced/frontpage-feed-reader/src/router.tsx#L14-L53)
- `createHashRouter`: the part after `#` never reaches the server, so deep links and reloads work under `/advanced/frontpage-feed-reader/dist/` with no rewrite rules. Every `/app` route is `lazy`, so the landing page never downloads IndexedDB code or the reducer.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| Netlify Functions (v2) | `netlify/functions/feed.mts` | Server code on the same domain: fetches feeds the browser can't read (no CORS) |
| `fetch` with `redirect: 'manual'` | `feed-proxy.ts` | Inspect and re-validate each redirect hop (SSRF defence) |
| `AbortSignal.timeout()` | `feed-proxy.ts` | One timeout for the whole redirect chain |
| Streams (`body.getReader()`) | `readCapped` | Stop downloading as soon as the size limit is passed |
| `TextDecoder` | `charset.ts` | Decode bytes with the right charset |
| `DOMParser` (XML and HTML) | `parse-feed.ts` | Parse feeds in the browser; the HTML parser recovers broken XML |
| IndexedDB + `idb` | `db.ts` | Persistent, indexed storage for thousands of items; promises instead of events |
| `BroadcastChannel` | `sync.ts` | Tell other tabs "these stores changed" |
| Web Locks API | `useFeedRefresh.ts` | A cross-tab mutex per feed |
| `useReducer` + Context | `LibraryProvider.tsx` | One state, one place where it changes, shared by every route |
| `useEffectEvent` | `useFeedRefresh.ts` | Read the latest state inside an effect without re-running it |
| `React.lazy` routes | `router.tsx` | Code splitting: the dashboard loads only when opened |
| Hash routing | `router.tsx` | Deep links on a static host with no server rewrites |

## Patterns & Principles

### Functional core, imperative shell

- **What it is:** pure functions hold the logic; a thin outer layer does the I/O.
- **Where it shows up here:** `library.ts`, `fetch-status.ts`, `parse-feed.ts`, `url-guard.ts`, `charset.ts` are pure (time and randomness come in as arguments). `db.ts`, `useFeedRefresh.ts` and the proxy handler do the I/O.
- **Why it helps:** 7 unit tests cover the hard parts without a browser, a network or a clock.
- **Trade-off:** more parameters to pass (`now`, `random`, `fetchFn`); worth it for code this tricky.

### Dependency injection

- **What it is:** a function gets its collaborators as arguments instead of importing them.
- **Where it shows up here:** `handleFeedRequest(request, { fetchFn, now, limiter })`, `fetchFeed(url, fetchFn)`, `seedLibrary(seed, now, newId)`.
- **Why it helps:** tests pass fakes; the same handler runs on two hosts.
- **Trade-off:** less obvious at the call site than a plain import.

### Adapter pattern

- **What it is:** convert several interfaces into one the rest of the code expects.
- **Where it shows up here:** three feed formats → one `ParsedFeed`; Node's `req`/`res` → web `Request`/`Response` in the Vite plugin.
- **Why it helps:** adding a format touches one folder; screens never branch on "is this Atom?".

### Repository pattern

- **What it is:** one module owns storage; callers ask for data in domain terms.
- **Where it shows up here:** `db.ts`. Nothing else sees a transaction or a store name.
- **Why it helps:** the storage rules (one transaction per fetch, prune to 200, notify tabs) live in one place.

### Single source of truth and derived state

- **What it is:** store each fact once; compute the rest.
- **Where it shows up here:** unread counts, day groups and health are selectors over `LibraryState`, never stored.
- **Why it helps:** counts can't drift out of sync with the items.
- **Trade-off:** recomputing on every render; `useMemo` keeps it cheap.

### Validate at the boundary (defence in depth)

- **What it is:** check untrusted data where it enters, and again at each trust boundary.
- **Where it shows up here:** URL guard on the server, `absolute()` in the parser, DOMPurify in the reader (T2).
- **Why it helps:** one forgotten check in a component can't open a hole.

# T2 · Reading dashboard

## Summary

T2 turns the data into a product: an app shell (top bar, sidebar, mobile drawer), the Comfortable list grouped by day with category and feed filters, infinite scroll and skeletons, read state with "Mark all as read" and Undo, a reader view with sanitized article HTML and prev/next, and feed health with retry. It is also where accessibility becomes architecture: one announcer for live messages, focus moved on every route change, and native `<dialog>` for the drawer. Browser test 1 covers the main journey.

## The Flow

1. `AppLayout` renders the shell; from the `lg` breakpoint the sidebar is persistent, below it lives in a `<dialog>` drawer.
2. On every route change `useRouteFocus` scrolls to the top and focuses the new page's `h1`, so a screen reader announces the new page.
3. `FeedView` reads the route params (`/app`, `/app/category/:id`, `/app/feed/:id`) and builds a `ListFilter`. The list shows a skeleton until every feed of that list has answered once, then renders 30 items at a time; an `IntersectionObserver` loads the next 30.
4. Clicking an item marks it read (optimistically) and, if it has full content, opens `#/app/read/:id`. The list remembers its scroll position, page count and item.
5. `ReaderView` loads the item's HTML from the `contents` store, sanitizes it and shows it; Previous/Next walk the list it was opened from. "Back to …" restores the list exactly where it was.
6. Messages ("Marked 12 items as read", "Feeds updated, 6 new items") go through the announcer's live regions.

## Files Changed

**src/routes/AppLayout/AppLayout.tsx** (modified)
The shell: skip link, top bar, sidebar or drawer, `<main>`; passes `refreshAll`/`retryFeed` to routes through the outlet context.

**src/routes/FeedView/FeedView.tsx** (modified), **src/routes/ReaderView/ReaderView.tsx** (new)
The list screen (all, category, feed) and the reader.

**src/lib/sanitize.ts** (new)
Feed HTML → safe article HTML (DOMPurify allow-list plus clean-up).

**src/state/AnnouncerProvider.tsx**, **ToastProvider.tsx**, **PrefsProvider.tsx** + their `*-context.ts` (new)
Live regions, the Undo toast, the first preferences (sort, sidebar, folded categories).

**src/hooks/** (new): `useRouteFocus`, `useInfiniteScroll`, `useVisibleItems`, `useUndoToast`, `useMediaQuery`, `useNow`, `useAnnounce`, `usePrefs`
Small hooks, each with one job.

**src/components/** (new): `TopBar`, `Sidebar`, `CategoryNav`, `Drawer`, `ItemRow`, `ItemList`, `DayHeading`, `Skeleton`, `Toast`, `HealthBadge`, `HealthSummary`, `EmptyState`, `UnreadDot`, `CountBadge`, `FeedIcon`, `CategoryTag`, `SortMenu`, `ListToolbar`
The UI pieces, each with its own SCSS Module.

**src/lib/library.ts**, **db.ts**, **fetch-status.ts** (modified)
Read and unread actions, selectors for counts and groups, health labels.

**tests/e2e/mock-proxy.ts**, **tests/e2e/frontpage.spec.ts** (new)
A fake proxy inside the browser and browser test 1.

## Code Walkthrough

### The shell and the drawer

- Where: [AppLayout.tsx:36-91](docs/advanced/frontpage-feed-reader/src/routes/AppLayout/AppLayout.tsx#L36-L91), [Drawer.tsx:20-42](docs/advanced/frontpage-feed-reader/src/components/Drawer/Drawer.tsx#L20-L42)
- The sidebar is rendered **once**: persistent on desktop or inside the drawer on mobile, never both, so its ids and links don't exist twice.
- Growing the window while the drawer is open closes it with a state adjustment **during render** ([line 47](docs/advanced/frontpage-feed-reader/src/routes/AppLayout/AppLayout.tsx#L47)), React's recommended pattern for "state derived from a changing input", instead of an effect.
- The drawer is a native `<dialog>` opened with `showModal()`: backdrop, focus trap, the rest of the page inert, Escape to close and focus returned to the menu button, all free. React only syncs `open`.

### Announcing changes

- Where: [AnnouncerProvider.tsx:12-46](docs/advanced/frontpage-feed-reader/src/state/AnnouncerProvider.tsx#L12-L46)
- One polite and one assertive live region, always rendered (a region created together with its text is often missed). To repeat the same message, the region is emptied first and filled 100 ms later, so the DOM really changes.
- Separate timers per region: a polite message can never cancel a pending "Couldn't save…".

### Focus on route change

- Where: [useRouteFocus.ts:21-42](docs/advanced/frontpage-feed-reader/src/hooks/useRouteFocus.ts#L21-L42)
- In a single-page app nothing tells a screen reader the page changed. This hook focuses the new `#main h1` (making it focusable with `tabIndex = -1`).
- It compares with the last route instead of a "first render" flag, because StrictMode runs effects twice. It steps aside for `restoreScroll` (Back to list) and URL fragments (`#add`), where the page handles focus itself.

### The list: keyed by filter, paged, restored

- Where: [FeedView.tsx:30-38](docs/advanced/frontpage-feed-reader/src/routes/FeedView/FeedView.tsx#L30-L38), [useVisibleItems.ts:24-30](docs/advanced/frontpage-feed-reader/src/hooks/useVisibleItems.ts#L24-L30), [useInfiniteScroll.ts:12-33](docs/advanced/frontpage-feed-reader/src/hooks/useInfiniteScroll.ts#L12-L33)

```tsx
return <ListView key={`${filter.kind}:${'id' in filter ? filter.id : ''}`} filter={filter} />;
```

- A new `key` mounts a fresh list when the filter changes, so paging restarts at 30 with no reset code.
- 30 rows at a time keeps All Items (3,000 items) from building thousands of DOM nodes. The sentinel after the list is watched by an `IntersectionObserver` with a 600 px margin; a visible "Load more" button stays as the keyboard and fallback path.
- The skeleton stays until every feed of the list has answered once ([line 165](docs/advanced/frontpage-feed-reader/src/routes/FeedView/FeedView.tsx#L165-L166)): streaming each feed in would push the page down about 15 times (layout shift).
- Coming back from the reader, a `useLayoutEffect` ([lines 178-191](docs/advanced/frontpage-feed-reader/src/routes/FeedView/FeedView.tsx#L178-L191)) restores the scroll position and focuses the opened article's link **before paint**, so the list never flashes at the top.

### Mark all as read, with Undo

- Where: [FeedView.tsx:148-157](docs/advanced/frontpage-feed-reader/src/routes/FeedView/FeedView.tsx#L148-L157), [LibraryProvider.tsx:50-67](docs/advanced/frontpage-feed-reader/src/state/LibraryProvider.tsx#L50-L67)
- Undo restores **exactly the ids this click changed**, so items read earlier stay read.
- `persist()` is the optimistic-update helper: dispatch first, write to IndexedDB, and if the write fails dispatch the inverse action and announce "Couldn't save. Your change was undone."

### Sanitizing article HTML

- Where: [sanitize.ts:30-70](docs/advanced/frontpage-feed-reader/src/lib/sanitize.ts#L30-L70)
- DOMPurify with an **allow-list** of tags and attributes: anything not listed is dropped, so nothing we forgot can slip through. `RETURN_DOM: true` returns a DOM to keep working on without a second parse.
- Then a clean-up pass: absolute URLs (http, https, mailto only), tracking pixels removed, headings shifted so the article starts at `h2` (the page's `h1` is the title), lazy images, links in a new tab with `noopener`, and scrollable `pre`/tables made keyboard-reachable regions.

### The reader view

- Where: [ReaderView.tsx:60-184](docs/advanced/frontpage-feed-reader/src/routes/ReaderView/ReaderView.tsx#L60-L184)
- The HTML is fetched from IndexedDB in an effect with an `active` flag (a late answer for the previous article is ignored). The sanitize step is memoized on `html`, `link` and `hasFullContent`, not on `item`, because a refresh replaces the item object.
- "Mark as read on open" uses `useEffectEvent`, so it runs once per article and not again after the user presses "Mark as unread".
- Previous/Next walk `state.lastList`, the list the article was opened from; a direct link falls back to All Items.

### Rows that read well

- Where: [ItemRow.tsx:72-113](docs/advanced/frontpage-feed-reader/src/components/ItemRow/ItemRow.tsx#L72-L113)
- Each item is an `<article>` labelled by its `h3`. In the DOM the title comes first, so heading navigation lands on it; CSS grid areas put the meta line visually above it. Toggles use `aria-pressed`.

### Browser tests with a fake proxy

- Where: [mock-proxy.ts:44-58](docs/advanced/frontpage-feed-reader/tests/e2e/mock-proxy.ts#L44-L58), [playwright.config.ts:17-22](docs/advanced/frontpage-feed-reader/playwright.config.ts#L17-L22)
- `page.route()` answers `/api/frontpage/feed` from fixture files and aborts every other external request; `page.clock.setFixedTime()` fixes "now", so the Today/Yesterday groups are always the same. The tests run against the production build (`npm run build && npm run preview`).

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `<dialog>` + `showModal()` | `Drawer.tsx` | Modal with focus trap, inert page and Escape for free |
| ARIA live regions | `AnnouncerProvider.tsx` | Screen readers read status changes without moving focus |
| Focus management | `useRouteFocus.ts` | Client-side navigation announced like a page load |
| `IntersectionObserver` | `useInfiniteScroll.ts` | Load more near the end without a scroll listener |
| `useLayoutEffect` | `FeedView.tsx` | Restore scroll and focus before the browser paints |
| `key` to reset state | `FeedView.tsx`, `ReaderView.tsx` | A new list or article starts fresh |
| DOMPurify | `sanitize.ts` | Remove scripts and handlers from untrusted HTML |
| `dangerouslySetInnerHTML` | `ReaderView.tsx` | Only on HTML that just went through the sanitizer |
| Optimistic UI + rollback | `LibraryProvider.tsx` | Instant feedback, never a screen showing unsaved state |
| Playwright `page.route` / `page.clock` | `tests/e2e/` | Offline, deterministic browser tests |

## Patterns & Principles

### Optimistic updates with compensation

- **What it is:** update the UI first, then save; if saving fails, apply the inverse change.
- **Where it shows up here:** `createActions` in `LibraryProvider.tsx` (`markRead` ↔ `itemsMarkedUnread`; a costly inverse becomes a reload from storage).
- **Why it helps:** the app feels instant and stays honest.
- **Trade-off:** you must be able to describe the inverse of each action.

### Accessibility-first semantic HTML

- **What it is:** use the element that already means what you need before adding ARIA.
- **Where it shows up here:** `<dialog>`, `<article aria-labelledby>`, `<section>` per day with its `h2`, `<time dateTime>`, buttons that stay focusable with `aria-disabled` instead of `disabled`.
- **Why it helps:** keyboard and screen-reader behaviour comes from the browser, tested by millions.

### Custom hooks, one job each

- **What it is:** extract stateful logic into a reusable function.
- **Where it shows up here:** `useInfiniteScroll`, `useVisibleItems`, `useRouteFocus`, `useUndoToast`.
- **Why it helps:** `FeedView` reads as a description of the screen, not a tangle of effects.

### Composition over configuration

- **What it is:** build screens by nesting small components and passing children.
- **Where it shows up here:** `ListToolbar` takes its buttons as children; `EmptyState` takes an `action` element.
- **Trade-off:** more files, but each can change without touching the others.

# T3 · Feed & category management

## Summary

T3 adds the Manage feeds page: add a feed by URL (validated, checked for duplicates, fetched and parsed **before** it is saved), a row per feed with its health, inline edit of title and category, Retry and Remove with a confirmation dialog, and a category manager (create, rename, reorder, delete with the feeds moved elsewhere). The lessons are about forms and races: one state value per form, errors tied to their field, and edits that stay correct when a fetch or another tab changes the same data.

## The Flow

1. The top bar's "+" goes to `#/app/feeds#add`; the page sees the fragment and focuses the Feed URL field.
2. Submit → `checkFeed()`: normalize the URL (`css-tricks.com/feed` → `https://css-tricks.com/feed`), reject a duplicate before any request, fetch through the proxy, reject a duplicate again after redirects, parse, and build the `Feed` record with its first items.
3. `db.addFeed()` saves feed, items and HTML in one transaction; the unique `url` index is the final duplicate check if another tab added it a moment ago.
4. `dispatch(feedAdded)` → the sidebar and lists show it; a preview card says what was found.
5. Edit / Remove / category changes go through the optimistic actions; Remove and Delete category ask first in a native `<dialog>`.

## Files Changed

**src/routes/ManageFeedsView/ManageFeedsView.tsx** (new)
The page: Add a feed, Your feeds (grouped by category), Categories.

**src/lib/validate-url.ts**, **src/lib/add-feed.ts** (new)
Pure URL normalizing and duplicate keys; the check-before-save flow and its messages.

**src/components/AddFeedForm**, **FeedRow**, **CategoryManager**, **ConfirmDialog** (new)
The form, the feed row with inline edit, the category list, the reusable confirmation dialog.

**src/lib/library.ts**, **db.ts**, **src/state/LibraryProvider.tsx** (modified)
Feed and category actions, `addFeed`/`deleteFeed`/`deleteCategory`, the "category still exists?" rule.

**src/hooks/useRouteFocus.ts**, **useFeedRefresh.ts**, **TopBar**, **Sidebar** (modified)
Fragment focus (`#add`), fetching of newly added never-fetched feeds, the "+" button and links.

**tests/e2e/** (modified)
Browser test 2: add (errors, then success), edit and remove a feed.

## Code Walkthrough

### Normalizing and comparing feed URLs

- Where: [validate-url.ts:16-46](docs/advanced/frontpage-feed-reader/src/lib/validate-url.ts#L16-L46)
- `normalizeFeedUrl` adds `https://` when there is no scheme, rejects other schemes, hosts without a dot and spaces, and drops the `#fragment`.
- `feedKey` defines "same feed": scheme, `www.`, host case and a trailing slash don't matter; the query string does (`?category=css` is another feed).

### Check before save

- Where: [add-feed.ts:31-60](docs/advanced/frontpage-feed-reader/src/lib/add-feed.ts#L31-L60)

```ts
const known = findDuplicate(existing, normalized.url);
if (known) return { ok: false, error: { kind: 'duplicate', title: feedTitle(known) } };
const result = await fetchFeed(normalized.url, fetchFn, signal);
...
const movedOnto = findDuplicate(existing, url) ?? findDuplicate(existing, result.finalUrl);
```

- Two duplicate checks: one before fetching (no request for a feed we already follow), one after, because `http://` may redirect onto an `https://` feed we already have.
- It reuses T1's `applyFetchSuccess` and `normalizeItems`, so an added feed is exactly like a fetched one. A feed with no `<title>` is named after its host.
- [addFeedErrorMessage](docs/advanced/frontpage-feed-reader/src/lib/add-feed.ts#L66-L94) turns every error kind into a specific sentence that says what to do next ("This page is HTML, not a feed. Try the site's /feed or /rss address").

### One state value per form

- Where: [AddFeedForm.tsx:17-80](docs/advanced/frontpage-feed-reader/src/components/AddFeedForm/AddFeedForm.tsx#L17-L80)

```ts
type FormState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'error'; message: string }
  | { status: 'added'; feed: Feed; itemCount: number };
```

- A **discriminated union** instead of three booleans: "checking" and "error" can never both be true.
- The error is linked to the field with `aria-describedby` and `aria-invalid`, the typed text is kept, and focus returns to the field. `noValidate` replaces the browser's tooltip with this message.
- An `AbortController` cancels the request if the user leaves the page mid-check.
- The selected category is **derived**, not stored: if it is deleted while selected, it reads as Uncategorized.

### A confirmation dialog with no JavaScript for the buttons

- Where: [ConfirmDialog.tsx:25-66](docs/advanced/frontpage-feed-reader/src/components/ConfirmDialog/ConfirmDialog.tsx#L25-L66)
- The buttons sit in a `<form method="dialog">`: pressing one closes the dialog and leaves its `value` in `dialog.returnValue`. Escape leaves it empty, so it counts as Cancel. Focus starts on **Cancel**, so pressing Enter right away destroys nothing.

### Category edits that survive races

- Where: [library.ts:237-268](docs/advanced/frontpage-feed-reader/src/lib/library.ts#L237-L268), [LibraryProvider.tsx:92-134](docs/advanced/frontpage-feed-reader/src/state/LibraryProvider.tsx#L92-L134)
- `existingCategoryId` checks the category still exists at save time (it may have been deleted in another tab); the T3 review fix makes such feeds fall back to Uncategorized instead of vanishing.
- `nextColorIndex` gives a new category the least-used of six colours.
- For rename/move/delete, the provider runs the **same reducer** to compute what to save (`libraryReducer(getState(), action)`), so the screen and storage can't disagree.

### Keeping focus where the user is

- Where: [CategoryManager.tsx:33-48](docs/advanced/frontpage-feed-reader/src/components/CategoryManager/CategoryManager.tsx#L33-L48)
- After "Move up", the list re-renders in a new order and the moved DOM node can lose focus. An effect puts focus back on the pressed button, and an announcement says "Design moved up, now 2 of 5". After a delete, focus goes to the section heading.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `URL` constructor | `validate-url.ts` | Parse and normalize addresses safely |
| Discriminated unions | `AddFeedForm.tsx`, `add-feed.ts` | Impossible states can't be written |
| `aria-describedby` / `aria-invalid` | `AddFeedForm.tsx`, `CategoryManager.tsx` | Errors read with their field |
| `AbortController` | `AddFeedForm.tsx` | Cancel a request when the page unmounts |
| `<form method="dialog">` | `ConfirmDialog.tsx` | The browser closes the dialog and reports which button |
| IndexedDB unique index | `db.ts` `addFeed` | The database is the final word on duplicates |
| URL fragments for focus | `ManageFeedsView.tsx` | `#add` deep-links straight into the form |

## Patterns & Principles

### Make impossible states impossible

- **What it is:** model state so invalid combinations can't be expressed.
- **Where it shows up here:** `FormState`, `CheckedFeed`, `FetchResult`.
- **Why it helps:** no `if (loading && error)` bugs; TypeScript forces every case to be handled.

### Fail early, explain specifically

- **What it is:** validate before doing expensive or irreversible work, and say exactly what went wrong.
- **Where it shows up here:** URL check and duplicate check before fetching; nothing saved until the feed parses.
- **Why it helps:** the library never contains a broken feed added by mistake.

### Last-writer safety with patches

- **What it is:** save only the fields you changed, on top of the stored copy, inside a transaction.
- **Where it shows up here:** `db.patchFeed` and `withUserFields`.
- **Why it helps:** a user edit can't erase fetch status written in the meantime, and the other way round.
- **Trade-off:** more code than "save the whole object"; needed because two writers share one record.

# T4 · Bookmarks, search and layouts

## Summary

T4 adds three ways to find and keep things: **Saved** (bookmarks with a snapshot, so they outlive their feed), **Search** across every stored item with highlighted matches, filters in the URL and recent searches, and a **layout switcher** (Comfortable, Compact, Cards) shared by every list. The interesting ideas are accent-insensitive text matching that still highlights the original characters, keeping typing fast with `useDeferredValue`, and using native radios for a segmented control.

## The Flow

1. Save on any item → `toggleBookmark` stores `{ itemId, savedAt, snapshot }`. The Saved list joins bookmarks with live items, or rebuilds an item from its snapshot when the item was pruned or its feed removed.
2. Typing in Search updates `?q=` in the URL (replace, not push). React renders the field at once and the results from a **deferred** copy of the query.
3. `searchItems` folds accents and case, filters by feed, category and date range, and ranks title matches first, newest first. `Highlight` wraps the matches in `<mark>`.
4. Submitting a search adds it to Recent searches (kept in prefs).
5. The layout switcher writes `prefs.layout`; `ItemList` renders `ItemRow` (comfortable/compact) or `ItemCard` (cards).

## Files Changed

**src/routes/SavedView/SavedView.tsx**, **src/routes/SearchView/SearchView.tsx** (new)
The two new screens.

**src/lib/search.ts** (new)
Folding, matching, ranking and highlight segments. Pure.

**src/components/Highlight**, **SearchBox**, **LayoutSwitcher**, **ItemCard**, **ItemParts** (new)
Marks, the top-bar search box, the radio-group switcher, the card layout, and the parts shared by row and card (title link, toggles, open original).

**src/components/ItemList**, **ItemRow**, **Skeleton**, **SortMenu**, **TopBar**, **Sidebar** (modified)
Layout-aware lists and skeletons, Saved and Search entries.

**src/lib/library.ts**, **types.ts**, **prefs.ts** (modified)
`savedEntries`, `snapshotOf`, `BookmarkSnapshot`, `layout`, `savedSort`, `recentSearches`.

**tests/e2e/** (modified)
Browser test 3, first part: search, bookmark and layout.

## Code Walkthrough

### Bookmarks that outlive their items

- Where: [types.ts:113-129](docs/advanced/frontpage-feed-reader/src/lib/types.ts#L113-L129), [library.ts:324-346](docs/advanced/frontpage-feed-reader/src/lib/library.ts#L324-L346)
- A feed keeps only its 200 newest items, and a removed feed takes its items with it. So a bookmark stores a **snapshot** (title, link, feed title, excerpt, date). `savedEntries` uses the live item when it exists and otherwise rebuilds one from the snapshot, marked `archived` (it opens the original, since its HTML is gone) or `sourceRemoved`.
- Un-saving and pressing Undo restores the **original** `savedAt`, so the item returns to its place, not to the top ([LibraryProvider.tsx:71-85](docs/advanced/frontpage-feed-reader/src/state/LibraryProvider.tsx#L71-L85)).

### Accent- and case-insensitive search

- Where: [search.ts:12-92](docs/advanced/frontpage-feed-reader/src/lib/search.ts#L12-L92)

```ts
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}
```

- `NFD` splits "é" into "e" plus a combining accent, and the regex drops the accent, so "cafe" finds "Café".
- Terms match with `includes`, not a `RegExp`, so "c++" or ".net" are just characters and can never throw.
- A `WeakMap` caches each item's folded text **keyed by the item object**: typing folds only the query, not 3,000 excerpts per keystroke, and replaced items are garbage-collected with their cache entry.
- Ranking: all terms in the title first, then the rest, newest first in each group.

### Highlighting the original characters

- Where: [search.ts:105-150](docs/advanced/frontpage-feed-reader/src/lib/search.ts#L105-L150), [Highlight.tsx:8-19](docs/advanced/frontpage-feed-reader/src/components/Highlight/Highlight.tsx#L8-L19)
- Matching happens on folded text, but the marks must wrap the original text. The function folds one character at a time and records where each folded character came from (`origin`), then maps match ranges back. Overlapping ranges ("con" + "container") merge into one mark.
- `Highlight` returns plain strings and `<mark>` elements: no HTML strings, so no injection risk.

### Search state in the URL, typing stays fast

- Where: [SearchView.tsx:49-87](docs/advanced/frontpage-feed-reader/src/routes/SearchView/SearchView.tsx#L49-L87)
- `q`, `feed`, `category` and `range` live in the query string (`useSearchParams`), so a search is shareable and survives a reload. Updates use `{ replace: true }` so each keystroke doesn't add a history entry; `useRouteFocus` ignores search changes so focus stays in the field.
- `useDeferredValue(q)`: the input re-renders immediately, and the results render from the deferred value at lower priority, so typing never waits for the search.

### Layouts as a radio group

- Where: [LayoutSwitcher.tsx:18-39](docs/advanced/frontpage-feed-reader/src/components/LayoutSwitcher/LayoutSwitcher.tsx#L18-L39), [ItemList.tsx:32-79](docs/advanced/frontpage-feed-reader/src/components/ItemList/ItemList.tsx#L32-L79)
- "One choice out of three" is what radio buttons mean. Native inputs in a `<fieldset>` with a `<legend>` give the group name, arrow-key movement and the checked state with no ARIA; CSS draws them as a segmented control.
- `ItemList` picks the component per layout; row and card share their controls through `ItemParts`, so behaviour is written once.

### Preferences that can't break the app

- Where: [prefs.ts:42-47](docs/advanced/frontpage-feed-reader/src/lib/prefs.ts#L42-L47), [prefs.ts:117-138](docs/advanced/frontpage-feed-reader/src/lib/prefs.ts#L117-L138)
- `withRecentSearch` moves a repeated query to the top instead of duplicating it, max 5.
- `parsePrefs` treats IndexedDB as untrusted too: every field is checked and falls back to its default, so an old or hand-edited value can't crash a screen.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `String.prototype.normalize('NFD')` + `\p{Diacritic}` | `search.ts` | Unicode-aware accent folding |
| `WeakMap` | `search.ts` | Per-object cache that doesn't leak memory |
| `useDeferredValue` | `SearchView.tsx` | Keep input responsive while results render |
| `useSearchParams` | `SearchView.tsx` | State in the URL: shareable, reload-safe |
| `<mark>` | `Highlight.tsx` | Semantic highlight of matches |
| `<fieldset>` + radios | `LayoutSwitcher.tsx` | Accessible single choice with arrow keys |
| CSS Grid cards | `ItemList.module.scss`, `ItemCard` | The Cards layout |

## Patterns & Principles

### Snapshot (denormalize on purpose)

- **What it is:** copy the data you need at the moment of saving.
- **Where it shows up here:** `BookmarkSnapshot`.
- **Why it helps:** a saved item stays readable after its source is pruned or deleted.
- **Trade-off:** duplicated data that can go stale (a later title fix isn't reflected); acceptable for bookmarks.

### Memoization and caching

- **What it is:** remember the result of an expensive computation.
- **Where it shows up here:** `useMemo` for results, `WeakMap` for folded text.
- **Why it helps:** search over thousands of items stays under a frame.

### URL as state

- **What it is:** keep view state that should survive reloads and be shareable in the URL.
- **Where it shows up here:** search query and filters.
- **Trade-off:** only strings; parse and validate them (`parseRange`).

### DRY through shared parts

- **What it is:** one implementation of each behaviour.
- **Where it shows up here:** `ItemParts` (title link, read toggle, save toggle, open original) used by row and card; `itemDisplay` computes ids and labels once.

# T5 · Accessibility-first reading and ship

## Summary

T5 delivers the differentiator: a Settings page for theme (System/Light/Dark), contrast (System/Standard/High), motion (System/Reduce) and reader typography (size, line height, line length, font, including Atkinson Hyperlegible), applied instantly, announced and persisted. A tiny inline script prevents any flash of the wrong theme on reload. Then an audit (keyboard-only, NVDA, 320 px and 200% zoom, Lighthouse), an accessibility statement page, a performance pass for the landing page (preloaded responsive screenshot, no layout shift), the last browser test and the ship: README with scores, `dist/`, showcase card.

## The Flow

1. Before React loads, the inline script in `index.html` reads `localStorage['frontpage-appearance']` and copies its attributes and custom properties onto `<html>`.
2. `PrefsProvider` loads prefs from IndexedDB. Only after that does it apply `appearanceOf(prefs)` to `<html>` (so the defaults don't undo the script's work) and refresh the localStorage mirror.
3. In Settings, each choice is a radio in a `SegmentedControl`; a change dispatches `prefsChanged`, which is written to IndexedDB (because `source: 'user'`), applied in a layout effect before paint, and announced ("Dark theme on").
4. `_themes.scss` reacts to `data-theme`, `data-contrast` and `data-motion`, or to the OS media queries when no attribute is set. The reader uses the `--reader-*` properties.
5. Choosing Hyperlegible imports its font CSS for the first time; nobody else downloads it.

## Files Changed

**src/routes/SettingsView/SettingsView.tsx**, **src/components/SegmentedControl** (new)
Appearance and Reading settings, live preview, Reset to defaults.

**src/lib/appearance.ts** (new), **src/lib/prefs.ts**, **src/state/PrefsProvider.tsx** (modified)
Prefs → `<html>` attributes and variables; persistence; the lazy font.

**index.html** (modified)
The no-flash script and the hero image preload.

**src/styles/_themes.scss**, **_tokens.scss**, **abstracts/_breakpoints.scss** (modified)
Dark and high-contrast tokens, reduced motion, breakpoints checked at 320 px.

**src/routes/AccessibilityView/AccessibilityView.tsx** (new)
The accessibility statement: target, what was done, how it was tested, known limits, feedback.

**src/routes/LandingPage/LandingPage.tsx**, **public/images/*.webp** (modified/new)
A light and a dark screenshot at 640 and 1280 px, with `width`/`height` and `fetchPriority="high"`.

**README.md** (project, new), **tests/e2e/frontpage.spec.ts** (modified), `dist/` (generated)
The project README with the Lighthouse scores; browser test 3 adds "settings survive a reload".

## Code Walkthrough

### One function decides what goes on `<html>`

- Where: [appearance.ts:33-59](docs/advanced/frontpage-feed-reader/src/lib/appearance.ts#L33-L59)
- `appearanceOf(prefs)` is pure: "system" means **no attribute** (the CSS then follows the OS), anything else becomes `data-theme="dark"` etc., and the reading choices become `--reader-size: 1.25rem` and so on. `applyAppearance` writes it and removes attributes it doesn't set.
- The meaning of "L" or "Wide" lives only here; the inline script just copies values.

### No flash of the wrong theme

- Where: [index.html:15-48](docs/advanced/frontpage-feed-reader/index.html#L15-L48), [PrefsProvider.tsx:47-67](docs/advanced/frontpage-feed-reader/src/state/PrefsProvider.tsx#L47-L67)
- IndexedDB is asynchronous, so it answers after the first paint; a dark-theme user would see a white flash. The fix is a synchronous mirror in `localStorage`, applied by a classic (non-module) inline script in `<head>`, before the body is drawn.
- The provider applies the appearance in a **`useLayoutEffect`**, so a click on "Dark" is on `<html>` before the browser paints, and only once `loaded` is true. The appearance is turned into a string so the effect reruns only when it really changes, not on every unrelated pref.
- Only `source: 'user'` changes are written back. Loading, or another tab's change, never triggers a write, so two tabs can't loop.

### CSS that follows the OS unless told otherwise

- Where: [_themes.scss:8-92](docs/advanced/frontpage-feed-reader/src/styles/_themes.scss#L8-L92)

```scss
@media (prefers-color-scheme: dark) {
  :root:not([data-theme='light']) { @include dark-tokens; }
}
:root[data-theme='dark'] { @include dark-tokens; }
```

- Each preference is a mixin applied in two cases: the OS asks for it and the user didn't override it, or the user chose it. High contrast has a light and a dark version, combined with both theme sources. Reduce motion sets the duration tokens to 0 and shortens every animation and transition.
- Because components only use tokens (`var(--text)`, `var(--duration-fast)`), no component knows about themes.

### Native radios as segmented controls

- Where: [SegmentedControl.tsx:25-48](docs/advanced/frontpage-feed-reader/src/components/SegmentedControl/SegmentedControl.tsx#L25-L48)
- T4's LayoutSwitcher pattern, generalized with visible text: a `<fieldset>` + `<legend>` and visually hidden radios. Screen readers hear "Theme, Dark, radio button, 3 of 3"; a `hint` adds context for short labels ("S" + " (small)").
- Each option carries its own announcement text in [SettingsView.tsx:11-28](docs/advanced/frontpage-feed-reader/src/routes/SettingsView/SettingsView.tsx#L11-L28).

### Loading a font only when chosen

- Where: [PrefsProvider.tsx:9-15](docs/advanced/frontpage-feed-reader/src/state/PrefsProvider.tsx#L9-L15)
- `import('@fontsource/atkinson-hyperlegible/400.css')` is a dynamic import: Vite puts it in its own chunk, so the font CSS (and then its files) download only for readers who pick it.

### A landing page with no layout shift

- Where: [index.html:33-47](docs/advanced/frontpage-feed-reader/index.html#L33-L47), [LandingPage.tsx:71-78](docs/advanced/frontpage-feed-reader/src/routes/LandingPage/LandingPage.tsx#L71-L78)
- The hero screenshot is the largest paint, but React creates the `<img>` late. The inline script preloads it with the **same** `srcset`/`sizes` and the theme the page will show, so the browser reuses that download. `width`/`height` reserve the space (CLS 0). Lighthouse: landing Performance 96-100, Accessibility 100 on every page (see the project README).

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `prefers-color-scheme`, `prefers-contrast`, `prefers-reduced-motion` | `_themes.scss` | Respect OS settings by default |
| `data-*` attributes on `<html>` | `appearance.ts`, `_themes.scss` | A user override that CSS can select |
| CSS custom properties | `--reader-*`, tokens | Runtime theming without re-rendering components |
| Inline blocking script | `index.html` | Runs before first paint (no flash) |
| `localStorage` mirror | `PrefsProvider.tsx` | Synchronous copy of async IndexedDB data |
| `useLayoutEffect` | `PrefsProvider.tsx` | DOM change before paint |
| Dynamic `import()` of CSS | `PrefsProvider.tsx` | Load a font only on demand |
| `<link rel="preload" imagesrcset>` | `index.html` | Start the LCP image early |
| `width`/`height` on images | `LandingPage.tsx` | Reserve space, no layout shift |
| Responsive images (`srcset`, `sizes`), WebP | `LandingPage.tsx` | Right size for each screen |

## Patterns & Principles

### Progressive enhancement and user preference first

- **What it is:** start from what the platform and the user already said, then let them override.
- **Where it shows up here:** "System" is the default for theme, contrast and motion; an attribute is set only when the user chooses.
- **Why it helps:** most users never open Settings and still get their OS choice.

### Separation of concerns: meaning vs. application

- **What it is:** one place decides values, another applies them.
- **Where it shows up here:** `appearanceOf` (pure meaning), `applyAppearance` + inline script (application), `_themes.scss` (presentation).
- **Trade-off:** the inline script duplicates the list of keys; the comment points to the source of truth.

### Source tagging to avoid sync loops

- **What it is:** mark where a change came from, and only persist changes from the user.
- **Where it shows up here:** `PrefsState.source`.
- **Why it helps:** loading and cross-tab updates don't bounce writes between tabs.

### Measure, don't guess

- **What it is:** decide performance and accessibility work from audits.
- **Where it shows up here:** Lighthouse runs, the NVDA and keyboard pass, 320 px and 200% zoom checks, all recorded in the README and the statement page.

# Tooling & Commands

All commands run from `docs/advanced/frontpage-feed-reader/` unless the table says otherwise. Node.js 24 LTS.

## Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest frontpage-feed-reader -- --template react-ts --no-eslint --no-interactive --no-immediate` | `docs/advanced/` | Scaffolds React + TypeScript without ESLint (the repo uses Oxlint) and without installing yet |
| Delete the scaffolder's `.gitignore`, `src/App.*`, `src/assets/`, demo CSS | project | The repo commits `dist/`, and the demo files aren't used |
| `npm install` | project | Installs the template's dependencies (React, Vite, TypeScript) |
| `npm install react-router idb dompurify lucide-react @fontsource-variable/inter @fontsource-variable/jetbrains-mono @fontsource/atkinson-hyperlegible` | project | Runtime: router, IndexedDB promise wrapper, HTML sanitizer, icons, self-hosted fonts |
| `npm install -D sass` | project | Lets Vite compile `.scss` and `.module.scss` |
| `npm install -D vitest jsdom @playwright/test @types/node` | project | Unit test runner, a DOM for the parser tests, browser tests, Node types for the server code |
| `npm install -D oxlint` + `npx oxlint --init` (if no `.oxlintrc.json`) | project | The linter; config with the `react`, `typescript` and `jsx-a11y` plugins |
| `npx playwright install chromium` | project | Downloads Chromium for the browser tests, once per machine |
| `.gitignore` `!` rules | repo root | `package.json`, `package-lock.json`, `tsconfig*.json` and `src/data/sample-feeds.json` are un-ignored (the repo ignores `*.json` by default); `node_modules/` stays ignored |
| Root `netlify.toml` | repo root | `publish = "docs"`, functions directory = this project's `netlify/functions`, `framework = "#static"` for `netlify dev` |

## Everyday commands (run the project)

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | project | After cloning: installs everything from `package-lock.json` |
| `npm run dev` | project | Vite dev server at http://localhost:5173 with hot reload; the `feedProxy()` plugin serves `/api/frontpage/feed` |
| `npm run lint` | project | Oxlint over the project (React hooks rules, a11y rules) |
| `npm run typecheck` | project | `tsc -b`: type errors only, no output files |
| `npm run build` | project | `tsc -b && vite build` → `dist/` (committed: Netlify runs no build) |
| `npm run preview` | project | Serves `dist/` at http://localhost:4280, with the proxy plugin |
| `npx netlify-cli@latest dev --offline` | repo root | Netlify locally at http://localhost:8888: `docs/` plus the real function; open `/advanced/frontpage-feed-reader/dist/` |
| `npx serve docs` | repo root | Static showcase check; no function, so feeds show "proxy unavailable" |
| `npx lighthouse http://localhost:8888/advanced/frontpage-feed-reader/dist/ --view` | repo root | Audit (with `netlify dev` running) |
| `git check-ignore -v --no-index <path>` | repo root | Shows which rule decides if a path is committed (`!` = committed) |

## Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | project | Vitest in watch mode: reruns the affected tests on save |
| `npm run test:run` | project | Every unit test once (7 tests) |
| `npx vitest run src/lib/feed/parse-feed.test.ts` | project | One test file |
| `npx vitest run -t "Atom"` | project | Tests whose name matches |
| `npm run test:e2e` | project | Playwright: builds, starts `preview` on :4280, runs the 3 browser tests in Chromium |
| `npx playwright test -g "manage feeds"` | project | One browser test by name |
| `npx playwright show-report` | project | Opens the last HTML report (traces are kept on failure) |

Unit tests live next to the code (`src/lib/**/*.test.ts`, `server/charset.test.ts`) with fixtures in `src/test/fixtures/`. Browser tests are in `tests/e2e/`.

## What each tool does here

- **Vite**: in dev, serves source files as native ES modules with hot reload and runs the feed proxy plugin; in build, bundles, minifies and hashes file names, and splits each lazy route into its own chunk. `base: './'` makes asset URLs relative, so the build works under `/advanced/frontpage-feed-reader/dist/`.
- **TypeScript**: `tsc -b` checks the app and the Node-side config/server code with separate `tsconfig` files; Vite strips the types when building.
- **Sass**: compiles SCSS Modules; each component's class names are scoped automatically.
- **Vitest**: runs the pure logic in Node; the parser tests opt into `jsdom` with a file comment because they need `DOMParser`.
- **Playwright**: its `webServer` option builds and starts the preview before the tests, then each test mocks the proxy with `page.route` and fixes the clock with `page.clock`.
- **Netlify**: serves `docs/` as static files and deploys `netlify/functions/feed.mts` (bundled with esbuild) at `/api/frontpage/feed`. The build output is committed because Netlify runs no build for this repo.
- **Oxlint**: a fast Rust linter; `jsx-a11y` catches accessibility mistakes, `react/rules-of-hooks` catches hook misuse.

# Wrap-up

## Possible Improvements

- **Motion has no "full" option.** `_themes.scss` checks `:root:not([data-motion='full'])`, but Settings only offers System and Reduce, so that selector can't match. Someone whose OS asks for reduced motion can't turn animations back on in the app. Either add a "Full" option or simplify the selector (*principle: no dead code, the UI and the CSS should agree*).
- **DNS rebinding in the proxy.** The URL guard checks host names, not the IPs they resolve to. Resolving first and checking the address (or using an egress proxy) would close the documented gap (*defence in depth*).
- **The rate limiter is per instance.** Each warm Netlify instance has its own counters. A shared store (Netlify Blobs, Upstash) would make the limit real (*state that must be global can't live in memory*).
- **The whole library sits in memory.** `loadLibrary()` reads every item into React state. It's fine for 19 feeds × 200 items, but with hundreds of feeds, lists and search should query IndexedDB by index instead (*scale the data access with the data*).
- **Cross-tab reload is coarse.** Any change in another tab reloads every library store. Sending the changed ids would let a tab patch its state instead (*send intent, not "something changed"*).
