# junior_product_list_with_cart

> Frontend Mentor challenge · Level: **Junior** · Tech: **SolidJS (TypeScript) + Tailwind CSS v4 + SCSS** · Category: **Build step**

## 1. Overview
A dessert shop page. The left side, under the "Desserts" heading, is a grid of 9 product cards built from `data.json`: a photo, the category, the name and the price. Each photo has an "Add to Cart" pill that overlaps its bottom edge. Clicking it turns the pill into a red quantity stepper (− 1 +) and gives the photo a red border. The cart panel ("Your Cart (n)") lists the chosen items in the order they were added, each with its quantity, unit price, line total and a remove button. Below the list are the order total, a "carbon-neutral delivery" note and a "Confirm Order" button. With nothing in it, the cart shows an illustration and "Your added items will appear here". "Confirm Order" opens an "Order Confirmed" modal with thumbnails, line totals and the order total, and "Start New Order" empties the cart and closes the modal. On mobile the cart sits below the product list and the modal is a bottom sheet. On desktop the cart is a side column and the modal is centered.

## 2. Learning goals
### Development workflow
1. **Set up the environment** (section 5, rows 1-8): scaffold the Solid + TS app with Vite, install Tailwind, Sass, the test tools and Oxlint, download Chromium, write the config, copy the assets and add the `.gitignore` rules. You do this once, and after that every command runs on a known setup.
2. **Develop** (row 9): `npm run dev` with hot reload. Build the pure cart logic first, then the UI from the top of the page down. Style mobile first and add the `md:` / `lg:` variants afterwards.
3. **Test** (rows 10-12): lint and type-check, unit-test the pure cart functions while you write them, then run the Playwright tests against the production build once the page works.
4. **Build** (row 13): production build into `dist/` with a relative base. Netlify serves only this folder, so it gets committed.
5. **Verify** (rows 14-16): preview the build, serve the whole `docs/` folder and open the card's sub-path, then check that `.gitignore` commits exactly the right files.

### Data flow
`src/data/products.json → toProducts() (adds ids) → products array (static) → ProductList <For> → ProductCard`
`click Add / + / − / remove → CartContext action → pure function in lib/cart.ts returns new lines → setState(s => reconcile(…)(s.lines)) in the Solid store → fine-grained updates: card stepper, cart list, count, total (createMemo)`
`click Confirm Order → orderConfirmed signal = true → <dialog>.showModal() → click Start New Order → clearCart() + signal false → dialog closes, every card back to "Add to Cart"`

### Patterns used
- **Pure core, thin shell:** all cart rules (add, change quantity, remove, count, total, price format) are plain functions in `lib/cart.ts` with no Solid import, so Vitest tests them in Node.
- **Store + Context (provider pattern):** `CartProvider` owns a `createStore` and provides the state plus actions through `<CartContext value>`, so components never touch `setState` directly.
- **Derived state:** the count, the total and "quantity of product X" are computed from `lines` (`createMemo` / functions) and never stored twice.
- **Normalized data:** cart lines keep only `{ id, quantity }`. Name, price and images are looked up from the products by id, so there is one source of truth.
- **Fine-grained reactivity:** Solid re-runs only the JSX expressions that read changed values. Components run once, so props are read lazily (`props.x`, never destructured).
- **Art direction with `<picture>`:** each product has mobile, tablet and desktop crops, picked with `<source media>`.
- **Design tokens in one place:** colors and the font live in Tailwind's `@theme`, which generates utilities *and* CSS custom properties that the SCSS reads with `var(--color-red)`.

### Things to practise
- SolidJS 2: signals, stores (`createStore` draft setters, `reconcile`), Context as provider, `<For>`, `<Show>`, `createMemo`, `ref`, split `createEffect`, `flush()` and batched writes, and why props must not be destructured.
- Tailwind v4 (CSS-first config with `@theme`, responsive variants `md:` / `lg:`, `group-*` / `data-*` variants) next to SCSS (mixins, partials, `@use`) in the same project, and how cascade layers decide which wins.
- The native `<dialog>` element for an accessible modal.

## 3. User stories
- [ ] Users should be able to add items to the cart and remove them
- [ ] Users should be able to increase/decrease the number of items in the cart
- [ ] Users should be able to see an order confirmation modal when they click "Confirm Order"
- [ ] Users should be able to reset their selections when they click "Start New Order"
- [ ] Users should be able to view the optimal layout for the interface depending on their device's screen size (320px up to large screens)
- [ ] Users should be able to see hover and focus states for all interactive elements on the page
- [ ] (implied) Decreasing an item to 0 removes it from the cart and brings back its "Add to Cart" button
- [ ] (implied) The cart shows an empty state when it has no items
- [ ] (implied) The whole flow works with the keyboard alone, and focus never gets lost when a button is swapped or removed

## 4. Tech stack & project setup
- **Tech:** SolidJS **2.0** (latest, Vite `solid-ts` template: `solid-js` 2, `@solidjs/web`, `@solidjs/vite-plugin`), TypeScript 7 `strict`, Vite 8. Tailwind CSS v4 through `@tailwindcss/vite`. Sass (`sass` package, compiled by Vite on import). No router, no UI or icon library, no state library: Solid's own store is enough.
- **Decisions:**
  - **Language:** TypeScript.
  - **Styling: Tailwind v4 and SCSS side by side.** Tailwind v4 is not meant to be processed by Sass (`@import "tailwindcss"` and `@theme` break inside a `.scss` file), so they live in separate files and Vite processes each:
    - `src/styles/tailwind.css` (plain CSS): `@import "tailwindcss";` plus the `@theme` tokens (section 6). Utility classes in the JSX handle layout, spacing, typography and colors.
    - `src/styles/main.scss`: `@use`s the partials for what utilities do awkwardly: `@font-face`, the `mq()` and `focus-ring` mixins, the `<dialog>` backdrop, bottom-sheet and animation, and the body scroll lock.
    - Both are imported in `src/index.tsx`, Tailwind first. **Cascade layers gotcha:** Tailwind v4 puts utilities in `@layer utilities`, and unlayered CSS beats any layered CSS whatever its specificity. So every SCSS rule goes inside `@layer components { … }` (or `base` for `@font-face`/body), and a utility class can still override it.
    - SCSS reads the tokens as CSS custom properties (`var(--color-red)`) that `@theme` emits on `:root`. No color values are duplicated in SASS variables.
  - **Cart state: `createStore` + Context.** `CartProvider` (in `src/context/CartContext.tsx`) holds `{ lines: CartLine[] }` and the `orderConfirmed` signal, and provides `quantityOf(id)`, `count()`, `total()`, `add(id)`, `increment(id)`, `decrement(id)`, `remove(id)`, `confirmOrder()`, `startNewOrder()` through `<CartContext value={…}>` (in Solid 2 the context *is* the provider). Components read it with `useContext(CartContext)`, which already throws when there is no provider, so no `useCart()` wrapper is needed. Each action calls the pure function and stores its result with the draft setter: `setState(s => { reconcile(next, 'id')(s.lines) })`.
  - **Solid 2, not 1.x:** two-argument `createEffect(compute, apply)`; `onSettled` instead of `onMount`; `class={{ … }}` instead of `classList`; lowercase attributes (`tabindex`); writes are batched to the next microtask, so call `flush()` before focusing an element that a write just rendered; never write signals or stores in a component body or a memo, only in event handlers.
  - **No persistence:** a reload starts an empty order.
  - **Modal:** the native `<dialog>` opened with `showModal()` (focus trap, `Escape`, inert background and top layer for free).
  - **Icons that change color on hover** (increment, decrement, remove) are inlined as small Solid components in `components/icons.tsx` with `fill="currentColor"`, so CSS can color them. The other SVGs are imported as URLs.
