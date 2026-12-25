# intermediate_url_shortening_api

> Frontend Mentor challenge · Level: **Intermediate** · Tech: **Svelte 5 (TypeScript) + Tailwind CSS v4** · Category: **Build step** · Backend: **Go + SQLite (REST, local)**

## 1. Overview
"Shortly" is a landing page for a link-shortening service. Its working part is the purple **shorten box**: the user pastes a long URL, clicks "Shorten It!", and the page calls a URL-shortening API. The result appears as a row under the box: the original URL, the short URL (in cyan) and a "Copy" button. One click copies the short link to the clipboard, and the button turns dark purple and reads "Copied!". Every shortened link is saved in `localStorage`, so the list is still there after a reload. Submitting an empty box gives the input a red border and shows "Please add a link" under it. Around the box is the static marketing page: a header with a hamburger menu on mobile, a hero ("More than just shorter links") with an illustration, an "Advanced Statistics" section with three feature cards joined by a cyan line, a "Boost your links today" call to action, and a dark footer with three link columns and social icons.

The brief names the **Clean URI API**, but it is dead: on 2026-12-14 `POST https://cleanuri.com/api/v1/shorten` answered with a 308 redirect to itself (an endless loop), and `https://cleanuri.com/` returned 404. This spec uses **is.gd** instead: it needs no key and allows browser calls (`Access-Control-Allow-Origin: *`), so no proxy is needed (section 9).

The project also has **its own backend**, a link shortener in Go with a SQLite database, which adds custom names and click counts (section 17). It only runs locally: the live site keeps using is.gd.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-8): scaffold the Svelte + TS app with Vite, install Tailwind, the test tools and Oxlint, download Chromium, write the config, copy the assets and add the `.gitignore` rules. You do this once, and after that every command runs on a known setup.
2. **Develop** (row 9): `npm run dev` with hot reload. Write the pure URL, API and storage functions first (they have no Svelte in them), then the page from the header down. Style for mobile first with plain utility classes, then add the `md:` / `lg:` variants.
3. **Test** (rows 10-12): lint and type-check (`svelte-check` also checks the markup), unit-test the pure functions while you write them, then run Playwright against the production build with the API mocked.
4. **Build** (row 13): `npm run build` type-checks and writes the deployable files to `dist/`. That folder is committed, because Netlify runs no build.
5. **Verify** (rows 14-16): preview the build, then serve the whole `docs/` folder and open the project from its showcase sub-path, the way Netlify serves it.

### Data flow
`localStorage["shortly:links"] → parseStoredLinks() → linkHistory.items ($state) → LinkList → LinkItem × n`

`user submits → validateUrlInput(value) → (invalid) error shown under the input, nothing sent`
`→ (valid) shortenUrl(url, fetch) → is.gd → parseShortenResponse() → Result → (ok) onshorten(link) → App calls linkHistory.add(link) → items updated + saved to localStorage → new row on top`
`→ (error) the message shows under the input, the list is unchanged`

`click Copy → navigator.clipboard.writeText(short) → copiedId = link.id → that button shows "Copied!" for 2 s`

### Patterns used
- **Pure core, thin shell:** URL validation, the is.gd request/response mapping and the history list rules live in `src/lib/*.ts` with no Svelte and no browser globals, so Vitest runs them in Node.
- **Adapter:** `parseShortenResponse()` turns is.gd's JSON into the app's own `ShortenResult`. Swapping the API (back to Clean URI, or to another one) only changes `src/lib/shorten.ts`.
- **Result type instead of throwing:** `validateUrlInput()` and `shortenUrl()` return `{ ok: true, … } | { ok: false, message }`, so the form shows errors as data, with no try/catch in components.
- **Dependency injection:** `shortenUrl(url, fetchFn)` and `new LinkHistory(storage)` receive `fetch` and `Storage` as arguments, so tests can pass fakes.
- **Shared reactive state in a `.svelte.ts` module:** `src/lib/links.svelte.ts` exports one `LinkHistory` instance whose `items` field is `$state`. Every component that imports it sees the same list.
- **Callback props:** child components report events through function props (`oncopy`, `onsubmit`), the Svelte 5 replacement for `createEventDispatcher`.
- **Design tokens:** the palette and the font are defined once in Tailwind's `@theme`, which creates both the utility classes and the CSS custom properties.

### Backend
`page → fetch /api/url-shortening-api/links → Vite proxy → handler (HTTP) → service (rules) → repository (SQL) → SQLite file → JSON → list`

`click a short link → GET /{code} → clicks + 1 in the database → 302 redirect → original page`

- **Three layers:** handlers know HTTP, services know the rules, repositories know SQL. Each can be tested or replaced alone.
- **Interface with two versions (strategy):** the page talks to one `LinkSource`; is.gd and the Go server are two versions of it.
- **Repository interface owned by the service:** the rules say what storage they need, so unit tests pass a fake one with no database.
- **Let the database enforce uniqueness:** try to insert and handle the conflict, instead of checking first and inserting later.
- **To practise:** a first Go program, REST status codes, SQL migrations, redirects, and repeating validation on the server.

### Things to practise
- Svelte 5 runes: `$state`, `$derived`, `$effect`, `$props`, and runes in a `.svelte.ts` module.
- Calling a third-party API from the browser: CORS, loading and error states, timeouts (`AbortSignal.timeout`), and APIs that report errors with HTTP 200.
- Tailwind v4: CSS-first config with `@theme`, custom `@utility`, responsive variants, `aria-*` / `data-*` variants.

## 3. User stories
- [ ] Users should be able to view the optimal layout for the site depending on their device's screen size
- [ ] Users should be able to shorten any valid URL
- [ ] Users should be able to see a list of their shortened links, even after refreshing the browser
- [ ] Users should be able to copy the shortened link to their clipboard in a single click
- [ ] Users should receive an error message when the `form` is submitted if:
  - [ ] The `input` field is empty
- [ ] Users should get an error message when the text isn't a valid URL, or when the API fails or refuses the URL (implied)
- [ ] Users should see "Copied!" on the button they clicked, and only on that one (implied)
- [ ] Users should be able to open and close the navigation menu on mobile (implied, `mobile-navigation.jpg`)
- [ ] Users should see hover and focus states for all interactive elements on the page (implied)

