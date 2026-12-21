# URL Shortening API: how it works

## Summary

"Shortly" is a landing page built with **Svelte 5** (runes), **TypeScript** and **Tailwind CSS v4**. Its working part is the purple shorten box. It checks what you typed, asks the **is.gd** API for a short link, and lists the results with a one-click **Copy** button. The list is saved in `localStorage`, so it survives a reload. The challenge names the Clean URI API, but that API is dead (an endless redirect), so the app uses is.gd: it needs no key and allows calls from the browser. The main things to take away:

- **Pure core, thin shell.** URL validation, the API request and response mapping, and the list rules are plain TypeScript functions with no Svelte in them. Seven unit tests run them in Node.
- **Calling a third-party API from the browser:** CORS, a timeout with `AbortSignal.timeout`, a disabled button while waiting, and an API that reports errors **with HTTP 200**.
- **Errors as values.** `validateUrlInput()` and `shortenUrl()` never throw. They return `{ ok: true, … } | { ok: false, message }`, and the form shows the message.
- **Svelte 5 runes:** `$state` and `$props` in components, plus shared reactive state in a **`.svelte.ts` module** (a class with a `$state` field), and callback props instead of events.
- **Tailwind v4, configured from CSS:** design tokens in `@theme`, custom `@utility` rules, and the `md:`/`lg:`, `aria-*`, `data-*` and `before:` variants. There is no `tailwind.config.js`.

### Stack

- Svelte 5 (runes) + TypeScript, built with Vite
- Tailwind CSS v4, Poppins from Google Fonts
- **API:** is.gd (short links), with `localStorage` for the saved list
- **Tests:** Vitest (unit) and Playwright (browser, Chromium)
- **Linting:** Oxlint, with `svelte-check` for type checking

### Flow Diagram

```mermaid
flowchart TD
  ls[("localStorage: shortly:links")] -->|"parseStoredLinks() on load"| items["linkHistory.items ($state)"]
  form["ShortenForm: submit"] --> valid{"validateUrlInput()"}
  valid -->|"not a URL"| error["Error under the input"]
  valid -->|"ok: button disabled"| request["shortenUrl(url)"]
  request <-->|"fetch, with a timeout"| api(["is.gd API"])
  request --> parsed{"parseShortenResponse()"}
  parsed -->|"error, even with HTTP 200"| error
  error -->|"try again"| form
  parsed -->|"onshorten(link)"| add["linkHistory.add(): newest first, max 10"]
  add --> items
  add -->|"save"| ls
  items --> list["LinkList and LinkItem"]
  list -->|"Copy"| clip["Clipboard, Copied! for 2 s"]
```

## The Flow

```
index.html ─ <div id="app"> + main.ts ─ mount(App)
   │
   ├─ import links.svelte.ts ─► linkHistory = new LinkHistory(browserStorage())
   │                              └─ items = parseStoredLinks(localStorage["shortly:links"])   ($state)
   │
App.svelte
   ├─ <Header>        open ($state) ─ hamburger toggles the purple panel; Escape / outside click close it
   ├─ <Hero>
   ├─ <ShortenForm onshorten={(link) => linkHistory.add(link)}>
   │     submit ─► validateUrlInput(value)
   │                 ├─ ok: false ─► error + red border, no request
   │                 └─ ok: true  ─► shortenUrl(url) ─► fetch is.gd ─► parseShortenResponse(json)
   │                                    ├─ ok: false ─► error under the input
   │                                    └─ ok: true  ─► onshorten({ id, original, short, createdAt })
   │                                                       └─► linkHistory.add() ─► addLink() (pure)
   │                                                             ├─► items = new array  (UI updates)
   │                                                             └─► localStorage.setItem(...)
   ├─ <LinkList links={linkHistory.items}>  copiedId ($state)
   │     └─ <LinkItem> × n ─ Copy ─► navigator.clipboard.writeText(short) ─► "Copied!" for 2 s
   ├─ <Statistics> ─ 3 × <FeatureCard>
   ├─ <BoostCta>
   └─ <Footer>
```

1. **Boot:** [main.ts](docs/intermediate/url-shortening-api/src/main.ts) imports `app.css`, which is Tailwind plus the design tokens. It then calls Svelte 5's `mount(App, { target })`. This is plain Svelte with Vite, not SvelteKit, so there is no router and no server.
2. **State is created on import:** `App.svelte` imports `linkHistory`. The first import runs the module, which builds one `LinkHistory`. Its constructor reads `localStorage`, validates what it finds, and puts the result in a `$state` field.
3. **Render:** `App` passes `linkHistory.items` to `LinkList`. If the list is empty, nothing is rendered under the form.
4. **Submit:** `ShortenForm` validates the input. If the input is valid, it disables the button ("Shortening…") and waits for `shortenUrl()`. It then either shows a message or hands a new `ShortLink` to its parent through the `onshorten` callback prop.
5. **Store:** `App` calls `linkHistory.add(link)`. The pure `addLink()` returns a new array (newest first, no duplicate URL, at most 10). Assigning it to `items` updates `LinkList`, and the same array is written to `localStorage`.
6. **Copy:** `LinkList` writes the short URL to the clipboard and sets `copiedId`. Only the `LinkItem` with that id shows "Copied!", and a timer resets it after 2 seconds. A hidden live region tells screen readers about it.
7. **Stored data:** only `localStorage["shortly:links"]`, a JSON array of `{ id, original, short, createdAt }`.