- **Source location:** `docs/junior/product-list-with-cart/`
- **Deploy location:** `docs/junior/product-list-with-cart/dist/` (committed), live at `/junior/product-list-with-cart/dist/`. Opening `/junior/product-list-with-cart/` itself shows the dev `index.html` (a blank page). That is expected.
- **File structure:**
  ```
  docs/junior/product-list-with-cart/
  ├── index.html                  # <title>, favicon, <div id="root">
  ├── package.json                # scripts: dev, build, preview, test, test:run, test:e2e, lint, typecheck
  ├── package-lock.json
  ├── tsconfig.json / tsconfig.app.json / tsconfig.node.json   # from the template; "strict": true
  ├── vite.config.ts              # base './', solid() + tailwindcss() plugins, Vitest include, preview port
  ├── .oxlintrc.json              # Oxlint config
  ├── playwright.config.ts        # testDir tests/e2e, chromium, webServer on 4275
  ├── public/
  │   ├── favicon-32x32.png
  │   └── images/                 # the 36 product photos (thumbnail/mobile/tablet/desktop), copied to dist/images/
  ├── src/
  │   ├── index.tsx               # render(<App/>), imports tailwind.css then main.scss
  │   ├── App.tsx                 # <CartProvider>: <main> with ProductList + Cart, OrderConfirmedDialog, footer
  │   ├── types.ts                # Product, ProductImages, CartLine
  │   ├── data/products.json      # copy of the starter data.json (image paths changed, see Assets)
  │   ├── lib/
  │   │   ├── products.ts         # PURE: slugify(), toProducts() (adds id), getProduct map
  │   │   ├── cart.ts             # PURE: addToCart, changeQuantity, removeFromCart, countItems, orderTotal, formatPrice
  │   │   └── cart.test.ts        # the 7 unit tests
  │   ├── context/
  │   │   └── CartContext.tsx     # CartContext + CartProvider (createStore + orderConfirmed signal)
  │   ├── components/
  │   │   ├── ProductList.tsx     # <section> "Desserts" h1 + <ul> grid of ProductCard
  │   │   ├── ProductCard.tsx     # picture, CartControl, category, name, price; props: product
  │   │   ├── CartControl.tsx     # "Add to Cart" pill OR the − n + stepper; manages focus on swap
  │   │   ├── Cart.tsx            # <aside> "Your Cart (n)", <Show> EmptyCart / list + total + note + Confirm
  │   │   ├── CartItem.tsx        # one cart line + remove button; props: line
  │   │   ├── EmptyCart.tsx       # illustration + text
  │   │   ├── OrderConfirmedDialog.tsx # <dialog>, summary list, total, Start New Order
  │   │   ├── CartAnnouncer.tsx   # polite live region (role="status"), outside <main>
  │   │   └── icons.tsx           # IconIncrement, IconDecrement, IconRemove (inline SVG, currentColor)
  │   ├── assets/
  │   │   ├── fonts/RedHatText-VariableFont_wght.ttf
  │   │   └── icons/              # icon-add-to-cart.svg, icon-carbon-neutral.svg, icon-order-confirmed.svg, illustration-empty-cart.svg
  │   └── styles/
  │       ├── tailwind.css        # @import "tailwindcss"; @theme tokens
  │       ├── main.scss           # @use the partials below
  │       ├── _fonts.scss         # @font-face Red Hat Text (variable, 400-700)
  │       ├── _mixins.scss        # mq($bp), focus-ring()
  │       ├── _base.scss          # body colors, .visually-hidden helper if not using Tailwind's sr-only, scroll lock
  │       └── _dialog.scss        # ::backdrop, bottom sheet vs centered, open animation, reduced motion
  ├── tests/
  │   └── e2e/
  │       └── cart.spec.ts        # the Playwright tests
  └── dist/                       # build output (committed)
  ```
- **Config:**
  - `vite.config.ts`:
    ```ts
    /// <reference types="vitest/config" />
    import { defineConfig } from 'vite';
    import solid from '@solidjs/vite-plugin';
    import tailwindcss from '@tailwindcss/vite';

    export default defineConfig({
      base: './',                       // relative URLs, works under /junior/product-list-with-cart/dist/
      plugins: [solid(), tailwindcss()],      // solid = @solidjs/vite-plugin
      preview: { port: 4275, strictPort: true },
      test: { include: ['src/**/*.test.ts'], environment: 'node' },
    });
    ```
    Keep the default `build.outDir: 'dist'`. The unit tests only cover pure functions, so `environment: 'node'` is enough (no jsdom, no `@solidjs/testing-library`).
  - `tsconfig.app.json`: keep the template's `"jsx": "preserve"`, `"jsxImportSource": "@solidjs/web"` and `"types": ["vite/client"]` (for the `*.svg`/`*.ttf` imports); add `"strict": true` and `"resolveJsonModule": true` for `products.json`. `tsconfig.node.json` also includes `playwright.config.ts` and `tests/`.
  - `package.json` scripts: `"dev": "vite"`, `"build": "tsc -b && vite build"`, `"preview": "vite preview"`, `"test": "vitest"`, `"test:run": "vitest run"`, `"test:e2e": "playwright test"`, `"lint": "oxlint"`, `"typecheck": "tsc -b"`.
  - `.oxlintrc.json`: `"plugins": ["typescript", "import", "unicorn", "oxc"]`, `"categories": { "correctness": "error" }`, `"env": { "browser": true, "builtin": true }`, `"ignorePatterns": ["dist/**", "test-results/**", "playwright-report/**"]`. Oxlint has no Solid plugin, so do **not** enable `react`: its hook rules would misfire on Solid code.
  - `playwright.config.ts`: `testDir: 'tests/e2e'`, one project `{ name: 'chromium', use: devices['Desktop Chrome'] }`, `use.baseURL: 'http://localhost:4275'`, `webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4275', reuseExistingServer: !process.env.CI, timeout: 120_000 }`. Port 4275 so it never reuses a server left running by another project (typing test and sunnyside use 4274).