## 4. Tech stack & project setup
- **Tech:** Svelte **5.61+** (Vite `svelte-ts` template, plain Svelte with `mount()`, **not SvelteKit**), TypeScript (template version, `strict` via `@tsconfig/svelte`), Vite 8, `svelte-check` 4. Tailwind CSS **v4** through `@tailwindcss/vite`. No router, no state library, no UI or icon library, no HTTP library (`fetch` is enough).
- **Decisions:**
  - **Framework variant:** plain Svelte + Vite, not SvelteKit. It is one page with no routing, and its optional server is a separate Go program (section 17), so SvelteKit would only add an adapter and a router to configure.
  - **Language:** TypeScript (`svelte-ts` template).
  - **API: is.gd instead of Clean URI.** Clean URI is down (section 1). is.gd: `GET https://is.gd/create.php?format=json&url=<encoded>`, no key, CORS `*`. Because the browser can call it directly, there is **no proxy, no Netlify function and no `_redirects` file**. The same code works in `npm run dev:demo`, `npm run preview` and on Netlify. (From T3, `npm run dev` uses the Go server instead, through Vite's proxy: section 17.)
  - **Styling: Tailwind CSS v4 only.** Utility classes in the `.svelte` markup handle layout, spacing, type and colors. `src/app.css` holds `@import "tailwindcss";`, the `@theme` tokens (section 6), a few `@utility` rules (page container, the two SVG backgrounds) and a short `@layer base` (body font and color). Svelte `<style>` blocks are not used: everything is a class, and media queries are the `md:` / `lg:` variants.
  - **State:** one `LinkHistory` instance in `src/lib/links.svelte.ts` (shared, persisted). Form state (`value`, `error`, `pending`) is local to `ShortenForm.svelte`, and the "copied" state (`copiedId`) is local to `LinkList.svelte`. The mobile menu's `open` flag is local to `Header.svelte`.
  - **Fonts:** Poppins 500/700 from Google Fonts (`<link>` in `index.html`, with `preconnect`). The starter ships no font files.
- **Source location:** `docs/intermediate/url-shortening-api/`
- **Deploy location:** `docs/intermediate/url-shortening-api/dist/` (committed), live at `/intermediate/url-shortening-api/dist/`. Opening `/intermediate/url-shortening-api/` itself shows the dev `index.html` (a blank page). That is expected.
- **File structure:**
  ```
  docs/intermediate/url-shortening-api/
  ├── index.html                  # <html lang="en">, <title>, favicon, Poppins <link>, <div id="app">
  ├── package.json                # scripts: dev, build, preview, check, test, test:run, test:e2e, lint
  ├── package-lock.json
  ├── svelte.config.js            # from the template (empty config)
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json   # from the template
  ├── vite.config.ts              # base './', svelte() + tailwindcss(), Vitest include, preview port
  ├── .oxlintrc.json              # Oxlint config
  ├── playwright.config.ts        # testDir tests/e2e, chromium, webServer on 4278
  ├── public/
  │   └── favicon-32x32.png
  ├── src/
  │   ├── main.ts                 # mount(App, { target }); imports app.css
  │   ├── app.css                 # @import "tailwindcss"; @theme; @utility page / bg-shorten / bg-boost; @layer base
  │   ├── App.svelte              # Header, <main> (Hero, shorten section, Statistics, BoostCta), Footer, attribution
  │   ├── lib/
  │   │   ├── types.ts            # ShortLink, ShortenResult, ValidationResult
  │   │   ├── messages.ts         # ERROR_MESSAGES: every user-facing error string (shared by validation, API and tests)
│   │   ├── validate-url.ts     # PURE: validateUrlInput()
  │   │   ├── validate-url.test.ts  # unit tests 1-3
  │   │   ├── shorten.ts          # PURE: buildShortenRequestUrl(), parseShortenResponse(); shortenUrl(url, fetchFn)
  │   │   ├── shorten.test.ts     # unit tests 4-5
  │   │   ├── links.ts            # PURE: parseStoredLinks(), addLink(), MAX_LINKS, STORAGE_KEY
  │   │   ├── links.test.ts       # unit tests 6-7
  │   │   └── links.svelte.ts     # class LinkHistory { items = $state(); add() } + export const linkHistory
  │   ├── components/
  │   │   ├── Header.svelte       # logo, desktop nav, hamburger + mobile menu panel; state: open
  │   │   ├── Logo.svelte         # inline "Shortly" SVG, fill="currentColor"; no props (color from the parent link)
  │   │   ├── Hero.svelte         # illustration + h1 + text + Get Started
  │   │   ├── ShortenForm.svelte  # <form> input + button + error; state: value, error, invalid, pending; prop: onshorten
  │   │   ├── LinkList.svelte     # <ul> of LinkItem; prop: links (App passes linkHistory.items); state: copiedId
  │   │   ├── LinkItem.svelte     # one result row; props: link, copied, oncopy
  │   │   ├── Statistics.svelte   # h2 + intro + 3 FeatureCard; connector = the <ul>'s ::before; stagger on the <li>
  │   │   ├── FeatureCard.svelte  # props: icon, title, text
  │   │   ├── BoostCta.svelte     # "Boost your links today" + Get Started
  │   │   ├── Footer.svelte       # logo, 3 link groups, social icons
  │   │   └── icons/
  │   │       ├── IconFacebook.svelte   # starter SVG paths with fill="currentColor", aria-hidden
  │   │       ├── IconTwitter.svelte
  │   │       ├── IconPinterest.svelte
  │   │       └── IconInstagram.svelte
  │   └── assets/
  │       └── images/             # illustration-working.svg, icon-brand-recognition.svg, icon-detailed-records.svg,
  │                               # icon-fully-customizable.svg, bg-shorten-mobile/desktop.svg, bg-boost-mobile/desktop.svg
  ├── tests/
  │   └── e2e/
  │       └── shortly.spec.ts
  └── dist/                       # build output (committed)
  ```
- **Config:**
  - `vite.config.ts`:
    ```ts
    /// <reference types="vitest/config" />
    import { defineConfig } from 'vite';
    import { svelte } from '@sveltejs/vite-plugin-svelte';
    import tailwindcss from '@tailwindcss/vite';

    export default defineConfig({
      base: './',                          // relative URLs, works under /intermediate/url-shortening-api/dist/
      plugins: [tailwindcss(), svelte()],
      preview: { port: 4278, strictPort: true },
      test: { include: ['src/**/*.test.ts'], environment: 'node' },
    });
    ```
    Keep the default `build.outDir: 'dist'`. The unit tests only cover pure `.ts` files, so `environment: 'node'` is enough (no jsdom, no `@testing-library/svelte`). `LinkHistory` (`links.svelte.ts`) is not unit-tested: its logic is `parseStoredLinks()` + `addLink()`, which are.
  - `tsconfig.app.json`: keep the template's settings (they extend `@tsconfig/svelte`, which turns on `strict`). `tsconfig.node.json`: add `playwright.config.ts` and `tests/**/*.ts` to `include`, so they are type-checked too, and `"lib": ["ES2023", "DOM"]` (the functions passed to `page.evaluate()` run in the browser and use `navigator`).
  - `package.json` scripts: `"dev": "vite"`, `"check": "svelte-check --tsconfig ./tsconfig.app.json && tsc -p tsconfig.node.json"` (template), `"build": "npm run check && vite build"` (the template's `build` skips the type check, so add it), `"preview": "vite preview"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`, `"lint": "oxlint"`.
  - `.oxlintrc.json`: `"plugins": ["typescript", "import", "unicorn", "oxc"]`, `"categories": { "correctness": "error" }`, `"env": { "browser": true, "builtin": true }`, `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`. Oxlint lints the `<script>` blocks of `.svelte` files. Markup and type errors are `svelte-check`'s job.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4278'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4278', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. Port 4278, so it never reuses a server another project left running (4274-4277 are taken).
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`). All rules live in the root `.gitignore`.
  - Delete the template `README.md`, `.vscode/` (it only recommends the Svelte extension), `src/lib/Counter.svelte`, `src/assets/hero.png`, `src/assets/svelte.svg`, `src/assets/vite.svg`, `public/favicon.svg` and `public/icons.svg`. Replace the demo `App.svelte` and empty `src/app.css` (the Tailwind file replaces its content).
  - In `index.html`: `<html lang="en">`, `<title>Shortly URL shortening | Frontend Mentor</title>`, `<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">` (relative), and the Poppins links:
    ```html
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;700&display=swap" rel="stylesheet">
    ```
- **Assets:**
  - `public/` is copied as-is to the root of `dist/`. Only the favicon goes there.
  - Images live in `src/assets/images/` and are **imported**, so Vite fingerprints them and rewrites their URLs for the relative base:
    - `<img>` images (illustration, feature icons): `import illustration from '../assets/images/illustration-working.svg'`, then `<img src={illustration} alt="" …>`.
    - Decorative backgrounds (shorten box, boost banner): `url('./assets/images/bg-shorten-mobile.svg')` inside the `@utility bg-shorten` rule in `src/app.css`. Vite resolves `url()` in CSS relative to that file. Don't put background URLs in arbitrary classes (`bg-[url(...)]`): Vite does not rewrite paths inside class strings.
    - The logo and the 4 social icons are **inlined** as Svelte components with `fill="currentColor"`. The starter SVGs have fixed fills (`#34313D`, `#FFF`), but the logo is dark in the header and white in the footer, and the social icons turn cyan on hover. Copy the `<path d="…">` from each starter file. The starter `logo.svg` and `icon-*.svg` social files are not shipped.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright report folders are already covered at any depth):
  ```gitignore
  # url-shortening-api (Svelte + TS + Tailwind): keep config, build output in dist/ is committed
  !docs/intermediate/url-shortening-api/package.json
  !docs/intermediate/url-shortening-api/package-lock.json
  !docs/intermediate/url-shortening-api/tsconfig*.json
  !docs/intermediate/url-shortening-api/.oxlintrc.json
  ```
  Verify from the repo root. Read the printed rule (`!` means the file is committed), not the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/intermediate/url-shortening-api/package.json` → prints the `!…/package.json` rule.
  - `git check-ignore -v --no-index docs/intermediate/url-shortening-api/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/intermediate/url-shortening-api/dist/index.html` → prints nothing (not ignored, so it is committed).

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest url-shortening-api -- --template svelte-ts --no-interactive --no-immediate` | `docs/intermediate/` | Scaffolds the Svelte + TypeScript project. `--` passes the flags through npm to the scaffolder; `--no-interactive` stops it asking questions; `--no-immediate` stops it installing and starting the dev server on its own. Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/intermediate/url-shortening-api/` | Installs the template's dependencies (`svelte`, `vite`, `@sveltejs/vite-plugin-svelte`, `typescript`, `svelte-check`, `@tsconfig/svelte`) into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install -D tailwindcss @tailwindcss/vite` | `docs/intermediate/url-shortening-api/` | Tailwind v4 and its Vite plugin, which scans the `.svelte` files and generates only the utility classes they use. |
| 4 | `npm install -D vitest @playwright/test oxlint` | `docs/intermediate/url-shortening-api/` | Vitest (unit tests, reads `vite.config.ts`), Playwright (browser tests) and Oxlint (the linter). |
| 5 | `npx oxlint --init` | `docs/intermediate/url-shortening-api/` | Creates `.oxlintrc.json`. Then set the plugins and `ignorePatterns` from section 4 and add the scripts. |
| 6 | `npx playwright install chromium` | `docs/intermediate/url-shortening-api/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 7 | Edit `vite.config.ts`, `tsconfig.node.json`, `package.json`, `index.html`, write `playwright.config.ts` | `docs/intermediate/url-shortening-api/` | Applies the config from section 4 (relative base, Tailwind plugin, test include, preview port, scripts, fonts). Not a command, but it must happen before the first build. Also add the root `.gitignore` rules. |
| 8 | Copy the starter assets | `docs/intermediate/url-shortening-api/` | Copies the favicon to `public/` and the 8 image SVGs to `src/assets/images/` (section 10). `/feature load` asks for the starter path. |
| 9 | `npm run dev` | `docs/intermediate/url-shortening-api/` | Vite dev server with hot reload at `http://localhost:5173`. Svelte components and Tailwind classes update on save. Calls the real is.gd API; from T3 it calls the local Go server, and `npm run dev:demo` keeps is.gd (section 17). |
| 10 | `npm run lint` / `npm run check` | `docs/intermediate/url-shortening-api/` | Oxlint reports likely bugs (unused variables, unreachable code) / `svelte-check` checks the types of `.ts` files **and** `.svelte` markup, and `tsc` checks the config and test files, without emitting files. |
| 11 | `npm test` / `npm run test:run` | `docs/intermediate/url-shortening-api/` | Vitest runs the unit tests in `src/**/*.test.ts`: watch mode while coding / a single run. |
| 12 | `npm run test:e2e` | `docs/intermediate/url-shortening-api/` | Playwright builds, starts `vite preview` on port 4278 and runs `tests/e2e/` in Chromium against the production build, with is.gd mocked. |
| 13 | `npm run build` | `docs/intermediate/url-shortening-api/` | `npm run check && vite build`: type check, then the production build into `dist/` (minified, hashed file names, Tailwind trimmed to the used classes). This is what gets deployed and committed. |
| 14 | `npm run preview` | `docs/intermediate/url-shortening-api/` | Serves `dist/` at `http://localhost:4278` to check the build before committing. |
| 15 | `npx serve docs` | repo root | Serves the whole showcase. Open `/intermediate/url-shortening-api/dist/` (and the card on the Intermediate tab) to check that the page, images and the API call work from the sub-path, as on Netlify. |
| 16 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path. Run it for the three paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Defined once in `src/app.css`. Start the block with `--color-*: initial;` so Tailwind's default palette is removed and only these exist (Tailwind's own `gray-*`/`red-*` would otherwise mix with the design's):

```css
@theme {
  --color-*: initial;
  --color-white: hsl(0 0% 100%);
  --color-blue-400: hsl(180 66% 49%);
  --color-blue-200: hsl(180 56% 75%);
  --color-purple-950: hsl(257 27% 26%);
  --color-red-400: hsl(0 87% 67%);
  --color-gray-50: hsl(230 25% 95%);
  --color-gray-400: hsl(0 0% 75%);
  --color-gray-500: hsl(257 7% 63%);
  --color-gray-900: hsl(255 11% 22%);
  --color-gray-950: hsl(260 8% 14%);
  --font-sans: 'Poppins', sans-serif;
}
```

| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-blue-400` | hsl(180, 66%, 49%) | primary buttons (Sign Up, Get Started, Shorten It!, Copy), short links, feature icons, connector line, footer link and social icon hover |
| `--color-blue-200` | hsl(180, 56%, 75%) | **hover** of the cyan buttons (the pale cyan in the active-states designs). Not in the style guide, estimated from the image |
| `--color-purple-950` | hsl(257, 27%, 26%) | shorten box, feature icon circles, boost banner, mobile menu panel, "Copied!" button |
| `--color-red-400` | hsl(0, 87%, 67%) | error border, error placeholder and error message |
| `--color-gray-50` | hsl(230, 25%, 95%) | background of the results / statistics area and of the hero blob behind the illustration (the blob is in the SVG). Not in the style guide, estimated |
| `--color-gray-400` | hsl(0, 0%, 75%) | footer links, divider in the mobile menu (at low opacity) |
| `--color-gray-500` | hsl(257, 7%, 63%) | nav links, Login, hero and section paragraphs, card text, input placeholder, hamburger bars |
| `--color-gray-900` | hsl(255, 11%, 22%) | nav link hover, original URL text in result rows, input text |
| `--color-gray-950` | hsl(260, 8%, 14%) | headings, logo (header), footer background |
| `--color-white` | hsl(0, 0%, 100%) | page background, cards, result rows, input, button text, footer logo and headings |

### Typography
| Token | Value |
| --- | --- |
| Font family | **Poppins**, Google Fonts (`<link>` in `index.html`). `--font-sans: 'Poppins', sans-serif` in `@theme`, so the body and every utility use it. |
| Weights | 500 (`font-medium`: body, paragraphs, inputs, footer links), 700 (`font-bold`: headings, nav, buttons, footer headings) |
| Base size | **18px** (`1.125rem`) for body copy. Keep the root at 16px so `rem` stays predictable, and set `body { font-size: 1.125rem }` in `@layer base`. |

Type scale (estimated from the designs; mobile → desktop `lg:`):

| Element | Mobile | Desktop | Notes |
| --- | --- | --- | --- |
| Hero `h1` | 2.625rem (42px), line-height 1.15 | 5rem (80px), line-height 1.15 | bold, `tracking-tight` (≈ -0.02em), gray-950 |
| Hero paragraph | 1.125rem, line-height 1.7 | 1.375rem (22px) | medium, gray-500 |
| Section `h2` (Advanced Statistics, Boost) | 1.75rem (28px) | 2.5rem (40px) | bold; Boost is white |
| Section intro | 1rem, line-height 1.75 | 1.125rem | gray-500 |
| Card `h3` | 1.375rem (22px) | 1.375rem | bold, gray-950 |
| Card text | 0.9375rem (15px), line-height 1.75 | 0.9375rem | gray-500 |
| Nav / Login | n/a (menu: 1.125rem) | 0.9375rem (15px) | bold, gray-500 |
| Input / result URLs | 1rem | 1.25rem (20px) | medium |
| Buttons | 1.125rem (hero/boost/shorten), 1rem (Copy) | 1.25rem (hero/boost/shorten), 0.9375rem (Sign Up, Copy) | bold, white |
| Error message | 0.75rem (12px), italic | 1rem, italic | red-400 |
| Footer heading / link | 1rem / 0.9375rem | same | bold white / medium gray-400 |

### Spacing & radius
- Page container: `@utility page { width: 100%; max-width: 69.375rem; margin-inline: auto; padding-inline: 1.5rem; }` (1110px content width from the 1440px design; 24px side padding on mobile).
- Spacing scale (Tailwind's 0.25rem step): 0.5rem, 1rem, 1.5rem, 2rem, 2.5rem, 4rem, 5.5rem, 7.5rem between sections.
- Radii: **pill** (`rounded-full`) for Sign Up / Get Started; **10px** (`rounded-[0.625rem]`) for the desktop shorten box, input and "Shorten It!"; **5px** (`rounded-[0.3125rem]`) for result rows, feature cards, Copy button, and the shorten box/input on mobile; **10px** for the mobile menu panel; feature icon circles `rounded-full`.
- Shadows: none visible in the designs.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries live in **the markup, as Tailwind's responsive variants** (Tailwind's default `rem` breakpoints, all `min-width`): `md:` = `@media (width >= 48rem)`, `lg:` = `@media (width >= 64rem)`. The two background utilities in `app.css` switch images with `@media (width >= 64rem)` inside the `@utility` block. The root wrapper has `overflow-x-clip` so the hero illustration that bleeds off the right edge never causes horizontal scroll.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Header: logo + hamburger; nav hidden in a dropdown panel. Hero: illustration on top, bleeding off the right edge, then centered text and button. Shorten box: input and button stacked, overlapping the white hero and the gray-50 section below. Result rows: stacked (original / divider / short link / full-width Copy). Feature cards: one column, centered text, vertical cyan connector. Footer: everything centered in one column. |
| Tablet | `@media (width >= 48rem)` (`md:`) | Shorten box: input and button in one row (button fixed width). Result rows: one line (original on the left, short link + Copy on the right, with no divider). Rest as mobile, with more horizontal room. |
| Desktop | `@media (width >= 64rem)` (`lg:`), checked against the `1440px` design | Header: logo, nav links, then Login + Sign Up pushed right; hamburger hidden. Hero: two columns, text left-aligned, illustration on the right reaching the viewport edge. Feature cards: three columns, left-aligned text, staggered down (0, 2.75rem, 5.5rem), horizontal connector behind them. Footer: logo left, three link columns, social icons right, all top-aligned. Larger type (section 6). |

Details:
- **Container:** every section uses the `page` utility (max-width 69.375rem). Above 1440px the content stays centered; full-width backgrounds (gray-50 area, boost banner, footer) stretch.
- **Header:** `py-10` mobile / `pt-12` desktop. Desktop nav: `gap-8` between links, `ml-11` after the logo. Login and Sign Up sit in a second flex group with `ml-auto`, `gap-9`. Sign Up: `px-6 py-2.5 rounded-full`.
- **Hero:**
  - Mobile: illustration `w-[33.6rem] max-w-none` (about 150% of the 375 viewport), starting at the left padding and cropped on the right. Text centered below, `mt-9`.
  - Desktop: `lg:grid lg:grid-cols-[1fr_auto] lg:items-center`, text `max-w-[35rem]` first, the image second with `lg:w-[45.8rem] lg:-mr-[calc((100vw-69.375rem)/2)]` (approximately, so it reaches the right edge; check it at 1024 and 1440px and settle on what looks right). In the DOM the image comes **after** the text for reading order; on mobile `order-first` puts it on top. Hero bottom padding `pb-40` mobile / `lg:pb-[9.5rem]` so the shorten box can overlap.
- **Shorten area:** the section after the hero has `bg-gray-50`. The shorten box is the first child of that section and is pulled up with `-mt-20` (mobile) / `lg:-mt-21` so half of it sits on the white hero. Box padding `p-6` mobile / `md:px-16 md:py-13`. Input `h-12` mobile / `md:h-16 md:flex-1`. Button full width mobile / `md:w-[11.75rem]`, `gap-4` mobile / `md:gap-6`.
- **Result list:** `mt-6`, `gap-4` between rows (mobile) / `md:gap-4`. Row padding mobile: `px-4 py-2.5` per line with a `border-t border-gray-400/40` between the original and the short link. Desktop row: `md:flex md:items-center md:px-6 md:py-4 md:gap-6`, original `md:flex-1` truncated with ellipsis, Copy `md:w-[6.5rem]`.
- **Statistics:** section padding `pt-20 pb-20` (after the results) / `lg:pt-30 lg:pb-30`. Intro `max-w-[33.75rem] mx-auto text-center`. Card list `mt-23` (room for the circles) / `lg:mt-25`, `gap-23` mobile (the connector shows in the gap) / `lg:gap-7.5 lg:grid-cols-3 lg:items-start`. Desktop stagger: card 2 `lg:mt-11`, card 3 `lg:mt-22`.
  - **Connector:** the list's `::before` (Tailwind `before:` variant, no extra markup: a `<ul>` may only hold `<li>`), painted behind the cards with `isolate` on the `<ul>` and `before:-z-10`: mobile `before:w-2 before:inset-y-0 before:left-1/2 before:-translate-x-1/2`; desktop `lg:before:h-2 lg:before:inset-x-0 lg:before:top-[45%]` (hidden by the cards except in the gaps).
  - **Card:** `px-8 pb-10 pt-[4.75rem] lg:pt-[4.75rem]`, the icon circle `size-22` (88px) absolutely placed at `-top-11` (half above the card), centered on mobile (`left-1/2 -translate-x-1/2`) and at `lg:left-8 lg:translate-x-0` on desktop.
- **Boost:** `bg-purple-950 bg-boost`, `py-22` mobile / `lg:py-14`, centered h2 and button, `gap-4` / `lg:gap-8`.
- **Footer:** `bg-gray-950 py-14 lg:py-18`. Mobile: `flex flex-col items-center text-center gap-12`, each group `gap-5`. Desktop: `lg:grid lg:grid-cols-[1fr_auto_auto_auto_auto] lg:items-start lg:text-left lg:gap-x-20`, social icons `gap-6`.

## 8. Components
### App (`App.svelte`)
- **Purpose:** page layout.
- **Structure:** `<div class="overflow-x-clip">` → `<Header />`, `<main>` (`<Hero />`, a `<div class="flow-root bg-gray-50">` wrapping `<section aria-label="Shorten a link">` (`<ShortenForm onshorten={(link) => linkHistory.add(link)} />`, `<LinkList links={linkHistory.items} />`) and `<Statistics />`, `<BoostCta />`), `<Footer />`. App is the only component that touches `linkHistory`. `flow-root` stops the form's negative top margin from collapsing through the wrapper (which would move the gray background up).
- **Content:** attribution, worded as in `intermediate/to-do-app` ("Challenge by Frontend Mentor. Coded by joseriosdev | Thank you Jesus my LORD!"), `text-xs` centered at the bottom of the dark footer, rendered by `Footer.svelte`.

### Header (`Header.svelte`)
- **Purpose:** brand and navigation.
- **Structure:** `<header class="page relative flex items-center">` → `<a href="./" aria-label="Shortly home" class="text-gray-950"><Logo /></a>`, `<nav aria-label="Main">`.
  - **Desktop** (`hidden lg:flex`): `<ul>` Features, Pricing, Resources, and a second `<div class="ml-auto">` with Login (link) and Sign Up (link styled as a pill button).
  - **Mobile:** `<button class="lg:hidden ml-auto" aria-expanded={open} aria-controls="mobile-menu" aria-label="Menu">` with a 24×18 hamburger (three 3px gray-500 bars, inline `<svg aria-hidden>`; the starter has no hamburger icon). The panel `<div id="mobile-menu" hidden={!open}>` is absolutely positioned under the header (`absolute inset-x-6 top-full z-20 rounded-[0.625rem] bg-purple-950 px-6 py-10 text-center`): the three links, a `<hr class="border-gray-500/25">`, Login, and a full-width Sign Up pill.
- **Local state:** `let open = $state(false)`.
- **Behavior:** the button toggles `open`. Escape closes it and returns focus to the button. A click on a link or outside the panel closes it (`<svelte:window onkeydown onclick>`, checking `event.target` against the header). The panel also has `lg:hidden`, so if the window is resized to desktop width while it is open, it disappears and the desktop nav shows; no `$effect` is needed for that.
- **Content:** "Features", "Pricing", "Resources", "Login", "Sign Up". All `href="#top"` (there are no pages behind them; Svelte's a11y check rejects `href="#"`, and `#top` is the page wrapper's id).
- **States:** nav links / Login: gray-500 → hover/focus gray-900 (`desktop-active-states.jpg` shows "Pricing" darker). Mobile menu links are white with an underline on hover. Sign Up: blue-400 → hover blue-200. Focus-visible: `outline-2 outline-offset-4 outline-blue-400` on every link and button (one `@layer base` rule for `:focus-visible`).

### Logo (`Logo.svelte`)
- **Purpose:** the "Shortly" wordmark, recolorable.
- **Structure:** `<svg width="121" height="33" viewBox="0 0 121 33" aria-hidden="true"><path fill="currentColor" d="…from logo.svg…" /></svg>`. No props: the color comes from the wrapping link's text color (`currentColor`). The accessible name comes from the wrapping link (header) or a `<span class="sr-only">Shortly</span>` (footer).

### Hero (`Hero.svelte`)
- **Purpose:** headline and first call to action.
- **Structure:** `<section aria-labelledby="hero-title" class="page …">` → text block (`<h1 id="hero-title">`, `<p>`, `<a href="#top" class="btn">Get Started</a>`) and `<img src={illustration} alt="" width="733" height="482" class="order-first lg:order-none …">` (decorative, so empty `alt`).
- **Content:** h1 "More than just shorter links"; p "Build your brand’s recognition and get detailed insights on how your links are performing."; button "Get Started".
- **States:** Get Started: blue-400 → hover blue-200, `px-10 py-3.5 rounded-full`.
- **Responsive:** centered text on mobile, left-aligned on desktop (section 7).

### ShortenForm (`ShortenForm.svelte`)
- **Purpose:** take a URL, validate it, call the API, add the result to the history.
- **Structure:**
  ```html
  <form novalidate onsubmit={handleSubmit} class="bg-purple-950 bg-shorten rounded-… p-6 md:flex …">
    <div class="md:flex-1">
      <label for="url" class="sr-only">URL to shorten</label>
      <input id="url" type="url" inputmode="url" autocomplete="url" placeholder="Shorten a link here..."
             bind:value aria-invalid={error ? 'true' : undefined} aria-describedby="url-error" />
      <p id="url-error" role="alert" class="…italic text-red-400">{error ?? ''}</p>
    </div>
    <button type="submit" disabled={pending} aria-busy={pending}>{pending ? 'Shortening…' : 'Shorten It!'}</button>
  </form>
  ```
  `novalidate` turns off the browser's own popup so the design's error text shows instead.
- **Local state:** `let value = $state('')`, `let error = $state<string | null>(null)`, `let pending = $state(false)`.
- **Behavior** (`handleSubmit`): `preventDefault()`; ignore if `pending`; `const v = validateUrlInput(value)`; if `!v.ok`, set `error = v.message` and stop (no request). Otherwise `pending = true`, `const r = await shortenUrl(v.url, fetch)`, `pending = false`. If `r.ok`: `onshorten({ id: crypto.randomUUID(), original: v.url, short: r.shortUrl, createdAt: Date.now() })` (the parent stores it), clear `value` and `error`. If not: `error = r.message` (keep the typed value so the user can fix it). Typing in the input clears any error, from validation or the API (`oninput` resets `error` and `invalid`), because the message no longer describes what is typed.
- **Content:** placeholder "Shorten a link here..."; button "Shorten It!"; errors from section 9.
- **States:**
  - Input default: white bg, no border (`border-[3px] border-transparent`, so the error border doesn't shift the layout), gray-500 placeholder.
  - Input error: `aria-invalid:border-red-400 aria-invalid:placeholder:text-red-400/50` (the error placeholder is pale red in the design).
  - Focus-visible: white outline (the form has the `focus-light` utility, see section 12).
  - Button: blue-400 → hover blue-200; `disabled:opacity-70 disabled:cursor-wait` while pending.
- **Responsive:** error text sits under the input. On desktop it hangs below the input inside the box's bottom padding (`md:absolute md:mt-2`) so the box height doesn't change.

### LinkList (`LinkList.svelte`)
- **Purpose:** show the saved links and handle copying.
- **Structure:** `{#if linkHistory.items.length}<ul class="page mt-6 grid gap-4" aria-label="Your shortened links">{#each linkHistory.items as link (link.id)}<LinkItem {link} copied={copiedId === link.id} oncopy={() => copy(link)} />{/each}</ul>{/if}` plus one visually hidden live region `<p class="sr-only" aria-live="polite">{announcement}</p>`.
- **Local state:** `let copiedId = $state<string | null>(null)`, `let announcement = $state('')`, a plain `let timer: ReturnType<typeof setTimeout> | undefined`.
- **Behavior** (`copy(link)`): `try { await navigator.clipboard.writeText(link.short); copiedId = link.id; announcement = 'Copied ' + link.short + ' to the clipboard'; } catch { announcement = 'Could not copy the link'; }`. `clearTimeout(timer); timer = setTimeout(() => (copiedId = null), 2000)`. Only one button shows "Copied!" at a time, because there is one `copiedId`. Clear the timer on destroy (`$effect(() => () => clearTimeout(timer))`).

### LinkItem (`LinkItem.svelte`)
- **Purpose:** one shortened link row.
- **Props:** `link: ShortLink`, `copied: boolean`, `oncopy: () => void`.
- **Structure:** `<li class="rounded-[0.3125rem] bg-white md:flex md:items-center">` → `<p class="truncate text-gray-900" title={link.original}>{link.original}</p>`, `<a href={link.short} target="_blank" rel="noopener noreferrer" class="text-blue-400">{link.short}</a>`, `<button type="button" onclick={oncopy} data-copied={copied || undefined}>{copied ? 'Copied!' : 'Copy'}</button>`.
- **Content:** e.g. "https://www.frontendmentor.io" / "https://is.gd/Ul4foH" / "Copy" / "Copied!".
- **States:** Copy: blue-400 → hover blue-200; copied: `data-copied:bg-purple-950`. Short link: hover underline.
- **Responsive:** mobile stacked with a divider between the original and the short link, full-width button; `md:` one line (section 7). The original URL is truncated with an ellipsis in both layouts (the mobile design shows "https://www.linkedin.com/compan…").

### Statistics (`Statistics.svelte`)
- **Purpose:** feature marketing.
- **Structure:** `<section aria-labelledby="stats-title" class="page">` → `<h2 id="stats-title">`, `<p>`, `<ul class="relative isolate grid … before:…">` (connector as `::before`) and three `<li class={offsets[i]}><FeatureCard …/></li>`; `offsets = ['', 'lg:mt-11', 'lg:mt-22']` is the desktop stagger, so the card doesn't need to know its position.
- **Content:** h2 "Advanced Statistics"; p "Track how your links are performing across the web with our advanced statistics dashboard."
- **Data:** a local `const features = [{ icon, title, text }, …]` array in the component's script (the icons are imported URLs, so it stays out of `src/lib/`).

### FeatureCard (`FeatureCard.svelte`)
- **Props:** `icon: string` (URL), `title: string`, `text: string`. The stagger is set on the parent `<li>`.
- **Structure:** `<article class="relative rounded-[0.3125rem] bg-white text-center lg:text-left">` → `<div class="absolute -top-11 … size-22 rounded-full bg-purple-950 grid place-items-center"><img src={icon} alt="" /></div>`, `<h3>`, `<p>`.
- **Content:**
  1. "Brand Recognition": "Boost your brand recognition with each click. Generic links don’t mean a thing. Branded links help instil confidence in your content."
  2. "Detailed Records": "Gain insights into who is clicking your links. Knowing when and where people engage with your content helps inform better decisions."
  3. "Fully Customizable": "Improve brand awareness and content discoverability through customizable links, supercharging audience engagement."
- **States:** none (not interactive).

### BoostCta (`BoostCta.svelte`)
- **Structure:** `<section aria-labelledby="boost-title" class="bg-purple-950 bg-boost text-center">` → `<h2 id="boost-title" class="text-white">Boost your links today</h2>`, `<a href="#top" class="btn">Get Started</a>`.
- **States:** Get Started as in the hero.

### Footer (`Footer.svelte`)
- **Structure:** `<footer class="bg-gray-950">` → `<div class="page …">`: `<a href="#top" class="text-white"><Logo /><span class="sr-only">Shortly home</span></a>`; three `<nav aria-labelledby="footer-features">` groups, each `<h2 id="…" class="text-base text-white">` + `<ul>` of links; `<ul aria-label="Social media">` with four `<a href="#top" aria-label="Facebook">` (Twitter, Pinterest, Instagram) wrapping the icon components.
- **Content:** Features: Link Shortening, Branded Links, Analytics. Resources: Blog, Developers, Support. Company: About, Our Team, Careers, Contact.
- **States:** links gray-400 → hover blue-400 ("Developers" in the active-states design); social icons white → hover blue-400 (Pinterest in the design); focus-visible outline.
- **Note:** footer group headings are `h2` (they head the footer's own sections, and the outline stays `h1 → h2`). They are styled small, which is fine: the level is about structure, not size.

## 9. Behavior & logic
### Types (`src/lib/types.ts`)
```ts
export type ShortLink = { id: string; original: string; short: string; createdAt: number };
export type ValidationResult = { ok: true; url: string } | { ok: false; message: string };
export type ShortenResult = { ok: true; shortUrl: string } | { ok: false; message: string };
```

### Validation (`src/lib/validate-url.ts`)
- `validateUrlInput(raw: string): ValidationResult`:
  1. `const value = raw.trim()`; empty → `{ ok: false, message: 'Please add a link' }` (the design's text).
  2. No scheme (`!/^[a-z][a-z\d+.-]*:\/\//i.test(value)`) → prefix `https://`, so "www.frontendmentor.io" works.
  3. `URL.canParse(candidate)` false, protocol not `http:`/`https:`, or a hostname with no dot (e.g. `https://hello`) → `{ ok: false, message: 'Please enter a valid link' }`. Spaces inside the value also fail.
  4. Otherwise `{ ok: true, url: new URL(candidate).href }` (normalized: lowercase host, a trailing `/` on bare domains, e.g. `https://www.frontendmentor.io/`).
- `ERROR_MESSAGES` (in `src/lib/messages.ts`) holds every user-facing string (validation and API), so the logic, the components and the tests share them. It lives in its own module so `shorten.ts` doesn't import from `validate-url.ts`.

### API (`src/lib/shorten.ts`): is.gd
Used by the live site and `npm run dev:demo`. The Go server's API is in section 17.

- **Endpoint:** `GET https://is.gd/create.php?format=json&url=<encodeURIComponent(url)>`. No key, no body, no custom headers (a "simple" request, so the browser sends no CORS preflight). Response header `Access-Control-Allow-Origin: *`.
- **Response (checked 2026-12-14):**
  - Success: `{ "shorturl": "https://is.gd/Ul4foH" }`
  - Error: `{ "errorcode": 1, "errormessage": "Please enter a valid URL to shorten" }`, **with HTTP 200**. So the code must read the body, not only `response.ok`.
  - Error codes: `1` = problem with the long URL (invalid, or on is.gd's blacklist, which includes other shorteners such as is.gd links themselves); `2` = problem with a custom short URL (not used here); `3` = rate limit exceeded; `4` = any other error (service down).
- **Rate limit:** is.gd limits requests per IP (about one per second sustained). The submit button is disabled while a request is pending, and the e2e tests mock the API, so neither a double click nor the test suite spends it.
- **Pure functions:**
  - `buildShortenRequestUrl(url: string): string`: builds it with `new URL('https://is.gd/create.php')` and `searchParams.set('format', 'json')` / `set('url', url)`, never by string concatenation (that would break on `&` in the long URL).
  - `parseShortenResponse(json: unknown): ShortenResult`: `shorturl` string → ok; `errorcode` 1 or 2 → "This link can't be shortened. Check it and try again." (`errormessage` is not shown raw, because it is the API's wording and can change); 3 → "Too many links at once. Wait a moment and try again."; 4 or any other shape → "The shortening service isn't available right now. Try again later."
- **Effectful wrapper:** `shortenUrl(url, fetchFn = fetch): Promise<ShortenResult>`: `fetchFn(buildShortenRequestUrl(url), { signal: AbortSignal.timeout(10_000) })`; a non-2xx status → the "service isn't available" message; `TimeoutError` → "The service took too long to answer. Try again."; a network/CORS `TypeError` → "Couldn't reach the shortening service. Check your connection."; otherwise `parseShortenResponse(await res.json())`. It never throws.
- **If is.gd ever goes away:** only this file changes. Clean URI would need a proxy (it sends no CORS header), which is why it was not chosen.

### History (`src/lib/links.ts` + `src/lib/links.svelte.ts`)
- `STORAGE_KEY = 'shortly:links'`, `MAX_LINKS = 10`.
- `parseStoredLinks(raw: string | null): ShortLink[]`: `null` → `[]`; `JSON.parse` in try/catch (bad JSON → `[]`); not an array → `[]`; keep only items with string `id`, `original`, `short` and numeric `createdAt` (a type guard, `isShortLink`); cap at `MAX_LINKS`. Reading storage must never crash the page.
- `addLink(list: ShortLink[], link: ShortLink, max = MAX_LINKS): ShortLink[]`: returns a **new** array: the new link first, any older entry with the same `original` removed (shortening the same URL twice moves it to the top instead of duplicating it), trimmed to `max`.
- `LinkHistory` (in `links.svelte.ts`, the only stateful piece):
  ```ts
  export class LinkHistory {
    items = $state<ShortLink[]>([]);
    #storage: Storage | null;
    constructor(storage: Storage | null) {
      this.#storage = storage;
      try { this.items = parseStoredLinks(storage?.getItem(STORAGE_KEY) ?? null); } catch { /* blocked: start empty */ }
    }
    add(link: ShortLink) {
      this.items = addLink(this.items, link);
      try { this.#storage?.setItem(STORAGE_KEY, JSON.stringify(this.items)); } catch { /* storage full or blocked: keep the in-memory list */ }
    }
  }
  export const linkHistory = new LinkHistory(browserStorage()); // window.localStorage, or null if reading it throws
  ```
  Reassigning `items` (instead of mutating) keeps `addLink` pure and the update explicit. Writing to storage inside `add()` (instead of a `$effect`) means the write happens exactly when the list changes, and the class works outside a component.

### Copy to clipboard
`navigator.clipboard.writeText()` needs a secure context: `https` (Netlify) or `localhost` (dev, preview, `npx serve`). It works on both. A failure (permission denied, insecure origin) is caught and announced; the button doesn't change.

### Mobile menu
Described in the Header component (section 8): `open` state, `aria-expanded`, Escape, outside click.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `favicon-32x32.png` | `public/` | `index.html` | linked with a relative `./` path |
| `illustration-working.svg` | `src/assets/images/` | `Hero.svelte` | decorative `<img alt="">`, 733×482 |
| `icon-brand-recognition.svg` | `src/assets/images/` | `Statistics.svelte` → `FeatureCard` | decorative, 40×40 |
| `icon-detailed-records.svg` | `src/assets/images/` | `Statistics.svelte` → `FeatureCard` | decorative, 40×40 |
| `icon-fully-customizable.svg` | `src/assets/images/` | `Statistics.svelte` → `FeatureCard` | decorative, 48×48 |
| `bg-shorten-mobile.svg` / `bg-shorten-desktop.svg` | `src/assets/images/` | `@utility bg-shorten` in `app.css` | `background-size: cover` (or `auto` top-right on mobile), desktop file from `lg` |
| `bg-boost-mobile.svg` / `bg-boost-desktop.svg` | `src/assets/images/` | `@utility bg-boost` in `app.css` | `background-size: cover`, desktop file from `lg` |
| `logo.svg` | not copied; path inlined | `Logo.svelte` | `fill="currentColor"` |
| `icon-facebook/twitter/pinterest/instagram.svg` | not copied; paths inlined | `icons/Icon*.svelte` | `fill="currentColor"`, `aria-hidden="true"`; Twitter is 24×20 |
| Poppins 500/700 | Google Fonts CDN | `index.html` | not self-hosted |
| `design/*.jpg`, `preview.jpg`, `style-guide.md`, starter `index.html`, `AGENTS.md`, `CLAUDE.md` | not copied | n/a | reference only |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Files: `src/lib/*.test.ts`, `tests/e2e/shortly.spec.ts`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `validateUrlInput` | `''` and `'   '` | `{ ok: false, message: 'Please add a link' }` |
| 2 | `validateUrlInput` | `'www.frontendmentor.io'` (no scheme) | `{ ok: true, url: 'https://www.frontendmentor.io/' }` |
| 3 | `validateUrlInput` | `'not a link'`, `'ftp://files.example.com'`, `'https://hello'` | each `{ ok: false, message: 'Please enter a valid link' }` |
| 4 | `buildShortenRequestUrl` | `'https://example.com/a?b=1&c=2'` | `https://is.gd/create.php?format=json&url=https%3A%2F%2Fexample.com%2Fa%3Fb%3D1%26c%3D2` (the `&` is encoded, so it stays part of the long URL) |
| 5 | `parseShortenResponse` | `{ shorturl: 'https://is.gd/abc' }`; `{ errorcode: 3, errormessage: '…' }`; `{}` | ok with `shortUrl: 'https://is.gd/abc'`; the rate-limit message; the "service isn't available" message |
| 6 | `parseStoredLinks` | `null`; `'{not json'`; `'{"a":1}'`; an array with one valid and one broken item | `[]`, `[]`, `[]`, and only the valid item |
| 7 | `addLink` | add to a list of 10 where one item has the same `original` | new link first, the old duplicate gone, length 10 (cap holds), input array not mutated |

### Browser tests (1-3)
All tests mock is.gd with `page.route('https://is.gd/create.php**', …)` so they never hit the real API (rate limit, network). Clear `localStorage` before each test with `page.addInitScript` only on the first load (or a fresh context per test, Playwright's default).

| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Error when the input is empty | Count requests to `is.gd` (route handler increments a counter); click "Shorten It!" with the input empty | "Please add a link" is visible; the input has `aria-invalid="true"`; no request was sent; no result row |
| 2 | Shorten a URL and keep it after a refresh | Mock returns `{ "shorturl": "https://is.gd/abc123" }`; type `www.frontendmentor.io`; press Enter; then `page.reload()` | A row shows `https://www.frontendmentor.io/` and `https://is.gd/abc123`; the input is empty; after the reload the same row is still there |
| 3 | Copy with one click | `context.grantPermissions(['clipboard-read', 'clipboard-write'])`; shorten a URL (mocked); click its "Copy" | The button reads "Copied!"; `await page.evaluate(() => navigator.clipboard.readText())` equals `https://is.gd/abc123`; after ~2 s (`expect(...).toHaveText('Copy', { timeout: 4000 })`) it reads "Copy" again |

## 12. Accessibility
- **Landmarks:** `<header>`, `<nav aria-label="Main">`, `<main>`, footer `<nav>`s labelled by their headings, `<footer>`.
- **Headings:** one `<h1>` (hero) → `<h2>` Advanced Statistics, Boost your links today, and the three footer group headings → `<h3>` feature card titles.
- **Images:** the illustration, feature icons, backgrounds, logo SVG and social SVGs are decorative (`alt=""` / `aria-hidden`). Links that contain only an icon get `aria-label` ("Facebook", …); logo links get "Shortly home".
- **Form:** a real `<label>` (visually hidden) for the input; `aria-invalid` and `aria-describedby="url-error"` link the error to the input; the error `<p role="alert">` is announced when it appears. The submit button reads "Shortening…" and has `aria-busy` while waiting.
- **Copy feedback:** the visible button text changes and a polite live region announces "Copied … to the clipboard", because a text change on the focused button is not reliably announced.
- **Keyboard:** everything is a native link or button. Enter submits the form. The mobile menu button has `aria-expanded` / `aria-controls`; Escape closes the menu and returns focus to the button; the menu links come right after the button in tab order (the panel follows it in the DOM).
- **Focus:** visible `:focus-visible` outline, 2px, offset 4px, color `var(--focus-color, gray-950)`. Dark areas (shorten form, mobile menu, boost banner, footer) carry the `focus-light` utility, which sets `--focus-color` to white. Not the design's cyan: it is only ~2.2:1 on white, below the 3:1 a focus indicator needs.
- **Contrast (deviation, as in `advanced/multi-step-form`):** white text on blue-400 (about 2.2:1) and gray-500 text on white (about 2.6:1) are below WCAG AA for normal text. The design colors are kept, and this is noted in the README row / explanation as a known deviation. Buttons are bold and 15-20px, which helps but doesn't reach 3:1 for large text either.
- **Motion:** only hover color transitions (`transition-colors`); wrap them in `motion-safe:`.
- **Zoom / reflow:** works at 320px wide and at 200% zoom without horizontal scroll (`overflow-x-clip` on the wrapper only hides the decorative illustration overflow).

## 13. Showcase entry
The card exists since T1; T3 updates it to this entry (Go, SQLite, goose and `Fullstack` are new). Entry to insert at the **start** of the `projects` array for level `intermediate` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab:
```json
{
  "url": "./intermediate/url-shortening-api/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/erg4fyzl3bu0r4kwcvvq.jpg",
  "name": "URL Shortening API",
  "explanation": "./explanations/IN_url-shortening-api.md",
  "title": "Svelte - TS - Tailwind - Go - API",
  "tools": ["npm", "Vite", "Vitest", "Playwright", "Oxlint", "SQLite", "goose"],
  "subtitle": "Fullstack"
}
```
And a matching row in the root `README.md` project table:
```markdown
| URL Shortening API | Svelte · TypeScript · Tailwind · Go · SQLite | [Code](docs/intermediate/url-shortening-api/) · [Backend](backend/url-shortening-api/) · [Live](https://josechallenges.netlify.app/intermediate/url-shortening-api/dist/) |
```

T3 also adds these descriptions to `docs/assets/techInfo.json`:
- `Go`: "A programming language made at Google for servers and tools. It is small, fast, and compiles a whole program into one file that is easy to run anywhere."
- `SQLite`: "A database kept in a single file, with no server to install. Apps use it to store and query data with SQL in a simple, reliable way."
- `goose`: "A tool that applies database changes in order, from numbered files. It keeps every copy of a database with the same structure."

As a fullstack project, its explanation needs a Flow Diagram: run `/feature explain` after T3.

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented (hover, focus-visible, error, pending, Copied!, mobile menu open)
- [ ] All user stories in section 3 work, against the real is.gd API in the browser
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML, errors announced
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (`npm run check` has no errors or warnings; the build has no errors)
- [ ] Works when served with `npx serve docs` from its sub-path `/intermediate/url-shortening-api/dist/`, no broken asset paths, the API call and the copy button work
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); the JSON config files are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in the Intermediate tab) and README updated

## 15. Assumptions
1. **API:** is.gd replaces the dead Clean URI API (decision in section 4). Its short links look like `https://is.gd/xxxxxx` instead of the design's `https://rel.ink/…`. With the local backend they look like `http://localhost:8101/xxxxxx` (section 17).
2. **Invalid (non-empty) input:** the brief only asks for the empty-field error. A non-URL also shows an error ("Please enter a valid link"), in the same place and style. Input without a scheme gets `https://` added.
3. **Stored URL format:** the original URL is stored and shown normalized by `URL` (e.g. a trailing `/` on bare domains: `https://www.frontendmentor.io/`).
4. **History order and size:** newest first, at most 10 links, and a repeated URL moves to the top instead of duplicating. There is no "clear" or "delete" button (none in the design).
5. **"Copied!" duration:** 2 seconds, one button at a time.
6. **Colors not in the style guide:** the gray-50 section background (`hsl(230 25% 95%)`) and the hover cyan (`hsl(180 56% 75%)`) are estimated from the designs.
7. **Nav, Login, Sign Up, Get Started and footer links** go nowhere (`href="#top"`, back to the top of the page): there are no other pages.
8. **Mobile menu:** no close (X) icon in the design, so the hamburger toggles it; it doesn't trap focus (it is a disclosure, not a modal) and doesn't lock page scroll.
9. **Tablet:** no tablet design. The shorten box and the result rows go horizontal at `md`; the header, hero, cards and footer switch at `lg`.
10. **Attribution footer:** kept (as in `intermediate/to-do-app`), inside the dark footer, small and gray.
11. **Contrast:** design colors kept even where they fail AA (section 12).

## 16. Implementation plan
Tickets: 3 · T1 is the whole page (the API layer is small and only useful together with its form). T2 and T3 add the backend (section 17): the server works on its own first, then the page uses it. Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Shortly landing page with URL shortening
- **Done when:** every user story in section 3 works and every acceptance criterion in section 14 is checked.
- **Depends on:** none
- **Branch:** `feature/url-shortening-api`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `url shortening: scaffold svelte ts with tailwind, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts`, `tsconfig.node.json`, `package.json` scripts, `.oxlintrc.json`, `playwright.config.ts`, `index.html` (title, favicon, Poppins), `public/favicon-32x32.png`, `src/assets/images/`, root `.gitignore` | `npm run dev` shows an empty page with no console errors; `npm run build` writes `dist/index.html`; `npm run lint` and `npm run check` run clean; the three `git check-ignore` checks print the expected rules |
| T1.2 | `url shortening: url validation, is.gd adapter and link history logic with unit tests` | `src/lib/types.ts`, `validate-url.ts`, `shorten.ts`, `links.ts`, `links.svelte.ts`, the three `*.test.ts` | `npm run test:run` passes all 7 unit tests; `npm run check` clean |
| T1.3 | `url shortening: tailwind theme, page shell, header with mobile menu and hero` | `src/app.css`, `App.svelte`, `Header.svelte`, `Logo.svelte`, `Hero.svelte` | text renders in Poppins in the gray-950 token; `bg-red-500` (a default Tailwind color) generates nothing; the hamburger opens/closes the purple panel, Escape closes it and focus returns; at `lg` the desktop nav shows and the illustration reaches the right edge without horizontal scroll |
| T1.4 | `url shortening: shorten form calling is.gd with errors and loading state` | `ShortenForm.svelte`, `@utility bg-shorten` in `app.css` | empty submit shows "Please add a link" with a red border and no network request (DevTools); `www.frontendmentor.io` returns a real `is.gd` link (logged for now); "not a link" shows "Please enter a valid link"; the button reads "Shortening…" while waiting |
| T1.5 | `url shortening: saved links list with one-click copy` | `LinkList.svelte`, `LinkItem.svelte`, `App.svelte` (passes `linkHistory.items`) | a shortened link appears on top; reload keeps it (`shortly:links` in DevTools → Application); Copy pastes the short URL elsewhere and shows "Copied!" for 2 s, only on that row; long URLs truncate on mobile |
| T1.6 | `url shortening: advanced statistics cards, boost banner and footer` | `Statistics.svelte`, `FeatureCard.svelte`, `BoostCta.svelte`, `Footer.svelte`, `icons/*.svelte`, `@utility bg-boost` | the cards stack with a vertical cyan line on mobile and stagger with a horizontal line at `lg`; footer centered on mobile and in columns at `lg`; social icons and links turn cyan on hover |
| T1.7 | `url shortening: responsive and accessibility polish plus playwright tests` | components touched for fixes, `tests/e2e/shortly.spec.ts` | compare with all 5 design images at 375 / 768 / 1024 / 1440px; no horizontal scroll at 320px; keyboard-only run through header, form and Copy; `npm run test:e2e` passes all 3 tests |
| T1.8 | `url shortening: build, showcase card and readme row` | `dist/`, `docs/assets/rawProjectsData.json`, `README.md` | `npm run build` clean; `npx serve docs` → the card is first in the Intermediate tab and opens `/intermediate/url-shortening-api/dist/` with all images, a working shorten request and a working Copy |

### T2 · Go server and database
- **Done when:** the API of section 17 creates, lists, redirects and counts links, checked with requests from the terminal; its unit and API tests pass. The page and the live site don't change.
- **Depends on:** T1, and Go installed (section 17, B1-B2)
- **Branch:** `feature/url-shortening-api-t2-go-server`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T2.1 | `url shortening (T2): go module, settings and health endpoint` | `go.mod`, `cmd/server/main.go`, `config.go`, `api.go`, `.env.example`, root `.gitignore` | `go run ./cmd/server` starts; `Invoke-RestMethod http://localhost:8101/api/url-shortening-api/health` shows `ok`; Ctrl+C stops it cleanly; the `git check-ignore` checks of section 17 match |
| T2.2 | `url shortening (T2): link rules and code generation with unit tests` | `link.go`, `validate.go`, `service.go`, `service_test.go` | `go test ./...` passes the 6 unit tests |
| T2.3 | `url shortening (T2): sqlite storage with migrations and example links` | `sqlite.go`, `00001_create_links.sql`, `cmd/seed/main.go`, `seed/*`, `go.sum` | the seed run twice reports 4 links added, then 0; `--reset` leaves exactly 4 |
| T2.4 | `url shortening (T2): create, list and redirect endpoints with api tests` | `api.go`, `problem.go`, `api_test.go` | `go test ./...` passes the 5 API tests; `http://localhost:8101/mentor` opens Frontend Mentor and the list shows one more click; `gofmt -l .` prints nothing and `go vet ./...` is clean |

### T3 · Connect the page to the server
- **Done when:** every acceptance criterion of section 17 is checked, and the live build still works with is.gd.
- **Depends on:** T2
- **Branch:** `feature/url-shortening-api-t3-connect-page`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T3.1 | `url shortening (T3): one link source with demo and api versions` | `.env.*`, `vite.config.ts`, `package.json`, `types.ts`, `link-source.ts`, `demo-links.svelte.ts`, `api-links.svelte.ts`, `messages.ts`, `App.svelte`, `ShortenForm.svelte` | `npm run dev` lists the 4 example links and creates one in the database; `npm run dev:demo` still uses is.gd; `npm run test:run` and `npm run test:e2e` pass unchanged |
| T3.2 | `url shortening (T3): custom name field and click count` | `custom-code.ts`, `ShortenForm.svelte`, `LinkItem.svelte` | a custom name works; a taken one shows its message and keeps the text; the count goes up after opening a link and coming back; no overlap at 320, 768 and 1440px |
| T3.3 | `url shortening (T3): list loading and error states, demo notice` | `ListStatus.svelte`, `DemoNotice.svelte`, `App.svelte` | stopping the server shows the error, and "Try again" works after starting it; the notice shows only in demo mode |
| T3.4 | `url shortening (T3): browser test with the real backend` | `playwright.api.config.ts`, `tests/e2e-api/shortly-api.spec.ts`, `tsconfig.node.json` | `npm run test:e2e:api` passes; `data/shortly.db` is unchanged by it |
| T3.5 | `url shortening (T3): backend readme, build, showcase card and readme row` | backend `README.md`, `dist/`, `rawProjectsData.json`, `techInfo.json`, root `README.md` | following the README from the start works; `dist/` has no API address; from `npx serve docs` the page creates a real is.gd link and shows the notice; the card shows Go and Fullstack |

## 17. Backend

Added by `/fullstack` on 2026-12-25. Code: `backend/url-shortening-api/` · Port: 8101

The project gets its own link shortener, written in Go, that replaces is.gd **when you run it on your machine**. The live site keeps using is.gd. Sections 1-15 describe the page as built in T1; where they differ from this section, this section wins from T3 on.

### Decisions
| Choice | Picked | Why |
| --- | --- | --- |
| Backend tech (user) | Go 1.27 | Small language, one command to run, and its standard library already includes a web server. |
| Architecture (user) | REST | There is one resource, `links`, and simple create and list actions. |
| Auth (user) | None | Only you use it, on your own machine. |
| Runs (user) | Local | No hosting account and no free tier spent. |
| Live site (user) | Keeps is.gd, no sample data | Visitors can still create links that work. A server on your machine can't serve them, and simulated links wouldn't open. |
| Extras (user) | Click count and custom name | Both need a server that owns the links. They appear only with the backend. No delete button. |
| Database | SQLite, file `data/shortly.db` | A database in one file, with nothing to install or start. One write at a time is plenty here. |
| HTTP | Standard library `net/http` | Its router understands methods and parameters (`GET /{code}`), so no framework is needed. |
| SQLite driver | `modernc.org/sqlite` (v1.64.0 when written) | Lets Go's `database/sql` talk to SQLite. Pure Go, so Windows needs no C compiler. |
| Migrations | `github.com/pressly/goose/v3` (v3.30.2 when written), as a library | A migration is a numbered SQL file that changes the database's structure. goose remembers which ones already ran. The server applies pending ones when it starts, so there is no extra command. |
| Lint and tests | `gofmt`, `go vet`, `go test` | All come with Go. |

### What the backend owns
- **Moves to the server (API mode):** creating the short code, checking that a custom name is free, storing links, redirecting, and counting clicks.
- **Stays in the browser:** the instant form checks, the "Copied!" state and the mobile menu.
- **Demo mode is unchanged:** is.gd creates the link and `localStorage["shortly:links"]` keeps the list. API mode neither reads nor writes that key. Nothing is imported: is.gd links belong to is.gd, and visitors keep their lists.

### File structure
```
backend/url-shortening-api/
├── go.mod / go.sum             # dependencies and their checksums (both committed)
├── README.md                   # run instructions (below)
├── .env.example                # the settings and their defaults, for reference
├── cmd/
│   ├── server/main.go          # reads settings, opens the database, starts and stops the server
│   └── seed/main.go            # loads the example links; --reset empties the table first
├── internal/                   # Go doesn't let code outside this module import it
│   ├── config/config.go        # settings from environment variables, with defaults
│   ├── links/
│   │   ├── link.go             # Link type and errors: ErrCodeTaken, ErrNotFound, ValidationError
│   │   ├── validate.go         # PURE: NormalizeURL(), NormalizeCode()
│   │   ├── service.go          # rules: Create, List, Visit; defines the Repository interface
│   │   └── service_test.go     # unit tests
│   ├── store/
│   │   ├── sqlite.go           # opens the database, runs migrations; the only package with SQL
│   │   └── migrations/00001_create_links.sql
│   └── api/
│       ├── api.go              # routes, handlers, middleware
│       ├── problem.go          # error responses
│       └── api_test.go         # API tests
├── seed/
│   ├── seed.go                 # embeds links.json in the program
│   └── links.json              # example links
└── data/                       # shortly.db (created on first run, git-ignored)
```

Frontend files, in `docs/intermediate/url-shortening-api/`:

| File | Change |
| --- | --- |
| `.env.development` | New: `VITE_API_MODE=api` |
| `.env.production`, `.env.demo` | New: `VITE_API_MODE=demo` |
| `vite.config.ts` | `server.proxy` sends `/api/url-shortening-api` to the Go server |
| `package.json` | Scripts `dev:demo` and `test:e2e:api` |
| `src/lib/types.ts` | `ShortLink` gets `clicks?: number`; new `CreateInput`, `CreateResult` and `LinkSource` |
| `src/lib/custom-code.ts` | New, pure: `validateCustomCode()` |
| `src/lib/api-links.svelte.ts` | New: `ApiLinks`, talks to the Go server |
| `src/lib/demo-links.svelte.ts` | New: `DemoLinks`, wraps today's `shortenUrl()` and `LinkHistory` |
| `src/lib/link-source.ts` | New: picks one of the two; the only file that reads the mode |
| `src/lib/messages.ts` | New messages |
| `src/components/ShortenForm.svelte` | Custom name field; calls `source.create()` |
| `src/components/LinkItem.svelte` | Click count, when the link has one |
| `src/components/ListStatus.svelte` | New: loading and error states of the list |
| `src/components/DemoNotice.svelte` | New: the notice on the live site |
| `src/App.svelte` | Connects the source to the form, list and notice |
| `playwright.api.config.ts`, `tests/e2e-api/shortly-api.spec.ts` | New: browser test with the real backend |
| `tsconfig.node.json` | Includes `playwright.api.config.ts` |

### Backend commands
All work in PowerShell. "Backend" is `backend/url-shortening-api/` and "frontend" is `docs/intermediate/url-shortening-api/`.

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| B1 | `go version` | anywhere | Checks that Go is installed. 1.27 or newer is assumed. |
| B2 | `winget install GoLang.Go` | anywhere | Installs Go. Once per machine, only if B1 fails. Then open a **new** terminal so it finds `go`. |
| B3 | `go mod init github.com/joseriosdev/frontend-mentor-challenges/backend/url-shortening-api` | backend | Creates `go.mod`, Go's version of `package.json`. Only when creating the project. |
| B4 | `go get modernc.org/sqlite github.com/pressly/goose/v3` | backend | Adds the two dependencies. Only when creating the project. After a clone, `go run` downloads them by itself. |
| B5 | `go mod tidy` | backend | Makes `go.mod` and `go.sum` match what the code really imports. |
| B6 | `go run ./cmd/seed` | backend | Creates the database if needed and adds the example links. Running it again adds nothing. |
| B7 | `go run ./cmd/server` | backend, **own terminal** | Applies pending migrations and starts the API at `http://localhost:8101`. Ctrl+C stops it. Go has no hot reload: restart after a change. |
| B8 | `npm run dev` | frontend, **own terminal** | Starts the page at `http://localhost:5173` in **API mode**. Needs B7 running. |
| B9 | `npm run dev:demo` | frontend, own terminal | Starts the page in **demo mode** (is.gd), as on the live site. Doesn't need B7. |
| B10 | `gofmt -l .` / `go vet ./...` | backend | Lists badly formatted files (nothing printed = all good; `gofmt -w .` fixes them) / reports likely bugs. |
| B11 | `go test ./...` | backend | Runs the unit and API tests. Doesn't need the server and never touches `data/shortly.db`. |
| B12 | `npm run test:e2e:api` | frontend | Runs the browser test with the real backend. Starts both servers itself, on other ports and with another database. |
| B13 | `go build -o bin/server.exe ./cmd/server` | backend | Compiles the server into one `.exe`. Optional: it proves that it builds; `go run` is enough to use it. |
| B14 | `go run ./cmd/seed --reset` | backend | **Deletes every link** and loads the examples again. |

### Environment variables
Every setting has a default, so nothing needs to be configured. The server reads real environment variables and does **not** load `.env` files; `.env.example` only lists what exists. To change one in PowerShell: `$env:PORT = "8105"; go run ./cmd/server`.

| Name | Example (default) | What it is for | Secret |
| --- | --- | --- | --- |
| `PORT` | `8101` | Port of the server. It always listens on `127.0.0.1`, so other devices can't reach it. | No |
| `PUBLIC_BASE_URL` | `http://localhost:8101` | Start of every short link. Follows `PORT` when not set. | No |
| `DATABASE_PATH` | `data/shortly.db` | The SQLite file. | No |
| `API_TARGET` (frontend, `vite.config.ts`) | `http://127.0.0.1:8101` | Where Vite's proxy sends API calls. An IP, because on Windows `localhost` can mean an IPv6 address the server doesn't listen on. | No |
| `VITE_API_MODE` (frontend) | `api` or `demo` | Which version of the data layer is used. Vite puts it in the build, so it must never hold a secret. | No |

### Data model
`00001_create_links.sql`:

```sql
-- +goose Up
CREATE TABLE links (
  id           INTEGER PRIMARY KEY,
  code         TEXT    NOT NULL UNIQUE CHECK (length(code) BETWEEN 3 AND 30),
  original_url TEXT    NOT NULL CHECK (length(original_url) BETWEEN 1 AND 2048),
  is_custom    INTEGER NOT NULL DEFAULT 0 CHECK (is_custom IN (0, 1)),
  clicks       INTEGER NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  shortened_at INTEGER NOT NULL
) STRICT;

CREATE INDEX links_by_date ON links (shortened_at DESC, id DESC);
CREATE UNIQUE INDEX links_one_generated_per_url ON links (original_url) WHERE is_custom = 0;

-- +goose Down
DROP TABLE links;
```

- `STRICT` makes SQLite enforce the column types; by default it accepts text in a number column.
- `code` is the end of the short link. `UNIQUE` lets the **database** decide who gets a name, so two requests at the same moment can't both take it.
- `shortened_at` is the last time the URL was shortened, in UTC Unix milliseconds. It orders the list.
- `links_one_generated_per_url` is a partial index: it only covers generated codes. A URL has at most one generated code and any number of custom names.
- **Connection:** `_pragma=busy_timeout(5000)&_pragma=journal_mode(WAL)`, and `db.SetMaxOpenConns(1)`. One connection is enough here and avoids "database is locked" errors.
- **Example links** (`seed/links.json`: `code`, `originalUrl`, `clicks`), all saved as custom names:

  | Code | URL | Clicks |
  | --- | --- | --- |
  | `mentor` | `https://www.frontendmentor.io/` | 42 |
  | `go-docs` | `https://go.dev/doc/` | 17 |
  | `sqlite` | `https://sqlite.org/` | 8 |
  | `svelte` | `https://svelte.dev/` | 0 |

  The seed uses `ON CONFLICT (code) DO NOTHING`, so a second run changes nothing. `--reset` deletes and inserts in one transaction. The live site doesn't show these links: it uses is.gd and starts with an empty list.

### API contract
API paths start with `/api/url-shortening-api`, written as `…` below. The short links themselves are the exception: they sit at the root (`http://localhost:8101/mentor`) because being short is their purpose.

| Method and path | Request | Success | Errors |
| --- | --- | --- | --- |
| `GET …/health` | none | `200` `{ "status": "ok" }` | `503` the database doesn't answer |
| `POST …/links` | `{ "url": "https://…", "customCode": "my-link" }` (`customCode` optional) | `201` and the new link; `200` and the existing link when the URL already has a generated code | `400` broken JSON or unknown field · `403` sent by another website · `409` name taken · `413` body too large · `415` not JSON · `422` invalid value |
| `GET …/links?limit=10` | `limit` 1-50, default 10 | `200` `{ "links": [ … ] }`, newest first | `422` bad limit |
| `GET /{code}` | none | `302` to the original URL, with `Cache-Control: no-store` | `404` small HTML page: "This short link doesn't exist" |

Any path can also return `500`, with no internal details. The real error goes to the server's log.

A link:
```json
{
  "code": "mentor",
  "originalUrl": "https://www.frontendmentor.io/",
  "shortUrl": "http://localhost:8101/mentor",
  "clicks": 42,
  "shortenedAt": "2026-12-25T18:30:00.000Z"
}
```

An error (`Content-Type: application/problem+json`, the RFC 9457 standard):
```json
{
  "type": "about:blank",
  "title": "Unprocessable Entity",
  "status": 422,
  "errors": [{ "field": "customCode", "code": "invalid", "message": "Use 3 to 30 lowercase letters, numbers or hyphens" }]
}
```
`errors[].field` is `url`, `customCode` or `limit`. `errors[].code` is `empty`, `invalid`, `too_long`, `rejected` or `taken`. The page picks its text from `code`, never from `message`, as it already does with is.gd's codes. A `409` uses the same shape.

**Why 302 and not 301:** 301 means "moved forever", so browsers remember it and skip the server next time. Those clicks would never be counted.

### Server rules
The server checks everything again, because anyone can call the API without the page.

- **URL** (`NormalizeURL`): trim; not empty (`empty`); at most 2048 characters (`too_long`); must have an `http` or `https` scheme, a host with a dot and no empty parts, and no `user:password@` (`invalid`). Scheme and host are saved in lowercase. The server doesn't add a missing `https://`; the page does that before sending.
- **Own links:** a URL on the `PUBLIC_BASE_URL` host and port, `localhost` or a loopback address (`127.0.0.1`) is refused (`rejected`), because it could redirect in a circle.
- **Custom name** (`NormalizeCode`): trim and lowercase; 3 to 30 letters `a-z`, digits or hyphens, with no hyphen at the start or end; `api` is reserved (`invalid`). A missing or empty name means "generate one".
- **Generated code:** the first 6 characters of `crypto/rand.Text()`, in lowercase: about a billion combinations, and not guessable in order. If the code exists, try again, at most 5 times, then answer `500`.
- **Same URL again, no custom name:** no second code. One statement (`INSERT … ON CONFLICT … DO UPDATE … RETURNING`) updates `shortened_at`, so the link moves to the top, as in section 9.
- **Taken custom name:** always `409`, even for the same URL. No retry.
- **Click count:** `UPDATE links SET clicks = clicks + 1 WHERE code = ? RETURNING original_url`. One statement, so two clicks at once are both counted. `HEAD` requests redirect without counting. The code is lowercased first, so `/Mentor` works.

**Rules that exist on both sides:** URL validity (`validateUrlInput` / `NormalizeURL`) and custom names (`validateCustomCode` / `NormalizeCode`). Backend unit tests 1-2 use the same examples as section 11's tests 1-3. Browser test 1 covers a custom name through both.

### Demo mode and API mode
"Demo" here means **is.gd**, not sample data.

| | Demo | API |
| --- | --- | --- |
| Used by | `npm run build` (live site), `npm run dev:demo` | `npm run dev` |
| Creates links with | is.gd | the Go server |
| List comes from | `localStorage` | the database |
| Custom name, click count | No | Yes |

- **One interface, two versions:**
  ```ts
  export type CreateInput = { url: string; customCode?: string };
  export type CreateResult = { ok: true } | { ok: false; message: string; field?: 'url' | 'customCode' };

  export interface LinkSource {
    readonly items: ShortLink[];                      // $state in both classes
    readonly status: 'loading' | 'ready' | 'error';   // always 'ready' in demo mode
    readonly customNames: { prefix: string } | null;  // null hides the field
    readonly notice: { text: string; linkText: string; href: string } | null;
    load(): Promise<void>;
    create(input: CreateInput): Promise<CreateResult>;
  }
  ```
  Components ask what the source can do (`customNames`, `notice`, `link.clicks`), never which mode is active.
- **Choosing:** `link-source.ts` compares `import.meta.env.VITE_API_MODE` with `'api'`. The value is fixed when Vite starts or builds; it is never guessed from a failed request. Because `.env.production` sets it, the build can drop the `ApiLinks` code. After building, `dist/` must not contain `/api/url-shortening-api` or `8101`.
- **No CORS:** in development the page calls its own address and Vite's proxy passes the request to Go, so the browser sees one origin.
- **`ApiLinks`:** maps `code` → `id`, `originalUrl` → `original`, `shortUrl` → `short`, `shortenedAt` → `createdAt` (number), after checking the shape. 10-second timeout, as today. Never throws.
- **Click counts update** when the user returns to the page: `ApiLinks` reloads on `visibilitychange`, without showing the loading state. Remove the listener when the app unmounts.
- **Nothing is optimistic:** the server creates the code, so the page can't show a link before the answer.

**Custom name field** (API mode): second row inside the purple box, full width. Visible label "Custom name (optional)" in white, the prefix `localhost:8101/` before the input, same input style as the URL. Its error goes under it, linked with `aria-describedby`. With this field shown, the URL's error stays in the normal flow at every size: today it is `absolute` from `md` up and would cover the second row.

**Click count** (API mode): "1 click" / "12 clicks" next to the short link, 0.875rem, gray-900.

**Notice** (demo mode): one centered line under the list, 0.875rem, gray-900 with an underlined link: "This demo creates links with is.gd. **Run its own Go backend**" → `https://github.com/joseriosdev/frontend-mentor-challenges/tree/main/backend/url-shortening-api#readme` (new tab).

| State (API mode) | What the user sees |
| --- | --- |
| Loading the list | "Loading your links…" |
| No links | Nothing, as today |
| The list can't load | "Couldn't load your links. Check that the server is running." and a "Try again" button. Links already shown stay. |
| Creating | The button reads "Shortening…", as today |
| Creating fails | A message under the form; both fields keep their text |

New messages: custom name `invalid` → "Use 3 to 30 lowercase letters, numbers or hyphens"; `taken` → "That name is already taken. Try another one."; URL `too_long` → "That link is too long"; server not running → "Couldn't reach the server. Check that it's running and try again." When Go is off, Vite's proxy answers `500` without JSON, so any answer that isn't the expected JSON counts as "not running". API mode never falls back to is.gd.

### Auth
N/A. Everyone who can reach the server shares one list, and only your machine can reach it. Accounts would be needed before putting it online.

### Security
- Listens on `127.0.0.1` only.
- **Other websites can still try to call a local server from your browser.** `http.CrossOriginProtection` (standard library) refuses changes sent by another origin (`403`), and requests whose `Host` isn't `localhost` or `127.0.0.1` are refused too. There are no CORS headers.
- SQL always uses `?` parameters, never joined text.
- Bodies up to 8 KB, `Content-Type: application/json` required, unknown fields refused. `ReadHeaderTimeout` is set.
- Only `http` and `https` links are stored, so a short link can't run `javascript:`.
- The 404 page never prints the requested code, and errors never include SQL or file paths.
- **Not ready to go online:** a public shortener also needs rate limits and protection against phishing links.

### Backend tests
**Unit tests** (`internal/links/service_test.go`, no database):

| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `NormalizeURL` | `HTTPS://WWW.FrontendMentor.io/Path` | `https://www.frontendmentor.io/Path` |
| 2 | `NormalizeURL` | empty, spaces, `not a link`, `ftp://files.example.com`, `https://hello`, `https://a:b@example.com` | `empty` for the first two, `invalid` for the rest |
| 3 | `NormalizeURL` | `http://localhost:8101/mentor`, `http://127.0.0.1:8101/x` | `rejected` |
| 4 | `NormalizeCode` | `My-Link`; `ab`, `-abc`, `a b c`, `api`, 31 characters | `my-link`; the rest `invalid` |
| 5 | `Service.Create` | the generated code exists twice, then is free (fake repository) | success on the third try |
| 6 | `Service.Create` | the custom name is taken (fake repository) | `ErrCodeTaken` after one try |

**API tests** (`internal/api/api_test.go`, real requests with `httptest` and a new SQLite file in `t.TempDir()`):

| # | Case | Expected |
| --- | --- | --- |
| 1 | Create a link, open it, list; then shorten the same URL again | `201`; `302` with the right `Location`; `clicks` is 1; then `200` with the same code |
| 2 | Invalid URL and invalid custom name; broken JSON | `422` naming the field; `400` |
| 3 | Same custom name twice | `409` with code `taken`; the first link is unchanged |
| 4 | Unknown code; a `POST` with `Sec-Fetch-Site: cross-site` | `404`; `403` and nothing saved |
| 5 | Close and reopen the database file | the link and its clicks are still there |

**Browser test with the real backend** (1, `npm run test:e2e:api`): shorten a URL with a custom name → the row shows the short link and "0 clicks"; request the short link without following redirects → `302`; reload → the row is still there with "1 click"; use the same name again → the "taken" message, and both fields keep their text.

`playwright.api.config.ts`: `testDir: 'tests/e2e-api'`, Chromium, `reuseExistingServer: false`, and two `webServer` entries: `go run ./cmd/seed --reset && go run ./cmd/server` (`cwd: '../../../backend/url-shortening-api'`, `PORT=8199`, `DATABASE_PATH=data/e2e.db`) and `npm run dev -- --port 4287 --strictPort` (`API_TARGET=http://127.0.0.1:8199`). Your own database is never touched.

The 3 browser tests of section 11 don't change: they test the build, in demo mode, with is.gd mocked. The page's 7 unit tests don't change either.

### Run instructions
Content of `backend/url-shortening-api/README.md`:

1. **What it is:** one paragraph, and that the live site uses is.gd instead.
2. **You need:** Go 1.27+ (`winget install GoLang.Go`, then a new terminal) and Node.js 24+.
3. **Terminal 1, the server:**
   ```powershell
   cd backend/url-shortening-api
   go run ./cmd/seed
   go run ./cmd/server
   ```
   The first run takes longer: Go downloads and compiles the dependencies.
4. **Terminal 2, the page:**
   ```powershell
   cd docs/intermediate/url-shortening-api
   npm install
   npm run dev
   ```
5. **Check it:** open `http://localhost:5173` and see the 4 example links. Click one, come back, and its count goes up.
6. **Commands, settings and API:** short tables from this section.
7. **Common problems:**

   | Problem | Solution |
   | --- | --- |
   | `go` is not recognized | Open a new terminal after installing Go |
   | "Couldn't reach the server" on the page | Start terminal 1 |
   | The port is already in use | Another copy is running: close it. Or set `PORT` in terminal 1 and `API_TARGET` in terminal 2 |
   | The Windows firewall asks for permission | It isn't needed: the server only listens on your machine |
   | Short links stopped opening | They only work while the server is running |
   | You want a clean start | `go run ./cmd/seed --reset` (deletes every link) |

### Deployment
N/A: the backend is local. Only the page is deployed, in demo mode, as before.

### Backend .gitignore rules
Add to the root `.gitignore`:
```gitignore
# url-shortening-api backend (Go + SQLite): keep the example links, ignore data, settings and builds
!backend/url-shortening-api/seed/links.json
backend/url-shortening-api/data/
backend/url-shortening-api/bin/
backend/url-shortening-api/.env
```
Check with `git check-ignore -v --no-index <path>` from the repo root:
- `backend/url-shortening-api/seed/links.json` → the `!` rule (committed)
- `backend/url-shortening-api/data/shortly.db`, `…/bin/server.exe`, `…/.env` → ignored
- `backend/url-shortening-api/.env.example`, `…/go.sum` → nothing printed (committed)
- `docs/intermediate/url-shortening-api/.env.development`, `.env.production`, `.env.demo` → nothing printed (committed; they hold only the mode)

### Backend acceptance criteria
- [ ] The live build works as before with the backend off: it creates links with is.gd, and `dist/` contains neither `/api/url-shortening-api` nor `8101`
- [ ] Following the README from a fresh clone starts the whole app
- [ ] In API mode the page never calls is.gd and never touches `shortly:links`
- [ ] A short link opens the original page, and its click count goes up when returning to the page
- [ ] A custom name works; an invalid or taken one shows its message and keeps the form
- [ ] Links and clicks survive restarting the server
- [ ] Invalid data sent directly to the API is refused
- [ ] With the server off, the page says so and offers "Try again"
- [ ] Running the seed twice doesn't duplicate or change anything
- [ ] No `.env`, database file or `.exe` is committed
- [ ] The custom name field, click count and notice work with the keyboard and at 320px
- [ ] `go vet`, `gofmt -l .`, `go test ./...`, `npm run test:run`, `npm run test:e2e` and `npm run test:e2e:api` pass