## Files Changed

Source files only. `dist/` is generated by `npm run build`, `package-lock.json` by `npm install`. The 8 SVGs in `src/assets/images/` and `public/favicon-32x32.png` are starter assets copied as they are.

**Logic (`src/lib/`), with no Svelte and no browser globals except where noted**

**[src/lib/types.ts](docs/intermediate/url-shortening-api/src/lib/types.ts)** (new)
The shared types: `ShortLink`, and the two result unions `ValidationResult` and `ShortenResult`. They sit in their own file so the logic, the components and the tests import the same shapes.

**[src/lib/messages.ts](docs/intermediate/url-shortening-api/src/lib/messages.ts)** (new)
`ERROR_MESSAGES`, every user-facing error string. It is its own module so `shorten.ts` doesn't have to import from `validate-url.ts` just to reach a string, and so the tests compare against the same constants instead of copying the text.

**[src/lib/validate-url.ts](docs/intermediate/url-shortening-api/src/lib/validate-url.ts)** (new)
`validateUrlInput(raw)` turns what the user typed into a normalized `https://…` URL, or a message explaining why it can't.

**[src/lib/shorten.ts](docs/intermediate/url-shortening-api/src/lib/shorten.ts)** (new)
The is.gd **adapter**: it builds the request URL, maps is.gd's JSON to `ShortenResult`, and has the one function that really calls `fetch`. To switch APIs, you only change this file.

**[src/lib/links.ts](docs/intermediate/url-shortening-api/src/lib/links.ts)** (new)
The history rules as pure functions: `parseStoredLinks()` (reads saved data and never trusts it), `addLink()` (newest first, no duplicates, a cap of 10), `STORAGE_KEY` and `MAX_LINKS`.

**[src/lib/links.svelte.ts](docs/intermediate/url-shortening-api/src/lib/links.svelte.ts)** (new)
The only stateful piece. A `LinkHistory` class with a `$state` field, and one exported instance, `linkHistory`. The `.svelte.ts` extension is what allows runes outside a component.

**`src/lib/*.test.ts`** (new)
The 7 Vitest unit tests (3 + 2 + 2).

**Components (`src/components/`)**

| File | Responsibility |
| --- | --- |
| [App.svelte](docs/intermediate/url-shortening-api/src/App.svelte) | Page layout. The only component that touches `linkHistory`. |
| [Header.svelte](docs/intermediate/url-shortening-api/src/components/Header.svelte) | Logo, desktop nav, and the hamburger with the mobile menu panel (`open` state). |
| [Logo.svelte](docs/intermediate/url-shortening-api/src/components/Logo.svelte) | The "Shortly" wordmark as inline SVG with `fill="currentColor"`. |
| [Hero.svelte](docs/intermediate/url-shortening-api/src/components/Hero.svelte) | Headline, text, button and the illustration that runs off the right edge. |
| [ShortenForm.svelte](docs/intermediate/url-shortening-api/src/components/ShortenForm.svelte) | Input, validation, the API call, and the loading and error states. |
| [LinkList.svelte](docs/intermediate/url-shortening-api/src/components/LinkList.svelte) | The list of results, the copy logic (`copiedId`, timer) and the live region. |
| [LinkItem.svelte](docs/intermediate/url-shortening-api/src/components/LinkItem.svelte) | One result row. Presentational: it gets `link`, `copied` and `oncopy`. |
| [Statistics.svelte](docs/intermediate/url-shortening-api/src/components/Statistics.svelte) / [FeatureCard.svelte](docs/intermediate/url-shortening-api/src/components/FeatureCard.svelte) | "Advanced Statistics": three cards, the cyan connector line, and the desktop stagger. |
| [BoostCta.svelte](docs/intermediate/url-shortening-api/src/components/BoostCta.svelte) | The purple "Boost your links today" banner. |
| [Footer.svelte](docs/intermediate/url-shortening-api/src/components/Footer.svelte) + `icons/*.svelte` | Link groups (each a `<nav>` labelled by its heading), the social icons (inline SVG), and the attribution. |

**Config and styles**