- **Scaffold clean-up:**
  - Delete the generated `.gitignore` (it ignores `dist`); all rules live in the root `.gitignore`.
  - Delete the template `README.md`, `public/vite.svg`, `src/assets/solid.svg`, `src/App.css`, `src/index.css` and the counter demo in `App.tsx`.
  - In `index.html`: `<html lang="en">`, `<title>Product list with cart | Frontend Mentor</title>`, `<link rel="icon" type="image/png" href="./favicon-32x32.png">` (relative).
- **Assets:**
  - `public/` is copied as-is to the root of `dist/`. The product photos go in `public/images/` and are referenced by **relative** paths (`./images/image-waffle-mobile.jpg`), which resolve against `dist/index.html` in production and against `/` in dev. While copying `data.json` to `src/data/products.json`, replace every `./assets/images/` with `./images/` (one find/replace; nothing else changes).
  - SVG icons and the font live in `src/assets/` and are **imported** (`import cartIcon from '../assets/icons/icon-add-to-cart.svg'`, `url('../assets/fonts/…')` in `_fonts.scss`). Vite fingerprints them and rewrites the URLs for the relative base. Vite rebases `url()` in Sass partials relative to the partial itself.
  - `products.json` is imported in TS, so it is bundled into the JS: no JSON ships in `dist/`.
- **.gitignore rules** (add to the root `.gitignore`; `node_modules/` and the Playwright report folders are already covered at any depth):
  ```gitignore
  # product-list-with-cart (SolidJS + TS + Tailwind + SCSS): keep config and data, build output in dist/ is committed
  !docs/junior/product-list-with-cart/package.json
  !docs/junior/product-list-with-cart/package-lock.json
  !docs/junior/product-list-with-cart/tsconfig*.json
  !docs/junior/product-list-with-cart/.oxlintrc.json
  !docs/junior/product-list-with-cart/src/data/products.json
  ```
  Verify from the repo root. Read the printed rule (`!` means the file is committed), not the exit code, which is 0 either way:
  - `git check-ignore -v --no-index docs/junior/product-list-with-cart/src/data/products.json` → prints the `!…/src/data/products.json` rule.
  - `git check-ignore -v --no-index docs/junior/product-list-with-cart/node_modules/x.js` → prints `node_modules/` (ignored).
  - `git check-ignore -v --no-index docs/junior/product-list-with-cart/dist/index.html` → prints nothing (not ignored, so it is committed).

## 5. Commands
Node.js 24 LTS assumed (any version the current Vite supports). In the order they are run:

| # | Command | Run from | What it does |
| --- | --- | --- | --- |
| 1 | `npm create vite@latest product-list-with-cart -- --template solid-ts --no-interactive --no-immediate` | `docs/junior/` | Scaffolds the SolidJS + TypeScript project. `--` passes the flags through npm to the scaffolder; `--no-interactive` stops it asking questions; `--no-immediate` stops it installing and starting the dev server on its own. Then do the scaffold clean-up from section 4. |
| 2 | `npm install` | `docs/junior/product-list-with-cart/` | Installs the template's dependencies (`solid-js`, `@solidjs/web`, `vite`, `@solidjs/vite-plugin`, `typescript`) into `node_modules/` (git-ignored). Run it again after every clone. |
| 3 | `npm install -D tailwindcss @tailwindcss/vite sass` | `docs/junior/product-list-with-cart/` | Tailwind v4 and its Vite plugin (generates the utilities used in the JSX), and Sass, which lets Vite compile the `.scss` imports. No separate `sass` command is needed. |
| 4 | `npm install -D vitest @playwright/test oxlint` | `docs/junior/product-list-with-cart/` | Vitest (unit tests, reads `vite.config.ts`), Playwright (browser tests) and Oxlint (the linter). |
| 5 | `npx oxlint --init` | `docs/junior/product-list-with-cart/` | Creates `.oxlintrc.json`; then set the plugins and `ignorePatterns` from section 4 and add the scripts. |
| 6 | `npx playwright install chromium` | `docs/junior/product-list-with-cart/` | Downloads the Chromium browser Playwright drives. Once per machine, stored outside the repo. |
| 7 | Edit `vite.config.ts`, `tsconfig.app.json`, `package.json`, write `playwright.config.ts` | `docs/junior/product-list-with-cart/` | Applies the config from section 4 (relative base, plugins, test include, scripts). Not a command, but it must happen before the first build. |
| 8 | Copy the starter assets | `docs/junior/product-list-with-cart/` | Copies photos to `public/images/`, the favicon to `public/`, the SVGs and the variable font to `src/assets/`, and `data.json` to `src/data/products.json` with the path change (section 10). `/feature load` asks for the starter path. |
| 9 | `npm run dev` | `docs/junior/product-list-with-cart/` | Vite dev server with hot reload at `http://localhost:5173`. Tailwind and SCSS recompile on save. |
| 10 | `npm run lint` / `npm run typecheck` | `docs/junior/product-list-with-cart/` | Oxlint reports likely bugs (unused variables, unreachable code) / `tsc -b` checks the types without emitting files. |
| 11 | `npm test` / `npm run test:run` | `docs/junior/product-list-with-cart/` | Vitest runs the unit tests in `src/**/*.test.ts`: watch mode while coding / a single run. |
| 12 | `npm run test:e2e` | `docs/junior/product-list-with-cart/` | Playwright builds, starts `vite preview` on port 4275 and runs `tests/e2e/` in Chromium against the production build. |
| 13 | `npm run build` | `docs/junior/product-list-with-cart/` | `tsc -b && vite build`: type check, then the production build into `dist/` (minified, hashed file names, Tailwind purged to the used classes). This is what gets deployed and committed. |
| 14 | `npm run preview` | `docs/junior/product-list-with-cart/` | Serves `dist/` at `http://localhost:4275` to check the build before committing. |
| 15 | `npx serve docs` | repo root | Serves the whole showcase. Open `/junior/product-list-with-cart/dist/` (and the card on the Junior tab) to check that the page and all images work from the sub-path, as on Netlify. |
| 16 | `git check-ignore -v --no-index <path>` | repo root | Shows which `.gitignore` rule decides a path; run it for the three paths in section 4. |

