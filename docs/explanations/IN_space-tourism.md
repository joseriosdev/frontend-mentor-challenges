# Space Tourism Website: how it works

## Summary

A four-page site (**Home, Destination, Crew, Technology**) built with **Svelte 5** (runes), **TypeScript** and **Tailwind CSS v4**, with no router library. The pages and their tabs (four planets, four crew members, three technologies) are driven by **a hash router written from scratch**. The URL is the only record of where you are, so `#/crew/pilot` can be reloaded, shared and reached with Back. The content comes from the starter's `data.json`, imported at build time. The main things to take away:

- **Routing is just "URL → state → markup".** `parseRoute()` turns *any* hash into a valid route ("parse, don't validate"), `toHash()` turns it back, and a 30-line `Router` class connects them to `hashchange` and `history.replaceState`.
- **The URL is the single source of truth** for page *and* tab. No component keeps its own "selected tab" that could disagree with the address bar.
- **One accessible tab component, three looks.** `TabList.svelte` is a *generic, headless* component. It owns the ARIA tabs behaviour, and each page draws its tabs (underlined words, dots, numbered circles) with a **snippet**.
- **The native `<dialog>`** gives the mobile menu a focus trap, Escape and an inert background for free.
- **Responsive images and layout tricks:** `<picture>` for format and art direction, `object-contain` inside an out-of-flow box so a grid row isn't pushed open, and full-bleed images computed from CSS custom properties.

## The Flow

```
index.html ─ <div id="app"> + main.ts ─ mount(App)
   │
   ├─ import content.ts ─► content = buildContent(data.json)   (slugs + tab lists, a plain constant)
   ├─ import router.svelte.ts ─► router = new Router()
   │       route = $state(parseRoute(location.hash))  ──► #canonicalise(): '' → '#/', '#/crew' → '#/crew/commander'
   │       listens to 'hashchange'
   │
App.svelte
   ├─ route = $derived(router.route) ; page = $derived(route.page)
   ├─ $effect: document.title = routeTitle(route)
   ├─ $effect on page (not first load): tick() → scroll to top, focus the new <h1>
   ├─ <div class="… bg-{page}">            background image per page and breakpoint (CSS)
   │    ├─ <Header>  logo · <nav><NavLinks variant="bar"> · hamburger ─► <dialog>.showModal()
   │    ├─ <main> {#key page} fade-in
   │    │     {#if home} <HomePage>  ─ Explore = <a href="#/destination">
   │    │     {:else if destination} <DestinationPage tab={route.tab}>
   │    │     {:else if crew}        <CrewPage tab={route.tab}>
   │    │     {:else}                <TechnologyPage tab={route.tab}>
   │    │            └─ item = findBySlug(content.x, tab)
   │    │            └─ <TabList items selected={tab} onselect={(slug) => router.go({page, tab: slug}, {replace: true})}>
   │    │                     {#snippet tabContent} … the page's own tab look
   │    │            └─ <div role="tabpanel"> {#key tab} fade-in: name, text, stats
   │    └─ <footer> attribution
```

1. **Boot:** [main.ts](docs/intermediate/space-tourism/src/main.ts) imports `app.css` (Tailwind + tokens) and mounts `App`. Importing `content.ts` builds the content once, and importing `router.svelte.ts` creates the one router. Its constructor reads the current hash, parses it and immediately **rewrites it into canonical form** with `replaceState`, so the address bar always shows a full, valid route.
2. **First render:** `App` reads `router.route` and renders the matching page inside `<main>`. The page looks its item up by slug and renders the image, the `TabList` and the tab panel. The background is a CSS utility picked from a map (`bg-home`, `bg-crew`…), and each one switches between three photos at `md` / `lg`.
3. **Clicking a page link** (nav, Explore, logo): these are plain `<a href="#/crew">`. The browser changes the hash **and pushes a history entry**, then fires `hashchange`. The router parses the new hash into `route`, and Svelte re-renders. Because `page` changed, the `{#key page}` block remounts with a fade, and an effect moves focus to the new page's `<h1>` and updates `document.title`.
4. **Clicking a tab, or pressing an arrow key in a tablist:** `TabList` calls `onselect(slug)`, which calls `router.go(route, { replace: true })`. That **replaces** the history entry (so Back leaves the page rather than walking back through every tab you tried) and sets `route` directly, because `replaceState` doesn't fire `hashchange`. Only the `{#key tab}` parts fade in again, and focus stays on the tab.
5. **Back / Forward / reload / a shared link** all go through the same `parseRoute()`, so they land on exactly the page and tab in the URL.
6. **Mobile menu:** the hamburger calls `dialog.showModal()`. Escape, the close button, a click on the backdrop, a link click, or growing the window to tablet width all call `dialog.close()`, and the browser returns focus to the hamburger.

