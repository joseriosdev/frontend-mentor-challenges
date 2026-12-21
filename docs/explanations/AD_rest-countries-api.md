# Overview

"Where in the world?" lets you browse 250 countries. You can search them by name, filter them by region, open a country's details and move from neighbour to neighbour through its border countries, in light or dark mode. It is built with React 19, TypeScript, Tailwind CSS v4 and React Router v8. The data is a local `data.json` loaded once by a route loader. It was built in two tickets: first the searchable, filterable home page, then the detail page that links everything together.

## How it fits together

1. **T1 · Home page**: data loader, country grid, URL-synced search and region listbox, no-flash theme
2. **T2 · Country detail page**: `#/country/:code` route, view model, border links, Back, focus and title

## Stack

- React 19 + TypeScript, built with Vite
- React Router v8 data router in hash mode
- Tailwind CSS v4 (CSS-first config, semantic theme tokens)
- `public/data.json` + flags from flagcdn.com, Lucide icons, `localStorage` for the theme
- **Tests:** Vitest (7 unit tests) and Playwright (3 browser tests)
- **Linting:** Oxlint

## What you learn

- Route loaders: data that exists before the first page renders
- The URL as the single source of truth, with derived (not stored) filtering
- Hash routing for static hosting under a sub-path
- A hand-written WAI-ARIA listbox and accessible focus management on route changes
- View models: pure functions that turn raw data into ready-to-show strings

## Flow Diagram

```mermaid
flowchart TD
  html["index.html inline script"] -->|"saved theme or system preference"| theme["Theme set before first paint"]
  theme --> router["createHashRouter: root route"]
  router --> loader["loader: loadCountries()"]
  json[("data.json")] -->|"one fetch"| loader
  loader -->|"loading"| skeleton["LoadingPage (skeleton cards)"]
  loader -->|"failed"| error["ErrorPage"]
  error -->|"Try again"| loader
  loader -->|"list and byCode"| match{"URL hash"}
  match -->|"#/"| home["HomePage: filterCountries(list, q, region)"]
  home --> cards["Country cards"]
  home -->|"type or pick a region"| params["Update ?q and ?region (replace)"]
  params --> home
  match -->|"#/country/BEL"| lookup{"byCode.get(code)"}
  cards -->|"click"| lookup
  lookup -->|"found"| detail["CountryPage: toCountryDetail()"]
  lookup -->|"not found"| missing["NotFoundPage"]
  match -->|"unknown route"| missing
  detail -->|"border country"| lookup
  detail -->|"Back"| home
```

# T1 · Home page: data loading, country list, search, region filter and theme

## Summary

T1 builds the whole home page. A **root route loader** fetches `data.json` once, before any page renders. The home page shows the countries as a responsive card grid that you can narrow down with an accent-insensitive search and a region filter. Both live in the URL (`#/?q=bel&region=europe`), so reload, Back and shared links keep the view. A theme toggle switches light and dark mode without a flash on load. The main things to take away are the **data router** (loader, `HydrateFallback`, `errorElement`), the **URL as state**, a **WAI-ARIA listbox** written by hand, and a subtle **race condition** between typing and async router navigations, which was found and fixed with a test.

## The Flow

```
index.html
  └─ inline <script>: localStorage / prefers-color-scheme → <html class="dark">   (before first paint)
main.tsx → <RouterProvider router={createHashRouter(...)}>
  └─ root route "/"
       ├─ loader: loadCountries()  → fetch ./data.json once → { list, byCode }
       ├─ while loading: HydrateFallback = <LoadingPage/> (skeleton cards)
       ├─ on failure:    errorElement   = <ErrorPage/>   ("Try again")
       └─ <Layout/> (SkipLink + Header + <main><Outlet/></main> + ScrollRestoration)
            └─ index → <HomePage/>
                 ├─ reads ?q and ?region from the URL
                 ├─ visible = filterCountries(list, { query, region })   (derived on render)
                 ├─ <SearchInput/>  typing → setSearchParams(..., { replace: true })
                 ├─ <RegionFilter/> choice → setSearchParams(..., { replace: true })
                 └─ <ul class="card-grid"> <CountryCard/> × visible
```

1. **Before React runs:** the inline script in `index.html` reads the saved theme (or the system preference) and adds `class="dark"` to `<html>`, so the first paint already has the right colors.
2. **Router start:** `createHashRouter` matches the part of the URL after `#`. The root route has a `loader`, so React Router calls `loadCountries()` and shows `LoadingPage` until it resolves.
3. **Data ready:** `Layout` renders and `HomePage` reads the data with `useCountries()`. It reads `q` and `region` from the URL and computes the visible list.
4. **Typing in the search field** updates the URL (`replace`, so no history entry per key). The URL change re-renders `HomePage`, which filters again.
5. **Picking a region** in the listbox does the same with `?region=europe`.
6. **Toggling the theme** flips the `<html>` class, saves the choice in `localStorage` and updates `aria-pressed`.
7. **Failures:** a failed fetch shows `ErrorPage`, and an unknown route (`#/nope`) shows `NotFoundPage`.

## Files Changed