## 6. Design tokens (from style-guide.md)
### Colors
Defined once in `src/styles/tailwind.css`. Start the block with `--color-*: initial;` so Tailwind's default palette (which has its own `rose-*`!) is removed and only these exist:

| Token (CSS variable) | Value | Utility | Usage |
| --- | --- | --- | --- |
| `--color-red` | hsl(14, 86%, 42%) | `bg-red`, `text-red`, `border-red` | prices, cart title, quantity in cart, stepper bg, selected image border, Confirm / Start New Order bg, Add-to-Cart hover |
| `--color-red-dark` | hsl(14, 86%, 30%) (derived, not in the guide) | `bg-red-dark` | Confirm / Start New Order hover (see active-states.jpg) |
| `--color-green` | hsl(159, 69%, 38%) | `text-green` | carbon-neutral tree icon, order-confirmed check (both already colored in the SVGs) |
| `--color-rose-50` | hsl(20, 50%, 98%) | `bg-rose-50` | page background, carbon-neutral box, modal summary box |
| `--color-rose-100` | hsl(13, 31%, 94%) | `border-rose-100` | dividers between cart / modal lines |
| `--color-rose-300` | hsl(14, 25%, 72%) | `border-rose-300` | remove button circle border |
| `--color-rose-400` | hsl(7, 20%, 60%) | `border-rose-400`, `text-rose-400` | Add-to-Cart border, remove icon |
| `--color-rose-500` | hsl(12, 20%, 44%) | `text-rose-500` | category, "@ $5.50", line total in cart, empty text, modal subtitle |
| `--color-rose-900` | hsl(14, 65%, 9%) | `text-rose-900` | headings, product names, Add-to-Cart text, totals, remove icon hover |
| `--color-white` | hsl(0, 0%, 100%) | `bg-white`, `text-white` | cards, cart panel, modal, stepper text |
| `--color-black-50` | hsl(0 0% 0% / 0.5) | — | `<dialog>::backdrop` |

### Typography
| Token | Value |
| --- | --- |
| Font family | **Red Hat Text**, self-hosted from the starter's variable font `RedHatText-VariableFont_wght.ttf` (`@font-face` with `font-weight: 400 700`, `font-display: swap`). `@theme { --font-sans: 'Red Hat Text', system-ui, sans-serif; }` so every utility and the body use it. |
| Weights | 400 (category, unit price, body), 600 (product names, prices, buttons, cart line names), 700 (h1, cart title, totals, modal heading) |
| Base size | 16px (product names) |

Type scale estimated from the designs (same on mobile and desktop unless noted):

| Element | Size / weight / color |
| --- | --- |
| h1 "Desserts" | 2.5rem (40px) / 700 / rose-900, line-height 1.2 |
| Category | 0.875rem / 400 / rose-500 |
| Product name | 1rem / 600 / rose-900 |
| Price | 1rem / 600 / red |
| Add to Cart, stepper count | 0.875rem / 600 |
| Cart title "Your Cart (7)" | 1.5rem / 700 / red |
| Cart line name | 0.875rem / 600 / rose-900 |
| Cart line "1x" / "@ $5.50" / "$5.50" | 0.875rem: 600 red / 400 rose-500 / 600 rose-500 |
| "Order Total" label / value | 0.875rem / 400 / rose-900 · 1.5rem / 700 / rose-900 |
| Carbon-neutral note | 0.875rem / 400, "carbon-neutral" 600 |
| Confirm / Start New Order | 1rem / 600 / white |
| Empty-cart text | 0.875rem / 600 / rose-500 |
| Modal heading "Order Confirmed" | 2.5rem / 700 / rose-900 (wraps to two lines at 375px) |
| Modal subtitle | 1rem / 400 / rose-500 |
| Modal line total | 1rem / 600 / rose-900 |

Use `font-variant-numeric: tabular-nums` (`tabular-nums`) on prices, quantities and totals so they don't jitter.