Nothing is stored: there is no `localStorage` and no API. The only state is the URL.

## Files Changed

All paths are under `docs/intermediate/space-tourism/`.

**`index.html`** (new). The page shell: `lang`, title, description, relative favicon, and the Google Fonts links for Bellefair, Barlow and Barlow Condensed.

**`src/main.ts`** (template). Mounts `App` and imports `app.css`.

**`src/app.css`** (new). All the styling that isn't a utility class in the markup: the `@theme` tokens (three colors, three fonts), `--page-max` / `--page-gutter`, base styles (body, focus ring), and the custom `@utility` rules: `page`, ten `type-*` presets and four `bg-*` page backgrounds.

**`src/data/data.json`** (new, copied unchanged from the starter). The content. It's un-ignored in the root `.gitignore`, which ignores every `*.json` by default.

**`src/lib/types.ts`** (new). `RawData` (inferred from `data.json`), `PageId`, `TabbedPage`, the `Route` union, `Tabs`, and the item types with their `slug`.

**`src/lib/slug.ts`** (new, pure). `slugify()` builds URL slugs and `findBySlug()` looks items up with a fallback. It has no imports, so anything can use it.

**`src/lib/content.ts`** (new, pure + one instance). `buildContent()` adds slugs and tab lists; `content` is the instance the app uses.

**`src/lib/routes.ts`** (new, pure). `PAGES` (the nav entries), `parseRoute()`, `toHash()` and `routeTitle()`.

**`src/lib/tabs.ts`** (new, pure). `nextTabIndex()`, the keyboard rules of the ARIA tabs pattern.

**`src/lib/motion.ts`** (new). `motion(ms)` returns transition params with a 0 ms duration under `prefers-reduced-motion`.

**`src/lib/router.svelte.ts`** (new, the only stateful module). The `Router` class and its single instance.

**`src/App.svelte`** (new). The shell: skip link, page background, header, the route → page switch, focus and title effects, footer.

**`src/components/Header.svelte`**, **`NavLinks.svelte`** (new). The logo, the frosted nav bar (tablet/desktop) and the `<dialog>` menu (mobile). Both navs render the same `NavLinks` with a different `variant`.

**`src/components/PageTitle.svelte`** (new). The "01 Pick your destination" `<h1>`, focusable from code.

**`src/components/TabList.svelte`** (new). The generic ARIA tablist.

**`src/pages/*.svelte`** (new). One component per page.

**`tests/e2e/space-tourism.spec.ts`**, **`src/lib/*.test.ts`** (new). 3 browser tests and 7 unit tests.

**`public/assets/…`**, **`src/assets/…`** (copied). Content images go to `public/` at the paths `data.json` already uses; the backgrounds and icons go to `src/assets/` so Vite fingerprints them.

**Config:** `vite.config.ts`, `tsconfig.app.json` (+ `resolveJsonModule`), `tsconfig.node.json`, `.oxlintrc.json`, `playwright.config.ts`, `package.json`, and the root `.gitignore`. **Generated:** `dist/` by `npm run build`, and `package-lock.json` by `npm install`.

## Code Walkthrough

### 1. A route type that can't be wrong