**Scaffold and config** (new): [package.json](docs/advanced/rest-countries-api/package.json), [vite.config.ts](docs/advanced/rest-countries-api/vite.config.ts), [playwright.config.ts](docs/advanced/rest-countries-api/playwright.config.ts), [.oxlintrc.json](docs/advanced/rest-countries-api/.oxlintrc.json), `tsconfig*.json`, [index.html](docs/advanced/rest-countries-api/index.html) (fonts, meta, no-flash theme script), `public/data.json`, `public/favicon.svg`, plus the `!` rules in the root `.gitignore`.

**src/lib/** (new): the pure logic, with no React and no DOM, so Vitest can test it in Node.
- [types.ts](docs/advanced/rest-countries-api/src/lib/types.ts): `Country` (only the fields the UI reads, with the optional ones documented), `Region`, `CountriesData`, `Theme`.
- [format.ts](docs/advanced/rest-countries-api/src/lib/format.ts): population with thousands separators, and lists joined with a fallback.
- [filter.ts](docs/advanced/rest-countries-api/src/lib/filter.ts): the regions table, text normalizing, `parseRegion`, `filterCountries`.
- [listbox.ts](docs/advanced/rest-countries-api/src/lib/listbox.ts): the arrow / Home / End key rules of the region listbox.
- [theme.ts](docs/advanced/rest-countries-api/src/lib/theme.ts): `resolveTheme(stored, prefersDark)`.
- [countries-api.ts](docs/advanced/rest-countries-api/src/lib/countries-api.ts): the memoized fetch used by the loader.
- `format.test.ts`, `filter.test.ts`, `listbox.test.ts`: unit tests 1-5.

**src/router.tsx, src/main.tsx** (new): the route table and the app's entry point.

**src/hooks/** (new): [useCountries.ts](docs/advanced/rest-countries-api/src/hooks/useCountries.ts) (the loader data, typed) and [useTheme.ts](docs/advanced/rest-countries-api/src/hooks/useTheme.ts) (theme state, toggle and the live system preference).

**src/components/** (new): `Layout`, `Header`, `ThemeToggle`, `SkipLink`, `PageFrame` (the frame of the screens shown outside `Layout`), `StatusMessage` (loading, error, empty and not-found boxes), `CountryCard`, `SearchInput`, `RegionFilter`.

**src/pages/** (new): `HomePage`, `LoadingPage`, `ErrorPage`, `NotFoundPage`.

**src/index.css** (new): the Tailwind v4 config: tokens, dark variant, theme variables and the shared `page-container` / `card-grid` utilities.

**tests/e2e/countries.spec.ts** (new): browser tests 1 (search and filter in the URL, plus the typing race) and 3 (theme and no horizontal scroll at 375px).

**dist/** (generated by `npm run build`, committed).

## Code Walkthrough

### The data router: loader, fallback and error page

- Where: [router.tsx:14-29](docs/advanced/rest-countries-api/src/router.tsx#L14-L29)
- A **data router** lets a route declare a `loader` that runs *before* its element renders. The pages never deal with "is it loaded yet?": while the loader runs, React Router shows `HydrateFallback`, and when it throws, it shows `errorElement`.

```tsx
export const router = createHashRouter([
  {
    id: 'root',
    path: '/',
    element: <Layout />,
    loader: () => loadCountries(),
    HydrateFallback: LoadingPage,
    errorElement: <ErrorPage />,
    children: [ { index: true, element: <HomePage /> }, /* … */ ],
```

- **Why a hash router:** the site is plain static hosting under `/advanced/rest-countries-api/dist/`. With `createBrowserRouter`, a reload on `/…/dist/country/BEL` would ask the server for a file that doesn't exist (404). With hash routing, the server only ever sees `/…/dist/`, and everything after `#` stays in the browser. The alternative is a server rewrite rule (Netlify `_redirects`), which ties the app to one host.
- **Why the root route owns the data:** both pages need the full list (the detail page needs it to name the border countries), so one loader at the top feeds every child. Children read it with [useCountries.ts](docs/advanced/rest-countries-api/src/hooks/useCountries.ts), which wraps `useRouteLoaderData('root')` and adds the type.

### Loading data.json exactly once

