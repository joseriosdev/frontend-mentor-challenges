# junior_sunnyside_agency_landing_page

> Frontend Mentor challenge · Level: **Junior** · Tech: **Angular (TypeScript, SASS)** · Category: **Build step**

## 1. Overview
A one-page landing site for "Sunnyside", a creative agency. From top to bottom: a header with the logo and navigation over a full-width hero photo ("We are creatives" plus a down arrow), two alternating image/text feature rows with "Learn more" links, two service tiles (Graphic Design, Photography) with their text over the photo, three client testimonials, a four-photo gallery strip and a mint footer with links and social icons. The page is mostly layout and styling work. The only interactive part is the mobile navigation: below the tablet breakpoint the links hide behind a hamburger button that opens a white dropdown panel.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-7): scaffold the Angular app with SCSS, install the test and lint tools, download Chromium, point the build at `dist/` and the SASS include path at `src/styles/`. You do this once, and afterwards every command runs from a known setup.
2. **Develop** (rows 8-9): generate the components with the CLI and run `npm start` for live reload. Work from the top of the page down, mobile layout first, and add the `min-width` rules after the mobile layout is done.
3. **Test** (rows 10-11, 13): lint, then unit-test the menu reducer and the content helpers while you write them. Run the Playwright tests against the real build once the page is done. Lint and unit tests are fast and catch mistakes early; the browser tests check the menu and the image swaps in a real browser.
4. **Build** (row 12): a production build into `dist/` with a relative base href. Netlify serves only this folder, so it gets committed.
5. **Verify** (rows 14-15): serve the whole `docs/` folder, open the card's sub-path and check that every image loads. Then check that `.gitignore` commits exactly the right files.

### Data flow
`content.ts (typed constants) → App template @for → presentational components (inputs) → HTML`. There is no remote data and nothing is persisted.
`hamburger click / Escape / nav link click / viewport ≥ 48rem → MenuStore.dispatch(action) → menuReducer(isOpen, action) (pure) → isOpen signal → SiteHeader: [class.is-open], aria-expanded, icon`.

### Patterns used
- **Content as data:** the copy, image paths and alt texts live in `core/content.ts`, and the templates only render them. Feature rows, service tiles, testimonials, gallery items and nav links are arrays rendered with `@for`.
- **Presentational components:** `FeatureBlock`, `ServiceCard`, `ResponsiveImage` and `Logo` only take `input()`s. They don't know where their data comes from.
- **Reducer (pure state transition):** `menuReducer(isOpen, action)` decides every menu change. It has no DOM and no Angular, so it can be unit-tested.
- **Signal store in a service:** `MenuStore` holds `isOpen = signal(false)` and exposes `dispatch()`. The header reads it, and a `matchMedia` listener feeds it.
- **Design tokens in two layers:** colors and fonts are CSS custom properties, which exist at runtime. Breakpoints are SASS variables used through a `mq()` mixin, because media queries can't read custom properties.
- **Art direction with `<picture>`:** each photo has a mobile and a desktop file (different crops), and `<source media>` picks one.

### Things to practise
- SASS with Angular: the `@use` module system, partials, a breakpoint mixin, `stylePreprocessorOptions.includePaths`, and global vs component-scoped styles (`:host`).
- Mobile-first layout with CSS Grid (2×2 gallery → 4 columns, stacked rows → 2 columns with `order`).
- Angular standalone components with signal `input()`, `computed()` and a store service.

## 3. User stories
- [ ] Users should be able to view the optimal layout for the site depending on their device's screen size (320px up to large screens)
- [ ] Users should be able to see hover states for all interactive elements on the page
- [ ] (implied) On mobile, users should be able to open and close the navigation menu with the hamburger button, close it with `Escape`, and have it close when they pick a link
- [ ] (implied) Users should see a visible focus state on every link and button, and be able to use the whole page with the keyboard
- [ ] (implied) Users should get the photo crop meant for their screen size (mobile vs desktop images)

## 4. Tech stack & project setup
- **Tech:** Angular (latest CLI, v22 as in `intermediate/calculator-app`), TypeScript, standalone components, signals (`signal`, `input`, `computed`), zoneless change detection (the CLI default), SCSS. No UI library, no router, no RxJS, no icon library: the starter's SVGs are enough.
- **Decisions:**
  - **Styling:** SCSS (`--style=scss`). Global `src/styles.scss` holds the reset, the base typography, the tokens and shared utility classes (`.visually-hidden`, `.learn-more`). Each component's own `.scss` holds its layout and media queries. Shared SASS partials live in `src/styles/` and are reachable from any component as `@use 'mixins' as *;` through `stylePreprocessorOptions.includePaths`.
  - **Tokens:** colors and font stacks are CSS custom properties in `_tokens.scss`, emitted on `:root`. Breakpoints are a SASS map in `_mixins.scss`, used through `@include mq(md)`.
  - **Logo and social icons:** inlined as SVG with `fill="currentColor"`, so CSS can color them. The logo is white in the header and green in the footer; the icons turn white on hover. `<img src="logo.svg">` can't change the fill, and that is why the SVGs are inlined. The logo is a tiny `Logo` component; the four social icons are inlined in the footer template.
  - **Mobile menu:** one `<nav>` serves both layouts. Below `48rem` it is a dropdown panel, shown when `MenuStore.isOpen()` is true. From `48rem` it is the inline desktop nav, and the toggle button is hidden.
  - **Images:** every photo goes through a `<picture>` (the `ResponsiveImage` component) with the mobile file as the default `<img>` and the desktop file in a `<source media="(min-width: 48rem)">`. Use plain `<img>` with `width`/`height` and `loading="lazy"` (except the hero), not `NgOptimizedImage`, which adds nothing without an image CDN.
  - **Section anchors:** the nav links jump to sections on the same page: About → `#about` (feature rows), Services → `#services` (service tiles), Projects → `#projects` (gallery), Contact → `#contact` (footer).