### Spacing & radius
- Spacing scale (Tailwind's default 0.25rem step is fine): 0.5rem, 0.75rem, 1rem, 1.5rem, 2rem, 2.5rem, 5.5rem.
- Page padding: 1.5rem on mobile; 2.5rem on tablet; on desktop `max-w-[76rem]` (1216px, 112px side margins at 1440) centered, `pt-22` (~88px).
- Product photo: `rounded-lg` (0.5rem); selected: `outline`/`border` 2px red (use `outline` or a 2px inset ring so the image doesn't shift).
- Add to Cart / stepper pill: `rounded-full`, ~10rem × 2.75rem (160 × 44px), centered horizontally and overlapping the photo bottom by half its height (`-mt-[1.375rem]` or `absolute bottom-0 translate-y-1/2`), white bg, 1px rose-400 border.
- Stepper buttons: 1.25rem (20px) circles with a 1px white border.
- Remove button: 1.25rem circle, 1px rose-300 border; ≥ 24px hit area (pad it with a transparent area).
- Cart panel: white, `rounded-xl` (0.75rem), padding 1.5rem; lines separated by 1px rose-100 and 1rem vertical padding.
- Carbon-neutral box: rose-50, `rounded-lg`, padding 1rem, centered content.
- Confirm / Start New Order: full width, `rounded-full`, padding 1rem.
- Modal: white, `rounded-xl` (desktop all corners; mobile top corners only), padding 2.5rem desktop / 1.5rem mobile, width 37rem (592px) on desktop. Summary box: rose-50, `rounded-lg`, padding 1.5rem; thumbnails 3rem (48px), `rounded-sm`.
- No shadows in the designs.

## 7. Layout & responsive behavior (media queries)
Mobile first. Media queries live in **the JSX, as Tailwind's responsive variants** (`md:` = `@media (width >= 48rem)`, `lg:` = `@media (width >= 64rem)`, Tailwind's default `rem` breakpoints, all `min-width`). The SCSS partials use the same values through `@include mq(md)` / `mq(lg)` in `_mixins.scss` (only `_dialog.scss` needs them).

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | One column: "Desserts", then the product list (1 card per row, photo full width ~327 × 212px using the **mobile** crop), then the cart panel, full width. The modal is a **bottom sheet**: full width, top corners rounded, starts ~6rem from the top, scrolls inside. |
| Tablet | `md:` `(width >= 48rem)` | Product grid: 3 columns (`md:grid-cols-3`, `gap-x-6 gap-y-8`) using the **tablet** crop. Cart stays below the list, full width. Modal centered, 37rem (592px) wide, all corners rounded. |
| Desktop | `lg:` `(width >= 64rem)`, checked against the `1440px` design | Two-column page grid: `lg:grid-cols-[1fr_18rem]`, `xl:grid-cols-[1fr_24rem]`, `gap-8` (fixed tracks: a `minmax()` track is grown to its max before `1fr` gets the leftover, so `minmax(18rem,24rem)` would stay 24rem at 1024px and leave only 160px per product). Products stay 3 columns with the **desktop** crop (~250 × 240px at 1440); the cart is the right column (`lg:self-start lg:sticky lg:top-8`). Container `max-w-[76rem] mx-auto`. |

Details:
- **Image swap:** `<picture>` with `<source media="(width >= 64rem)" srcset={images.desktop}>`, `<source media="(width >= 48rem)" srcset={images.tablet}>` and `<img src={images.mobile}>`, with `width`/`height` attributes and `object-cover` so the box keeps its ratio while loading. `loading="lazy"` for every card except the first row.
- **1024-1280px check:** with the 18rem cart, each product column is ~192px at 1024px, so the 160px pill fits; the pill also has `max-w-[calc(100%-1rem)]` as a guard.
- **Large screens (≥ 1440px):** the container stops at 76rem and centers; the background stays rose-50.
- **320px:** the pill, the cart lines and the modal lines must not overflow. Long names in the modal **truncate with an ellipsis** (`truncate`, seen in the mobile design "Vanilla Bean Crème B…"); in the cart they wrap.
- Typography doesn't change between breakpoints.

## 8. Components
### App (`App.tsx`)
- **Purpose:** page shell and provider.
- **Structure:** `<CartProvider>` → `<main class="…container, lg grid">` with `<ProductList/>` and `<Cart/>`, then `<OrderConfirmedDialog/>`; a small `<footer>` attribution below `main` (starter text: "Challenge by Frontend Mentor. Coded by Jose Rios."), centered, 0.75rem, rose-500. Also one visually hidden `<p aria-live="polite">` that the context writes cart announcements to (section 12).

### ProductList (`ProductList.tsx`)
- **Purpose:** heading and product grid.
- **Structure:** `<section aria-labelledby="desserts-heading">` with `<h1 id="desserts-heading" tabindex="-1">Desserts</h1>` (focus target after a new order) and `<ul role="list" class="grid …">` with `<For each={products}>` → `<li><ProductCard product={p}/></li>`.

### ProductCard (`ProductCard.tsx`)
- **Purpose:** one dessert.
- **Structure:** `<article>`: a `relative` wrapper with the `<picture>` and the `<CartControl>` overlapping its bottom edge; then `<p>` category, `<h2>` name, `<p>` price (`formatPrice`). Props: `product: Product`. Reads `quantityOf(product.id)` from `useCart()`.
- **Content:** e.g. "Waffle" / "Waffle with Berries" / "$6.50"; `alt=""` on the photo, because the name follows right after (or `alt={product.name}`, see Assumptions).
- **States:** in the cart (`quantity > 0`): the photo gets a 2px red inset outline, toggled with Solid 2's class object form: `class={['…', { 'outline-2 -outline-offset-2 outline-red': inCart() }]}`. Inset, so the image size doesn't change.

### CartControl (`CartControl.tsx`)
- **Purpose:** the morphing pill.
- **Structure:** `<Show when={quantity() > 0} fallback={<AddButton/>}>` →
  - **Add:** `<button type="button">` with the cart icon (`alt=""`) + "Add to Cart" and `aria-label="Add to Cart: Waffle with Berries"` (not a visually hidden span: Chrome joins an absolutely positioned `sr-only` span with a space, giving "Add to Cart : Waffle…"). It starts with the visible label (WCAG 2.5.3 Label in Name, for voice control) and still names the product.
  - **Stepper:** a `<div role="group" aria-label="Quantity of Waffle with Berries">` with `<button aria-label="Decrease quantity">` (IconDecrement), `<span aria-live="off">{quantity()}</span>`, `<button aria-label="Increase quantity">` (IconIncrement).
- **States:**
  - Add: default white bg, 1px rose-400 border, rose-900 text; **hover/focus-visible:** border red, text red (active-states.jpg).
  - Stepper: red bg, no border, white count; icon buttons: 1px white border, white icon; **hover:** white bg, red icon.
  - Focus-visible on every button: the shared focus ring (2px rose-900 outline, 2px offset, via the `focus-ring` mixin or `focus-visible:outline-*` utilities).
- **Focus management:** clicking Add swaps the button for the stepper, so the focused element disappears. After `add()`, move focus to the stepper's **increase** button. After a decrease to 0, move focus to the new **Add** button. In the click handler: call the action, then `flush()` (Solid 2 batches writes to a microtask, so the new button doesn't exist yet), then focus the button through its `ref`.

### Cart (`Cart.tsx`)
- **Purpose:** the order so far.
- **Structure:** `<aside aria-labelledby="cart-heading">` with `<h2 id="cart-heading">Your Cart ({count()})</h2>`; `<Show when={count() > 0} fallback={<EmptyCart/>}>` → `<ul>` of `<CartItem>` (`<For each={state.lines}>`), the total row (`<p>Order Total</p><p>{formatPrice(total())}</p>`), the carbon-neutral box (`<p><img alt=""> This is a <strong>carbon-neutral</strong> delivery</p>`), `<button type="button">Confirm Order</button>`.
- **States:** Confirm: red bg, white text; **hover:** red-dark bg; focus-visible ring.

