# intermediate_space_tourism

> Frontend Mentor challenge · Level: **Intermediate** · Tech: **Svelte 5 (TypeScript) + Tailwind CSS v4** · Category: **Build step**

## 1. Overview
A four-page marketing site for a space tourism company, on dark space photos with light, airy type. **Home** says "So, you want to travel to SPACE" and has a large round "Explore" button. **Destination** ("01 Pick your destination") has four text tabs (Moon, Mars, Europa, Titan). Each one shows a planet image, its name, a description, the average distance and the travel time. **Crew** ("02 Meet your crew") has four dot tabs, one per crew member, with their role, name, bio and portrait. **Technology** ("03 Space launch 101") has three numbered round tabs with a vehicle, a spaceport and a capsule, each with a photo (landscape on mobile/tablet, portrait on desktop). All pages share a header: the logo, then a translucent, blurred nav bar ("00 Home · 01 Destination · 02 Crew · 03 Technology") that turns into a slide-in menu on mobile. Each page has its own background image for each screen size.

It is one Svelte app with its own small **hash router**. The page and the selected tab both live in the URL (`#/destination/mars`, `#/crew/pilot`), so reload, Back and shared links keep them. The content comes from the starter's `data.json`, imported at build time.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-8): scaffold the Svelte + TS app with Vite, install Tailwind, the test tools and Oxlint, download Chromium, write the config, copy the starter assets and `data.json`, and add the `.gitignore` rules. Once that's done, every command runs on a known setup.
2. **Develop** (row 9): run `npm run dev` with hot reload. Write the pure functions first (slugs, content, route parsing, tab keyboard rules). Then build the shell (theme, router, header), then the pages one at a time, from Home to Technology. Style mobile first with plain utility classes, then add the `md:` / `lg:` variants.
3. **Test** (rows 10-12): lint and type-check (`svelte-check` also checks the markup). Unit-test the routing and content functions while you write them, then run Playwright against the production build.
4. **Build** (row 13): `npm run build` type-checks and writes the deployable files to `dist/`. That folder is committed because Netlify runs no build.
5. **Verify** (rows 14-16): preview the build, then serve the whole `docs/` folder and open the project from its showcase sub-path, the way Netlify serves it. Try a deep link (`…/dist/#/crew/pilot`) and the Back button.

### Data flow
`data.json (imported at build) → buildContent() → content (slugs + tab lists per page, a plain constant)`

`location.hash → parseRoute(hash, content.tabs) → router.route ($state) → App picks the page component → page finds the item with route.tab → markup`

`click a nav link / Explore → <a href="#/crew"> → hashchange → router.route updated → new page (focus moves to its h1, title updated); the route is rewritten to its canonical form (#/crew/commander) with replaceState`

`click a tab / arrow key in a tablist → router.go({ page, tab }, { replace: true }) → history.replaceState + router.route updated → the tab panel re-renders (fade), Back leaves the page`

### Patterns used
- **Pure core, thin shell:** slugs, content mapping, route parsing/serialising and the tab keyboard rules live in `src/lib/*.ts` with no Svelte and no browser globals, so Vitest runs them in Node.
- **URL as the source of truth:** the route (page + tab) is derived from `location.hash`. No component keeps a separate "current tab" state that could disagree with the URL.
- **Parse, don't validate:** `parseRoute()` turns any hash string, even garbage, into a valid `Route`. It falls back to Home or to the first tab, and the rest of the app never sees an invalid route.
- **Discriminated union:** `Route = { page: 'home' } | { page: TabbedPage; tab: string }`. TypeScript forces Home to be handled as the one page without tabs.
- **Shared reactive state in a `.svelte.ts` module:** `src/lib/router.svelte.ts` exports one `router` whose `route` field is `$state`, so every component that imports it sees the same route.
- **Snippets for reusable markup (headless component):** one generic `TabList.svelte` (`generics="T extends { slug: string; name: string }"`) handles the ARIA tabs behaviour (roving `tabindex`, arrow keys, `aria-selected`). Each page passes a `tabContent` snippet and a `tabClass` that draw its own tab look (underlined words, dots, numbered circles).
- **Explicit contracts:** `findBySlug()` falls back to the first item, so pages never need a non-null assertion on a lookup that `parseRoute()` already guarantees.
- **WAI-ARIA patterns:** tabs (automatic activation), a modal `<dialog>` for the mobile menu, `aria-current="page"` in the nav, a skip link, focus moved to the new page's heading.
- **Design tokens:** colors and fonts are set once in Tailwind's `@theme`, the type presets once as `@utility` rules (with their media queries inside), and the page container once as `--page-max` / `--page-gutter` custom properties.

### Things to practise
- No extra notes were given. Compared with the earlier Svelte project (`url-shortening-api`), this one adds client-side routing written from scratch, Svelte 5 snippets and generic components, transitions that respect `prefers-reduced-motion`, the ARIA tabs pattern, the native `<dialog>` element, and responsive images (`<picture>` with `srcset`, `media` and `type`).
- **Reading a design without a style guide:** the starter has no `design/` images and no `style-guide.md` (the design ships as a Figma file). The tokens and layout below come from the challenge's published design system and `preview.jpg`, and the values marked "≈" are estimates. If you open the Figma file, check them against it and correct the spec values while building.