- Where: [countries-api.ts:11-27](docs/advanced/rest-countries-api/src/lib/countries-api.ts#L11-L27)
- The loader re-runs on every navigation, including every keystroke that changes `?q=`. Without a cache, it would download a 250-country file on each key.

```ts
let cache: Promise<CountriesData> | null = null;

export function loadCountries(): Promise<CountriesData> {
  cache ??= fetch('./data.json')
    .then(/* check res.ok, parse, build { list, byCode } */)
    .catch((err: unknown) => {
      cache = null;
      throw err;
    });
  return cache;
}
```

- **Memoizing the promise** (not the result) also covers two calls arriving while the request is still in flight: both get the same promise. `??=` assigns only when `cache` is `null`.
- **Clearing it on failure** matters: otherwise a failed promise stays cached forever and "Try again" would only show the same error again.
- `./data.json` is **relative**, so it resolves against the page URL and works under any sub-path (the same reason `base: './'` is set in `vite.config.ts`).
- `byCode` (alpha3 code → country) is built once here, so lookups are O(1) later. T2 moves the construction into `indexByCode()`.

### The URL is the state of the home page

- Where: [HomePage.tsx:12-32](docs/advanced/rest-countries-api/src/pages/HomePage.tsx#L12-L32)

```tsx
const [params, setParams] = useSearchParams();
const query = params.get('q') ?? '';
const region = parseRegion(params.get('region'));

const visible = useMemo(() => filterCountries(list, { query, region }), [list, query, region]);
```

- There is **no `useState` for the query or the region**. They are read from the URL on every render, and `visible` is **derived** from them. Because nothing is copied into state, the list can't disagree with the URL, and Back, reload and shared links come for free.
- `setParam` writes with `{ replace: true }`: typing "belgium" doesn't create 7 history entries, so Back leaves the page instead of deleting letters. An empty value deletes the key, so the clean URL stays `#/`.
- `parseRegion` is **parse, don't validate**: the `?region=` value is untrusted (anyone can type `?region=polar`), so it becomes a typed `Region | null` at the edge. Anything unknown means "all regions" rather than an error ([filter.ts:22-26](docs/advanced/rest-countries-api/src/lib/filter.ts#L22-L26)).

### Accent-insensitive search

- Where: [filter.ts:13-16](docs/advanced/rest-countries-api/src/lib/filter.ts#L13-L16)

```ts
return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
```

- `normalize('NFD')` decomposes "Å" into "A" plus a separate combining ring. The Unicode property escape `\p{Diacritic}` (it needs the `u` flag) then removes the ring. So "aland" finds "Åland Islands", and "cote" finds "Côte d'Ivoire".
- `filterCountries` uses `Array.filter`, so the data order (alphabetical) is kept with no sort.

### The search field and the typing race

- Where: [SearchInput.tsx:16-28](docs/advanced/rest-countries-api/src/components/SearchInput.tsx#L16-L28)
- **The bug:** `setSearchParams` is a router *navigation*, and navigations finish asynchronously. With an input bound straight to the URL (`value={query}`), fast typing let an older navigation finish after a newer one and overwrite the field. Characters were lost. Browser test 1 reproduces it by typing at 2 ms per key, three times.
- **The fix:** the field owns its text (`useState`) and only follows the URL when the change came *from outside*:

```tsx
const [synced, setSynced] = useState({ value, navigationType });
if (value !== synced.value || navigationType !== synced.navigationType) {
  setSynced({ value, navigationType });
  if (navigationType !== 'REPLACE') setText(value);
}
```

- `REPLACE` is our own typing echoing back (possibly late), so it is ignored. `PUSH` (the header's home link) and `POP` (Back / Forward) are outside changes, so the field shows them.
- This is **adjusting state during render**, the React-docs pattern for "state that depends on a changed prop". A `useEffect` would work too, but it would render once with the stale text and then again with the right one.

### The region filter: a select-only listbox

- Where: [RegionFilter.tsx:22-157](docs/advanced/rest-countries-api/src/components/RegionFilter.tsx#L22-L157), keys in [listbox.ts:6-19](docs/advanced/rest-countries-api/src/lib/listbox.ts#L6-L19)
- The design's dropdown can't be a styled `<select>` (its popup can't be styled), so it follows the **WAI-ARIA listbox pattern**:
  - A `<button aria-haspopup="listbox" aria-expanded>` opens a `<ul role="listbox" tabIndex={-1}>`, which takes focus.
  - Focus stays on the `<ul>`. The active option is announced through **`aria-activedescendant`**, so the `<li role="option">` elements never take focus themselves.
  - Arrow keys, Home and End move the active option (a pure function, unit-tested), Enter and Space select it, and Escape closes the list and returns focus to the button.
  - A `pointerdown` listener on `document` closes the list on a click outside. It is added only while the list is open and removed in the effect's cleanup.
- **The Tab detail** ([RegionFilter.tsx:92-96](docs/advanced/rest-countries-api/src/components/RegionFilter.tsx#L92-L96)): closing the list removes the focused `<ul>` from the DOM before the browser moves focus, which would drop focus to `<body>`. Focusing the button first, without `preventDefault`, lets Tab continue normally from there.
- `nextOptionIndex` returns `null` for keys it doesn't handle. The caller calls `preventDefault()` only for keys it uses, so Tab keeps its default behaviour.

### No-flash theme

- Where: [index.html:13-21](docs/advanced/rest-countries-api/index.html#L13-L21), [useTheme.ts:21-51](docs/advanced/rest-countries-api/src/hooks/useTheme.ts#L21-L51), [index.css:23-46](docs/advanced/rest-countries-api/src/index.css#L23-L46)
- React mounts after the JS bundle loads. If React set the theme, dark-mode users would see a white flash first. The tiny inline script in `<head>` sets the class **before the first paint**.
- `useTheme` then **reads the class as its initial state**. The DOM is the source of truth at startup, so React and the script can't disagree.
- Until the user picks a theme, a `matchMedia('(prefers-color-scheme: dark)')` listener follows the OS live. Once a choice is stored, `resolveTheme` always returns it.
- `localStorage` is wrapped in `try/catch` because it throws when storage is blocked. The theme still switches for that visit.
- In CSS, the components only use **semantic tokens** (`bg-page`, `bg-element`, `text-ink`). `:root.dark` swaps the `--theme-*` variables, so no component needs a `dark:` class for its colors.

### Tailwind v4, CSS-first

- Where: [index.css](docs/advanced/rest-countries-api/src/index.css)
- `@theme { --color-*: initial; … }` **removes Tailwind's default palette**, so only the style guide's colors exist. A stray `bg-red-500` generates nothing.
- `@theme inline` creates utilities that point at `var(--theme-*)` directly, so they follow the theme at runtime.
- `@custom-variant dark (&:where(.dark, .dark *))` makes `dark:` class-based instead of media-query-based.
- `@source not "../dist"`: Tailwind skips git-ignored files when it scans for classes, but `dist/` is committed here, so it would rescan the old build.
- `@utility card-grid` uses **explicit column counts** per breakpoint. The first `auto-fill` version only gave 2 columns at 1024px: 4 × 264px plus 3 × 72px gaps needs 1272px, and the content box is 864px. Being explicit was simpler than tuning `minmax()`.

### Screens outside the Layout and the skip link

- `LoadingPage` and `ErrorPage` replace the whole `Layout` (that is how `HydrateFallback` and `errorElement` work). So [PageFrame.tsx](docs/advanced/rest-countries-api/src/components/PageFrame.tsx) rebuilds the same skip link, header and `<main>`, keeping the landmarks and the first tab stop identical on every screen.
- [SkipLink.tsx](docs/advanced/rest-countries-api/src/components/SkipLink.tsx): with hash routing, `href="#main"` would be read as the route `/main`. The click handler calls `preventDefault()` and focuses `<main tabIndex={-1}>` by hand.
- The result count is a visually hidden `role="status"` live region ([HomePage.tsx:49-51](docs/advanced/rest-countries-api/src/pages/HomePage.tsx#L49-L51)), so screen-reader users hear "12 countries found" while they type.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `createHashRouter` + `loader` | router.tsx | Data loaded before render. The hash keeps deep links working on static hosting. |
| `HydrateFallback` / `errorElement` | router.tsx, LoadingPage, ErrorPage | Loading and error screens owned by the router, not by each page. |
| `useSearchParams` with `replace` | HomePage.tsx | The URL as state, with no history entry per keystroke. |
| `useNavigationType` | SearchInput.tsx | Tells our own `REPLACE` echoes apart from outside `PUSH` / `POP` changes. |
| `String.prototype.normalize('NFD')` + `\p{Diacritic}` | filter.ts | Accent-insensitive matching. |
| `Intl.NumberFormat('en-US')` | format.ts | Thousands separators, with a fixed locale so the output matches the design. |
| `aria-activedescendant`, `role="listbox"` | RegionFilter.tsx | Accessible custom dropdown with focus kept on the list. |
| `matchMedia` change listener | useTheme.ts | Follows the OS theme live until the user chooses. |
| Inline `<head>` script | index.html | Sets the theme before the first paint (no flash). |
| Tailwind v4 `@theme`, `@theme inline`, `@utility`, `@custom-variant`, `@source not` | index.css | CSS-first config, semantic theme tokens, shared layout utilities. |
| `motion-safe:` variant | cards, skeleton | Animations only when the user hasn't asked for reduced motion. |
| `width` / `height` on `<img>` + `loading="lazy"` | CountryCard.tsx | Reserves the space (no layout shift) and loads off-screen flags later. |
| `role="status"` live region | HomePage, LoadingPage | Announces result counts and loading to screen readers. |
| Playwright `page.route` | countries.spec.ts | Answers flag requests with a tiny SVG, so the tests never depend on the network. |

## Patterns & Principles

### Single source of truth (the URL)

- **What it is:** each piece of state lives in exactly one place, and everything else is computed from it.
- **Where it shows up here:** `q` and `region` live only in the URL, and `visible` is derived in `HomePage`. The theme lives in the `<html>` class, and `useTheme` reads it.
- **Why it helps:** no syncing code and no "the list says Europe but the URL doesn't" bugs. Back and reload work without extra work.
- **Trade-off / alternative:** the URL is async and stringly typed. That is why the search field needed its own local text (see the typing race), and why `parseRegion` exists.

### Functional core, imperative shell

- **What it is:** keep the decisions in pure functions and the side effects (DOM, fetch, storage) in a thin outer layer.
- **Where it shows up here:** `src/lib/` (filtering, formatting, key rules, theme resolution) has no React and no DOM. Components only wire it to events.
- **Why it helps:** the tricky rules are unit-tested in milliseconds in Node (Vitest with `environment: 'node'`, no jsdom).
- **Trade-off / alternative:** a little more indirection for simple components, so trivial logic can stay inline.

### Parse, don't validate

- **What it is:** turn untrusted input into a precise type once, at the boundary, so the rest of the code can trust it.
- **Where it shows up here:** `parseRegion(string | null): Region | null`.
- **Why it helps:** the filter code never sees "POLAR" or "".
- **Trade-off / alternative:** the same idea is applied only loosely to `data.json` (see Possible Improvements).

### Memoization (of a promise)

- **What it is:** cache the result of an expensive call.
- **Where it shows up here:** `loadCountries()` caches the promise. `useMemo` caches the filtered list for unrelated re-renders.
- **Why it helps:** one network request per session, even though the loader re-runs on every URL change.
- **Trade-off / alternative:** the data never refreshes during a session, which is fine for a static file. A real API would need invalidation, or a library like TanStack Query.

### Accessibility-first custom widgets

- **What it is:** use native elements where they fit, and follow the WAI-ARIA Authoring Practices exactly where they don't.
- **Where it shows up here:** the native `<button>` for the toggle (with `aria-pressed`), a `<form role="search">` with a real `<label>`, and the listbox pattern for the region filter.
- **Why it helps:** keyboard and screen-reader users get the behaviour they expect, and the code follows a documented spec rather than guesses.
- **Trade-off / alternative:** a headless library (React Aria, Radix) gives the same result with less code, but writing it once teaches what those libraries do.

# T2 · Country detail page with border navigation

## Summary

T2 adds the second route, `#/country/:code`. Every card's name becomes a **stretched link** that makes the whole card clickable with a single tab stop. The detail page shows the flag, the name and eight facts, plus "Border Countries" chips that open the neighbours. The data shaping is a pure, tested **view model** (`toCountryDetail`), so the JSX only places strings. Moving between countries is accessible: focus goes to the new `h1`, the tab title updates, new pages start at the top, and **Back walks the real history** back to the list with its search, region and scroll position intact.

## The Flow

What T2 adds to the runtime flow (on top of T1):

```
HomePage card  ──click name (stretched link)──▶  #/country/BEL
                                                     │
CountryPage                                          ▼
  code = useParams().code.toUpperCase()        "BEL"
  country = byCode.get(code)                   O(1) lookup in the loader data
  ├─ not found → <NotFoundPage message="We couldn't find a country with the code …"/>
  └─ found → detail = toCountryDetail(country, byCode)   (strings + borders as { code, name })
        ├─ <title>Belgium | REST Countries</title>         (React 19 hoists it into <head>)
        ├─ useEffect([code]) → h1.focus({ preventScroll })  (ScrollRestoration scrolls to top)
        ├─ Back → navigate(-1), or navigate('/') on a deep link
        └─ <BorderList/> → <Link to="/country/FRA"> …     (same component, new params)
```

The whole app, end to end: the inline script sets the theme, then the hash router runs the root loader (one fetch of `data.json`). The home page filters the list from the URL. A card opens `#/country/<code>`, which looks the country up in `byCode`, builds its view model and renders it. Border chips push more country pages, and Back pops them until the list comes back exactly as it was left.

## Files Changed

**src/lib/detail.ts** (new): `indexByCode()` and `toCountryDetail()`, the data side of the detail page.

**src/lib/detail.test.ts** (new): unit tests 6 and 7 (formatting and border order; fallbacks and unknown codes).

**src/lib/types.ts** (modified): adds the `CountryDetail` type, where every field is a ready-to-render string.

**src/lib/countries-api.ts** (modified): uses `indexByCode(list)` instead of an inline `new Map(...)`.

**src/router.tsx** (modified): adds `{ path: 'country/:code', element: <CountryPage /> }`.

**src/pages/CountryPage.tsx** (new): the detail route: lookup, not-found, Back, focus, title and layout.

**src/components/InfoRow.tsx** (new): one `<dt>Label:</dt> <dd>value</dd>` line, now shared by the card and the detail page.

**src/components/BorderList.tsx** (new): the labelled "Border Countries" section with chip links, or the "None" note.

**src/components/CountryCard.tsx** (modified): the name becomes a stretched `<Link>`, the article draws the focus ring, and the facts use `InfoRow`.

**src/index.css** (modified): adds the `--drop-shadow-flag` token and the `bg-element-hover` utility.

**tests/e2e/countries.spec.ts** (modified): browser test 2 (card → detail → border → Back twice → unknown code).

**dist/, rawProjectsData.json, README.md**: rebuilt, generated by `npm run build`. The card and README row were already added in T1 and are still in place.

## Code Walkthrough

### A view model for the detail page

- Where: [detail.ts:13-31](docs/advanced/rest-countries-api/src/lib/detail.ts#L13-L31)
- The raw `Country` has optional fields, arrays of objects and codes instead of names. `toCountryDetail` turns it into exactly what the page shows:

```ts
capital: country.capital ?? 'N/A',
currencies: formatList(country.currencies?.map((c) => c.name) ?? []),
languages: formatList(country.languages.map((l) => l.name)),
borders: (country.borders ?? []).flatMap((code) => {
  const neighbour = byCode.get(code);
  return neighbour ? [{ code, name: neighbour.name }] : [];
}),
```

- **Why a view model:** all the fallbacks ("N/A") and formatting sit in one pure, tested place. The component reads `detail.capital` and never needs to know that Antarctica has no capital.
- **`flatMap` as filter + map in one pass:** returning `[]` drops an element, and `[x]` keeps it. An unknown border code is skipped instead of rendering a broken link or throwing (unit test 7).
- `byCode` is passed in rather than imported, so the test builds a small map of four neighbours. That is **dependency injection** at its simplest.

### The route and the lookup

- Where: [CountryPage.tsx:11-35](docs/advanced/rest-countries-api/src/pages/CountryPage.tsx#L11-L35)

```tsx
const { code = '' } = useParams();
const { byCode } = useCountries();
const upperCode = code.toUpperCase();
const country = byCode.get(upperCode);
const detail = useMemo(() => (country ? toCountryDetail(country, byCode) : null), [country, byCode]);
```

- `toUpperCase()` makes `#/country/bel` work too, because the route param is user input.
- An unknown code doesn't throw: the page renders `NotFoundPage` with a specific message. Reusing `NotFoundPage` keeps one design and one "Back to all countries" link. The message includes the code, which is safe because React escapes text.
- The data is already in memory (the root loader), so the detail route needs no loader of its own and opens instantly.

### The stretched link on the cards

- Where: [CountryCard.tsx:12-31](docs/advanced/rest-countries-api/src/components/CountryCard.tsx#L12-L31)
- Wrapping the whole `<article>` in `<a>` would make a screen reader read the flag, the name and the three facts as one long link name. Instead, **only the name is a link**, and its `::after` pseudo-element is stretched over the card:

```tsx
<article className="relative … has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ink …">
  …
  <Link to={`/country/${country.alpha3Code}`} className="after:absolute after:inset-0 focus-visible:outline-none">
```

- `after:absolute after:inset-0` covers the `relative` article, so a click anywhere hits the link. The link text stays "Belgium", and there is one tab stop per card.
- The focus ring: the link's own ring would only wrap the name, so the link draws none, and the article draws one with **`:has(:focus-visible)`**. A parent styling itself from a focused child used to need JavaScript.

### Border chips and a labelled section

- Where: [BorderList.tsx:5-29](docs/advanced/rest-countries-api/src/components/BorderList.tsx#L5-L29)
- `<section aria-labelledby="borders-heading">` with an `<h2>` becomes a named **region landmark**. Browser test 2 finds the chips through it: `getByRole('region', { name: 'Border Countries:' })`.
- The chips are a real `<ul>` of `<Link>`s, so screen readers announce "list, 4 items".
- Countries with no borders (85 of them, mostly islands) get a short explanation instead of an empty space.

### Focus, title and scroll on every country change

- Where: [CountryPage.tsx:21-25](docs/advanced/rest-countries-api/src/pages/CountryPage.tsx#L21-L25), [CountryPage.tsx:40](docs/advanced/rest-countries-api/src/pages/CountryPage.tsx#L40), [Layout.tsx:14](docs/advanced/rest-countries-api/src/components/Layout.tsx#L14)

```tsx
useEffect(() => {
  headingRef.current?.focus({ preventScroll: true });
}, [upperCode]);
```

- In a single-page app nothing announces a "page load", so a screen-reader user who clicks "Germany" would hear nothing. Moving focus to the new `h1` (`tabIndex={-1}`, so script can focus it but Tab skips it) tells them where they are. This is **route-change focus management**.
- The dependency is `upperCode`, not "on mount". Going from Belgium to Germany through a chip *reuses* the same `CountryPage` instance (same route, new params), so a mount-only effect would not run again.
- `preventScroll: true` leaves scrolling to `<ScrollRestoration/>`, which starts new pages at the top and restores the list's position on Back. Two owners of the scroll position would fight.
- `<title>` inside the component: **React 19 hoists `<title>` into `<head>`**, so no `document.title` effect is needed.

### A Back button that respects history

- Where: [CountryPage.tsx:27-31](docs/advanced/rest-countries-api/src/pages/CountryPage.tsx#L27-L31)

```tsx
if (location.key !== 'default') navigate(-1);
else navigate('/');
```

- `navigate(-1)` is the browser's Back: Belgium → Germany → Back → Belgium → Back → the list with `?q=belgium` restored (the search field follows the `POP` navigation; see T1). Linking to `/` instead would lose the search and the scroll position.
- On a **deep link** (someone opens `…/#/country/BEL` directly), the first location has `key === 'default'`. `navigate(-1)` would leave the site, so Back goes home instead.

### Detail layout and flag

- Where: [CountryPage.tsx:50-79](docs/advanced/rest-countries-api/src/pages/CountryPage.tsx#L50-L79), [index.css:20](docs/advanced/rest-countries-api/src/index.css#L20), [index.css:62-64](docs/advanced/rest-countries-api/src/index.css#L62-L64)
- **Mobile first:** everything is stacked by default. From `md:` the two fact lists sit side by side (`md:grid-cols-2`), and from `lg:` the flag and the text become two columns (`lg:grid lg:grid-cols-2 lg:items-center`).
- **The flag keeps its own aspect ratio** (`h-auto w-full max-w-[35rem]`), never `object-cover`, which would crop Nepal's pennant or Switzerland's square. `width={560} height={400}` reserves a box until the SVG loads.
- **`drop-shadow` instead of `box-shadow`:** a CSS `filter: drop-shadow` follows the opaque pixels, so a non-rectangular flag gets a shadow around its shape, not a rectangle around transparent space.
- **`bg-element-hover`** uses `color-mix(in srgb, var(--theme-element), var(--theme-ink) 8%)`: an opaque hover color that works in both themes from the existing tokens. A translucent `bg-ink/5` would let the page show through the chips.
- `leading-tight` on the `h1` lets "United Kingdom of Great Britain and Northern Ireland" wrap cleanly at 320px.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| Dynamic route segment `:code` + `useParams` | router.tsx, CountryPage.tsx | One route for 250 countries. |
| `Map` lookup | detail.ts, CountryPage.tsx | O(1) country and border-name lookup instead of `list.find` each time. |
| `Array.prototype.flatMap` | detail.ts | Filter and map in one pass (drop unknown codes). |
| Optional chaining + nullish coalescing | detail.ts | Safe access to optional fields with fallbacks. |
| Stretched link (`::after` + `inset-0`) | CountryCard.tsx | Whole card clickable, one tab stop, a short link name. |
| `:has(:focus-visible)` | CountryCard.tsx | Parent draws the focus ring for a focused child. |
| `useNavigate(-1)` + `location.key` | CountryPage.tsx | History-aware Back with a deep-link fallback. |
| `focus({ preventScroll })` on `tabIndex={-1}` `h1` | CountryPage.tsx | Route-change focus without fighting scroll restoration. |
| `<ScrollRestoration/>` | Layout.tsx | Top of page on new routes, saved position on Back. |
| React 19 `<title>` hoisting | CountryPage, HomePage, error pages | Per-page tab titles without effects. |
| `<section aria-labelledby>` | BorderList.tsx | A named region landmark for the border links. |
| `<dl>` / `<dt>` / `<dd>` | InfoRow.tsx | Semantic label-value pairs. |
| `filter: drop-shadow` | index.css, CountryPage | Shadow that follows non-rectangular flags. |
| `color-mix()` | index.css | Theme-aware opaque hover color from existing tokens. |

## Patterns & Principles

### View model / presentation model

- **What it is:** a pure function that maps domain data to exactly what a view displays.
- **Where it shows up here:** `toCountryDetail()` → `CountryDetail`, where every field is a string.
- **Why it helps:** the JSX has no data logic. The edge cases (Antarctica, unknown borders) are covered by two fast unit tests instead of browser tests.
- **Trade-off / alternative:** an extra type to maintain. For the small card, inline `?? 'N/A'` was kept, which is a little inconsistent (see Possible Improvements).

### Composition and DRY at the right size

- **What it is:** extract a component when the same markup appears twice with the same meaning.
- **Where it shows up here:** `InfoRow` (card and detail page), `NotFoundPage` with a `message` prop (unknown route and unknown code), `statusActionClass` for every action in a message.
- **Why it helps:** one place for the `<dt>`/`<dd>` semantics and the styling.
- **Trade-off / alternative:** the Back button and the chips share a look but not a component. Two uses with different elements (`<button>` vs `<Link>`) didn't justify an abstraction yet.

### Semantic HTML first

- **What it is:** pick the element that already means what you need before adding ARIA.
- **Where it shows up here:** `<article>` per card, `<h1>` per page, `<dl>` for facts, `<ul>` of links for borders, `<section aria-labelledby>`, and a real `<button>` for Back (it does an action, not a navigation to a fixed URL).
- **Why it helps:** correct announcements and keyboard behaviour for free. The tests can also use role-based locators, which double as accessibility checks.

### Lift shared data to the root route (no loader per page)

- **What it is:** load shared data once, high in the tree, and let children read it.
- **Where it shows up here:** the root loader serves both routes. `CountryPage` needs no fetch and no loading state.
- **Why it helps:** instant navigation between countries, and no duplicated loading or error UI.
- **Trade-off / alternative:** fine for 250 records in one file. With a real per-country API, `country/:code` would get its own `loader` (and `errorElement`).

# Tooling & Commands

The project is a **build-step** React app: its source lives in `docs/advanced/rest-countries-api/`, and Vite builds it into `dist/`, which is committed because Netlify runs no build. The showcase card links to `./advanced/rest-countries-api/dist/`. Node.js 24 LTS is assumed.

## Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest rest-countries-api -- --template react-ts --no-interactive --no-immediate --no-eslint` | `docs/advanced/` | Scaffolds React + TypeScript with no prompts, no install and no dev server. `--no-eslint` because the repo lints with Oxlint. |
| Delete the scaffold's `.gitignore`, `src/App.*`, `src/assets/`, `public/vite.svg` | project folder | The scaffold's `.gitignore` ignores `dist`, which must be committed here. The demo files are unused. |
| `npm install` | project folder | Installs the template's packages (react, react-dom, vite, typescript, `@vitejs/plugin-react`) into the git-ignored `node_modules/`. |
| `npm install react-router lucide-react` | project folder | **Runtime:** React Router v8 (hash router, loaders, params) and the SVG icon components (Search, ChevronDown, Moon, ArrowLeft). |
| `npm install -D tailwindcss @tailwindcss/vite` | project folder | **Dev:** Tailwind v4 and its Vite plugin, which generates only the utilities the code uses. |
| `npm install -D vitest @playwright/test` | project folder | **Dev:** the unit test runner (shares Vite's config) and the browser test runner. |
| `npm install -D oxlint` | project folder | **Dev:** the fast Rust linter used across the repo (config in `.oxlintrc.json`). |
| `npx playwright install chromium` | project folder | Downloads the Chromium build Playwright drives, once per machine. |
| Copy the starter's `data.json` to `public/` | project folder | Vite copies `public/` as-is into `dist/`, so the app can `fetch('./data.json')`. |
| Add `!` rules to the root `.gitignore` | repo root | The repo ignores every `*.json`, so `package.json`, `package-lock.json`, `tsconfig*.json`, `.oxlintrc.json`, `public/data.json` **and `dist/data.json`** are each un-ignored. |
| `git check-ignore -v --no-index docs/advanced/rest-countries-api/dist/data.json` | repo root | Prints the matching rule. A `!` rule means the file will be committed. |

## Everyday commands (run the project)

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | project folder | After cloning: restores `node_modules/` from `package-lock.json`. |
| `npm run dev` | project folder | Vite dev server with hot reload on `http://localhost:5173` (a route: `http://localhost:5173/#/country/BEL`). |
| `npm run lint` | project folder | Oxlint with the react, typescript, import and jsx-a11y plugins: likely bugs and accessibility mistakes. |
| `npm run typecheck` | project folder | `tsc -b`: type-checks the app and the config/test files without emitting anything. |
| `npm run build` | project folder | `tsc -b && vite build`: the type check must pass, then the bundle goes into `dist/` (with `dist/data.json`). Commit it. |
| `npm run preview` | project folder | Serves the built `dist/` on `http://localhost:4282`, the closest thing to production. |
| `npx serve docs` | repo root | Serves the whole showcase. Open `/advanced/rest-countries-api/dist/`, then reload `/advanced/rest-countries-api/dist/#/country/BEL` to check that deep links work from the sub-path. |

## Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | project folder | Vitest in watch mode: re-runs the unit tests on every save. |
| `npm run test:run` | project folder | Runs the 7 unit tests once (`src/lib/*.test.ts`), as CI would. |
| `npx vitest run src/lib/detail.test.ts` | project folder | Runs a single test file. Add `-t "falls back"` to run one test by name. |
| `npm run test:e2e` | project folder | Playwright: builds, starts `vite preview` on 4282 and runs the 3 browser tests in Chromium. |
| `npx playwright test -g "detail page"` | project folder | Runs a single browser test by title. Add `--headed` to watch it, or `--ui` for the time-travel UI. |

Unit tests live next to the code (`src/lib/*.test.ts`), and browser tests live in `tests/e2e/countries.spec.ts`.

**What each tool does here:**

- **Vite** in dev serves native ES modules and transforms each TypeScript/JSX file only when the browser requests it, with hot reload. `vite build` bundles, minifies and hashes the file names (`index-B_MjBOJ-.js`), so browsers can cache them forever. `base: './'` makes every URL in the built `index.html` relative, which is required because the app lives at `/advanced/rest-countries-api/dist/`, not at `/`.
- **TypeScript** has two configs: `tsconfig.app.json` for `src/` (DOM + `vite/client` types) and `tsconfig.node.json` for the config and test files (Node types, plus `DOM` because `page.evaluate()` callbacks run in the browser).
- **Vitest** reuses `vite.config.ts`. `environment: 'node'` is enough because only pure `.ts` files are unit-tested, with no jsdom needed.
- **Playwright's `webServer`** runs `npm run build && npm run preview` before the tests and waits for port 4282, so the tests always hit the **production build**, sub-path config included. `reuseExistingServer` skips the rebuild locally when a preview is already running (remember to rebuild after changes). `page.route('https://flagcdn.com/**')` stubs the flag CDN so the tests are offline and fast.
- **Oxlint** runs the same kind of rules as ESLint (hooks rules, exhaustive deps, jsx-a11y) far faster. Two a11y rules are tuned in `.oxlintrc.json`, each with a comment saying why.
- **Tailwind v4** is configured in CSS (`index.css`) with no `tailwind.config.js`. The Vite plugin scans the source files for class names and emits only those.

# Wrap-up

## Possible Improvements

- **Validate `data.json` instead of casting it** (parse, don't validate). `raw as Country[]` only checks that the data is an array. A type guard (or a small schema with Valibot or Zod) at the boundary in `countries-api.ts` would turn a malformed record into a clear error page instead of a crash deep inside a component.
- **Retry without a full reload** (smaller blast radius). `ErrorPage` calls `window.location.reload()`. React Router's `useRevalidator().revalidate()` would re-run the loader in place, keeping the URL and avoiding a re-download of the JS.
- **One theme rule, not two** (DRY). `resolveTheme()` and the inline script in `index.html` repeat the same logic, kept in sync by a comment. A tiny Vite plugin (`transformIndexHtml`) could inject the script built from the same source, or a browser test could at least assert that both agree.
- **Use the view model on the card too** (consistency). `CountryCard` still does its own `?? 'N/A'` and `formatPopulation`. A small `toCountrySummary()` next to `toCountryDetail()` would keep every fallback in `detail.ts`.
- **`useId()` for the fixed ids** (robust components). `borders-heading` and the `region-*` ids are hard-coded. They are unique today, but `useId()` makes the components safe to render twice.