### CartItem (`CartItem.tsx`)
- **Purpose:** one cart line.
- **Structure:** `<li>` flex row: left `<p>` name, then a row `<span>{qty}x</span> <span>@ {formatPrice(price)}</span> <span>{formatPrice(price * qty)}</span>`; right `<button aria-label="Remove Classic Tiramisu from cart">` with IconRemove. Props: `line: CartLine` (looks up the product by id).
- **States:** remove: rose-400 circle border and icon (the design's rose-300 gives ~2:1 on white; a control's outline needs 3:1, WCAG 1.4.11); **hover/focus-visible:** border and icon rose-900.
- **Focus:** after a remove, move focus to the next line's remove button, or to the cart heading if the cart is now empty (give `h2` `tabindex="-1"`).

### EmptyCart (`EmptyCart.tsx`)
- `<div>` centered: `illustration-empty-cart.svg` (`alt=""`, ~8rem) + `<p>Your added items will appear here</p>`, vertical padding ~1rem.

### OrderConfirmedDialog (`OrderConfirmedDialog.tsx`)
- **Purpose:** the order summary.
- **Structure:** `<dialog aria-labelledby="order-title" aria-describedby="order-desc">` with `ref`; `icon-order-confirmed.svg` (`alt=""`), `<h2 id="order-title">Order Confirmed</h2>`, `<p id="order-desc">We hope you enjoy your food!</p>`, a rose-50 box with `<ul>` of lines (thumbnail `alt=""`, name `truncate`, `{qty}x` red, `@ $price` rose-500, line total right) and the "Order Total" row, then `<button type="button" autofocus>Start New Order</button>`.
- **Behavior:** a two-argument `createEffect(() => orderConfirmed(), open => open ? dialog.showModal() : dialog.close())` keeps the element in step with the signal. `Escape` closes the dialog without our code, so sync the signal back with `dismissOrder()`: on `cancel` (fired synchronously on the keypress) and on `close` **only if `!dialog.open`**. `close` is queued as a separate task and can arrive late, even after the dialog was reopened; without the guard a stale `close` would shut the new dialog, and without `cancel` a reopen right after `Escape` would set an already-`true` signal and do nothing. **Start New Order** → `startNewOrder()` (clears the cart, closes the dialog) → focus the "Desserts" h1, because Confirm Order no longer exists.
- **States:** Start New Order like Confirm Order (hover red-dark, focus ring).
- **Responsive:** see section 7 (bottom sheet → centered). `max-height: calc(100dvh - 2rem)` with `overflow-y: auto` so long orders scroll inside the dialog. The summary list itself can get `max-h-[16rem] overflow-y-auto` on desktop (assumption).
- **Motion:** fade/slide up on open (`@starting-style` or a keyframe) in `_dialog.scss`; none under `prefers-reduced-motion`.

### Icons (`icons.tsx`)
- `IconIncrement`, `IconDecrement` (10 × 10 plus/minus) and `IconRemove` (10 × 10 cross), copied from the starter SVGs with the `fill` changed to `currentColor`, `aria-hidden="true"`. The surrounding circle is the button's own border, not part of the SVG.

## 9. Behavior & logic
### Types (`types.ts`)
```ts
type ProductImages = { thumbnail: string; mobile: string; tablet: string; desktop: string };
type Product = { id: string; name: string; category: string; price: number; image: ProductImages };
type CartLine = { id: string; quantity: number };
```

### Products (`lib/products.ts`, pure)
- `slugify(name)`: `"Vanilla Bean Crème Brûlée"` → `"vanilla-bean-creme-brulee"` (lowercase, `normalize('NFD')` and strip accents, non-alphanumerics → `-`). The data has no ids, and the names are unique.
- `toProducts(raw)`: maps the JSON to `Product[]` with `id: slugify(name)`; `productsById` is a `Map` built once.

### Cart (`lib/cart.ts`, pure, no Solid import; every function returns a **new** array)
- `addToCart(lines, id)`: appends `{ id, quantity: 1 }` if `id` is missing; otherwise increments it. **Insertion order is kept**: the design lists Tiramisu, Crème Brûlée, Panna Cotta, which is not the product order.
- `changeQuantity(lines, id, delta)`: adds `delta`; a quantity ≤ 0 removes the line; an unknown id returns the lines unchanged.
- `removeFromCart(lines, id)`: drops the line whatever its quantity.
- `countItems(lines)`: sum of quantities (the "(7)" in the title).
- `orderTotal(lines, productsById)`: sum of `price × quantity`, computed in **cents** (`Math.round(price * 100)`) and divided at the end, to avoid float drift.
- `formatPrice(amount)`: `Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })` → `"$46.50"`, `"$4.00"`.