- **Source location:** `docs/junior/sunnyside-agency-landing-page/`
- **Deploy location:** `docs/junior/sunnyside-agency-landing-page/dist/` (committed), live at `/junior/sunnyside-agency-landing-page/dist/`. Opening `/junior/sunnyside-agency-landing-page/` itself shows the dev `index.html` (a blank page). That is expected.
- **File structure:**
  ```
  docs/junior/sunnyside-agency-landing-page/
  ├── angular.json               # outputPath → dist/, includePaths → src/styles (see Config)
  ├── package.json               # scripts: start, build, test, test:e2e, lint
  ├── package-lock.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.spec.json
  ├── .oxlintrc.json             # Oxlint config
  ├── .editorconfig              # kept from the scaffold
  ├── playwright.config.ts       # testDir tests/e2e, chromium, webServer on 4274
  ├── public/
  │   ├── favicon-32x32.png      # from the starter (replaces the CLI's favicon.ico)
  │   └── images/                # starter photos and arrow icon (section 10), copied to dist/images/
  │       ├── desktop/*.jpg
  │       ├── mobile/*.jpg
  │       ├── image-emily.jpg, image-thomas.jpg, image-jennie.jpg
  │       └── icon-arrow-down.svg, icon-hamburger.svg
  ├── src/
  │   ├── index.html             # <title>, favicon, Barlow + Fraunces font links
  │   ├── main.ts                # bootstrapApplication(App, appConfig)
  │   ├── styles.scss            # @use tokens, reset, base; .visually-hidden, .learn-more, reduced motion
  │   ├── styles/
  │   │   ├── _tokens.scss       # :root custom properties (colors, fonts)
  │   │   ├── _mixins.scss       # $breakpoints map, mq() mixin, focus-ring mixin
  │   │   ├── _reset.scss        # small modern reset
  │   │   └── _base.scss         # body font, headings, links, img
  │   └── app/
  │       ├── app.ts             # page shell; exposes the content constants to the template
  │       ├── app.html           # <app-site-header> + <main> sections in order + <app-site-footer>
  │       ├── app.scss           # :host display block, nothing else
  │       ├── app.config.ts      # providers (zoneless, from the CLI)
  │       ├── core/
  │       │   ├── content.ts             # typed content: NAV_LINKS, FEATURES, SERVICES, TESTIMONIALS, GALLERY; responsiveImage()
  │       │   ├── content.spec.ts        # unit tests 5-7
  │       │   ├── menu.logic.ts          # PURE: MenuAction type, menuReducer()
  │       │   ├── menu.logic.spec.ts     # unit tests 1-4
  │       │   └── menu.store.ts          # @Injectable: isOpen signal, dispatch(), matchMedia listener
  │       ├── layout/
  │       │   ├── site-header/   # logo + toggle button + nav (mobile panel / desktop inline)
  │       │   └── site-footer/   # green logo, links, social icons, attribution
  │       ├── sections/
  │       │   ├── hero/          # title, arrow, header photo
  │       │   ├── feature-block/ # one image/text row; inputs: feature, reversed
  │       │   ├── service-card/  # one photo tile with heading + text over it; input: service
  │       │   ├── testimonials/  # section title + 3 <figure>s
  │       │   └── gallery/       # 4 photos, 2×2 → 1×4
  │       └── shared/
  │           ├── logo/          # inline SVG, fill="currentColor"
  │           └── responsive-image/  # <picture>: mobile <img>, desktop <source>; input: image
  ├── tests/
  │   └── e2e/
  │       └── landing.spec.ts    # the Playwright tests
  └── dist/                      # build output (committed)
  ```
  Each component folder holds `<name>.ts`, `<name>.html` and `<name>.scss` (no `.spec.ts`: generated with `--skip-tests`).
- **Config:**
  - `angular.json` → `projects.sunnyside-agency-landing-page.architect.build.options`:
    - `"outputPath": { "base": "dist", "browser": "" }`, so the files land directly in `dist/`, not in `dist/sunnyside-agency-landing-page/browser/`.
    - `"stylePreprocessorOptions": { "includePaths": ["src/styles"] }`, so components can write `@use 'mixins' as *;` instead of `../../../styles/mixins`.
    - Check that the budgets don't fail the build: the `anyComponentStyle` budget (4 kB warning / 8 kB error by default) should be fine; raise it only if a real build fails.
  - Relative base href: `"build": "ng build --base-href ./"` in `package.json`, so the hashed JS/CSS and the `images/...` paths load from `/junior/sunnyside-agency-landing-page/dist/`. Image paths in templates and SCSS are **relative** (`images/mobile/...`, never `/images/...`).
  - No router, so the relative base href has no routing side effects, and `#about`-style anchors work as plain in-page links.
  - Unit tests: `ng test` only picks up `src/**/*.spec.ts`, so the Playwright files in `tests/e2e/` never run in it (and Playwright's `testDir` is `tests/e2e`).
  - `package.json` scripts: `"start": "ng serve"`, `"build": "ng build --base-href ./"`, `"test": "ng test --watch=false"`, `"test:e2e": "playwright test"`, `"lint": "oxlint"`.
  - `.oxlintrc.json`: `"plugins": ["typescript", "import", "unicorn", "oxc"]`, `"categories": { "correctness": "error" }`, `"env": { "builtin": true, "browser": true }`, `"ignorePatterns": ["dist/**", ".angular/**", "test-results/**", "playwright-report/**"]`.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4274'`, `webServer: { command: 'npm run build && npx serve dist -l 4274', url: 'http://localhost:4274', reuseExistingServer: !process.env['CI'], timeout: 180_000 }`. Use port 4274, not 4173 or the calculator's 4273: a server for another project left running on those ports would be reused by mistake.
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `/dist`); all rules live in the root `.gitignore`.
  - Delete the generated `README.md`, the `.vscode/` folder and `public/favicon.ico`.
  - Replace the demo content of `app.html` and `app.scss` (the Angular welcome page) with the real shell.
  - Delete `src/app/app.spec.ts` (it tests the demo title and would count against the 7 unit tests).