- Where: [types.ts:6-13](docs/intermediate/space-tourism/src/lib/types.ts#L6-L13)

```ts
export type PageId = 'home' | 'destination' | 'crew' | 'technology';
export type TabbedPage = Exclude<PageId, 'home'>;
export type Route = { page: 'home' } | { page: TabbedPage; tab: string };
```

`Route` is a **discriminated union**: `page` is the tag. Home is the one page without a tab, and the type says so. After `if (route.page === 'home')`, TypeScript knows `route.tab` doesn't exist; in every other branch it knows it does. `Exclude<>` derives `TabbedPage` from `PageId`, so adding a page means changing one line.

`RawData = typeof raw`, imported with `import type raw from '../data/data.json'`, makes **the data file the type's source**. With `resolveJsonModule` on, TypeScript reads the JSON and infers its shape, so if the file changes, the types follow.

### 2. Parsing the hash: "parse, don't validate"

- Where: [routes.ts:23-39](docs/intermediate/space-tourism/src/lib/routes.ts#L23-L39)

```ts
export function parseRoute(hash: string, tabs: Tabs): Route {
  const [page, tab] = hash
    .replace(/^#/, '')
    .split('/')
    .filter((segment) => segment !== '')
    .map((segment) => segment.toLowerCase());

  if (page === undefined || !isTabbedPage(page)) return { page: 'home' };

  const pageTabs = tabs[page];
  return { page, tab: tab !== undefined && pageTabs.includes(tab) ? tab : pageTabs[0] };
}
```

1. It strips `#`, splits on `/` and drops empty segments, so `#/Crew/Pilot/` becomes `['crew', 'pilot']` and a trailing slash doesn't matter.
2. An unknown or missing page means Home. `isTabbedPage` is a **type guard** (`segment is TabbedPage`), so after that line `page` is narrowed to the tabbed pages.
3. An unknown or missing tab means the page's first tab. Extra segments are ignored by the destructuring.

The function never fails. That's the point of **"parse, don't validate"**: instead of checking the URL and handing errors to the UI, you turn any input into a value that is valid *by construction*, at the boundary. Past this line, no component ever handles "what if the tab doesn't exist?".

`toHash()` is the inverse, and `toHash(parseRoute(x))` is the **canonical form** of `x`. The router uses that pair to clean up the address bar.

The tab lists (`tabs`) are passed in rather than imported. The function knows nothing about `data.json`, so the unit tests give it a small literal object.

### 3. Slugs and lookups

- Where: [slug.ts](docs/intermediate/space-tourism/src/lib/slug.ts), [content.ts:10-28](docs/intermediate/space-tourism/src/lib/content.ts#L10-L28)

`buildContent()` maps each list to new objects with a `slug` (`{ ...item, slug: slugify(item.name) }`), so the imported JSON is never mutated. Crew slugs come from the **role** (`commander`, `pilot`), matching the starter's page names, because names are long and change more often than roles. It also returns the tab lists in data order, which `parseRoute()` uses to know the valid tabs and the default one.

```ts
export function findBySlug<T extends { slug: string }>(items: readonly T[], slug: string): T {
  return items.find((item) => item.slug === slug) ?? items[0];
}
```

`findBySlug` is **generic**: called with `content.crew`, it returns a `CrewMember`. Its fallback makes a contract **explicit**. `parseRoute()` already guarantees a valid slug, but a page used elsewhere could get any string. Without the fallback, every page would write `find(...)!`, a non-null assertion that turns a broken assumption into a runtime crash.

### 4. The router: a class with one `$state` field

- Where: [router.svelte.ts:12-39](docs/intermediate/space-tourism/src/lib/router.svelte.ts#L12-L39)

```ts
class Router {
  route = $state<Route>(parseRoute(location.hash, content.tabs));

  constructor() {
    this.#canonicalise();
    window.addEventListener('hashchange', () => {
      this.route = parseRoute(location.hash, content.tabs);
      this.#canonicalise();
    });
  }

  go(route: Route, { replace = false } = {}) {
    if (replace) {
      history.replaceState(history.state, '', toHash(route));
      this.route = route;
    } else {
      location.hash = toHash(route);
    }
  }
```

- **Why a `.svelte.ts` file:** runes (`$state`) only work in `.svelte` files and in modules named `*.svelte.ts`. Exporting **one instance** (`export const router = new Router()`) makes it a **singleton store**: every component that imports it reads the same `route`, and Svelte re-renders whatever read it when it changes. That's the same pattern as `linkHistory` in the URL-shortening project.
- **Why hash routing:** the part after `#` never reaches the server. The site is static files under `/intermediate/space-tourism/dist/` with no rewrite rules, and a "pretty" URL like `/dist/crew/pilot` would be a 404 on reload. With `#/crew/pilot`, the server always serves `index.html` and the app reads the hash. The trade-off: less pretty URLs, and no server-side rendering per route (which a static showcase doesn't need).
- **`location.hash = …` vs `replaceState`:** setting the hash **pushes** a history entry and fires `hashchange`. `history.replaceState` changes the URL **without** a new entry and **without** an event, which is why `go(…, { replace: true })` sets `route` itself. Page links push (Back should return to the previous page), and tabs replace (Back shouldn't replay every tab click).
- **`#canonicalise()`** is a private method (`#`) that rewrites `#/crew` to `#/crew/commander` in place. The URL then always says exactly what you see, and a reload or a shared link is unambiguous.

### 5. App: route → page, focus and title

- Where: [App.svelte:25-80](docs/intermediate/space-tourism/src/App.svelte#L25-L80)

```svelte
const route = $derived(router.route);
// A primitive $derived only notifies when the page changes, not on tab changes
const page = $derived(route.page);
```

`page` is a `$derived` **string**. A tab change creates a new `route` object, but `page` stays `'crew'`, and Svelte only notifies dependents when a derived value actually changes. So `{#key page}` remounts (and fades) only on page changes, the focus effect runs only on page changes, and tab changes re-render just the parts that read `tab`.

```svelte
{#key page}
  <div class="h-full" in:fade={motion(300)}>
    {#if route.page === 'home'}
      <HomePage />
    {:else if route.page === 'destination'}
      <DestinationPage tab={route.tab} />
```

The `{#if}` chain is **type narrowing in markup**: inside `{:else if route.page === 'destination'}`, `route.tab` exists. A dynamic component (`const Page = PAGES[route.page]; <Page … />`) is shorter, but Home has no `tab` prop, so the four components don't share one prop type and TypeScript would reject it.

**Focus management:** an `$effect` that tracks `page` skips the first load. After a page change it waits for `tick()` (the DOM update), scrolls to the top and focuses the page's `<h1>` (`tabindex="-1"`). In a single-page app the browser doesn't move focus on navigation the way it does on a real page load. Without this, keyboard and screen-reader users would stay on the nav link with no sign that the content changed. The second `$effect` writes `document.title`, which screen readers also announce.

**The skip link** can't use `href="#main"`: the router would read `#main` as a route and go Home. So it calls `preventDefault()` and focuses `<main>` itself. This is a small reminder that hash routing takes the `#` away from in-page anchors.

### 6. TabList: a generic, headless component

- Where: [TabList.svelte](docs/intermediate/space-tourism/src/components/TabList.svelte)

```svelte
<script lang="ts" generics="T extends { slug: string; name: string }">
  …
  function handleKey(event: KeyboardEvent, index: number) {
    const next = nextTabIndex(event.key, index, items.length);
    if (next === null) return;
    event.preventDefault();
    onselect(items[next].slug);
    buttons[next]?.focus();
  }
</script>
```

- **`generics="T …"`** makes the component generic, like a generic function. Each page passes its own item type, and the snippet gets that exact type back (`crewMember.role` type-checks).
- **The ARIA tabs pattern:** `role="tablist"` with an `aria-label`, one `role="tab"` button per item with `aria-selected` and `aria-controls`, and a `role="tabpanel"` (rendered by the page) with `aria-labelledby`. **Roving tabindex:** only the selected tab has `tabindex="0"`, so <kbd>Tab</kbd> enters the tablist once and leaves it, and the arrow keys move inside it.
- **Automatic activation:** an arrow key both moves focus and selects. The APG allows this when panels switch instantly, which they do here. The key rules themselves live in the pure `nextTabIndex()` ([tabs.ts](docs/intermediate/space-tourism/src/lib/tabs.ts)), unit-tested in Node.
- **Headless:** the component owns *behaviour*; the look comes from outside: `class` for the list layout, `tabClass` for every button (with `aria-selected:` for the selected one), and the `tabContent` **snippet** for what's inside. One tab component serves three very different designs:

```svelte
<!-- Destination: words -->   {#snippet tabContent({ item: destination })}{destination.name}{/snippet}
<!-- Crew: a dot whose name is hidden text --> <span class="sr-only">{crewMember.name}, {crewMember.role}</span>
<!-- Technology: a number --> <span aria-hidden="true">{index + 1}</span><span class="sr-only">{index + 1}: {technology.name}</span>
```

- **Two name traps:** the snippet prop isn't called `tab`, because inside a page `{#snippet tab()}` declares a local `tab` that would shadow the page's own `tab` prop (svelte-check caught it). And the button refs array is `$state([])`, because `bind:this={buttons[index]}` into a plain array works but Svelte warns that it can't track it.

### 7. The mobile menu: `<dialog>` and `showModal()`

- Where: [Header.svelte:8-66](docs/intermediate/space-tourism/src/components/Header.svelte#L8-L66)

`showModal()` opens the dialog in the browser's **top layer** and makes the rest of the page **inert**: no clicks, no focus, hidden from screen readers. Focus is trapped inside, Escape closes it, and closing returns focus to the button that opened it. Writing that by hand is a lot of fragile code. URL-shortening's menu was a *disclosure* (it pushes nothing aside); this panel covers the page, so a modal is the right pattern.

Two details:
- **Backdrop click:** the panel content (`<div class="h-full …">`) fills the dialog box, so a click whose `target` is the `<dialog>` itself can only be on the `::backdrop`.
- **Resize guard:** the dialog is `md:hidden`. If the window grows past 48rem while it's open, CSS hides it, but the page would stay inert. A `MediaQuery` from `svelte/reactivity` is reactive, so an `$effect` closes the dialog when `tabletUp.current` becomes true.

### 8. Tailwind v4 tokens, presets and backgrounds

- Where: [app.css](docs/intermediate/space-tourism/src/app.css)

- `@theme { --color-*: initial; … }` **removes Tailwind's palette**, so only the design's three colors exist and `bg-red-500` generates nothing. Opacity variants like `white/25` still work.
- **Type presets** are `@utility` rules with their media queries inside ([app.css:62](docs/intermediate/space-tourism/src/app.css#L62)): the markup writes `type-heading-1` once, instead of `font-display uppercase text-[3.5rem] md:text-[5rem] lg:text-[6rem]` on every use.
- **Page backgrounds** are `@utility bg-home` etc. with `url('./assets/backgrounds/…')`. Vite rewrites `url()` *inside CSS files*, so the photos get fingerprinted and relative paths. It does **not** rewrite strings inside class names, which is why `bg-[url(...)]` would break.
- **The page container** reads two custom properties, `--page-max` and `--page-gutter`, which switches at `md` in one place:

```css
@utility page {
  width: min(100% - 2 * var(--page-gutter), var(--page-max));
  margin-inline: auto;
}
```

### 9. Responsive images: format, art direction, out-of-flow sizing

- **Format** (Destination, Crew): `<source srcset=…webp type="image/webp">` + `<img src=…png>`. The browser takes the first source it supports.
- **Art direction** (Technology, [TechnologyPage.svelte:26-38](docs/intermediate/space-tourism/src/pages/TechnologyPage.svelte#L26-L38)): `<source media="(min-width: 64rem)" srcset={portrait}>` with the landscape as the `<img>`. That's a different *crop* per layout, and the browser downloads **only** the one that matches. Two `<img>` toggled with `display: none` would download both.
- **Full bleed below `lg`:** `mx-[calc(-1*var(--page-gutter))]` cancels the container's side gap. At `lg`, the image's right margin is `calc(-1 * max(var(--page-gutter), (100vw - var(--page-max)) / 2))`: the larger of the gutter and the centered container's side space, so it reaches the viewport edge at every desktop width.
- **The crew portrait at desktop** ([CrewPage.svelte:52-58](docs/intermediate/space-tourism/src/pages/CrewPage.svelte#L52-L58)): an image in normal flow sets the **minimum size of its grid row**, so the `1fr` row grew to the image's height and the page scrolled. The fix takes the image **out of flow**: the `<picture>` is a box (`relative h-full max-h-[42rem] w-[min(40vw,33rem)]`), and the `<img>` is `absolute inset-0 size-full object-contain object-bottom`. The row now takes only the space left, and the portrait scales into it and rests on the bottom edge. A `mask-image` gradient fades its base into the background.

### 10. The Explore ring

- Where: [HomePage.svelte:20](docs/intermediate/space-tourism/src/pages/HomePage.svelte#L20)

The halo is a `box-shadow` with only a **spread** (`0 0 0 5.5rem`) and no blur, which draws a solid ring around the circle. Its color is set once with `shadow-white/10`, and the variants only change the size (`hover:shadow-[0_0_0_5.5rem]`), so `transition-shadow` animates it growing. It's a pure CSS effect with no extra element, and it shows on `focus-visible` too, so keyboard users get the same feedback.

## Tooling & Commands

### Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest space-tourism -- --template svelte-ts --no-interactive --no-immediate` | `docs/intermediate/` | Scaffolds plain Svelte + TypeScript with Vite (not SvelteKit: our own router is enough). `--` passes the flags through npm; the flags skip the prompts and the automatic install/dev server. |
| delete `.gitignore`, `README.md`, `.vscode/`, `src/lib/Counter.svelte`, `src/assets/*`, `public/*.svg` | `docs/intermediate/space-tourism/` | Removes the template demo. The template's `.gitignore` ignores `dist/`, which must be committed here. |
| `npm install` | `docs/intermediate/space-tourism/` | Installs the template's packages: `svelte`, `vite`, `@sveltejs/vite-plugin-svelte` (compiles `.svelte`), `typescript`, `svelte-check` (type-checks `.svelte` markup), `@tsconfig/svelte`. |
| `npm install -D tailwindcss @tailwindcss/vite` | `docs/intermediate/space-tourism/` | Tailwind v4 and its Vite plugin, which scans the files and generates only the classes used. |
| `npm install -D vitest @playwright/test oxlint` | `docs/intermediate/space-tourism/` | Vitest: unit tests (reuses `vite.config.ts`). Playwright: browser tests. Oxlint: the linter (no ESLint in this repo). |
| `npx playwright install chromium` | `docs/intermediate/space-tourism/` | Downloads the Chromium build Playwright drives. Once per machine, stored outside the repo. |
| add `!docs/intermediate/space-tourism/{package.json, package-lock.json, tsconfig*.json, .oxlintrc.json, src/data/data.json}` to the root `.gitignore` | repo root | The root `.gitignore` ignores every `*.json`; these `!` rules un-ignore the ones the project needs. Check with `git check-ignore -v --no-index <path>` (a printed `!` rule means committed). |

There are no runtime dependencies: everything is a dev dependency, because the build output is plain JS/CSS.

### Everyday commands (run the project)

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | `docs/intermediate/space-tourism/` | After cloning: restores `node_modules/` (git-ignored). |
| `npm run dev` | `docs/intermediate/space-tourism/` | Vite dev server at `http://localhost:5173` with hot reload. Open `http://localhost:5173/#/crew/pilot` to jump to a route. |
| `npm run lint` | `docs/intermediate/space-tourism/` | Oxlint over the TS and the `<script>` blocks of `.svelte` files. |
| `npm run check` | `docs/intermediate/space-tourism/` | `svelte-check` (types + markup + a11y warnings in `.svelte`) and `tsc` on the config and test files. |
| `npm run build` | `docs/intermediate/space-tourism/` | `npm run check && vite build`: type check first, then the minified, hashed production build in `dist/`, which is committed and deployed. |
| `npm run preview` | `docs/intermediate/space-tourism/` | Serves `dist/` at `http://localhost:4281`, exactly what gets deployed. |
| `npx serve docs` | repo root | Serves the whole showcase like Netlify. Open `http://localhost:3000/` → Intermediate → the card, or `http://localhost:3000/intermediate/space-tourism/dist/#/technology/spaceport`. |

### Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | `docs/intermediate/space-tourism/` | Vitest in watch mode: reruns the unit tests on save. |
| `npm run test:run` | `docs/intermediate/space-tourism/` | The 7 unit tests once (`src/lib/*.test.ts`: slugs, content, routes, tab keys). |
| `npx vitest run routes` | `docs/intermediate/space-tourism/` | Only test files whose path matches "routes". Add `-t "falls back"` to filter by test name. |
| `npm run test:e2e` | `docs/intermediate/space-tourism/` | Playwright: builds, starts `vite preview` on 4281 and runs the 3 tests in `tests/e2e/` in Chromium. |
| `npx playwright test -g "mobile menu"` | `docs/intermediate/space-tourism/` | One browser test by name. Add `--headed` to watch it, or `--ui` for the step-by-step runner. |

**What each tool does here:**
- **Vite:** in dev it serves source files as native ES modules and hot-swaps changed components. In build it bundles, minifies and hashes file names (`index-DYc7z98O.js`), so browsers can cache them forever. `base: './'` ([vite.config.ts:9](docs/intermediate/space-tourism/vite.config.ts#L9)) makes every URL relative, because the build is served from `/intermediate/space-tourism/dist/`, not from `/`. `public/` is copied as-is, which is why the content images keep the exact paths `data.json` uses.
- **`dist/` is committed** because Netlify deploys `docs/` with no build step.
- **Vitest** reads the same `vite.config.ts` (it understands the JSON import). `environment: 'node'` is enough because the tested code has no DOM.
- **Playwright's `webServer`** ([playwright.config.ts](docs/intermediate/space-tourism/playwright.config.ts)) runs `npm run build && npm run preview` before the tests and waits for port 4281, so the tests check the real production build. Port 4281 is unique in this repo, so it never reuses another project's server.
- **Oxlint** finds likely bugs (unused variables, unreachable code) in milliseconds; **svelte-check** owns types and markup.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| Hash routing (`location.hash`, `hashchange`) | `router.svelte.ts` | Client-side routing that works on static hosting from any sub-path, with no server rewrites |
| History API (`history.replaceState`) | `router.svelte.ts` | Changes the URL without a new history entry: canonical URLs and tab changes |
| Discriminated union + narrowing | `types.ts`, `App.svelte` | `Route` makes "Home has no tab" a type rule; `{#if}` narrows it in markup |
| Type guard (`x is T`) | `routes.ts` | `isTabbedPage` narrows a string to a page id |
| `typeof` a JSON import (`resolveJsonModule`) | `types.ts` | The data file is the type's source of truth |
| Generics (TS + Svelte `generics=`) | `slug.ts`, `TabList.svelte` | One lookup / one tab component for three item types, fully typed |
| Svelte 5 `$state` in a `.svelte.ts` class | `router.svelte.ts` | Shared reactive state outside components |
| `$derived` with a primitive | `App.svelte` | `page` changes only on page changes, so tab changes don't remount the page |
| `$effect` + `tick()` | `App.svelte` | Side effects after the DOM updates: focus and title |
| Snippets (`{#snippet}` / `{@render}`) | `TabList.svelte`, pages | Pass markup into a component; the headless tab list |
| `{#key}` + `in:fade` | `App.svelte`, pages | Remount, and so re-animate, when a value changes |
| `MediaQuery` (`svelte/reactivity`) | `Header`, `TechnologyPage` | A reactive media query in script: close the dialog, set `aria-orientation` |
| `prefersReducedMotion` (`svelte/motion`) | `motion.ts` | Respects the OS setting by dropping fades to 0 ms |
| `<dialog>` + `showModal()` | `Header.svelte` | Modal menu with focus trap, Escape, inert page, focus return, all native |
| ARIA tabs pattern, roving `tabindex` | `TabList.svelte` | Accessible tabs: one Tab stop, arrows inside, selected state announced |
| `aria-current="page"` | `NavLinks.svelte` | Announces the current page link, and styles it (`aria-[current=page]:`) |
| Focus management on route change | `App.svelte` | SPA navigation moves focus to the new `<h1>` like a page load would |
| `<picture>` with `type` and `media` | pages | Format switching (webp/png) and art direction (landscape/portrait) |
| `object-contain` in an absolute box | `CrewPage.svelte` | Image sized by its container instead of sizing it |
| `mask-image` gradient | `CrewPage.svelte` | Fades the portrait into the background without editing the image |
| `box-shadow` spread ring | `HomePage.svelte` | A hover halo with no extra element, animatable |
| CSS custom properties + `min()` / `max()` / `calc()` | `app.css`, `TechnologyPage` | One container definition reused for full-bleed and edge-reaching images |
| Tailwind v4 `@theme`, `@utility`, `aria-*` variants | `app.css`, components | Tokens and presets in CSS; state styling from ARIA attributes |
| `dvh` units | `App.svelte` | `min-h-dvh` follows the visible viewport on mobile (address bar shown/hidden) |

## Patterns & Principles

### Single source of truth (the URL)

- **What it is:** each piece of state lives in exactly one place; everything else is derived from it.
- **Where it shows up here:** page and tab live only in `location.hash`. `router.route` is its parsed mirror; `page`, the selected tab, the title, the background and `aria-current` are all derived from it.
- **Why it helps:** reload, Back/Forward, shared links and keyboard tab changes can't disagree, because there's nothing to keep in sync.
- **Trade-off / alternative:** local `$state` per page is simpler, but reload and Back would always reset the tab. The same principle shows up in CSS: `--page-max` / `--page-gutter` are defined once and read by every layout that depends on them.

### Parse, don't validate

- **What it is:** at a system boundary, turn untrusted input into a type that can only hold valid values, instead of checking it and passing it on.
- **Where it shows up here:** `parseRoute()` turns any hash into a valid `Route`; `findBySlug()` always returns an item.
- **Why it helps:** the rest of the app has no error paths for bad URLs. That's fewer branches and fewer bugs.
- **Trade-off / alternative:** silently falling back hides typos (`#/destination/pluto` shows the Moon). A site with real content might prefer a 404 page; then `parseRoute()` would return `{ page: 'notFound' }`, still a valid value.

### Functional core, imperative shell

- **What it is:** logic in pure functions; I/O and framework code as a thin layer around them.
- **Where it shows up here:** `slugify`, `buildContent`, `parseRoute`, `toHash`, `routeTitle`, `nextTabIndex` and `findBySlug` are pure. `Router` (window, history) and the components (DOM) are the shell.
- **Why it helps:** the 7 unit tests run in Node with no browser and no mocks, and the shell is small enough for 3 browser tests to cover.
- **Trade-off / alternative:** the `Router` class itself isn't unit-tested, because it reads `window` directly. Injecting `location` / `history` would make it testable (see Possible Improvements).

### Headless component (behaviour vs. presentation)

- **What it is:** a component that owns behaviour and accessibility and lets the caller decide the markup and style.
- **Where it shows up here:** `TabList` handles roles, roving tabindex and keys; pages pass `tabClass` and a `tabContent` snippet.
- **Why it helps:** the ARIA logic is written and tested once, and the three designs can't drift apart in behaviour.
- **Trade-off / alternative:** a `variant="dots" | "numbers" | "text"` prop is easier to call, but the component grows with every new look and mixes design into behaviour.

### Singleton store

- **What it is:** one shared instance of state that many consumers import.
- **Where it shows up here:** `export const router = new Router()`, and `content` too (immutable).
- **Why it helps:** no prop drilling: `NavLinks`, `App` and the pages all read the same `router.route`.
- **Trade-off / alternative:** a module singleton is global; for tests or multiple instances you'd use Svelte context (`setContext`) or pass it in.

### Progressive use of the platform

- **What it is:** prefer what the browser already does over re-implementing it.
- **Where it shows up here:** links are real `<a href>` (middle-click and "open in new tab" work), the menu is a native `<dialog>`, images use `<picture>`, and motion follows `prefers-reduced-motion`.
- **Why it helps:** less code, and native behaviour that assistive technology already understands.
- **Trade-off / alternative:** native elements have quirks (UA styles on `<dialog>` had to be reset: `m-0 max-h-none left-auto`).

### Accessibility first, mobile first, design tokens

As in the earlier projects, these apply here too: one `h1` per page then `h2`, landmarks and a skip link, focus visible everywhere, and named icon buttons and dots. Dots get a bigger hit area through an `after:` pseudo-element, meeting the 24px target size. Styles are mobile first with `md` / `lg` variants, and the design's tokens are defined once.

## Possible Improvements

Optional learning exercises, not requirements:

- **Make the router testable (dependency injection).** Give `Router` a constructor parameter, `{ location, history, addEventListener }` defaulting to `window`'s, then unit-test canonicalisation and `go({ replace })` with fakes. *Principle: depend on abstractions, not globals.*
- **Self-host the fonts.** Three Google Fonts families mean a request to another origin before text renders in the right face. `@fontsource/bellefair` etc. would bundle them with fingerprinted URLs, with no third-party request. *Principle: performance and privacy by default.*
- **Remember the last tab per page.** Clicking **Crew** in the nav always opens the commander. Storing the last tab per page in the router (in memory or `sessionStorage`) would let nav links reopen where you left off. *Principle: preserve user context; decide whether nav means "start of the page" or "where I was".*
- **Use `closedby="any"` on the dialog** where supported, and keep the backdrop handler only as a fallback. *Principle: prefer platform features as they arrive.*
- **A real 404.** Add `{ page: 'notFound' }` to `Route` so mistyped links tell the user instead of silently showing Home. *Principle: make invalid states visible.*

## Check Your Understanding

1. Why does a tab change use `history.replaceState` while a nav link pushes a history entry? What would Back do if tabs pushed too?
2. `go(route, { replace: true })` sets `this.route` itself, but the other branch doesn't. Why?
3. `page` is `$derived(route.page)`. What would change in the app if `{#key}` used `route` instead of `page`?
4. In `TabList`, why does only the selected tab have `tabindex="0"`, and what does <kbd>Tab</kbd> do from inside the tablist?
5. The crew portrait grew the grid row while it was in normal flow. What exactly sets a grid row's minimum size, and why does `position: absolute` change that?