### Store (`context/CartContext.tsx`)
- `const [state, setState] = createStore<{ lines: CartLine[] }>({ lines: [] })`; `const [orderConfirmed, setOrderConfirmed] = createSignal(false)`.
- `quantityOf(id) = state.lines.find(l => l.id === id)?.quantity ?? 0`; `count = createMemo(() => countItems(state.lines))`; `total = createMemo(() => orderTotal(state.lines, productsById))`.
- Actions: `add`, `increment` (= `changeQuantity(+1)`), `decrement` (`-1`), `remove`, `confirmOrder` (only when `count() > 0`), `startNewOrder` (`lines = []`, `setOrderConfirmed(false)`). Each writes `setState(s => { reconcile(next, 'id')(s.lines) })`: the draft setter plus a keyed reconcile, so existing line objects keep their identity and `<For>` only touches the changed rows.
- Each action also writes a short message to the live region, e.g. "Classic Tiramisu added to cart. 1 in cart.", "Classic Tiramisu removed from cart.", "Cart cleared. Start a new order."
- `useContext(CartContext)` throws `ContextNotFoundError` outside the provider (Solid 2's default-less context), so there is no hand-written guard.

### Rules
- No maximum quantity (not specified).
- "Confirm Order" exists only when the cart has items, so an empty order can't be confirmed.
- The modal shows the cart as it was when confirmed. The background is inert while it is open, so the cart can't change underneath it.
- No API, no persistence.

## 10. Assets
| File (starter) | Location in source | Used in | Notes |
| --- | --- | --- | --- |
| `data.json` | `src/data/products.json` | `lib/products.ts` | `./assets/images/` → `./images/` in every path |
| `assets/images/image-*-{thumbnail,mobile,tablet,desktop}.jpg` (36 files) | `public/images/` | ProductCard `<picture>`, dialog thumbnails | copied to `dist/images/`, referenced with relative paths from the JSON |
| `assets/images/favicon-32x32.png` | `public/favicon-32x32.png` | `index.html` | relative `href` |
| `assets/images/icon-add-to-cart.svg` | `src/assets/icons/` | Add to Cart pill | imported URL, `alt=""` |
| `assets/images/icon-increment-quantity.svg` | inlined in `components/icons.tsx` | stepper + | `fill="currentColor"` |
| `assets/images/icon-decrement-quantity.svg` | inlined in `components/icons.tsx` | stepper − | `fill="currentColor"` |
| `assets/images/icon-remove-item.svg` | inlined in `components/icons.tsx` | CartItem | `fill="currentColor"` |
| `assets/images/icon-carbon-neutral.svg` | `src/assets/icons/` | Cart note | imported URL, `alt=""` |
| `assets/images/icon-order-confirmed.svg` | `src/assets/icons/` | Dialog | imported URL, `alt=""` |
| `assets/images/illustration-empty-cart.svg` | `src/assets/icons/` | EmptyCart | imported URL, `alt=""` |
| `assets/fonts/RedHatText-VariableFont_wght.ttf` | `src/assets/fonts/` | `_fonts.scss` | one variable file covers 400-700 |

Not copied: the italic variable font and `static/` fonts (the variable file covers every weight), `preview.jpg`, the starter `index.html`, `README*.md`, `style-guide.md`, `AGENTS.md`, `CLAUDE.md`, `.gitignore`, `design/`.

## 11. Tests
Runner: Vitest (`src/**/*.test.ts`, Node environment) + Playwright (Chromium, `tests/e2e/`).

### Unit tests (max 7), all in `src/lib/cart.test.ts`
| # | Function | Case | Expected |
| --- | --- | --- | --- |
| 1 | `addToCart` | add `tiramisu` to a cart holding `[creme-brulee×1]` | `[creme-brulee×1, tiramisu×1]`, order kept, input array not mutated |
| 2 | `addToCart` | add an id already in the cart (`tiramisu×1`) | `tiramisu×2`, still one line |
| 3 | `changeQuantity` | `delta -1` on a line with quantity 1 | the line is removed |
| 4 | `removeFromCart` | remove `creme-brulee×4` from a 3-line cart | the 2 other lines are left untouched, in order |
| 5 | `countItems` | the design cart (`tiramisu×1, creme-brulee×4, panna-cotta×2`) | `7`; `0` for `[]` |
| 6 | `orderTotal` | the design cart with the real prices | `46.5` exactly (cents math) |
| 7 | `formatPrice` | `46.5`, `4`, `0` | `"$46.50"`, `"$4.00"`, `"$0.00"` |

### Browser tests (1-3), `tests/e2e/cart.spec.ts`
| # | User story | Steps | Expected |
| --- | --- | --- | --- |
| 1 | Add and change quantity | Click "Add to Cart" on Waffle with Berries; click "Increase quantity" twice; click "Decrease quantity" three times | After adding: the stepper shows `1`, the heading reads "Your Cart (1)", focus is on "Increase quantity". After +2: `3`, the cart line shows "3x" and "$19.50", the total is "$19.50". After −3: "Add to Cart" is back, "Your Cart (0)" and "Your added items will appear here" |
| 2 | Remove from cart | Add Classic Tiramisu and Pistachio Baklava; click "Remove Classic Tiramisu from cart" | One line left (Baklava), "Your Cart (1)", total "$4.00"; the Tiramisu card shows "Add to Cart" again |
| 3 | Confirm and start a new order | Add Tiramisu ×1, Crème Brûlée ×4 (add + 3 increases), Panna Cotta ×2; click "Confirm Order"; check the dialog; click "Start New Order" | Dialog "Order Confirmed" is visible with 3 lines and "$46.50"; after Start New Order the dialog is closed, "Your Cart (0)", every card shows "Add to Cart", the "Desserts" heading has focus |

Use role-based locators (`getByRole('button', { name: 'Add to Cart: Waffle with Berries' })`, `getByRole('dialog', { name: 'Order Confirmed' })`), so the tests also check the accessible names.

## 12. Accessibility
- Landmarks: `<main>` (products section + cart `<aside>`), `<footer>`. Headings: one `<h1>` "Desserts"; product names `<h2>`; cart title `<h2>`; dialog title `<h2>`.
- Every button has an accessible name that includes the product: "Add to Cart: Waffle with Berries" (visible label first, WCAG 2.5.3), "Increase/Decrease quantity" inside a group labelled "Quantity of …", "Remove … from cart". The icons are `aria-hidden` / `alt=""`.
- Focus is never lost: the Add ↔ stepper swap, a remove and Start New Order each move focus as described in section 8.
- One polite live region (`CartAnnouncer`, `role="status"`) announces cart changes, one message per action, e.g. "Classic Tiramisu: 1 in cart. 1 item in total." It is rendered **outside `<main>`**: while the modal is open the rest of the page is inert, and an inert live region is not announced.
- `<dialog>` with `showModal()`: focus moves inside (the `autofocus` button), `Escape` closes it, the page behind is inert, focus is restored. `aria-labelledby` points to the title. Body scroll locked with `body:has(dialog[open]) { overflow: hidden }`.
- Focus ring on every interactive element via `:focus-visible`: a two-tone ring, 2px rose-900 outline with 2px offset plus a 2px white `box-shadow` that fills the gap, so it shows on white panels and on dark photos. On the red stepper: a plain white outline (`focus-visible:outline-white shadow-none`).
- Contrast: rose-500 on white ≈ 5.6:1, ok; white on red hsl(14 86% 42%) ≈ 4.9:1, ok; rose-400 (borders and icons only) is decorative, and its meaning is carried by the accessible name.
- Prices and quantities are real text, never images. Hit areas ≥ 24 × 24px (WCAG 2.2 target size): pad the 20px stepper and remove circles.
- `prefers-reduced-motion: reduce`: no dialog animation and no pill transition (`motion-reduce:transition-none`).

## 13. Showcase entry
Entry to insert at the **start** of the `projects` array for level `junior` in `docs/assets/rawProjectsData.json`, so the newest challenge shows first in its tab:
```json
{
  "url": "./junior/product-list-with-cart/dist/",
  "img": "https://res.cloudinary.com/dz209s6jk/image/upload/f_auto,q_auto,w_700/Challenges/hnwdoqpec5hxujjl1nj7.jpg",
  "name": "Product List with Cart",
  "title": "SOLIDJS - TS - TAILWIND - SASS",
  "subtitle": ""
}
```
And a matching row at the end of the root `README.md` Junior table:
```
| Product List with Cart | SolidJS · TypeScript · Tailwind · SASS | [Code](docs/junior/product-list-with-cart/) · [Live](https://josechallenges.netlify.app/junior/product-list-with-cart/dist/) |
```

## 14. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px (empty, selected and confirmation states)
- [ ] Layout adapts at `md` (48rem) and `lg` (64rem) without horizontal scroll (down to 320px), and holds at 1920px
- [ ] All interactive states implemented: Add-to-Cart hover, stepper icon hover, remove hover, Confirm / Start New Order hover, focus-visible everywhere, selected photo border
- [ ] All user stories in section 3 work, with the mouse and with the keyboard alone
- [ ] Accessible: keyboard operable, visible focus, focus never lost, valid semantic HTML, the dialog works with `Escape`
- [ ] Unit tests and browser tests in section 11 pass
- [ ] Every command in section 5 runs without errors; `npm run build` has no type errors; `npm run lint` is clean
- [ ] Works when served with `npx serve docs` from `/junior/product-list-with-cart/dist/`, no broken image, icon or font paths
- [ ] Only source and deploy files are committed (no `node_modules/`, no test reports); the JSON files in section 4 are un-ignored; `dist/` is committed
- [ ] Showcase JSON (card first in Junior) and README updated

## 15. Assumptions
1. **Tablet layout** is not in the free designs: 3 product columns with the cart below from 48rem, and the cart side column from 64rem (section 7).
2. **Sticky cart on desktop** (`lg:sticky lg:top-8`): not shown, but it keeps the total visible while scrolling the 3-row grid.
3. **Cart order** = order of first addition (matches the design).
4. **Design inconsistency:** the designs disagree on two prices: the Salted Caramel Brownie shows $5.50 on the product grid and $3.00 behind the confirmation modal, and the Vanilla Panna Cotta shows $12.00 behind the modal. The prices from `data.json` win: Brownie $4.50, Panna Cotta $6.50.
5. **Closing the dialog with `Escape`** keeps the cart (the user can review and confirm again); only "Start New Order" resets it. Clicking the backdrop does nothing.
6. **Product photo alt text:** `alt=""`, since the `<h2>` name follows right after and repeating it would be noise for screen readers.
7. **Long product names** wrap in the cart and truncate with an ellipsis in the modal (as in the mobile design).
8. **No max quantity** per item.
9. **Attribution footer** kept from the starter, small and below `main`.
10. **`--color-red-dark`** hover color (hsl(14, 86%, 30%)) is read from active-states.jpg; it is not in the style guide.

## 16. Implementation plan
Tickets: 1 · single ticket (one page, local data, no API or persistence, 8 steps). Progress is tracked in `.claude/context/current-feature.md`, not here.

### T1 · Product list with cart
- **Done when:** every user story in section 3 and every acceptance criterion in section 14 pass.
- **Depends on:** none
- **Branch:** `feature/product-list-with-cart`

| Step | Commit message | Main files | Check |
| --- | --- | --- | --- |
| T1.1 | `product list: scaffold solid ts with tailwind, sass, vitest, playwright, oxlint and gitignore` | scaffold + clean-up, `vite.config.ts`, `tsconfig.app.json`, `package.json` scripts, `.oxlintrc.json`, `playwright.config.ts`, `index.html`, `public/` (favicon, images), `src/assets/`, `src/data/products.json`, root `.gitignore` | `npm run dev` shows an empty shell with no console errors; `npm run build` writes `dist/index.html`; `npm run lint` runs; the three `git check-ignore` checks print the expected rules |
| T1.2 | `product list: tailwind theme tokens, red hat text font and scss base` | `src/styles/tailwind.css`, `main.scss`, `_fonts.scss`, `_mixins.scss`, `_base.scss`, `src/index.tsx` | a test `<h1 class="text-rose-900 font-bold text-[2.5rem]">` renders in Red Hat Text on a rose-50 page; `bg-rose-200` (a default Tailwind color) generates nothing; DevTools shows the SCSS rules inside `@layer components` |
| T1.3 | `product list: pure cart and product functions with unit tests` | `src/types.ts`, `lib/products.ts`, `lib/cart.ts`, `lib/cart.test.ts` | `npm run test:run`: the 7 unit tests pass; `npm run typecheck` and `npm run lint` clean |
| T1.4 | `product list: product grid with responsive pictures and first build` | `App.tsx`, `ProductList.tsx`, `ProductCard.tsx`, `CartControl.tsx` (Add button only, no action yet), `dist/` | 9 cards render from the JSON; at 375 / 768 / 1440px DevTools `currentSrc` shows the mobile / tablet / desktop crop; the pill overlaps the photo edge; `npx serve docs` shows it at `/junior/product-list-with-cart/dist/` with every image loading |
| T1.5 | `product list: cart context, add/stepper control and cart panel` | `context/CartContext.tsx`, `CartControl.tsx`, `Cart.tsx`, `CartItem.tsx`, `EmptyCart.tsx`, `icons.tsx` | adding, + / −, decrementing to 0 and removing all update the card, the cart lines, "(n)" and the total; the photo border shows when selected; the empty state shows at 0; the desktop cart sits in the right column |
| T1.6 | `product list: order confirmed dialog and start new order` | `OrderConfirmedDialog.tsx`, `_dialog.scss`, `CartContext.tsx` | Confirm Order opens the modal with thumbnails, lines and "$46.50" for the design cart; `Escape` closes it and keeps the cart; Start New Order empties everything; bottom sheet at 375px, centered at 1440px; the page doesn't scroll behind it |
| T1.7 | `product list: hover and focus states, focus management, live region, responsive polish` | components, `_base.scss`, `_dialog.scss` | every state in section 8 matches active-states.jpg; Tab-only run through add → + → − → remove → confirm → new order never loses focus; no horizontal scroll at 320px; the pill fits at 1024px; reduced motion removes the animations |
| T1.8 | `product list: e2e tests, build and showcase card` | `tests/e2e/cart.spec.ts`, `dist/`, `docs/assets/rawProjectsData.json`, root `README.md` | `npm run test:e2e`: the 3 browser tests pass; `npm run build` clean; the card shows first in the Junior tab of `npx serve docs` and opens the working page |