## 3. User stories
- [ ] Users should be able to view the optimal layout for each of the website's pages depending on their device's screen size
- [ ] Users should be able to see hover states for all interactive elements on the page
- [ ] Users should be able to view each page and be able to toggle between the tabs to see new information
- [ ] Users should be able to open a page or a tab from its URL, reload it, and use Back/Forward between pages (implied by the routing decision)
- [ ] Users should be able to open and close the navigation menu on mobile (implied by the design's hamburger)
- [ ] Users should be able to navigate and switch tabs with the keyboard only, with a visible focus (implied)

## 4. Tech stack & project setup
- **Tech:** Svelte **5** (Vite `svelte-ts` template, plain Svelte with `mount()`, **not SvelteKit**), TypeScript (template version, `strict` via `@tsconfig/svelte`), Vite 8, `svelte-check` 4. Tailwind CSS **v4** through `@tailwindcss/vite`. No router library, no state library, no UI or icon library.
- **Decisions:**
  - **Design source:** `preview.jpg` plus the challenge's published design system (colors, fonts, type scale), since the starter has no design images or style guide. Measurements marked "≈" are estimates to check against the Figma file.
  - **Framework variant:** plain Svelte + Vite. The four pages are rendered by one app and switched by our own router, so SvelteKit isn't needed.
  - **Routing: own hash router.** URLs look like `…/dist/#/destination/mars`. The part after `#` never reaches the server, so the site works from any sub-path on static hosting with no rewrite rules. `parseRoute()` / `toHash()` are pure and unit-tested. `router.svelte.ts` connects them to `hashchange` and `history.replaceState`.
  - **Tabs in the URL:** the selected tab is the second hash segment (`#/crew/pilot`). Page links **push** a history entry (normal `<a href>`), and tab changes **replace** it. Reload and shared links keep the tab, and Back goes to the previous page (with its tab) instead of stepping through every tab clicked.
  - **Data:** `data.json` is copied unchanged to `src/data/data.json` and **imported** (`import raw from '../data/data.json'`). It is bundled and typed, and there is no loading or error state because nothing is fetched at runtime.
  - **Styling: Tailwind CSS v4 only.** Utility classes go in the `.svelte` markup. `src/app.css` holds `@import "tailwindcss";`, the `@theme` tokens, the type-preset and page-background `@utility` rules, and a short `@layer base`. No Svelte `<style>` blocks, and media queries are the `md:` / `lg:` variants or live inside the `@utility` rules.
  - **State:** one `router` instance in `src/lib/router.svelte.ts`. The mobile menu's open state belongs to the `<dialog>` element itself (`showModal()` / `close()`), and `Header.svelte` keeps a reference to it.
  - **Fonts:** Bellefair 400, Barlow 400, Barlow Condensed 400/700 from Google Fonts (`<link>` in `index.html`, with `preconnect`). The starter ships no font files.
- **Source location:** `docs/intermediate/space-tourism/`
- **Deploy location:** `docs/intermediate/space-tourism/dist/` (committed), live at `/intermediate/space-tourism/dist/`. Opening `/intermediate/space-tourism/` itself shows the dev `index.html` (a blank page), which is expected.
- **File structure:**
  ```
  docs/intermediate/space-tourism/
  ├── index.html                  # <html lang="en">, <title>, favicon, Google Fonts <link>s, <div id="app">
  ├── package.json                # scripts: dev, build, preview, check, test, test:run, test:e2e, lint
  ├── package-lock.json
  ├── svelte.config.js            # from the template (empty config)
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json   # from the template
  ├── vite.config.ts              # base './', svelte() + tailwindcss(), Vitest include, preview port 4281
  ├── .oxlintrc.json              # Oxlint config
  ├── playwright.config.ts        # testDir tests/e2e, chromium, webServer on 4281
  ├── public/
  │   ├── favicon-32x32.png
  │   └── assets/                 # content images, at the paths data.json already uses ("./assets/…")
  │       ├── destination/        # image-{moon,mars,europa,titan}.{png,webp}
  │       ├── crew/               # image-{douglas-hurley,mark-shuttleworth,victor-glover,anousheh-ansari}.{png,webp}
  │       └── technology/         # image-{launch-vehicle,spaceport,space-capsule}-{portrait,landscape}.jpg
  ├── src/
  │   ├── main.ts                 # mount(App, { target }); imports app.css
  │   ├── app.css                 # @import "tailwindcss"; @theme; @utility type-* / page / bg-*; @layer base
  │   ├── App.svelte              # skip link, background wrapper, Header, <main> with the current page, footer
  │   ├── data/
  │   │   └── data.json           # starter data, unchanged (un-ignored in .gitignore)
  │   ├── lib/
  │   │   ├── types.ts            # RawData, Destination, CrewMember, Technology, Content, PageId, TabbedPage, Route
  │   │   ├── slug.ts             # PURE: slugify(), findBySlug()
  │   │   ├── content.ts          # PURE: buildContent(raw); export const content = buildContent(raw)
  │   │   ├── routes.ts           # PURE: parseRoute(), toHash(), routeTitle(), PAGES (id, number, label)
  │   │   ├── tabs.ts             # PURE: nextTabIndex()
  │   │   ├── motion.ts           # motion(ms): transition params, 0 ms with prefers-reduced-motion
  │   │   ├── slug.test.ts        # unit test 1
  │   │   ├── content.test.ts     # unit test 2
  │   │   ├── routes.test.ts      # unit tests 3-6
  │   │   ├── tabs.test.ts        # unit test 7
  │   │   └── router.svelte.ts    # class Router { route = $state(); go(); } + export const router
  │   ├── components/
  │   │   ├── Header.svelte       # logo, desktop/tablet nav, hamburger + <dialog> mobile menu
  │   │   ├── NavLinks.svelte     # the 4 links from PAGES; prop: variant ('bar' | 'menu'), onnavigate
  │   │   ├── PageTitle.svelte    # "01 Pick your destination" h1; props: number, text
  │   │   └── TabList.svelte      # generic ARIA tablist; props: label, items, selected, idPrefix, orientation, onselect, class, tabClass, tabContent (snippet)
  │   ├── pages/
  │   │   ├── HomePage.svelte
  │   │   ├── DestinationPage.svelte   # prop: tab
  │   │   ├── CrewPage.svelte          # prop: tab
  │   │   └── TechnologyPage.svelte    # prop: tab
  │   └── assets/
  │       ├── shared/             # logo.svg, icon-hamburger.svg, icon-close.svg
  │       └── backgrounds/        # background-{home,destination,crew,technology}-{mobile,tablet,desktop}.jpg (12 files)
  ├── tests/
  │   └── e2e/
  │       └── space-tourism.spec.ts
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
      base: './',                          // relative URLs, works under /intermediate/space-tourism/dist/
      plugins: [tailwindcss(), svelte()],
      preview: { port: 4281, strictPort: true },
      test: { include: ['src/**/*.test.ts'], environment: 'node' },
    });
    ```
    Keep the default `build.outDir: 'dist'`. The unit tests only cover pure `.ts` files, so `environment: 'node'` is enough (no jsdom, no `@testing-library/svelte`). `router.svelte.ts` is not unit-tested: its logic is `parseRoute()` + `toHash()`, which are, and the browser tests cover the wiring.
  - `tsconfig.app.json`: keep the template's settings (they extend `@tsconfig/svelte`, which turns on `strict`). Make sure `"resolveJsonModule": true` is set (add it if `npm run check` rejects the `data.json` import). `tsconfig.node.json`: add `playwright.config.ts` and `tests/**/*.ts` to `include`.
  - `package.json` scripts: `"dev": "vite"`, `"check": "svelte-check --tsconfig ./tsconfig.app.json && tsc -p tsconfig.node.json"` (template), `"build": "npm run check && vite build"` (the template's `build` skips the type check, so add it), `"preview": "vite preview"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`, `"lint": "oxlint"`.
  - `.oxlintrc.json`: `"plugins": ["typescript", "import", "unicorn", "oxc"]`, `"categories": { "correctness": "error" }`, `"env": { "browser": true, "builtin": true }`, `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`. Oxlint lints the `<script>` blocks of `.svelte` files, and `svelte-check` checks the markup and the types.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4281'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4281', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. It uses port 4281 because 4273-4280 are taken by other projects.
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`), since all rules live in the root `.gitignore`.
  - Delete the template `README.md`, `.vscode/`, `src/lib/Counter.svelte`, every file in `src/assets/` and `public/` that came from the template (`svelte.svg`, `vite.svg`, `hero.png`, `favicon.svg`, `icons.svg`, whichever exist). Replace the demo `App.svelte` and empty `src/app.css`.
  - In `index.html`: `<html lang="en">`, `<title>Space tourism | Frontend Mentor</title>`, `<meta name="description" content="Space tourism website: destinations, crew and technology.">`, `<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">` (relative), and the fonts:
    ```html
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;700&family=Barlow:wght@400&family=Bellefair&display=swap" rel="stylesheet">
    ```
- **Assets:**
  - `public/` is copied as-is to the root of `dist/`. The content images go to `public/assets/…` **at the same relative paths `data.json` uses** (`./assets/destination/image-moon.png`), so `data.json` needs no changes. Those relative URLs resolve against the document (`…/dist/`), and the hash doesn't change the document URL, so they work on every route. `dist/assets/` then holds both Vite's hashed JS/CSS and these sub-folders, which is fine because the names never collide.
  - The 12 page backgrounds live in `src/assets/backgrounds/` and are referenced with `url('./assets/backgrounds/…')` inside the `@utility bg-*` rules in `src/app.css`. Vite resolves `url()` relative to the CSS file and fingerprints the images. Don't put them in arbitrary classes (`bg-[url(...)]`): Vite does not rewrite paths inside class strings.
  - `logo.svg`, `icon-hamburger.svg` and `icon-close.svg` live in `src/assets/shared/` and are **imported** (`import logo from '../assets/shared/logo.svg'`) and used in `<img>` tags. They have fixed colors that already match the design (white circle and dark star, light-blue bars and X), so there's no need to inline them.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright report folders are already covered at any depth):
  ```gitignore
  # space-tourism (Svelte + TS + Tailwind): keep config and content data, build output in dist/ is committed
  !docs/intermediate/space-tourism/package.json
  !docs/intermediate/space-tourism/package-lock.json
  !docs/intermediate/space-tourism/tsconfig*.json
  !docs/intermediate/space-tourism/.oxlintrc.json
  !docs/intermediate/space-tourism/src/data/data.json
  ```
  Verify from the repo root, reading the printed rule (`!` means committed) rather than the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/intermediate/space-tourism/src/data/data.json` → prints the `!…/data.json` rule.
  - `git check-ignore -v --no-index docs/intermediate/space-tourism/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/intermediate/space-tourism/dist/index.html` → prints nothing (not ignored, so it is committed).

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest space-tourism -- --template svelte-ts --no-interactive --no-immediate` | `docs/intermediate/` | Scaffolds the Svelte + TypeScript project. `--` passes the flags through npm to the scaffolder, `--no-interactive` stops it asking questions, and `--no-immediate` stops it installing and starting the dev server on its own. Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/intermediate/space-tourism/` | Installs the template's dependencies (`svelte`, `vite`, `@sveltejs/vite-plugin-svelte`, `typescript`, `svelte-check`, `@tsconfig/svelte`) into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install -D tailwindcss @tailwindcss/vite` | `docs/intermediate/space-tourism/` | Installs Tailwind v4 and its Vite plugin, which scans the `.svelte` files and generates only the utility classes they use. |
| 4 | `npm install -D vitest @playwright/test oxlint` | `docs/intermediate/space-tourism/` | Installs Vitest (unit tests, reads `vite.config.ts`), Playwright (browser tests) and Oxlint (the linter). |
| 5 | `npx oxlint --init` | `docs/intermediate/space-tourism/` | Creates `.oxlintrc.json`. Then set the plugins and `ignorePatterns` from section 4 and add the scripts. |
| 6 | `npx playwright install chromium` | `docs/intermediate/space-tourism/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 7 | Edit `vite.config.ts`, `tsconfig.*.json`, `package.json`, `index.html`, write `playwright.config.ts` | `docs/intermediate/space-tourism/` | Applies the config from section 4 (relative base, Tailwind plugin, test include, preview port, scripts, fonts). Not a command, but it must happen before the first build. Also add the root `.gitignore` rules. |
| 8 | Copy the starter assets and `data.json` | `docs/intermediate/space-tourism/` | Copies the favicon to `public/`, the content images to `public/assets/…`, the backgrounds and shared icons to `src/assets/…`, and `data.json` to `src/data/` (section 10). `/feature load` asks for the starter path. |
| 9 | `npm run dev` | `docs/intermediate/space-tourism/` | Starts the Vite dev server with hot reload at `http://localhost:5173`. Open `http://localhost:5173/#/crew/pilot` to jump to a route. |
| 10 | `npm run lint` / `npm run check` | `docs/intermediate/space-tourism/` | Oxlint reports likely bugs (unused variables, unreachable code). `svelte-check` checks the types of `.ts` files **and** `.svelte` markup (including a11y warnings), and `tsc` checks the config and test files, without emitting files. |
| 11 | `npm test` / `npm run test:run` | `docs/intermediate/space-tourism/` | Vitest runs the unit tests in `src/**/*.test.ts`, in watch mode while coding or as a single run. |
| 12 | `npm run test:e2e` | `docs/intermediate/space-tourism/` | Playwright builds, starts `vite preview` on port 4281 and runs `tests/e2e/` in Chromium against the production build. |
| 13 | `npm run build` | `docs/intermediate/space-tourism/` | Runs `npm run check && vite build`: a type check, then the production build into `dist/` (minified, hashed file names, Tailwind trimmed to the used classes, `public/` copied). This is what gets deployed and committed. |
| 14 | `npm run preview` | `docs/intermediate/space-tourism/` | Serves `dist/` at `http://localhost:4281` to check the build before committing. |
| 15 | `npx serve docs` | repo root | Serves the whole showcase. Open `/intermediate/space-tourism/dist/` (and the card on the Intermediate tab), then a deep link `…/dist/#/technology/spaceport`, to check pages, images, backgrounds and routing from the sub-path, as on Netlify. |
| 16 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path. Run it for the three paths in section 4. |

## 6. Design tokens (from the challenge's design system and `preview.jpg`)
### Colors
Defined once in `src/app.css`. Start with `--color-*: initial;` so Tailwind's default palette is removed and only these three exist (opacity variants such as `white/50` still work):

```css
@theme {
  --color-*: initial;
  --color-blue-900: hsl(230 35% 7%);   /* #0B0D17 */
  --color-blue-300: hsl(231 77% 90%);  /* #D0D6F9 */
  --color-white: hsl(0 0% 100%);       /* #FFFFFF */
  --font-display: 'Bellefair', serif;
  --font-condensed: 'Barlow Condensed', sans-serif;
  --font-sans: 'Barlow', sans-serif;
}
```

| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-blue-900` | `#0B0D17` / hsl(230, 35%, 7%) | page background behind the photos, Explore button text, active technology number text |
| `--color-blue-300` | `#D0D6F9` / hsl(231, 77%, 90%) | body text, inactive destination tabs, stat labels, hamburger/close icons (already in the SVGs) |
| `--color-white` | `#FFFFFF` | headings, nav text, Explore button background, active tab underline, active dot, active number background |
| `white/4` + `backdrop-blur` | `hsl(0 0% 100% / 0.04)` + blur ≈ 40px | the desktop/tablet nav bar and the mobile menu panel (frosted glass) |
| `white/25` | `hsl(0 0% 100% / 0.25)` | header line, destination divider, technology number border |
| `white/50` | `hsl(0 0% 100% / 0.5)` | hover underlines and dots, crew role and "The terminology…" text, page-title numbers ("01") at 25% |
| `white/17` | `hsl(0 0% 100% / 0.17)` | inactive crew dots |
| `white/10` | `hsl(0 0% 100% / 0.1)` | Explore hover ring |

### Typography
| Token | Value |
| --- | --- |
| Font family | **Bellefair** (headings, numbers, Explore, stat values), **Barlow Condensed** (nav, eyebrows, page titles, tabs, labels), **Barlow** (body). Google Fonts `<link>` in `index.html`. `--font-sans` is Barlow, so the body uses it by default. |
| Weights | 400 for all three, plus Barlow Condensed **700** for the nav numbers ("00", "01"…) and the page-title numbers. |
| Base size | Body **18px desktop / 16px tablet / 15px mobile**, line-height 1.8, blue-300. The root stays at 16px. |

Type presets, one `@utility` each in `app.css` (mobile first, media queries inside the utility; ≈ values from the design system):

| Utility | Used for | Font | Mobile | Tablet `md` | Desktop `lg` | Extra |
| --- | --- | --- | --- | --- | --- | --- |
| `type-hero` | "Space" | Bellefair | 5rem (80px) | 9rem (144px) | 9rem | uppercase, line-height 1 |
| `type-heading-1` | destination name | Bellefair | 3.5rem (56px) | 5rem (80px) | 6rem (96px) | uppercase, line-height 1.15 |
| `type-heading-2` | crew name, technology name | Bellefair | 1.5rem (24px) | 2.5rem (40px) | 3.5rem (56px) | uppercase, line-height 1.15 |
| `type-heading-3` | crew role, "The terminology…", technology number | Bellefair | 1.125rem (18px) | 1.5rem (24px) | 2rem (32px) | uppercase; role/terminology in `white/50` |
| `type-eyebrow` | "So, you want to travel to", page titles | Barlow Condensed | 1rem | 1.25rem (20px) | 1.75rem (28px) | uppercase, `tracking: 0.15em` |
| `type-nav` | nav links, destination tabs | Barlow Condensed | 1rem (menu) / 0.875rem (tabs) | 0.875rem (14px) | 1rem | uppercase, `tracking: 0.15em` |
| `type-label` | "Avg. distance", "Est. travel time" | Barlow Condensed | 0.875rem | 0.875rem | 0.875rem | uppercase, `tracking: 0.15em`, blue-300 |
| `type-stat` | "384,400 km", "3 days" | Bellefair | 1.75rem (28px) | 1.75rem | 1.75rem | uppercase |
| `type-body` | paragraphs | Barlow | 0.9375rem (15px) | 1rem | 1.125rem (18px) | line-height 1.8, blue-300 |
| `type-explore` | Explore button | Bellefair | 1.125rem (18px) | 2rem (32px) | 2rem | uppercase, blue-900 |

### Spacing & radius
- Page container: two custom properties on `:root` (in `@layer base`): `--page-max: 69.375rem` (1110px content width from the 1440px design) and `--page-gutter: 1.5rem`, `2.5rem` from `md`. `@utility page { width: min(100% - 2 * var(--page-gutter), var(--page-max)); margin-inline: auto; }`. Anything that has to reach the viewport edge (the technology image) reads the same two variables, so the numbers live in one place.
- Spacing scale (Tailwind's 0.25rem step): 0.5rem, 1rem, 1.5rem, 2rem, 2.5rem, 3rem, 4rem, 6rem, 8rem.
- Radii: Explore button, crew dots and technology numbers are `rounded-full`. There are no other radii (the design is all straight lines).
- Shadows: none, except the Explore hover ring (a `box-shadow` spread, see Home).

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries live in **the markup, as Tailwind's responsive variants** (default `rem` breakpoints, all `min-width`): `md:` = `@media (width >= 48rem)`, `lg:` = `@media (width >= 64rem)`. The type presets, `page` and the page backgrounds switch inside their `@utility` rules in `app.css`. The page wrapper is `min-h-dvh overflow-x-clip bg-blue-900 bg-cover bg-center bg-no-repeat` plus the page's `bg-*` utility, laid out as `grid grid-rows-[auto_1fr_auto]` (header, main, attribution).

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Header: logo + hamburger, and the nav is a slide-in `<dialog>` panel from the right. Every page is one centered column. Home: text, then a 144px Explore circle. Destination: 150px planet, tabs, name, text, stats stacked. Crew: text, dots, then the portrait at the bottom. Technology: full-bleed landscape image, a row of 40px numbers, text. Mobile backgrounds. |
| Tablet | `@media (width >= 48rem)` (`md:`) | Header: logo left, and the frosted nav bar reaches the right edge with the links **without numbers**. Pages stay one centered column but larger (type presets step up). Destination: 300px planet, stats side by side. Technology: 56px numbers. Page titles are left-aligned. Tablet backgrounds. |
| Desktop | `@media (width >= 64rem)` (`lg:`), checked against the `1440px` design and `preview.jpg` | Header: 40px from the top, with a 1px `white/25` line from the logo running into the nav bar and the links **with numbers**. Home: two columns (text left, Explore right, bottom-aligned). Destination: planet left, text right, left-aligned. Crew: text left (dots at the bottom), portrait right on the bottom edge. Technology: vertical numbers, text, and the portrait image on the right reaching the viewport edge. Desktop backgrounds. |

Details (≈ estimates; check them at 375 / 768 / 1024 / 1440px):
- **Container:** each page's content uses `page`. Above 1440px the content stays centered while the background still covers the viewport.
- **Header:** mobile `p-6` with a 40px logo (`size-10`). `md:` logo `size-12` with left padding 2.5rem, and the nav bar is `h-24 pl-12 pr-10 gap-12` with no top margin. `lg:` `pt-10`, logo at the container's left edge plus 4rem, nav `pl-30 pr-40 gap-12`. The decorative line is a `<span aria-hidden class="hidden lg:block h-px flex-1 bg-white/25 ml-16 -mr-8 relative z-10">` between the logo and the nav. The nav bar is `bg-white/4 backdrop-blur-2xl`, and each link is the full bar height with a 3px bottom border (transparent → hover `white/50` → current `white`).
- **Mobile menu:** `<dialog>` fixed at the right, `h-dvh w-64 max-h-none m-0 ml-auto bg-white/4 backdrop-blur-2xl backdrop:bg-transparent`. Close button top right (`p-8`), links in a column `pl-8 gap-8 mt-16`, each with a 4px right border (transparent → hover `white/50` → current `white`) and the bold number.
- **Home:** mobile `pt-6 pb-12 gap-20`, text centered `max-w-[33.75rem] mx-auto`. Tablet `md:pt-32 md:gap-40`. Desktop `lg:grid lg:grid-cols-2 lg:items-end lg:pb-32`, text left-aligned, and Explore placed in its column with `lg:justify-self-end`. Explore circle `size-36` mobile / `md:size-68` (272px).
- **Destination:** page title then `grid gap-8`. Mobile: image `size-[150px] mx-auto my-6`, text centered. Tablet: image `md:size-[300px] md:my-12`, text `md:max-w-[32rem] md:mx-auto`, and the stats in a two-column row. Desktop: `lg:grid-cols-2 lg:items-center`, image `lg:size-[30rem]` (480px, slightly larger than the 445px files, acceptable), text column `lg:max-w-[27.8rem] lg:justify-self-end lg:text-left`, tabs `gap-8` left-aligned, and a `border-t border-white/25 pt-6` above the stats.
- **Crew:** mobile: text block, then the dots, then `<img class="h-80 w-auto">` whose bottom fades out (`mask-image: linear-gradient(black 80%, transparent)`) where it meets the page edge. Tablet: text `md:max-w-[32rem] md:mx-auto`, image `md:h-[30rem]`. Desktop: `lg:grid lg:grid-cols-[1fr_auto] lg:grid-rows-[auto_1fr]`, text column centered vertically with the dots at the bottom (`lg:pb-12`). The `<picture>` is a box `lg:relative lg:h-full lg:max-h-[42rem] lg:w-[min(40vw,33rem)] lg:self-end` and the `<img>` is `lg:absolute lg:inset-0 lg:size-full lg:object-contain lg:object-bottom`: an image in normal flow would set the `1fr` row's minimum height and push the page past the viewport, so taking it out of flow lets the row take only the space left and the portrait scale into it, resting on the bottom edge (no scrollbar from 1024 to 1920 wide).
- **Technology:** mobile/tablet: the landscape image is full-bleed (`mx-[calc(-1*var(--page-gutter))] w-[calc(100%+2*var(--page-gutter))]`, `h-64 md:h-[22rem] object-cover`), then the numbers row `justify-center gap-4`, then centered text. Desktop: `lg:grid lg:grid-cols-[auto_1fr_auto] lg:items-center lg:gap-10 xl:gap-16`, a vertical number column (`gap-8`, 80px circles), text `lg:max-w-[30rem] lg:text-left`, and the portrait image `lg:w-[min(40vw,38rem)] lg:mr-[calc(-1*max(var(--page-gutter),(100vw_-_var(--page-max))/2))]`: the larger of the gutter and the centered container's side space, so it reaches the right edge at every desktop width.
- **Page title** (`01 Pick your destination`): `type-eyebrow`, centered on mobile, `md:text-left`, with the number in bold `white/25` and `mr-6`.

## 8. Components
### App (`App.svelte`)
- **Purpose:** the page shell and route → page mapping.
- **Structure:** `<a href="#main" class="sr-only focus:not-sr-only …">Skip to content</a>`, then `<div class="… {BG[router.route.page]}">` → `<Header />`, `<main id="main" tabindex="-1">` with `{#key page}<div in:fade={motion(300)}>…</div>{/key}`, and `<footer>` with the attribution. Inside the key block an `{#if route.page === 'home'}<HomePage />{:else if route.page === 'destination'}<DestinationPage tab={route.tab} />…{/if}` chain picks the page. A dynamic `<Page />` would need one prop type for all four pages, but Home has no `tab`; the `{#if}` lets TypeScript narrow the `Route` union so `route.tab` only exists in the tabbed branches. `BG` is a literal map `{ home: 'bg-home', destination: 'bg-destination', … }`, so Tailwind sees the full class names.
- **Skip link:** `#main` would change the hash and the router would read it as a route, so the link calls `preventDefault()` and focuses `<main>` instead.
- **Effects:** an `$effect` on `router.route` sets `document.title`. Another `$effect` on `router.route.page` (skipping the first run) waits for `tick()`, then focuses the new page's `<h1>` (`tabindex="-1"`) and scrolls to the top, so keyboard and screen-reader users land on the new page.
- **Content:** attribution, worded as in `intermediate/to-do-app` ("Challenge by Frontend Mentor. Coded by joseriosdev | Thank you Jesus my LORD!"), `text-xs text-white/50 text-center py-2`.

### Header (`Header.svelte`)
- **Purpose:** brand and navigation.
- **Structure:** `<header class="flex items-center …">` → `<a href="#/" aria-label="Space tourism home"><img src={logo} alt="" width="48" height="48"></a>`, the decorative line (`lg` only), `<nav aria-label="Main" class="hidden md:flex …"><NavLinks variant="bar" /></nav>`, `<button class="md:hidden ml-auto" aria-label="Open menu" aria-haspopup="dialog" onclick={() => dialog.showModal()}><img src={hamburger} alt=""></button>`, and `<dialog bind:this={dialog} aria-label="Menu" class="md:hidden …">` containing `<button aria-label="Close menu" onclick={() => dialog.close()}><img src={close} alt=""></button>` and `<nav aria-label="Main mobile"><NavLinks variant="menu" onnavigate={() => dialog.close()} /></nav>`.
- **Behavior:** `showModal()` makes the rest of the page inert, traps focus, closes on Escape and returns focus to the hamburger when closed, all native. Close on link click (`onnavigate`) and on a click outside the panel (`onclick` on the dialog where `event.target === dialog`, i.e. the backdrop). If the window grows to `md` while it is open, close it from a `matchMedia('(width >= 48rem)')` change listener in an `$effect`. Otherwise the page would stay inert behind a hidden dialog.
- **Content:** logo, links from `PAGES`, hamburger and close icons.
- **States:** the hamburger and close icons drop to 75% opacity on hover. Focus-visible uses the global white outline.

### NavLinks (`NavLinks.svelte`)
- **Props:** `variant: 'bar' | 'menu'`, `onnavigate?: () => void`.
- **Structure:** `<ul>` with one `<li>` per entry of `PAGES` (`[{ id: 'home', number: '00', label: 'Home' }, …]`): `<a href="#/{id}" aria-current={router.route.page === id ? 'page' : undefined} onclick={onnavigate}><span class="font-bold {variant === 'bar' ? 'hidden lg:inline' : ''}" aria-hidden="true">{number}</span> {label}</a>` (Home's href is `#/`). The number is hidden from screen readers so the names read "Home", "Destination"…
- **States:** border underline (bar) / right border (menu): transparent → hover `white/50` → `aria-current:border-white`.

### PageTitle (`PageTitle.svelte`)
- **Props:** `number: string`, `text: string`.
- **Structure:** `<h1 tabindex="-1" class="type-eyebrow …"><span aria-hidden="true" class="font-bold text-white/25 mr-6">{number}</span>{text}</h1>`.

### TabList (`TabList.svelte`)
- **Purpose:** one accessible tablist for the three tabbed pages, with the look passed in.
- **Props:** `label: string`, `items: { slug: string; name: string }[]`, `selected: string`, `idPrefix: string` (e.g. `destination`), `orientation?: 'horizontal' | 'vertical'` (pass a value that follows the layout, see Technology), `onselect: (slug: string) => void`, `class` (list layout), `tabClass` (every button's look, with `aria-selected:` for the selected one), `tabContent: Snippet<[{ item: T, index, selected: boolean }]>`. The component is generic over `T extends { slug: string; name: string }`, so the snippet receives the page's own item type. The snippet prop is not called `tab`: inside a page, `{#snippet tab()}` would declare a local `tab` that shadows the page's `tab` prop.
- **Structure:** `<div role="tablist" aria-label={label} aria-orientation={orientation} class={listClass}>` with one `<button type="button" role="tab" id="{idPrefix}-tab-{slug}" aria-selected={…} aria-controls="{idPrefix}-panel" tabindex={selected ? 0 : -1} class={tabClass} onclick={() => onselect(slug)} onkeydown={(e) => handleKey(e, index)}>{@render tabContent({ item, index, selected })}</button>` per item (the key handler sits on each button, not on the tablist, which would need its own `tabindex`). Button refs: `const buttons: HTMLButtonElement[] = $state([])` with `bind:this={buttons[index]}`. The page renders the panel: `<div role="tabpanel" id="{idPrefix}-panel" aria-labelledby="{idPrefix}-tab-{selected}" tabindex="0">`.
- **Behavior** (`handleKey`): `const i = nextTabIndex(event.key, currentIndex, items.length)`. If it isn't `null`: `preventDefault()`, `onselect(items[i].slug)`, then focus that button (refs collected with `bind:this` into an array). Activation is automatic: the arrow key both moves focus and changes the tab. That's acceptable because the panels are static and switch instantly.

### HomePage (`HomePage.svelte`)
- **Structure:** `<section aria-labelledby="home-title" class="page …">` → `<div>`: `<h1 id="home-title" tabindex="-1"><span class="block type-eyebrow text-blue-300">So, you want to travel to</span><span class="block type-hero text-white">Space</span></h1>`, `<p class="type-body">…</p>`; then `<a href="#/destination" class="type-explore grid place-items-center rounded-full bg-white …">Explore</a>`.
- **Content:** "So, you want to travel to" / "Space" / "Let’s face it; if you want to go to space, you might as well genuinely go to outer space and not hover kind of on the edge of it. Well sit back, and relax because we’ll give you a truly out of this world experience!" / "Explore".
- **States:** Explore hover/focus-visible shows a ring: the color is set once with `shadow-white/10`, and the variants only change the size: `shadow-[0_0_0_0] hover:shadow-[0_0_0_3rem] md:hover:shadow-[0_0_0_5.5rem]` (same for `focus-visible:`), with `motion-safe:transition-shadow motion-safe:duration-500`.

### DestinationPage (`DestinationPage.svelte`)
- **Prop:** `tab: string` (a valid slug, guaranteed by `parseRoute`). `const item = $derived(findBySlug(content.destinations, tab))` (same pattern on Crew and Technology).
- **Structure:** `<section aria-labelledby="destination-title">` → `<PageTitle number="01" text="Pick your destination" />`, `<picture><source srcset={item.images.webp} type="image/webp"><img src={item.images.png} alt="" width="445" height="445"></picture>` (decorative: the name is right next to it), `<TabList label="Destinations" idPrefix="destination" …>` with a snippet `{item.name}` styled `type-nav text-blue-300 pb-3 border-b-[3px] border-transparent hover:border-white/50 aria-selected:text-white aria-selected:border-white` (the classes go on the button via a `class` prop or a wrapper span), then the panel: `<h2 class="type-heading-1">{item.name}</h2>`, `<p class="type-body">{item.description}</p>`, `<dl class="… border-t border-white/25">` with two `<div><dt class="type-label">Avg. distance</dt><dd class="type-stat">{item.distance}</dd></div>` and "Est. travel time" / `{item.travel}`.
- **Transitions:** the panel content and the image are wrapped in `{#key tab}` with `in:fade` (duration 0 when `prefersReducedMotion.current`).

### CrewPage (`CrewPage.svelte`)
- **Prop:** `tab` (crew slug = slugified role).
- **Structure:** `<section aria-labelledby="crew-title">` → `<PageTitle number="02" text="Meet your crew" />`, panel: `<p class="type-heading-3 text-white/50">{item.role}</p>`, `<h2 class="type-heading-2">{item.name}</h2>`, `<p class="type-body">{item.bio}</p>`; then `<TabList label="Crew members" idPrefix="crew" …>` with a snippet that draws a dot (`size-2.5 lg:size-3.75 rounded-full bg-white/17 hover:bg-white/50`, selected `bg-white`) plus `<span class="sr-only">{item.name}, {item.role}</span>` for the accessible name; then `<picture>` (webp + png) `<img alt={item.name} …>` (the portrait is content: it shows the person).
- **Order:** in the DOM the panel comes before the tablist, as in the design (the dots sit under the bio). This is allowed (the tabs are linked by `aria-controls`), and the visual and keyboard orders still match.

### TechnologyPage (`TechnologyPage.svelte`)
- **Prop:** `tab` (technology slug).
- **Structure:** `<section aria-labelledby="technology-title">` → `<PageTitle number="03" text="Space launch 101" />`, `<picture><source media="(width >= 64rem)" srcset={item.images.portrait}><img src={item.images.landscape} alt={item.name} …></picture>` (one element, so the browser downloads only the image the current layout needs), `<TabList label="Technologies" idPrefix="technology" orientation={isDesktop ? 'vertical' : 'horizontal'} …>` with a snippet `<span aria-hidden="true">{index + 1}</span><span class="sr-only">{item.name}</span>` styled `type-heading-3 grid place-items-center size-10 md:size-14 lg:size-20 rounded-full border border-white/25 hover:border-white aria-selected:bg-white aria-selected:text-blue-900`, and the panel: `<p class="type-heading-3 text-white/50">The terminology…</p>`, `<h2 class="type-heading-2">{item.name}</h2>`, `<p class="type-body">{item.description}</p>`.
- **`isDesktop`:** a `MediaQuery` from `svelte/reactivity` (`new MediaQuery('width >= 64rem')`), only used for `aria-orientation`. Layout is CSS only.
- **Order:** in the DOM: title, image, tablist, panel. On desktop the image moves to the last grid column with `lg:order-last`.

## 9. Behavior & logic
### Types (`src/lib/types.ts`)
```ts
export type PageId = 'home' | 'destination' | 'crew' | 'technology';
export type TabbedPage = Exclude<PageId, 'home'>;
export type Route = { page: 'home' } | { page: TabbedPage; tab: string };
export type Tabs = Record<TabbedPage, string[]>;                  // slugs in data order
export type Destination = RawData['destinations'][number] & { slug: string };
export type CrewMember = RawData['crew'][number] & { slug: string };
export type Technology = RawData['technology'][number] & { slug: string };
export type Content = { destinations: Destination[]; crew: CrewMember[]; technology: Technology[]; tabs: Tabs };
```
`RawData` is `typeof import('../data/data.json')`, so the types follow the JSON file.

### Slugs (`src/lib/slug.ts`)
- `slugify(text: string): string`: trim, lowercase, replace every run of non-`[a-z0-9]` characters with `-`, and strip leading/trailing `-`. `'Launch vehicle'` → `launch-vehicle`, `'Mission Specialist'` → `mission-specialist`, `'  Europa! '` → `europa`.
- `findBySlug<T extends { slug: string }>(items: readonly T[], slug: string): T`: the item with that slug, or `items[0]`. It makes the `parseRoute()` guarantee explicit at the lookup, so a page given a bad slug shows the first item instead of crashing. It lives here (no imports) so `routes.ts` can use it without loading `data.json`.

### Content (`src/lib/content.ts`)
- `buildContent(raw: RawData): Content`: adds a `slug` to every item (destinations and technology from `name`, crew from **`role`**, matching the starter's page names `crew-commander`, `crew-pilot`…). It also returns `tabs = { destination: [...], crew: [...], technology: [...] }` in data order. It doesn't mutate `raw`.
- `export const content = buildContent(raw)`: the one instance the components import.
- Resulting slugs: destination `moon, mars, europa, titan`; crew `commander, mission-specialist, pilot, flight-engineer`; technology `launch-vehicle, spaceport, space-capsule`.

### Routes (`src/lib/routes.ts`)
- `PAGES`: `[{ id: 'home', number: '00', label: 'Home' }, { id: 'destination', number: '01', label: 'Destination' }, { id: 'crew', number: '02', label: 'Crew' }, { id: 'technology', number: '03', label: 'Technology' }]`.
- `parseRoute(hash: string, tabs: Tabs): Route`:
  1. Strip a leading `#` and `/`, split on `/`, drop empty segments, and lowercase the rest (`'#/Crew/Pilot/'` → `['crew', 'pilot']`).
  2. No segments, or a first segment that isn't a tabbed page (`'home'`, `'mars-base'`, …) → `{ page: 'home' }`.
  3. Tabbed page: the second segment if it is in `tabs[page]`, otherwise `tabs[page][0]` (a missing or unknown tab falls back to the first). Extra segments are ignored.
- `toHash(route: Route): string`: `{ page: 'home' }` → `'#/'`, otherwise `'#/' + page + '/' + tab`.
- **Canonical URL:** after parsing, if `toHash(route) !== location.hash`, the router rewrites the address with `history.replaceState`, so `#/crew` becomes `#/crew/commander` and `#/destination/pluto` becomes `#/destination/moon`, without adding a history entry. An empty hash on first load becomes `#/`.

### Tabs keyboard (`src/lib/tabs.ts`)
- `nextTabIndex(key: string, current: number, count: number): number | null`: `ArrowRight` / `ArrowDown` → next, wrapping to 0; `ArrowLeft` / `ArrowUp` → previous, wrapping to `count - 1`; `Home` → 0; `End` → `count - 1`; any other key → `null` (the event is left alone). Accepting both arrow pairs in every orientation is simpler and still matches the APG.

### Router (`src/lib/router.svelte.ts`)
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
    if (replace) { history.replaceState(history.state, '', toHash(route)); this.route = route; }
    else location.hash = toHash(route);           // fires hashchange → route updated there
  }
  #canonicalise() {
    const hash = toHash(this.route);
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  }
}
export const router = new Router();
```
- Page links are plain `<a href="#/crew">`: the browser changes the hash, pushes history and fires `hashchange`. No click handler is needed, and middle-click / "open in new tab" work.
- Tabs call `router.go({ page, tab }, { replace: true })`, and `replaceState` doesn't fire `hashchange`, so `go` sets `route` itself.
- Back/Forward fire `hashchange` and go through the same parsing.

### Document title
Set in `App.svelte`: Home → "Space tourism"; other pages → "Destination: Mars | Space tourism", "Crew: Douglas Hurley | Space tourism", "Technology: Spaceport | Space tourism".

### Motion
Page and tab changes fade in (`svelte/transition` `fade`, 300ms page / 200ms tab). The duration is `0` when `prefersReducedMotion.current` (from `svelte/motion`) is true. Hover color/border changes use `motion-safe:transition-colors`.

## 10. Assets
| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `favicon-32x32.png` | `public/` | `index.html` | linked with a relative `./` path |
| `logo.svg` | `src/assets/shared/` | `Header.svelte` | imported, `<img alt="">` inside the home link (48×48) |
| `icon-hamburger.svg` | `src/assets/shared/` | `Header.svelte` | imported, `<img alt="">` in the labelled button (24×21) |
| `icon-close.svg` | `src/assets/shared/` | `Header.svelte` | imported, `<img alt="">` in the labelled button (20×21) |
| `background-{home,destination,crew,technology}-{mobile,tablet,desktop}.jpg` | `src/assets/backgrounds/` | `@utility bg-*` in `app.css` | `background-size: cover`, switched at `md` / `lg` |
| `image-{moon,mars,europa,titan}.{png,webp}` | `public/assets/destination/` | `DestinationPage.svelte` (via `data.json`) | 445×445, `<picture>` webp first |
| `image-{douglas-hurley,mark-shuttleworth,victor-glover,anousheh-ansari}.{png,webp}` | `public/assets/crew/` | `CrewPage.svelte` (via `data.json`) | varying sizes (433-575 wide, 602-700 tall), shown by height |
| `image-{launch-vehicle,spaceport,space-capsule}-{landscape,portrait}.jpg` | `public/assets/technology/` | `TechnologyPage.svelte` (via `data.json`) | landscape 768×310 (mobile/tablet), portrait 515×527 (desktop) |
| `data.json` | `src/data/` | `content.ts` | unchanged copy, un-ignored in `.gitignore` |
| Bellefair, Barlow, Barlow Condensed | Google Fonts CDN | `index.html` | not self-hosted |
| `preview.jpg`, starter `*.html`, `README*.md`, `AGENTS.md`, `CLAUDE.md`, starter `.gitignore` | not copied | n/a | reference only |

## 11. Tests
Runner: Vitest + Playwright (Chromium). Files: `src/lib/*.test.ts`, `tests/e2e/space-tourism.spec.ts`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `slugify` | `'Launch vehicle'`, `'Mission Specialist'`, `'  Europa! '` | `launch-vehicle`, `mission-specialist`, `europa` |
| 2 | `buildContent` | the real `data.json` | `tabs.destination` = `['moon','mars','europa','titan']`, `tabs.crew` = `['commander','mission-specialist','pilot','flight-engineer']`, `tabs.technology` = `['launch-vehicle','spaceport','space-capsule']`; `crew[2].slug === 'pilot'`; the raw object has no `slug` (not mutated) |
| 3 | `parseRoute` | `''`, `'#'`, `'#/'`, `'#/home'`, `'#/mars-base'` | each `{ page: 'home' }` |
| 4 | `parseRoute` | `'#/destination/europa'`; `'#/Crew/Pilot/'` | `{ page: 'destination', tab: 'europa' }`; `{ page: 'crew', tab: 'pilot' }` (case and trailing slash normalized) |
| 5 | `parseRoute` | `'#/crew'`; `'#/destination/pluto'`; `'#/technology/spaceport/extra'` | `commander` (first tab); `moon` (unknown tab → first); `spaceport` (extra segment ignored) |
| 6 | `toHash` | `{ page: 'home' }`; `parseRoute('#/crew', tabs)` | `'#/'`; `'#/crew/commander'` (the canonical form) |
| 7 | `nextTabIndex` | count 4: `('ArrowRight', 3)`, `('ArrowLeft', 0)`, `('ArrowDown', 1)`, `('Home', 2)`, `('End', 0)`, `('Enter', 1)` | `0`, `3`, `2`, `0`, `3`, `null` |

### Browser tests (1-3)
| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | View each page (navigation) | `goto('/')`; check the h1 contains "Space"; click "Explore"; then click the nav link "Crew"; then `page.goBack()` | after Explore: URL ends with `#/destination/moon`, heading "Pick your destination" visible **and focused**, the "Destination" nav link has `aria-current="page"`, title "Destination: Moon \| Space tourism". After Crew: "Douglas Hurley" visible. After Back: on Destination again |
| 2 | Toggle tabs, kept in the URL | `goto('/#/destination')`; click tab "Titan"; press `ArrowRight`; `page.reload()`; then `goto('/#/technology/spaceport')` | Titan: URL `#/destination/titan`, h2 "Titan", text "1.6 bil. km". ArrowRight wraps to Moon: the "Moon" tab is focused and `aria-selected="true"`, URL `#/destination/moon`. After reload: still Moon. Technology: h2 "Spaceport", the "2" tab selected |
| 3 | Mobile menu and layout | `page.setViewportSize({ width: 375, height: 812 })`; `goto('/')`; click "Open menu"; press `Escape`; open again; click "Technology" in the menu | the dialog opens with 4 links and closes on Escape (focus back on "Open menu"). After the link: dialog closed, URL `#/technology/launch-vehicle`, h2 "Launch vehicle", the image's `currentSrc` contains `landscape`; `document.documentElement.scrollWidth <= 375` (no horizontal scroll) |

## 12. Accessibility
- **Landmarks:** skip link, `<header>`, `<nav aria-label="Main">` (and the menu's nav inside the dialog), `<main id="main">`, `<footer>`.
- **Headings:** one `<h1>` per page (Home: "So, you want to travel to Space"; others: the page title, with the number `aria-hidden`), then an `<h2>` for the selected item's name. Crew role and "The terminology…" are paragraphs above the h2, not headings.
- **Images:** planets are decorative (`alt=""`, the name is the heading next to them). Crew portraits get the person's name and technology photos get the technology's name (content). Backgrounds are CSS. Logo, hamburger and close `<img>` have `alt=""` because their link or button carries the label.
- **Navigation:** `aria-current="page"` on the current page link. After a page change, focus moves to the new `<h1>` (`tabindex="-1"`, no visible outline on programmatic focus: `focus:outline-none` but keep `focus-visible`) and `document.title` changes, so screen readers announce the new page.
- **Tabs:** `role="tablist"` with `aria-label`, `role="tab"` buttons with `aria-selected`, `aria-controls` and a roving `tabindex`, and `role="tabpanel"` with `aria-labelledby` and `tabindex="0"`. Arrow keys / Home / End move between tabs. Crew dots and technology numbers get a visually hidden name (the dot has no visible text, and the number keeps its visible "1" in the name).
- **Mobile menu:** native modal `<dialog>`, which provides the focus trap, Escape, an inert background and focus return. Open/close buttons have `aria-label`s, and the open button has `aria-haspopup="dialog"`.
- **Focus:** `@layer base { :focus-visible { outline: 2px solid var(--color-white); outline-offset: 4px; } }`, white on the dark design everywhere. On the white Explore button, the ring shadow also shows on `focus-visible`.
- **Contrast:** blue-300 on blue-900 ≈ 13:1, white ≈ 19:1, and `white/50` text ≈ 5:1 on the dark background, which passes AA. Text sits on the darker parts of the photos, so check it at every breakpoint and add a subtle dark overlay to the background if a photo area makes text hard to read.
- **Motion:** fades are turned off with `prefers-reduced-motion`, and hover transitions are `motion-safe:` only.
- **Zoom / reflow:** works at 320px wide and at 200% zoom without horizontal scroll (`overflow-x-clip` only hides the full-bleed image bleed).

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `intermediate` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab:
```json
{
  "url": "./intermediate/space-tourism/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/x8skdsukkmwiwxejthio.jpg",
  "name": "Space Tourism Website",
  "title": "SVELTE - TS - TAILWIND",
  "subtitle": ""
}
```
And a matching row at the top of the Intermediate table in the root `README.md`:
```markdown
| Space Tourism Website | Svelte · TypeScript · Tailwind | [Code](docs/intermediate/space-tourism/) · [Live](https://josechallenges.netlify.app/intermediate/space-tourism/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches `preview.jpg` (desktop home) and the design system at 1440px, and follows the mobile (375px) and tablet (768px) layouts in section 7
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented (nav hover/current, tab hover/selected for all three tab styles, Explore ring, menu open/close, focus-visible)
- [ ] All user stories in section 3 work, including deep links, reload and Back/Forward
- [ ] Accessible: keyboard operable (tabs with arrow keys, menu with Escape), visible focus, focus moves to the new page heading, valid semantic HTML
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors (`npm run check` has no errors or warnings; the build has no errors)
- [ ] Works when served with `npx serve docs` from its sub-path `/intermediate/space-tourism/dist/`, including deep links such as `…/dist/#/crew/pilot`, with no broken image or background paths
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); the JSON config files and `src/data/data.json` are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in the Intermediate tab) and README updated

## 15. Assumptions
1. **Design source:** no design images or style guide in the starter. Colors, fonts and the type scale come from the challenge's published design system, and the desktop home from `preview.jpg`. The mobile/tablet layouts and every "≈" measurement are estimates to check against the Figma file if available.
2. **Routes:** Home is `#/` (an unknown or missing page also goes Home). A tabbed page without a tab, or with an unknown one, opens its first tab. No 404 page.
3. **Crew URL slugs** come from the role (`#/crew/commander`), matching the starter's page names, not from the person's name.
4. **History:** page changes push an entry and tab changes replace it (decision in section 4).
5. **Tabs activation:** automatic (arrow keys switch the content), not manual.
6. **Planet images** are shown at 480px on desktop, slightly upscaled from the 445px files, as in the design.
7. **Technology image:** portrait from `lg` (64rem), landscape below, via `<picture media>`.
8. **Mobile menu** is a modal `<dialog>` (it covers part of the page), unlike the disclosure menu in `url-shortening-api`.
9. **Attribution footer:** kept (as in `intermediate/to-do-app`), small and `white/50` at the bottom of every page.
10. **Transitions:** short fades for page and tab changes (not in the static design), turned off with reduced motion.

## 16. Implementation plan
Tickets: 1 · single ticket. The four pages share the header, the router and the tab component, and no page is useful on the live site without the others, so the work is one ticket of 9 steps (slightly over the usual 8 rather than splitting it into tickets that would ship a half-built site). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Space tourism multi-page site with hash routing
- **Done when:** every user story in section 3 works and every acceptance criterion in section 14 is checked.
- **Depends on:** none
- **Branch:** `feature/space-tourism`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `space tourism: scaffold svelte ts with tailwind, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts`, `tsconfig.*.json`, `package.json` scripts, `.oxlintrc.json`, `playwright.config.ts`, `index.html` (title, favicon, fonts), `public/` (favicon + content images), `src/assets/`, `src/data/data.json`, root `.gitignore` | `npm run dev` shows an empty page with no console errors; `npm run build` writes `dist/index.html` and `dist/assets/destination/…`; `npm run lint` and `npm run check` run clean; the three `git check-ignore` checks print the expected rules |
| T1.2 | `space tourism: slugs, content mapping, route parsing and tab keys with unit tests` | `src/lib/types.ts`, `slug.ts`, `content.ts`, `routes.ts`, `tabs.ts`, the four `*.test.ts` | `npm run test:run` passes all 7 unit tests; `npm run check` clean (the `data.json` import is typed) |
| T1.3 | `space tourism: theme tokens, hash router, page shell and header with mobile menu` | `src/app.css` (`@theme`, `type-*`, `page`, `bg-*`, base focus), `router.svelte.ts`, `App.svelte`, `Header.svelte`, `NavLinks.svelte`, `PageTitle.svelte`, four page files with only their h1 | the nav links change the hash, the background, the h1 and the title; `aria-current` follows the page; `#/crew` becomes `#/crew/commander`; Back/Forward work; `bg-red-500` (a default Tailwind color) generates nothing; the hamburger opens the dialog at 375px, Escape closes it and focus returns; the bar shows numbers only at `lg` |
| T1.4 | `space tourism: home page with explore button` | `HomePage.svelte` | matches `preview.jpg` at 1440px; centered column at 768 and 375px; the Explore ring shows on hover and focus; Explore opens `#/destination/moon` and focus lands on its h1 |
| T1.5 | `space tourism: tab list component and destination page` | `TabList.svelte`, `DestinationPage.svelte` | clicking each planet updates the URL, image, name, text and stats; arrow keys / Home / End move between tabs and wrap; reload keeps the tab; Back leaves the page (not through every tab); layouts at 375 / 768 / 1440px |
| T1.6 | `space tourism: crew page with dot tabs` | `CrewPage.svelte` | the dots switch the member (role, name, bio, portrait) and the URL (`#/crew/mission-specialist`…); the dot hover is `white/50`; the screen reader name of each dot is the person; the portrait sits on the bottom edge at `lg` and fades at the bottom on mobile |
| T1.7 | `space tourism: technology page with numbered tabs and responsive images` | `TechnologyPage.svelte` | the numbers switch the content and the URL; the active number is white with dark text; the landscape image is full-bleed below `lg` and the portrait reaches the right edge at 1440px (DevTools Network: only one of the two images loads); the vertical tablist reports `aria-orientation="vertical"` at `lg` |
| T1.8 | `space tourism: transitions, responsive and accessibility polish plus playwright tests` | components touched for fixes, `tests/e2e/space-tourism.spec.ts` | every page at 320 / 375 / 768 / 1024 / 1440px without horizontal scroll; fades off with reduced motion (DevTools → Rendering → emulate); keyboard-only run through skip link, nav, every tablist and the menu; `npm run test:e2e` passes all 3 tests |
| T1.9 | `space tourism: build, showcase card and readme row` | `dist/`, `docs/assets/rawProjectsData.json`, `README.md` | `npm run build` clean; `npx serve docs` → the card is first in the Intermediate tab and opens `/intermediate/space-tourism/dist/`; a deep link `…/dist/#/crew/pilot` opens the pilot directly with all images and backgrounds |