| File | What it sets |
| --- | --- |
| [src/app.css](docs/intermediate/url-shortening-api/src/app.css) | `@import "tailwindcss"`, the `@theme` tokens, the base styles (body, focus ring), and the custom utilities `page`, `btn`, `focus-light`, `hero-bleed`, `bg-shorten`, `bg-boost`. |
| [vite.config.ts](docs/intermediate/url-shortening-api/vite.config.ts) | `base: './'`, the Tailwind and Svelte plugins, the preview port 4278, and the Vitest include. |
| [playwright.config.ts](docs/intermediate/url-shortening-api/playwright.config.ts) | Chromium, and a `webServer` that builds and previews before the tests. |
| [package.json](docs/intermediate/url-shortening-api/package.json), [.oxlintrc.json](docs/intermediate/url-shortening-api/.oxlintrc.json), `tsconfig*.json` | Scripts, lint rules, TypeScript settings (`strict` from `@tsconfig/svelte`). |
| [index.html](docs/intermediate/url-shortening-api/index.html) | `lang`, title, favicon, the Poppins `<link>`s and `<div id="app">`. |
| root `.gitignore`, [README.md](README.md), [rawProjectsData.json](docs/assets/rawProjectsData.json) | `!` rules for the JSON configs, the README row, and the showcase card (first in Intermediate). |

## Code Walkthrough

### 1. Validating the input: forgiving, then strict