- **Assets:** files in `public/` are copied as-is to the root of `dist/`. Copy the starter's `images/desktop/`, `images/mobile/`, the three avatars, `icon-arrow-down.svg` and `icon-hamburger.svg` into `public/images/` (same sub-folders), and `images/favicon-32x32.png` into `public/`. **Rename** `mobile/image-gallery-sugar-cubes.jpg` to `mobile/image-gallery-sugarcubes.jpg` while copying, so that it matches the desktop name and `responsiveImage('gallery-sugarcubes')` builds both paths. `logo.svg` and the four `icon-<social>.svg` files are not copied: their paths are inlined (section 10). Fonts come from Google Fonts.
- **.gitignore rules** (add to the root `.gitignore`; `.angular/` and the Playwright report folders are already there):
  ```gitignore
  # sunnyside-agency-landing-page (Angular + SASS): keep config, build output in dist/ is committed
  !docs/junior/sunnyside-agency-landing-page/package.json
  !docs/junior/sunnyside-agency-landing-page/package-lock.json
  !docs/junior/sunnyside-agency-landing-page/angular.json
  !docs/junior/sunnyside-agency-landing-page/tsconfig*.json
  !docs/junior/sunnyside-agency-landing-page/.oxlintrc.json
  ```
  Verify from the repo root. Read the printed rule (`!` means the file is committed), not the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/junior/sunnyside-agency-landing-page/angular.json` → prints the `!docs/junior/sunnyside-agency-landing-page/angular.json` rule.
  - `git check-ignore -v --no-index docs/junior/sunnyside-agency-landing-page/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/junior/sunnyside-agency-landing-page/dist/index.html` → prints nothing (not ignored, so it is committed).
  - `git check-ignore -v --no-index docs/junior/sunnyside-agency-landing-page/.angular/cache/x` → prints `.angular/` (ignored).

## 5. Commands
Node.js 24 LTS assumed (any version the current Angular CLI supports).

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npx @angular/cli@latest new sunnyside-agency-landing-page --style=scss --ssr=false --skip-git --ai-config=none` | `docs/junior/` | Scaffolds the Angular app with SCSS component styles. `--ssr=false` because Netlify serves static files; `--skip-git` because the app lives inside this repo; `--ai-config=none` skips the AI-tools prompt (drop the flag if your CLI version doesn't know it). Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/junior/sunnyside-agency-landing-page/` | Installs the dependencies into `node_modules/` (git-ignored), including `sass`, which the CLI added for `--style=scss`. The CLI usually ran it already; running it again does no harm. |
| 3 | `npm install -D @playwright/test serve oxlint` | `docs/junior/sunnyside-agency-landing-page/` | Installs Playwright (browser tests), `serve` (the static server for the built `dist/`) and Oxlint (the linter). |
| 4 | `npx oxlint --init` | `docs/junior/sunnyside-agency-landing-page/` | Creates `.oxlintrc.json`; then add the plugins and `ignorePatterns` from section 4 and the `"lint": "oxlint"` script. |
| 5 | `npx playwright install chromium` | `docs/junior/sunnyside-agency-landing-page/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 6 | Edit `angular.json` and `package.json` scripts | `docs/junior/sunnyside-agency-landing-page/` | Sets `outputPath` to `dist/`, `includePaths` to `src/styles` and the scripts from section 4. Not a command, but it must happen before the first build. |
| 7 | Copy the starter assets into `public/` | `docs/junior/sunnyside-agency-landing-page/` | Copies the photos, avatars, arrow, hamburger and favicon as listed in section 10, with the `sugar-cubes` rename. `/feature load` asks for the starter path. |
| 8 | `npx ng generate component layout/site-header --skip-tests` (same for `layout/site-footer`, `sections/hero`, `sections/feature-block`, `sections/service-card`, `sections/testimonials`, `sections/gallery`, `shared/logo`, `shared/responsive-image`), and `npx ng generate service core/menu.store --skip-tests` | `docs/junior/sunnyside-agency-landing-page/` | Creates each component's `.ts`, `.html` and `.scss` under `src/app/`, plus the menu store. Rename the files to match section 4 if the CLI names them differently. |
| 9 | `npm start` | `docs/junior/sunnyside-agency-landing-page/` | Runs `ng serve`: dev server with live reload at `http://localhost:4200`. SCSS changes recompile on save, so no separate `sass --watch` is needed. |
| 10 | `npm run lint` | `docs/junior/sunnyside-agency-landing-page/` | Runs Oxlint over the TypeScript files and reports likely bugs (unused variables, unreachable code). |
| 11 | `npm test` | `docs/junior/sunnyside-agency-landing-page/` | Runs `ng test --watch=false`: the unit tests in `src/**/*.spec.ts`, once, with the runner the CLI set up (Vitest in current Angular). `npx ng test` keeps watching while you code. |
| 12 | `npm run build` | `docs/junior/sunnyside-agency-landing-page/` | Runs `ng build --base-href ./`: production build into `dist/`, with the SCSS compiled and minified, hashed file names and a relative base href. This is what gets deployed and committed. |
| 13 | `npm run test:e2e` | `docs/junior/sunnyside-agency-landing-page/` | Runs `playwright test`: builds, serves `dist/` on port 4274 and runs the browser tests in Chromium. |
| 14 | `npx serve docs` | repo root | Serves the whole showcase. Open `/junior/sunnyside-agency-landing-page/dist/` (and the card on the Junior tab) to check that the page works from its sub-path, as on Netlify. |
| 15 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path; run it for the four paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Defined once in `src/styles/_tokens.scss` on `:root`. Components use only these names.

| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-red-400` | hsl(7, 99%, 70%) | "Learn more" underline (second feature row) |
| `--color-yellow-500` | hsl(51, 100%, 49%) | "Learn more" underline (first row), mobile menu Contact button |
| `--color-green-800` | hsl(167, 40%, 24%) | "Graphic Design" heading and text |
| `--color-blue-800` | hsl(198, 62%, 26%) | "Photography" heading and text |
| `--color-green-500` | hsl(167, 34%, 41%) | footer logo, links and social icons |
| `--color-grey-950` | hsl(212, 27%, 19%) | headings, "Learn more", testimonial names and quotes, Contact button text |
| `--color-grey-600` | hsl(213, 9%, 39%) | feature body text |
| `--color-grey-550` | hsl(232, 10%, 55%) | mobile menu links |
| `--color-grey-400` | hsl(210, 4%, 67%) | "Client testimonials" title, testimonial roles |
| `--color-white` | hsl(0, 100%, 100%) | header logo, nav links, hero title, Contact button background, footer hover |
| `--color-cream` | hsl(30, 100%, 98%) (estimated, not in the guide) | page and text-block background, mobile menu panel |
| `--color-mint` | hsl(167, 45%, 70%) (estimated, ≈ `#90D4C5`) | footer background |
| `--color-white-25` | hsl(0 100% 100% / 0.25) | Contact button hover background |

"Learn more" underline: the row's color at `25%` opacity by default and `100%` on hover (`color-mix(in srgb, var(--color-yellow-500) 25%, transparent)`, or `hsl(51 100% 49% / 0.25)`).

### Typography
| Token | Value |
| --- | --- |
| Font family (body) | `--font-body: 'Barlow', Arial, sans-serif` |
| Font family (display) | `--font-display: 'Fraunces', Georgia, serif` |
| Google Fonts | `https://fonts.googleapis.com/css2?family=Barlow:wght@600&family=Fraunces:wght@900&display=swap` (plus the two `preconnect` links), in `src/index.html` |
| Weights | Barlow 600 everywhere; Fraunces 900 for the hero title, headings, "Learn more", Contact, section title and names. The style guide also lists Fraunces 700, but no text in the designs needs it (the logo is an SVG), so load `wght@900` only unless a heading looks too heavy next to the design |
| Base size | `18px` body copy (`1.125rem`), line-height `~1.65` (`30px`) |

Sizes (estimated from the designs, mobile → desktop):

| Text | Font | Mobile | Desktop |
| --- | --- | --- | --- |
| Hero "We are creatives" | Fraunces 900, uppercase, white | `40px`, letter-spacing `6px`, two lines | `56px`, letter-spacing `8.75px`, one line |
| Feature heading | Fraunces 900, grey-950 | `32px` / `35px` | `40px` / `48px` |
| Feature body | Barlow 600, grey-600 | `16px` / `26px` | `18px` / `30px` |
| "Learn more" | Fraunces 900, uppercase, grey-950 | `14px`, letter-spacing `1px` | `15px` |
| Service heading | Fraunces 900, green-800 / blue-800 | `28px` | `32px` |
| Service body | Barlow 600, same color | `15px` / `25px` | `15px` / `25px` |
| "Client testimonials" | Fraunces 900, uppercase, grey-400 | `16px`, letter-spacing `4.6px` | `18px`, letter-spacing `5px` |
| Testimonial quote | Barlow 600, grey-950 | `16px` / `28px` | `18px` / `30px` |
| Testimonial name | Fraunces 900, grey-950 | `18px` | `18px` |
| Testimonial role | Barlow 600, grey-400 | `13px` | `13px` |
| Nav links (desktop) | Barlow 600, white | n/a | `18px` |
| Mobile menu links | Barlow 600, grey-550 | `18px` | n/a |
| Contact button | Fraunces 900, uppercase, grey-950 | `18px` (menu) | `15px` |
| Footer links | Barlow 600, green-500 | `18px` | `18px` |

### Spacing & radius
- Spacing scale: `0.5rem`, `1rem`, `1.5rem`, `2rem`, `3rem`, `4rem`, `5rem`, `10rem`.
- Page gutters: `24px` mobile, `40px` desktop (header). Feature text blocks: `64px 24px 72px` padding on mobile; on desktop the text sits vertically centered with `~165px` (`clamp(2rem, 11.5vw, 10.3rem)`) left inset and `max-width: 28rem`.
- Radius: Contact button pill `28px` (desktop `56px` tall × `~146px` wide); avatars `50%`, `72px`; mobile menu panel no radius.
- "Learn more" underline: an `::after` bar `10px` tall, `border-radius: 5px`, behind the lower half of the text (`bottom: 1px`, `inset-inline: -4px`, `z-index: -1` in an `isolation: isolate` link).
- Mobile menu panel: `24px` from each side, `~105px` from the top, `40px` vertical padding, `~32px` gap between items, with a cream right-angle triangle (`~24px`) on its top-right corner pointing up at the hamburger (`clip-path: polygon(...)` on an `::before`). A soft shadow is optional (assumption).
- No shadows elsewhere.

## 7. Layout & responsive behavior (media queries)
Mobile first. Breakpoints are a SASS map in `src/styles/_mixins.scss`:
```scss
$breakpoints: (md: 48rem, lg: 64rem);
@mixin mq($key) { @media (min-width: map.get($breakpoints, $key)) { @content; } }
```
Media queries live in each component's own `.scss` (Angular component styles are scoped, so each one keeps its own rules) through `@include mq(md)`. The global `styles.scss` only holds the base font-size changes. The `<picture>` `media` attribute repeats `(min-width: 48rem)` as a plain string; put it in one `DESKTOP_MEDIA` constant in `content.ts`.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | Header: logo left, hamburger right, `24px` padding, overlaying the hero (`position: absolute`). Hero: `~535px` tall at 375px (mobile header photo, `object-fit: cover`, `object-position: bottom`), title centered in two lines `~140px` from the top, arrow below it. Feature rows stacked: image first, then text, both full width; the text block is centered (`text-align: center`). Service tiles stacked, each photo `~600px` tall (portrait mobile crop) with the text at the bottom. Testimonials: one column, `64px` gap. Gallery: 2×2 grid of squares (`376×376` mobile files). Footer: everything centered, stacked. |
| Tablet | `@include mq(md)` → `@media (min-width: 48rem)` | Hamburger hidden, inline nav shown (About, Services, Projects, white Contact pill). Images switch to the desktop files through `<picture>`. Feature rows become a 2-column grid; the second row puts the image first with `order` (text right), the first keeps text left, image right. Text is left-aligned. Service tiles side by side (2 columns). Testimonials in 3 columns. Gallery in 4 columns (`720×894` desktop files, `aspect-ratio: 720 / 894`). Hero `min-height: clamp(35rem, 55vw, 50rem)`, title on one line. |
| Desktop | `@include mq(lg)` → `@media (min-width: 64rem)`, checked against the `1440px` design | Desktop type sizes from section 6 (heading `40px`, hero title `56px`). Feature text inset grows to `~165px`. Rows are `600px` tall at 1440 (`aspect-ratio` from the `720×600` images drives the height). Header padding `~34px 40px`. Testimonials container `max-width: ~69rem` centered. |

- **Above 1440px:** the full-bleed sections (hero, feature rows, service tiles, gallery) keep stretching edge to edge, and the images scale with them (`object-fit: cover`). The testimonials and the header content are held by `max-width` containers. Check at 1920px that the feature text doesn't drift too far from the edge: the `clamp()` inset caps it.
- **At 320px:** the hero title still fits in two lines (use `clamp(2.25rem, 10vw, 3.5rem)` with the letter-spacing in `em`), and the mobile menu panel keeps its `24px` side margins.
- **Hover styles** go inside `@media (hover: hover)`, so touch devices don't get stuck hover colors.

## 8. Components
### App (`app.ts/.html/.scss`)
- **Purpose:** page shell; renders the sections in order from the content constants.
- **Structure:** `<app-site-header>`, then `<main id="main">` with `<app-hero>`, `<section id="about" aria-label="About us">` with two `<app-feature-block>` (`@for` over `FEATURES`, `[reversed]="$odd"`), `<section id="services" aria-labelledby=...>` holding the two `<app-service-card>` (with a visually hidden `<h2>Our services</h2>`), `<app-testimonials>`, `<app-gallery id="projects">`, then `<app-site-footer id="contact">`.
- **State:** none.

### SiteHeader (`layout/site-header/`)
- **Purpose:** logo, navigation, mobile menu toggle.
- **Structure:** `<header class="site-header">` → `<a href="#main" aria-label="Sunnyside home"><app-logo /></a>`, `<button type="button" class="menu-toggle" [attr.aria-expanded]="menu.isOpen()" aria-controls="primary-nav" (click)="menu.dispatch('toggle')">` with the hamburger `<img alt="">` and a visually hidden label ("Open menu" / "Close menu"), and `<nav id="primary-nav" aria-label="Primary" [class.is-open]="menu.isOpen()">` with a `<ul>` of `NAV_LINKS`; the Contact link has the class `nav__cta`. Every link calls `menu.dispatch('navigate')`. Host listener `(document:keydown.escape)` → `menu.dispatch('escape')`, then focus goes back to the toggle if the menu was open.
- **Content:** logo (white), "About", "Services", "Projects", "Contact"; `icon-hamburger.svg`.
- **States:**
  - Mobile: the panel is hidden (`display: none`) when closed and shown when `.is-open`. Hamburger at `50%` opacity while the menu is open (as in `mobile-menu.jpg`).
  - Desktop links hover: `opacity: 0.7` (not in the designs, assumption).
  - Contact pill: white with grey-950 text; hover → `--color-white-25` background and white text (as in `active-states.jpg`).
  - Mobile menu Contact: yellow-500 background, grey-950 text; hover → `opacity: 0.8` (assumption).
  - Mobile menu links hover: grey-950 (assumption).
  - Focus-visible: `2px` outline in white on the blue hero, in grey-950 inside the cream panel.
- **Responsive notes:** from `md`, the toggle is `display: none`, and the nav is `display: flex` inline at the right, with no panel styling. The header content is capped at `max-width: 90rem`.

### Logo (`shared/logo/`)
- **Purpose:** the "sunnyside" wordmark as inline SVG with `fill="currentColor"` (paste the `path` from the starter's `logo.svg`, `viewBox="0 0 124 24"`).
- **Structure:** `<svg role="img" aria-label="Sunnyside">`; when it sits inside a link that already has a label, the link carries the name and the svg gets `aria-hidden="true"` (input `decorative = input(false)`).
- **States:** inherits `color` from its parent: white in the header, green-500 in the footer.

### Hero (`sections/hero/`)
- **Purpose:** first impression: title, arrow, header photo.
- **Structure:** `<section class="hero" aria-labelledby="hero-title">` → `<h1 id="hero-title">We are creatives</h1>`, the arrow `<img src="images/icon-arrow-down.svg" alt="" width="36" height="114">`, and `<app-responsive-image>` with the header photo as a positioned background layer (`position: absolute; inset: 0; z-index: -1`, `object-fit: cover`, `object-position: bottom center`). The hero photo is not lazy (`loading="eager"`, `fetchpriority="high"`).
- **Content:** "We are creatives"; `image-header.jpg` (mobile `750×1076`, desktop `2880×1600`), alt `""`, because it is decorative: an orange slice in a glass.
- **Responsive notes:** title `~140px` from the top on mobile and `~207px` on desktop; arrow `~60px` below the title on desktop.

### FeatureBlock (`sections/feature-block/`)
- **Purpose:** one image/text row ("Transform your brand", "Stand out to the right audience").
- **Inputs:** `feature = input.required<Feature>()`, `reversed = input(false)` (image on the left on desktop).
- **Structure:** `<article class="feature" [class.feature--reversed]="reversed()">` → `<app-responsive-image class="feature__media">` + `<div class="feature__text">` with `<h2>`, `<p>` and `<a class="learn-more" href="#">Learn more <span class="visually-hidden">about {{ feature.title }}</span></a>`. The underline color comes from `feature.accent` (`'yellow' | 'red'`) as a modifier class (`learn-more--yellow`, `learn-more--red`).
- **Content:**
  1. "Transform your brand" / "We are a full-service creative agency specializing in helping brands grow fast. Engage your clients through compelling visuals that do most of the marketing for you." / yellow underline / `image-transform.jpg` (egg on yellow).
  2. "Stand out to the right audience" / "Using a collaborative formula of designers, researchers, photographers, videographers, and copywriters, we’ll build and extend your brand in digital places." / red underline / `image-stand-out.jpg` (pink cup on coral).
- **States:** "Learn more" underline goes from `25%` to `100%` opacity on hover and focus-visible; focus-visible also gets an outline.
- **Responsive notes:** mobile: image above the text in both rows. From `md`: 2 columns; row 1 is text | image, row 2 is image | text (`order: -1` on the media when `reversed`).

### ServiceCard (`sections/service-card/`)
- **Purpose:** photo tile with a centered heading and text over its lower part.
- **Input:** `service = input.required<Service>()` (title, body, image, `tone: 'green' | 'blue'`).
- **Structure:** `<article class="service service--{{tone}}">` → `<app-responsive-image>` as the background layer, then `<div class="service__text">` (`position: absolute; inset-inline: 0; bottom: ~4.5rem`, centered, `max-width: ~21rem`, `margin-inline: auto`) with `<h3>` and `<p>`.
- **Content:** "Graphic Design" / "Great design makes you memorable. We deliver artwork that underscores your brand message and captures potential clients’ attention." / `image-graphic-design.jpg` (cherries) / green-800. "Photography" / "Increase your credibility by getting the most stunning, high-quality photos that improve your business image." / `image-photography.jpg` (orange) / blue-800.
- **States:** none (not interactive).
- **Responsive notes:** mobile photo `750×1200` (portrait) gives a `~600px` tile at 375px; desktop photo `720×600`. Text bottom offset `~2.5rem` mobile, `~4.5rem` desktop.

### Testimonials (`sections/testimonials/`)
- **Purpose:** three client quotes.
- **Structure:** `<section class="testimonials" aria-labelledby="testimonials-title">` → `<h2 id="testimonials-title">Client testimonials</h2>` and a `<ul>` with one `<li><figure>` per testimonial: `<img class="avatar" width="72" height="72" alt="">` (decorative, because the name follows), `<blockquote><p>quote</p></blockquote>`, `<figcaption><span class="name">Emily R.</span><span class="role">Marketing Director</span></figcaption>`.
- **Content:** Emily R. (Marketing Director): "We put our trust in Sunnyside and they delivered, making sure our needs were met and deadlines were always hit." · Thomas S. (Chief Operating Officer): "Sunnyside’s enthusiasm coupled with their keen interest in our brand’s success made it a satisfying and enjoyable experience." · Jennie F. (Business Owner): "Incredible end result! Our sales increased over 400% when we worked with Sunnyside. Highly recommended!"
- **States:** none.
- **Responsive notes:** padding `64px 24px` mobile, `~160px 40px` desktop; 1 column → 3 columns from `md` with `~30px` gap; quote → name gap `~32px` mobile, `~56px` desktop.

### Gallery (`sections/gallery/`)
- **Purpose:** four product photos ("projects").
- **Structure:** `<section id="projects" aria-label="Our projects"><ul class="gallery">` with one `<li><app-responsive-image>` per `GALLERY` item; `display: grid; grid-template-columns: repeat(2, 1fr)` → `repeat(4, 1fr)` from `md`; images fill their cell (`display: block; width: 100%; height: 100%; object-fit: cover`).
- **Content:** milk bottles, orange in a bowl, ice-cream cone, sugar cubes, in that order (the mobile 2×2 reads the same order left→right, top→bottom), with short alt texts (section 10).
- **States:** none.

### SiteFooter (`layout/site-footer/`)
- **Purpose:** closing logo, links and social icons.
- **Structure:** `<footer class="site-footer" id="contact">` → `<a href="#main" aria-label="Back to top, Sunnyside"><app-logo [decorative]="true" /></a>`, `<nav aria-label="Footer"><ul>` with About, Services, Projects (same `NAV_LINKS` minus Contact), `<ul class="social">` with four links (`aria-label="Facebook"` etc., `href="#"`), each holding an inline `<svg aria-hidden="true">` with `fill="currentColor"`, and the small Frontend Mentor attribution `<p>` (section 15).
- **Content:** green-500 logo (`~124×24`, scaled `~1.15×` on desktop), links "About", "Services", "Projects", icons Facebook, Instagram, Twitter, Pinterest (`20px`).
- **States:** links and icons turn white on hover (as in `active-states.jpg`) and get a white focus outline.
- **Responsive notes:** same centered stack at all sizes; padding `~72px 24px` mobile, `~64px` desktop; links `~64px` apart mobile and `~40px` desktop; icons `~40px` apart.

### ResponsiveImage (`shared/responsive-image/`)
- **Purpose:** one place for the `<picture>` markup (art direction between the mobile and desktop crops).
- **Inputs:** `image = input.required<ResponsiveImg>()` (`{ mobile, desktop, alt, mobileSize: [w, h], desktopSize: [w, h] }`), `eager = input(false)`.
- **Structure:** `<picture><source [attr.media]="DESKTOP_MEDIA" [srcset]="image().desktop" [width]="..." [height]="..."><img [src]="image().mobile" [alt]="image().alt" [width] [height] [attr.loading]="eager() ? 'eager' : 'lazy'" decoding="async"></picture>`. `:host { display: block }`, and the `<img>` is `width: 100%; height: 100%; object-fit: cover`, so the parent decides the size.

## 9. Behavior & logic
- **Menu state:** `menu.logic.ts` exports
  ```ts
  export type MenuAction = 'toggle' | 'close' | 'escape' | 'navigate' | 'viewport-desktop';
  export function menuReducer(isOpen: boolean, action: MenuAction): boolean;
  ```
  `toggle` flips the value; every other action returns `false`. `MenuStore` (`providedIn: 'root'`) holds `readonly isOpen = signal(false)` (exposed as `asReadonly()`) and `dispatch(action)` → `isOpen.set(menuReducer(isOpen(), action))`. In its constructor it creates `matchMedia('(min-width: 48rem)')` and dispatches `'viewport-desktop'` on `change` when it `matches`, so a menu left open on a phone rotated to landscape doesn't come back later. Use `inject(DestroyRef).onDestroy` to remove the listener.
- **Escape:** handled in `SiteHeader` with `host: { '(document:keydown.escape)': 'onEscape()' }`. If the menu was open, dispatch `'escape'` and move focus back to the toggle (`viewChild.required<ElementRef<HTMLButtonElement>>('toggle')`).
- **Link click:** every nav link dispatches `'navigate'`, so the panel closes and the page scrolls to the anchor.
- **Body scroll:** not locked while the menu is open (the panel is short; assumption).
- **Content helpers:** `content.ts` exports
  ```ts
  export const DESKTOP_MEDIA = '(min-width: 48rem)';
  export function responsiveImage(name: string, alt: string): ResponsiveImg;
  ```
  `responsiveImage('transform', '...')` → `{ mobile: 'images/mobile/image-transform.jpg', desktop: 'images/desktop/image-transform.jpg', alt }`. The intrinsic sizes come from a small `IMAGE_SIZES` map keyed by name (values in section 10). It also exports `NAV_LINKS`, `FEATURES`, `SERVICES`, `TESTIMONIALS` and `GALLERY`, typed with the interfaces `NavLink`, `Feature`, `Service`, `Testimonial` and `ResponsiveImg`.
- **No API, no persistence, no forms.**
- Pure functions covered by unit tests: `menuReducer`, `responsiveImage`, plus integrity checks on the exported content.

## 10. Assets
All paths are relative to `public/` (served from `dist/` root).

| File | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `favicon-32x32.png` | `public/favicon-32x32.png` | `src/index.html` `<link rel="icon" type="image/png" sizes="32x32" href="favicon-32x32.png">` | delete the CLI's `favicon.ico` |
| `image-header.jpg` | `public/images/{mobile,desktop}/` | Hero | mobile `750×1076`, desktop `2880×1600`; alt `""` |
| `image-transform.jpg` | `public/images/{mobile,desktop}/` | FeatureBlock 1 | mobile `750×624`, desktop `720×600`; alt "A white egg on a yellow background" |
| `image-stand-out.jpg` | `public/images/{mobile,desktop}/` | FeatureBlock 2 | mobile `750×624`, desktop `720×600`; alt "A pink cup on a coral background" |
| `image-graphic-design.jpg` | `public/images/{mobile,desktop}/` | ServiceCard 1 | mobile `750×1200`, desktop `720×600`; alt `""` (decorative behind text) |
| `image-photography.jpg` | `public/images/{mobile,desktop}/` | ServiceCard 2 | mobile `750×1200`, desktop `720×600`; alt `""` |
| `image-gallery-milkbottles.jpg` | `public/images/{mobile,desktop}/` | Gallery 1 | mobile `376×376`, desktop `720×894`; alt "Milk bottles under a cloud" |
| `image-gallery-orange.jpg` | `public/images/{mobile,desktop}/` | Gallery 2 | same sizes; alt "Half an orange on a plate" |
| `image-gallery-cone.jpg` | `public/images/{mobile,desktop}/` | Gallery 3 | same sizes; alt "An ice cream cone on blue" |
| `image-gallery-sugarcubes.jpg` | `public/images/{mobile,desktop}/` | Gallery 4 | same sizes; **the mobile file is renamed** from `image-gallery-sugar-cubes.jpg`; alt "Sugar cubes stacked like a city" |
| `image-emily.jpg`, `image-thomas.jpg`, `image-jennie.jpg` | `public/images/` | Testimonials | `144×144` (2× for a `72px` avatar); alt `""` |
| `icon-arrow-down.svg` | `public/images/` | Hero | `36×114`, white stroke; alt `""` |
| `icon-hamburger.svg` | `public/images/` | SiteHeader toggle | `24×18`, white; alt `""` (the button has a label) |
| `logo.svg` | not copied, inlined | `shared/logo/logo.html` | replace `fill="#FFF"` with `fill="currentColor"` |
| `icon-facebook.svg`, `icon-instagram.svg`, `icon-twitter.svg`, `icon-pinterest.svg` | not copied, inlined | `site-footer.html` | replace `fill="#2C7566"` with `fill="currentColor"`; `aria-hidden="true"` |
| Barlow 600, Fraunces 900 | Google Fonts (remote) | `src/index.html` `<link>` tags | no local font files |
| Design images, `preview.jpg` | not copied | reference only | stay in the starter |

## 11. Tests
Runner: Angular CLI's `ng test` (Vitest in current Angular) + Playwright (Chromium). Files: `src/app/core/menu.logic.spec.ts`, `src/app/core/content.spec.ts`, `tests/e2e/landing.spec.ts`.

### Unit tests (max 7)
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `menuReducer` | `(false, 'toggle')` | `true` |
| 2 | `menuReducer` | `(true, 'toggle')` | `false` |
| 3 | `menuReducer` | `(true, a)` for each `a` in `'close'`, `'escape'`, `'navigate'`, `'viewport-desktop'` | `false` every time |
| 4 | `menuReducer` | `(false, 'escape')` and `(false, 'viewport-desktop')` | `false` (closing a closed menu never opens it) |
| 5 | `responsiveImage` | `('transform', 'An egg')` | `{ mobile: 'images/mobile/image-transform.jpg', desktop: 'images/desktop/image-transform.jpg', alt: 'An egg', ... }`, with sizes `[750, 624]` and `[720, 600]`; paths have no leading `/` (they must work under `/dist/`) |
| 6 | `GALLERY` | every item | mobile and desktop paths end with the same file name; 4 items; every alt is non-empty (guards the `sugar-cubes` rename and missing alts) |
| 7 | `TESTIMONIALS`, `NAV_LINKS` | content integrity | 3 testimonials, each with non-empty `quote`, `name`, `role`, `avatar`; nav `href`s are unique and each is `#about`, `#services`, `#projects` or `#contact` |

### Browser tests (1-3)
| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Open and close the mobile menu | Viewport `375×812`; open `/`. Check the link "About" (role `link`, inside `navigation` "Primary") is hidden. Click the button "Open menu". Then press `Escape`. Open again and click "Services". | After the click: the links are visible and the button has `aria-expanded="true"`. After `Escape`: links hidden, `aria-expanded="false"`, the toggle is focused. After "Services": menu closed, URL hash is `#services`. |
| 2 | Optimal desktop layout | Viewport `1440×900`; open `/`. | The menu button is hidden; "About", "Services", "Projects" and "Contact" are visible in the Primary nav; the hero `img`'s `currentSrc` contains `/desktop/image-header.jpg`; the "Transform your brand" heading and its image have the same top (`boundingBox().y`) within a few px (two columns). |
| 3 | No broken assets from the sub-path | Viewport `375×812`; open `/`; scroll to the bottom (`page.mouse.wheel` or `scrollIntoViewIfNeeded` on the footer) so the lazy images load. | Every `img` on the page has `complete === true` and `naturalWidth > 0`; every `currentSrc` contains `/mobile/` or is an avatar/icon. |

## 12. Accessibility
- Landmarks: `<header>`, one `<main id="main">`, `<footer>`; two `<nav>`s with distinct labels ("Primary", "Footer").
- Headings: one `<h1>` (hero title), `<h2>` for the feature headings, the hidden "Our services" and "Client testimonials", `<h3>` for the service headings. No skipped levels.
- Hamburger: a real `<button>` with `aria-expanded`, `aria-controls="primary-nav"` and a text label that changes ("Open menu" / "Close menu"). `Escape` closes the menu and returns focus to it.
- When closed, the mobile panel is `display: none`, so its links are out of the tab order. On desktop the links are always reachable.
- Decorative images (hero, service photos, arrow, avatars, hamburger icon) have `alt=""`; the feature and gallery photos have short alts; the logo SVG has `role="img"` + `aria-label` or sits in a labelled link.
- "Learn more" links get a visually hidden suffix ("about Transform your brand"), so they don't read as two identical links.
- Social links: `aria-label` with the network name; the SVG is `aria-hidden="true"`.
- Focus: visible `:focus-visible` outline on every link and button (a `focus-ring($color)` mixin), white on the blue hero and the mint footer, grey-950 on cream. Never `outline: none` without a replacement.
- Contrast: check grey-400 roles (`hsl(210, 4%, 67%)`) on cream. It is below 4.5:1, so if it fails, darken the roles slightly to grey-550 and note it. Also check white nav links on the light-blue hero photo and green-500 footer text on mint.
- Reduced motion: no transitions under `@media (prefers-reduced-motion: reduce)`; `scroll-behavior: smooth` only inside `@media (prefers-reduced-motion: no-preference)`.
- `<html lang="en">`; `<title>Frontend Mentor | Sunnyside agency landing page</title>`.

## 13. Showcase entry
Insert at the **start** of the `projects` array for level `junior` in `docs/assets/rawProjectsData.json` (before the Typing Speed Test):
```json
{
  "url": "./junior/sunnyside-agency-landing-page/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/wqzotbyfysz9pbfk9jus.jpg",
  "name": "Sunnyside Agency Landing Page",
  "title": "ANGULAR - TS - SASS",
  "subtitle": ""
}
```
And a row in the Junior table of the root `README.md`:
```
| Sunnyside Agency Landing Page | Angular · TypeScript · SASS | [Code](docs/junior/sunnyside-agency-landing-page/) · [Live](https://front-challenges-jdr.netlify.app/junior/sunnyside-agency-landing-page/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px (including `mobile-menu.jpg`) and the desktop design at 1440px
- [ ] Layout adapts at every breakpoint in section 7 without horizontal scroll (down to 320px), and holds at 1920px
- [ ] All interactive states implemented: Contact pill hover, "Learn more" underline hover, footer link and icon hover, nav link hover, focus-visible on everything
- [ ] All user stories in section 3 work, including the mobile menu (toggle, `Escape`, link click, closes when resized to desktop)
- [ ] The mobile files load below 48rem and the desktop files from 48rem (check `currentSrc` in DevTools)
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML, one `h1`, no skipped heading levels
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors; `npm run build` has no errors or type errors; `npm run lint` is clean
- [ ] Works when served with `npx serve docs` from its sub-path `/junior/sunnyside-agency-landing-page/dist/`, with no broken asset paths (check the images, favicon and hashed JS/CSS in the Network tab)
- [ ] Only source and deploy files are committed (no `node_modules/`, `.angular/` or test reports); the JSON files in section 4 are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in Junior) and README updated

## 15. Assumptions
- **Off-white and footer colors:** not in the style guide. The designs show a warm cream (`hsl(30, 100%, 98%)`) behind the text blocks and in the mobile menu, and a mint footer (`hsl(167, 45%, 70%)`). The guide's "Green 500 (footer)" is used for the footer logo, links and icons.
- **Hover states not in `active-states.jpg`:** desktop nav links (opacity 0.7), mobile menu links (grey-950), mobile menu Contact (opacity 0.8). The shown ones (Contact pill, "Learn more", footer links and icons) follow the design.
- **Link targets:** "Learn more" and the social links point to `#`, as in the starter. Nav links jump to the page sections (section 4).
- **Testimonial quote color:** grey-950 (it looks darker than the feature body text in the design).
- **Mobile menu shadow:** not visible in `mobile-menu.jpg`; none, or a very soft one if the panel blends into the cream sections when scrolled.
- **Body scroll:** not locked while the mobile menu is open.
- **Header position:** static, over the hero (not sticky), as in the designs.
- **Tablet:** no design for it. The 2-column layout and desktop images start at 48rem; the desktop type sizes and insets at 64rem.
- **Image swap at 48rem:** the photos follow the layout breakpoint, because the desktop crops (landscape services, tall gallery) only suit the 2- and 4-column layouts.
- **Attribution footer:** kept, as in the other projects: a small line in the footer, colored green-500, with your name filled in.

## 16. Implementation plan
Tickets: 1 · single ticket (one static page, no API, 8 steps). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Sunnyside agency landing page
- **Done when:** every user story in section 3 and every acceptance criterion in section 14 pass.
- **Depends on:** none
- **Branch:** `feature/sunnyside-agency-landing-page`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `sunnyside: scaffold angular with scss, dist output, oxlint, playwright, gitignore` | scaffold, `angular.json` (outputPath, includePaths), `package.json` scripts, `.oxlintrc.json`, `playwright.config.ts`, `public/` (favicon + images with the rename), `src/index.html` (title, fonts, favicon), root `.gitignore` | `npm start` serves the empty shell; `npm run build` writes `dist/index.html`; the four `git check-ignore` checks in section 4 print the expected rules |
| T1.2 | `sunnyside: sass tokens, mixins, reset and base styles` | `src/styles.scss`, `src/styles/_tokens.scss`, `_mixins.scss`, `_reset.scss`, `_base.scss` | a throwaway `@use 'mixins' as *; @include mq(md) {...}` in `app.scss` compiles; DevTools shows the `:root` custom properties and Barlow on `body` |
| T1.3 | `sunnyside: content data and menu reducer with unit tests` | `core/content.ts`, `core/content.spec.ts`, `core/menu.logic.ts`, `core/menu.logic.spec.ts` (demo `app.spec.ts` deleted) | `npm test`: the 7 unit tests pass; `npm run lint` clean |
| T1.4 | `sunnyside: header with mobile menu, logo and hero` | `core/menu.store.ts`, `shared/logo/*`, `shared/responsive-image/*`, `layout/site-header/*`, `sections/hero/*`, `app.html`; then the first build into `dist/` | at 375px the hamburger opens and closes the panel, `Escape` closes it and focuses the button; at 1440px the inline nav and white Contact pill show over the hero; `npx serve docs` shows it at `/junior/sunnyside-agency-landing-page/dist/` |
| T1.5 | `sunnyside: feature rows and service tiles` | `sections/feature-block/*`, `sections/service-card/*`, `app.html` | mobile: image above text, centered; from 768px: alternating 2 columns, service tiles side by side; the images switch to `/desktop/` files (DevTools `currentSrc`) |
| T1.6 | `sunnyside: testimonials, gallery and footer` | `sections/testimonials/*`, `sections/gallery/*`, `layout/site-footer/*` | 1 → 3 testimonial columns at 768px; gallery 2×2 → 4 across; footer logo is green and the icons are inline SVGs |
| T1.7 | `sunnyside: hover and focus states, responsive and a11y polish` | component `.scss` files, `styles.scss` | matches the designs at 375px and 1440px; no horizontal scroll at 320px; fine at 1920px; every state in section 8 works; Tab reaches every link with a visible outline; reduced motion removes transitions |
| T1.8 | `sunnyside: e2e tests, build and showcase card` | `tests/e2e/landing.spec.ts`, `dist/`, `docs/assets/rawProjectsData.json`, root `README.md` | `npm run test:e2e`: the 3 browser tests pass; the card shows first in Junior and opens the page with every image loading |