- Where: [validate-url.ts:10-29](docs/intermediate/url-shortening-api/src/lib/validate-url.ts#L10-L29)
- It accepts what people actually type (`www.frontendmentor.io`) and rejects what is not a web link.

```ts
const candidate = HAS_SCHEME.test(value) ? value : `https://${value}`;
if (!URL.canParse(candidate)) return invalid;

const url = new URL(candidate);
const isWeb = url.protocol === 'http:' || url.protocol === 'https:';
const hasDomain = url.hostname.split('.').length > 1 && !url.hostname.split('.').includes('');
```

How it works:
1. Trim. An empty value gets "Please add a link" (the design's text).
2. Reject inner spaces right away (`"not a link"`).
3. With no scheme, add `https://`. Without this, `new URL('www.example.com')` would fail.
4. Use the platform's own parser, `URL.canParse()`, instead of a giant regex. It knows the real URL rules.
5. The parser accepts things that are valid URLs but not web links: `ftp://…`, `https://hello` (no dot), and `mailto:x@y.com`, which turns into "user:pass@host" once `https://` is added. Three explicit checks reject them.
6. Return `url.href`, the **normalized** form: lowercase host, and a trailing `/` on bare domains. That is why the list shows `https://www.frontendmentor.io/`.

Why: a regex for URLs is either too strict or too loose, and hard to read. Letting `URL` parse, then adding a few business rules on top, is shorter and more correct.

### 2. The is.gd adapter: build, call, translate

- Where: [shorten.ts](docs/intermediate/url-shortening-api/src/lib/shorten.ts)
- Three functions. Two are pure (easy to test), and the third has the side effect.

**Building the URL** ([shorten.ts:13-18](docs/intermediate/url-shortening-api/src/lib/shorten.ts#L13-L18)):

```ts
const request = new URL(IS_GD_ENDPOINT);
request.searchParams.set('format', 'json');
request.searchParams.set('url', url);
return request.href;
```

With string concatenation, `...&url=https://a.com/?b=1&c=2` would split the long URL at its own `&`, and is.gd would receive only `https://a.com/?b=1`. `searchParams.set()` percent-encodes the value (`%26`), so it stays one parameter. Unit test 4 checks exactly this.

**Translating the answer** ([shorten.ts:25-41](docs/intermediate/url-shortening-api/src/lib/shorten.ts#L25-L41)): is.gd answers **HTTP 200 even for errors**: `{ errorcode: 1, errormessage: "…" }`. So `response.ok` tells you nothing, and you have to read the body. The function takes `unknown` (never trust a network response's type), narrows it with `isRecord`, and maps each error code to the app's own wording. Code 1 or 2 means the link can't be shortened, 3 is the rate limit, and anything else means the service is unavailable. The API's `errormessage` is never shown raw: it is their wording, and it can change.

**The call** ([shorten.ts:47-63](docs/intermediate/url-shortening-api/src/lib/shorten.ts#L47-L63)):

```ts
const response = await fetchFn(buildShortenRequestUrl(url), {
  signal: AbortSignal.timeout(TIMEOUT_MS),
});
const body: unknown = await response.json().catch(() => null);
return parseShortenResponse(body);
```

- `AbortSignal.timeout(10_000)` cancels the request after 10 s. `fetch` then rejects with a `DOMException` named `TimeoutError`, which becomes "took too long".
- A rejected `fetch` (offline, DNS failure, a CORS block) is a `TypeError`, which becomes "couldn't reach the service".
- A body that isn't JSON (an HTML error page from a proxy) becomes `null`, which becomes "unavailable".
- The result: **the function never throws**. Every outcome is a value the form can show.
- `fetchFn` is a parameter with `fetch` as its default (**dependency injection**). Code can pass a fake `fetch` to test the timeout or network paths without a network.

**Why no proxy?** is.gd sends `Access-Control-Allow-Origin: *`, and the request is a plain GET with no custom headers. That makes it a CORS **simple request**: the browser sends no preflight and accepts the answer. Clean URI sent no CORS header, so it would have needed a server-side proxy (a Netlify function). Picking an API that allows browser calls removed a whole layer.

### 3. Reading storage you can't trust

- Where: [links.ts:21-33](docs/intermediate/url-shortening-api/src/lib/links.ts#L21-L33)
- `localStorage` is outside your control: an older version of the app, a user editing DevTools, another script. The parser never assumes anything:

```ts
if (raw === null) return [];
let data: unknown;
try { data = JSON.parse(raw); } catch { return []; }
if (!Array.isArray(data)) return [];
return data.filter(isShortLink).slice(0, MAX_LINKS);
```

`isShortLink` ([links.ts:6-15](docs/intermediate/url-shortening-api/src/lib/links.ts#L6-L15)) is a **type guard** (`value is ShortLink`). After `filter(isShortLink)`, TypeScript knows the array is `ShortLink[]`, and the runtime knows it too. Broken items are dropped one by one, without losing the whole list.

### 4. Adding a link: one pure line

- Where: [links.ts:39-41](docs/intermediate/url-shortening-api/src/lib/links.ts#L39-L41)

```ts
return [link, ...list.filter((item) => item.original !== link.original)].slice(0, max);
```

Newest first. An older entry for the same URL is removed (shortening it again moves it to the top), and the result is capped. It returns a **new array** and never mutates `list`, which is `readonly` in the signature. Unit test 7 checks the order, the duplicate, the cap, and that the input was left unchanged.

### 5. Shared reactive state: a class in a `.svelte.ts` file

- Where: [links.svelte.ts](docs/intermediate/url-shortening-api/src/lib/links.svelte.ts)

```ts
export class LinkHistory {
  items = $state<ShortLink[]>([]);
  #storage: Storage | null;
  ...
  add(link: ShortLink): void {
    this.items = addLink(this.items, link);
    try { this.#storage?.setItem(STORAGE_KEY, JSON.stringify(this.items)); } catch { /* full or blocked */ }
  }
}
export const linkHistory = new LinkHistory(browserStorage());
```

- Runes normally work only inside `.svelte` files. The **`.svelte.ts` extension** tells the Svelte compiler to process this module too, so `$state` works here.
- `$state` on a **class field** makes it reactive: any component that reads `linkHistory.items` re-renders when it changes. That is the whole "store". There is no library, no `writable()`, and no `$` subscription prefix as in Svelte 4.
- `add()` **reassigns** `items` with the pure result. Svelte 5 would also track `push()` (state is a deep proxy), but reassigning keeps `addLink` pure and testable and makes the update obvious.
- The storage write sits **inside `add()`, not in a `$effect`**. It happens exactly when the list changes, and the class doesn't need to live inside a component (effects need a component or an `$effect.root`).
- **Storage might not exist.** In Safari with cookies blocked, even *reading* `window.localStorage` throws a `SecurityError`. `browserStorage()` catches that and returns `null`, and the class uses `?.` with try/catch around `getItem`/`setItem`. The page then still works, but the list isn't kept after a reload (**graceful degradation**).
- The module exports **one instance**, so every importer shares it: a **singleton** through the ES module cache.

### 6. The form: local state, three outcomes

- Where: [ShortenForm.svelte:14-44](docs/intermediate/url-shortening-api/src/components/ShortenForm.svelte#L14-L44)

```ts
const check = validateUrlInput(value);
if (!check.ok) { error = check.message; invalid = true; return; }

pending = true;
const result = await shortenUrl(check.url);
pending = false;
if (!result.ok) { error = result.message; return; }

onshorten({ id: crypto.randomUUID(), original: check.url, short: result.shortUrl, createdAt: Date.now() });
value = '';
```

- `value`, `error`, `invalid` and `pending` are `$state` **local to this component**. Nothing else needs them.
- `invalid` is separate from `error` because they mean different things. A validation error means the *input* is wrong, so the red border appears (`aria-invalid="true"`). An API error means the *service* refused or failed, so the message shows but the input isn't marked as wrong.
- `if (pending) return` together with `disabled={pending}` stops double submits. That matters because is.gd rate-limits per IP.
- Because of the `Result` type, there is **no try/catch in the component**. The `if (!check.ok)` narrowing also gives TypeScript `check.url` as a `string` below it.
- On an API error the typed value is kept, so the user can fix it. `handleInput` clears any error as soon as the user types again, because the old message no longer describes what is in the box.
- **Callback prop instead of an event:** the form doesn't know about `linkHistory`. It calls `onshorten(link)`, and `App` decides what to do with it. This is how Svelte 5 replaces `createEventDispatcher`: a component's "events" are just function props.

The markup ([ShortenForm.svelte:48-83](docs/intermediate/url-shortening-api/src/components/ShortenForm.svelte#L48-L83)):
- `novalidate` turns off the browser's own popup for `type="url"`, so the design's message shows instead.
- A real `<label>` is visually hidden with `sr-only`.
- `aria-describedby="url-error"` ties the message to the input, and `role="alert"` makes screen readers announce it.
- Tailwind's `aria-invalid:border-red-400` styles the input **from its ARIA state**, so the accessibility attribute and the red border can't disagree.

### 7. Copy to clipboard: one id for the whole list

- Where: [LinkList.svelte:14-32](docs/intermediate/url-shortening-api/src/components/LinkList.svelte#L14-L32)

```ts
clearTimeout(timer);
try {
  await navigator.clipboard.writeText(link.short);
  copiedId = link.id;
  announcement = `Copied ${link.short} to the clipboard`;
} catch { copiedId = null; announcement = 'Could not copy the link'; }
timer = setTimeout(() => { copiedId = null; announcement = ''; }, COPIED_MS);
```

- "Copied!" on one button only is **derived** from a single `copiedId`: each row gets `copied={copiedId === link.id}`. You can't end up with two buttons saying "Copied!", because the state can't represent that.
- `navigator.clipboard` needs a **secure context**, which means https or localhost. It can also be refused, hence the catch.
- `timer` is a plain `let`, not `$state`: nothing renders it, so it doesn't need to be reactive. `$effect(() => () => clearTimeout(timer))` is the cleanup pattern. The function an effect returns runs when the component is destroyed.
- The **live region** `<p class="sr-only" aria-live="polite">` is always in the page. Screen readers only announce changes to a live region that already existed. Changing a focused button's text isn't reliably announced on its own.
- [LinkItem.svelte](docs/intermediate/url-shortening-api/src/components/LinkItem.svelte#L22-L29) is purely presentational. Its button's accessible name includes the URL (`Copy<span class="sr-only"> https://is.gd/…</span>`), so a screen-reader user hears which "Copy" this is. `data-copied` plus Tailwind's `data-copied:bg-purple-950` switches the color from a data attribute.

### 8. The mobile menu: a disclosure, not a modal

- Where: [Header.svelte](docs/intermediate/url-shortening-api/src/components/Header.svelte)
- The button has `aria-expanded={open}` and `aria-controls="mobile-menu"`. The panel uses the native `hidden={!open}` attribute.
- `<svelte:window onkeydown onclick>` listens on the window, and Svelte removes those listeners for you. Escape closes the menu and returns focus to the button. A click outside the `<header>` closes it (`header.contains(event.target)`, with `bind:this` giving the element).
- No focus trap and no scroll lock: this is a **disclosure** (show or hide some links), not a dialog.
- The panel also has `lg:hidden`. If the window is widened while the menu is open, CSS hides it, with no resize listener and no `$effect`.

### 9. Tailwind v4: tokens and custom utilities in CSS

- Where: [app.css](docs/intermediate/url-shortening-api/src/app.css)

```css
@theme {
  --color-*: initial;
  --color-blue-400: hsl(180 66% 49%);
  ...
  --font-sans: "Poppins", sans-serif;
}
```

- In v4 the config **is CSS**. Each `--color-x` in `@theme` creates the `bg-x`, `text-x` and `border-x` utilities, *and* a CSS custom property you can use anywhere (`var(--color-blue-400)`).
- `--color-*: initial` first removes Tailwind's whole default palette. Only the style guide's colors exist, and a stray `bg-red-500` generates nothing.
- `@utility` defines your own classes that behave like Tailwind's, so variants work on them too (`lg:hero-bleed`):
  - **`page`:** the container, max 1110px of content plus 24px gutters.
  - **`btn`:** the cyan button, with its hover and a transition limited by `prefers-reduced-motion`.
  - **`focus-light`:** sets `--focus-color: white` on dark areas. The global `:focus-visible` rule reads that variable, so one rule gives a dark ring on light backgrounds and a white ring on purple or black.
  - **`hero-bleed`:** a negative right margin computed from the viewport, so the desktop illustration reaches the screen edge.
  - **`bg-shorten` / `bg-boost`:** the decorative backgrounds, switching to the desktop SVG from 64rem.
- **Why the backgrounds live in CSS and not in a class like `bg-[url(...)]`:** Vite resolves and rewrites `url()` inside CSS files (here it even inlined the small SVGs as data URIs). It never rewrites paths written inside class names, which would break under the sub-path.

### 10. Layout tricks

- **Image first on mobile, text first in the DOM** ([Hero.svelte:23-29](docs/intermediate/url-shortening-api/src/components/Hero.svelte#L23-L29)): `order-first lg:order-none`. Screen readers and keyboard users meet the heading first, and the visual order follows the design.
- **The box that overlaps two sections** ([App.svelte:21-27](docs/intermediate/url-shortening-api/src/App.svelte#L21-L27)): the form has `-mt-20` to pull itself up into the white hero. The gray wrapper has `flow-root`, which creates a new block formatting context. Without it, the negative margin would **collapse** through the wrapper and drag the gray background up with it.
- **The connector line with no extra markup** ([Statistics.svelte:39-47](docs/intermediate/url-shortening-api/src/components/Statistics.svelte#L39-L47)): the `<ul>`'s `::before` (`before:` variant) is a vertical bar on mobile and a horizontal one at `lg`. `isolate` on the list creates a stacking context, so `before:-z-10` sits behind the cards but not behind the page. A `<ul>` may only contain `<li>`, so a pseudo-element keeps the HTML valid.
- **Stagger without telling the card:** `offsets = ['', 'lg:mt-11', 'lg:mt-22']` is applied to each `<li>` by its index. `FeatureCard` doesn't know where it sits.
- **`overflow-x-clip`** on the root wrapper hides the illustration's overflow. Unlike `overflow-x: hidden`, it doesn't create a scroll container, so it can't break `position: sticky` or the page scroll.

### 11. Recolorable SVGs

[Logo.svelte](docs/intermediate/url-shortening-api/src/components/Logo.svelte) and `icons/*.svelte` inline the starter paths with `fill="currentColor"`. The color comes from the parent's text color: `text-gray-950` on the header link, `text-white` in the footer, and `hover:text-blue-400` on the social links. With `<img src="logo.svg">` you couldn't change the fill from CSS. The SVGs are `aria-hidden`, and the link around each one carries the name (`aria-label="Facebook"`, "Shortly home").

## Tooling & Commands

### Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npm create vite@latest url-shortening-api -- --template svelte-ts --no-interactive --no-immediate` | `docs/intermediate/` | Scaffolds plain Svelte + TypeScript (not SvelteKit). `--` passes the flags through npm; `--no-interactive` skips the questions; `--no-immediate` stops it from installing and starting the dev server. |
| delete `.gitignore`, `README.md`, `.vscode/`, `src/lib/Counter.svelte`, the template images, `public/favicon.svg`, `public/icons.svg` | `docs/intermediate/url-shortening-api/` | The scaffolder's `.gitignore` ignores `dist/`, which must be committed here. The rest is demo content. |
| `npm install` | same | Template packages, all dev-only: `svelte` (the compiler; components compile to plain JS, so there is no runtime framework to ship separately), `vite`, `@sveltejs/vite-plugin-svelte` (compiles `.svelte` files), `typescript`, `svelte-check` (type-checks markup too), `@tsconfig/svelte` (strict base config). |
| `npm install -D tailwindcss @tailwindcss/vite` | same | Tailwind v4 and its Vite plugin, which scans the `.svelte` files and generates only the classes they use. |
| `npm install -D vitest @playwright/test oxlint` | same | `vitest`: unit test runner that reuses `vite.config.ts`. `@playwright/test`: browser tests. `oxlint`: the linter (never ESLint in this repo). |
| `npx oxlint --init` | same | Creates `.oxlintrc.json`. Then set the plugins (`typescript`, `import`, `unicorn`, `oxc`) and ignore `dist/` and the test reports. |
| `npx playwright install chromium` | same | Downloads the Chromium Playwright drives. Once per machine, stored outside the repo. |
| add 4 `!` rules to the root `.gitignore` | repo root | The repo ignores every `*.json`, so `package.json`, `package-lock.json`, `tsconfig*.json` and `.oxlintrc.json` must be un-ignored. |
| `git check-ignore -v --no-index docs/intermediate/url-shortening-api/package.json` | repo root | Prints the rule that decides a path: `!…` means committed. Also check `node_modules/x.js` (ignored) and `dist/index.html` (no output: committed). |

### Everyday commands

| Command | Run from | What it does |
| --- | --- | --- |
| `npm install` | `docs/intermediate/url-shortening-api/` | After every clone: recreates `node_modules/` from `package-lock.json`. |
| `npm run dev` | same | Vite dev server at `http://localhost:5173` with hot reload. It calls the **real** is.gd, so don't hammer the button (rate limit). |
| `npm run lint` | same | Oxlint on the `.ts` files and the `<script>` blocks of `.svelte` files: unused variables, likely bugs. |
| `npm run check` | same | `svelte-check` (types in `.ts` **and** `.svelte` markup, plus Svelte's a11y warnings) and `tsc -p tsconfig.node.json` (config and test files). |
| `npm run build` | same | `npm run check && vite build`: type-check first, then minified, hashed files in `dist/`. This is what is committed and deployed. |
| `npm run preview` | same | Serves `dist/` at `http://localhost:4278`. |
| `npx serve docs` | repo root | Serves the whole showcase like Netlify. Open `http://localhost:3000/intermediate/url-shortening-api/dist/`, or the Intermediate tab → the card. |

### Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | `docs/intermediate/url-shortening-api/` | Vitest in watch mode: re-runs on every save. |
| `npm run test:run` | same | One run of the 7 unit tests in `src/lib/*.test.ts`, in Node (no browser, no jsdom). |
| `npx vitest run src/lib/shorten.test.ts` | same | One test file. Add `-t "addLink"` to run tests by name. |
| `npm run test:e2e` | same | Playwright: builds, starts `vite preview` on 4278, and runs the 3 tests in `tests/e2e/shortly.spec.ts` in Chromium, with is.gd mocked. |
| `npx playwright test -g "copy"` | same | Only the tests whose name matches. `--headed` shows the browser; `--ui` opens the step-by-step runner. |

**What each tool does here:**
- **Vite:** in dev, it serves source files as native ES modules and compiles `.svelte` and Tailwind on request, so the page updates instantly. For the build, it bundles, minifies, and adds a content hash to every file name, so browsers can cache them forever.
- **`base: './'`** in [vite.config.ts](docs/intermediate/url-shortening-api/vite.config.ts) makes every URL in the build relative. The page lives at `/intermediate/url-shortening-api/dist/`. With the default `/`, it would request `/assets/index-….js` from the domain root and get a 404.
- **The Svelte compiler** turns each component into plain JavaScript that updates exactly the DOM nodes that depend on a changed `$state`. There is no virtual DOM. That is why the whole app is about 30 kB gzipped.
- **Tailwind's Vite plugin** reads your markup, finds the class names, and writes only that CSS (21 kB here, before gzip).
- **Why `dist/` is committed:** Netlify serves `docs/` as it is, with no build step. After any source change, run `npm run build` and commit `dist/` again.
- **Playwright's `webServer`** runs `npm run build && npm run preview` and waits for port 4278, so the tests check the real production build. `page.route('https://is.gd/create.php**', …)` intercepts the API call and answers with fixed JSON plus the CORS header. The tests never hit the network or the rate limit, and they always get the same short link.
- **`svelte-check` vs `tsc`:** plain `tsc` can't read `.svelte` files, which is why there are two checkers.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| Svelte 5 `$state` / `$props` | components | Reactive variables and typed props. Assigning to them updates the DOM. |
| Runes in a `.svelte.ts` module | `links.svelte.ts` | Reactive state outside components, shared by importing it. |
| `$effect` with cleanup | `LinkList.svelte` | The function it returns runs on destroy and clears the timer. |
| Callback props | `ShortenForm`, `LinkItem` | Svelte 5's way for a child to report events (`onshorten`, `oncopy`). |
| `<svelte:window>` | `Header.svelte` | Window listeners that Svelte adds and removes for you. |
| `bind:value`, `bind:this` | `ShortenForm`, `Header` | Two-way input binding, and a reference to a DOM element. |
| Keyed `{#each … (id)}` | `LinkList`, `Footer` | Svelte keeps the right DOM row for each item when the list reorders. |
| `fetch` + `AbortSignal.timeout()` | `shorten.ts` | The HTTP call with a built-in timeout, and no library. |
| CORS simple request | is.gd call | A GET with no custom headers and `ACAO: *`: no preflight, no proxy. |
| `URL`, `URL.canParse`, `searchParams` | `validate-url.ts`, `shorten.ts` | The platform's URL parser and query-string encoder. |
| `localStorage` + JSON | `links.svelte.ts` | Persistence with no backend, read defensively. |
| `navigator.clipboard.writeText` | `LinkList.svelte` | Async clipboard API; needs https or localhost. |
| `crypto.randomUUID()` | `ShortenForm.svelte` | A stable, unique key for each row. |
| Type guards, `unknown`, discriminated unions | `src/lib/` | Safe handling of untrusted data, and `{ ok }` results that TypeScript narrows. |
| Tailwind v4 `@theme`, `@utility` | `app.css` | Tokens and custom classes defined in CSS. |
| Variants `md:`, `lg:`, `aria-invalid:`, `data-copied:`, `before:`, `empty:`, `disabled:`, `motion-safe:` | components | Responsive, state-driven and pseudo-element styles, without writing selectors. |
| `flow-root`, `isolate`, `order-first`, `overflow-x-clip` | layout | Stop margin collapse, create a stacking context, reorder visually, clip without a scroll container. |
| `aria-expanded`, `aria-controls`, `aria-live`, `role="alert"`, `sr-only` | Header, form, list | A disclosure menu, announced errors and copy feedback, and hidden labels. |
| `:focus-visible` + a custom property | `app.css` | One focus rule whose color each dark area can change. |
| Vitest, Playwright `page.route` | tests | Unit tests in Node, and browser tests with a mocked network. |

## Patterns & Principles

### Functional core, imperative shell

- **What it is:** keep decisions in pure functions (same input, same output, no side effects), and push effects (network, storage, DOM) to a thin outer layer.
- **Where it shows up here:** `validateUrlInput`, `buildShortenRequestUrl`, `parseShortenResponse`, `parseStoredLinks` and `addLink` are pure. `shortenUrl`, `LinkHistory` and the components are the shell.
- **Why it helps:** all the tricky rules are tested in milliseconds without a browser. The components stay short because they only wire things together.
- **Trade-off:** more small functions and files. For a one-off script it would be overkill.

### Adapter (anti-corruption layer)

- **What it is:** one module translates an external system's format into your own types.
- **Where:** `shorten.ts` turns is.gd's `{ shorturl } | { errorcode }` into `ShortenResult`.
- **Why it helps:** nothing else knows about is.gd. Clean URI died, which proves this is a real risk: swapping APIs touches one file.
- **Trade-off:** a small mapping layer to maintain, even when the API's shape is already close to yours.

### Errors as values (Result type)

- **What it is:** return `{ ok: true, value } | { ok: false, message }` instead of throwing.
- **Where:** `ValidationResult`, `ShortenResult`.
- **Why it helps:** TypeScript makes the caller handle both branches, the form has no try/catch, and every failure has a message the user can read.
- **Trade-off:** exceptions are still right for real bugs (programmer errors). Results are for *expected* failures, like a bad URL or a service that is down.

### Dependency injection

- **What it is:** pass a function its dependencies instead of letting it reach for globals.
- **Where:** `shortenUrl(url, fetchFn = fetch)`, and `new LinkHistory(storage)`.
- **Why it helps:** tests can pass a fake `fetch` or a fake `Storage`. The `null` storage case also became just another input.
- **Trade-off:** one more parameter. The defaults keep normal calls short.

### Single source of truth and derived state

- **What it is:** store each fact once, and compute everything else from it.
- **Where:** `linkHistory.items` is the one list (the UI and storage both follow it). "Copied!" is derived from one `copiedId` and is not stored per row. The red border comes from the `aria-invalid` attribute.
- **Why it helps:** impossible states (two "Copied!" buttons, a red border with no ARIA state) can't happen.
- **Trade-off:** a little indirection: you read a comparison instead of a flag.

### Shared state module (a singleton store)

- **What it is:** one instance exported from a module. ES modules run once, so every importer gets the same object.
- **Where:** `export const linkHistory`.
- **Why it helps:** no store library, no context, no prop drilling for global data.
- **Trade-off:** a module-level singleton is shared by every test in the same process, and it runs on import (it touches `window`). That is why it isn't unit-tested directly: its logic lives in the pure functions it calls. In a server-rendered app (SvelteKit) a module singleton would leak between users, and you would use context instead.

### Presentational vs container components, and one-way data flow

- **What it is:** some components own state and behaviour, others only display props. Data flows down as props, and events flow up as callbacks.
- **Where:** `App` (owns the store), `LinkList` (owns the copy behaviour), `LinkItem`, `FeatureCard` (pure display).
- **Why it helps:** `LinkItem` is trivial to read, and `App` is the only place that knows where links are stored.
- **Trade-off:** for a page this size, passing callbacks is easy. Deep trees would make it tedious.

### Defensive boundaries / graceful degradation

- **What it is:** treat everything from outside (storage, network, user input) as untrusted, and keep working when it fails.
- **Where:** `parseStoredLinks` (bad JSON), `browserStorage()` (blocked storage), `.catch(() => null)` on the body, the clipboard catch, the timeout.
- **Why it helps:** no input or outage can give a white screen. At worst, one feature is missing.

### Accessibility first, mobile first, design tokens

- Native elements first (`<form>`, `<button>`, `<a>`, `<nav>`, a real `<label>`), with ARIA added only where HTML has no equivalent (`aria-expanded`, live regions).
- Classes without a prefix are the mobile layout, and `md:`/`lg:` add the larger layouts.
- Colors and the font are defined once in `@theme`, so a token change updates every utility and every `var()` together.
- **Known deviation:** white on the design's cyan (about 2.2:1) and gray-500 on white (about 2.6:1) fail WCAG AA. The design colors were kept on purpose. The focus ring is *not* cyan for the same reason.

## Possible Improvements

Optional learning exercises:

- **Unit-test the effectful paths with injected fakes.** `shortenUrl` already takes `fetchFn`: a fake that throws a `TimeoutError`, or returns HTML, would test the error mapping without the network. (The project kept to the 7-test limit.) *Principle: dependency injection pays off in tests.*
- **Let the error live region exist before it is needed.** The error `<p role="alert">` is `display:none` while empty (`empty:hidden`). Some screen readers announce live regions more reliably when they are already in the accessibility tree. The same error twice in a row is also not re-announced, because the text doesn't change. *Principle: robust ARIA live regions.*
- **Limit the custom `.btn:hover` to devices that can hover** with `@media (hover: hover)`, like Tailwind's own `hover:` variants. On phones the button keeps its pale hover color after a tap. *Principle: progressive enhancement for input types.*
- **Add a "delete" or "clear history" action.** `addLink` has a natural sibling `removeLink(list, id)`: another pure, testable function, plus one method on `LinkHistory`. *Principle: open/closed. The pure core grows without touching the shell's design.*
- **Sync between tabs.** Listen to the `storage` event on `window` and re-run `parseStoredLinks` so two open tabs stay in step. *Principle: a single source of truth across contexts.*
