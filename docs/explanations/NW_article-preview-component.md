# Article Preview Component: how it works

## Summary

An article card with an image, a title, an excerpt and an author row with a share button. Clicking the share icon toggles a "SHARE" tooltip with social icons:

- on mobile, the tooltip **covers the author row**;
- on desktop, it **floats above the button with a little arrow**.

It's HTML/CSS + a few lines of vanilla JS. The main things to take away:

- **Class toggling** as the bridge between JS (the state) and CSS (the look).
- **Absolute positioning inside a `position: relative` parent**, and the **CSS border triangle** trick for the arrow.
- **`z-index` on a flex item**: why the share icon stays clickable on top of the mobile tooltip.
- Two real weak spots worth fixing: the clickable `<i>` isn't keyboard accessible, and checking the screen width in JS gets out of sync on resize.

### Stack

- HTML/CSS + vanilla JavaScript
- Font Awesome 4.7 icons, Manrope from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

## The Flow

```
index.html
 ├─ <head>: articlePrevCmpStyle.css, Font Awesome 4.7 (CDN), favicon, Manrope 500/700
 └─ <body>                                 flex, centres <main>
     ├─ <main>                             flex column → row at ≥ 500px
     │   ├─ <picture><img drawers></picture>
     │   └─ <section>
     │       ├─ h2 + p
     │       └─ <footer>  (position: relative)
     │           ├─ <picture> avatar + <figcaption> name/date
     │           ├─ <i class="fa fa-share share-icon">   ← click target
     │           └─ <div class="tooltip">                ← hidden (display: none)
     └─ <script src="articlePrevCmp.js">
```

1. **Load:** the CSS and the icon font load in `<head>`. The `<script>` sits at the end of `<body>`, so when it runs the elements it looks up already exist.
2. **Styles:** [articlePrevCmpStyle.css](docs/newbie/article-preview-component/articlePrevCmpStyle.css) is mobile-first (it says so on line 1). The card is a column: image on top, text below.
3. **Layout (≥ 500px):** `main` becomes a row (image left, text right) at half the viewport width.
4. **Click on share:** [articlePrevCmp.js](docs/newbie/article-preview-component/articlePrevCmp.js) toggles `.active-share` on the icon (dark circle). Then it reads `window.innerWidth` and toggles either `.mobile-active` or `.desktop-active` on the tooltip. Each class switches `display: none` to `block` and positions the tooltip differently.
5. **Click again:** the same toggles run again and hide it.

There is no stored state: the **classes on the elements are the state**.

## Files

The project has no build step, so every file is source. Nothing is generated.

| File | Responsibility |
| --- | --- |
| [index.html](docs/newbie/article-preview-component/index.html) | Structure and content: image, article text, author row, share icon, tooltip markup |
| [articlePrevCmpStyle.css](docs/newbie/article-preview-component/articlePrevCmpStyle.css) | Tokens, reset, mobile-first layout, share button states, both tooltip variants |
| [articlePrevCmp.js](docs/newbie/article-preview-component/articlePrevCmp.js) | Click handler that toggles the state classes |
| `images/drawers.jpg`, `images/avatar-michelle.jpg` | Article image and author avatar (binary assets) |

Icons come from **Font Awesome 4.7 via CDN** (`<i class="fa fa-share">`) instead of the SVGs in the starter. The favicon comes from the showcase (`../../assets/favicon.png`).

## Code Walkthrough

### 1. The click handler: toggling classes

- Where: [articlePrevCmp.js:1-12](docs/newbie/article-preview-component/articlePrevCmp.js#L1-L12)
  ```js
  shareBtn.addEventListener('click', evt => {
  	shareBtn.classList.toggle('active-share');
  	if(window.innerWidth < 500) {
  		tooltip.classList.toggle('mobile-active');
  	} else {
  		tooltip.classList.toggle('desktop-active');
  	}
  });
  ```
- `classList.toggle(name)` adds the class if it's missing and removes it if it's there. One line gives open/close behaviour.
- JS never sets styles directly. It only adds or removes classes, and the CSS decides what those classes look like. That's a good split.
- **Bug: the breakpoint is decided at click time.**
  1. Open the tooltip on a narrow window: it gets `.mobile-active`.
  2. Widen the window: it keeps `.mobile-active` and looks wrong.
  3. Click again: the handler now toggles `.desktop-active` **on**, while `.mobile-active` stays on too.
  
  The root cause is that JS decides **presentation** (which layout to use), which is CSS's job.
- **The fix** is one state class plus CSS media queries:
  ```js
  shareBtn.addEventListener('click', () => {
    const open = footer.classList.toggle('is-sharing'); // toggle returns the new state
    shareBtn.setAttribute('aria-expanded', open);
  });
  ```
  ```css
  .is-sharing .tooltip { display: block; /* mobile position */ }
  @media (min-width: 500px) { .is-sharing .tooltip { /* desktop position + arrow */ } }
  ```
  The breakpoint then lives in one place (CSS), and the layout follows the window size live.
- The selector `'.fa.fa-share.share-icon'` couples the JS to the **icon library's** class names. If you swap Font Awesome for an inline SVG, the JS breaks. Select by a class (or `id` / `data-` attribute) that exists only for behaviour, e.g. `.share-icon` or `[data-share-toggle]`.

### 2. Positioning the tooltip

- Where: [articlePrevCmpStyle.css:51-57](docs/newbie/article-preview-component/articlePrevCmpStyle.css#L51-L57) and [articlePrevCmpStyle.css:86-129](docs/newbie/article-preview-component/articlePrevCmpStyle.css#L86-L129)
  ```css
  main section footer { display: flex; position: relative; }
  .tooltip { display: none; position: absolute; }
  .tooltip.mobile-active  { display: block; width: 110%; top: 0; left: -1.2rem; }
  .tooltip.desktop-active { display: block; left: 100%; top: -70px; transform: translatex(-95%); }
  ```
- An `absolute` element is placed relative to its nearest **positioned ancestor**, here the `footer` with `position: relative`. Without that, the tooltip would be placed relative to the page.
- **Mobile:** `top: 0` covers the footer row. `left: -1.2rem` and `width: 110%` stretch it past the section's padding so it reaches the card edges.
  - That's approximate: 110% only matches if the padding is about 5% of the width. Negative margins equal to the padding (or `inset: 0 -1.2rem`) would be exact.
- **Desktop:** `left: 100%` puts its left edge at the footer's right edge, then `translateX(-95%)` pulls it back by 95% of **its own** width, so it ends just past the share button. `top: -70px` lifts it above the row.
  - Percentages in `left` refer to the **parent**, percentages in `translate` refer to the **element itself**. Mixing the two is a classic way to align against both.

### 3. The arrow: the CSS border triangle

- Where: [articlePrevCmpStyle.css:121-129](docs/newbie/article-preview-component/articlePrevCmpStyle.css#L121-L129)
  ```css
  .tooltip.desktop-active::before {
  	content: '';
  	position: absolute;
  	top: 100%;
  	border: solid 15px transparent;
  	border-top-color: var(--very-dark-grayish-blue);
  }
  ```
- An element with **zero size and thick borders** draws four triangles that meet in the middle, one per border. Make three of them transparent and only the top one is visible: a downward triangle.
- `::before` with `content: ''` creates that element without any extra HTML. `top: 100%` hangs it just below the tooltip.
- A modern alternative is `clip-path: polygon(...)` on a small square. The border trick still works everywhere and is worth knowing.

### 4. `z-index` on a flex item: why the icon stays clickable

- Where: [articlePrevCmpStyle.css:71-84](docs/newbie/article-preview-component/articlePrevCmpStyle.css#L71-L84) (`z-index: 10`) and [articlePrevCmpStyle.css:94](docs/newbie/article-preview-component/articlePrevCmpStyle.css#L94) (`z-index: 0`)
- On mobile the tooltip covers the whole footer, including the share icon. If it were on top, you couldn't click the icon again to close it.
- `z-index` normally only works on **positioned** elements. But the share icon is a **flex item** (a child of the flex `footer`), and flex and grid items accept `z-index` even with `position: static`. So the icon (10) paints above the tooltip (0), and the dark circle stays visible and clickable.
- This is subtle. Adding `position: relative` to `.share-icon` makes the intent obvious to the next reader.

### 5. The desktop image crop

- Where: [articlePrevCmpStyle.css:36-40](docs/newbie/article-preview-component/articlePrevCmpStyle.css#L36-L40) and [articlePrevCmpStyle.css:138-140](docs/newbie/article-preview-component/articlePrevCmpStyle.css#L138-L140)
- `object-fit: cover` is set, but it does nothing here: it only matters when the `<img>` has **both** a width and a height that differ from the image's ratio, and this one has no height.
- The crop actually comes from `width: 150%` plus `overflow: hidden` on `main`: the image is scaled up and the edges are cut off.
- The intended version: give the picture a column width (`flex: 0 0 40%`), and give the img `height: 100%; width: 100%; object-fit: cover`. The image then fills its column at any card height.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| `classList.toggle()` | articlePrevCmp.js:5-11 | Adds or removes a class: the open/close state |
| `addEventListener('click')` | articlePrevCmp.js:4 | Runs the handler on each click |
| `window.innerWidth` | articlePrevCmp.js:7 | Viewport width, read once per click (the source of the resize bug) |
| Script at the end of `<body>` | index.html:53 | The DOM above exists when the script runs (alternative: `defer` in `<head>`) |
| `position: relative` / `absolute` | css:56, 89 | The tooltip is positioned against the footer |
| `left: %` vs `translate(%)` | css:116-119 | Percent of the parent vs percent of the element itself |
| CSS border triangle with `::before` | css:121-129 | Draws the tooltip arrow with borders, no extra HTML |
| `z-index` on a flex item | css:77 | Keeps the icon above the mobile tooltip without `position` |
| Mobile-first `min-width` query | css:132 | Column by default, row from 500px |
| `border-radius: 50%` | css:68, 76 | Round avatar and round icon button |
| `rem` with `:root { font-size: 13px }` | css:7 | Every `rem` is 13px. That's convenient for sizing, but it ignores the user's browser font-size setting |
| Icon font (Font Awesome 4.7 CDN) | index.html:7 | Icons as font glyphs via `<i class="fa ...">` |

## Patterns & Principles

### Separation of concerns: JS holds the state, CSS holds the look

- **What it is:** JS decides *what state* the UI is in, and CSS decides *what each state looks like*.
- **Where it shows up here:** half applied. JS only toggles classes (good), but it also picks the mobile or desktop *variant* (that's presentation).
- **Why it helps:** with one `.is-sharing` class and the breakpoint in a media query, the 500px value lives in one place, the layout reacts to resizes, and the JS shrinks to a few lines.
- **Trade-off / alternative:** when JS really needs to know the breakpoint (e.g. to run different logic), use `matchMedia('(min-width: 500px)')` and listen to its `change` event, so it stays in sync.

### Accessibility-first semantic HTML (mostly missing)

- **What it is:** use the element whose built-in behaviour matches the job.
- **Where it shows up here:**
  - The share control is an `<i>` with a click listener. It **can't be focused with Tab or activated with Enter/Space**, and it has no accessible name.
  - The social icons in the tooltip are also bare `<i>`s, so they're neither links nor focusable.
  - The footer uses `<picture>` around an `<img>` **and** a `<figcaption>`. That's invalid: `<picture>` may only contain `<source>` and `<img>`, and `<figcaption>` belongs inside `<figure>`.
  - `alt="drawers image"` describes the file, not the picture.
- **Why it helps:** a `<button>` gives focus, keyboard activation and the right role for free. `aria-expanded` tells screen readers whether the tooltip is open.
- **Trade-off / alternative:**
  ```html
  <button class="share-btn" aria-expanded="false" aria-controls="share-menu" aria-label="Share">…icon…</button>
  <div id="share-menu" class="tooltip">… <a href="#" aria-label="Facebook">…</a> …</div>
  ```
  Use `<div class="author">` (or `<figure>`) instead of `<picture>` for the author row. Close the tooltip on `Escape` too.

### Low coupling (select by role, not by appearance)

- **What it is:** a piece of code should depend on as few details of other pieces as possible.
- **Where it shows up here:** the JS selects `.fa.fa-share.share-icon`, so it depends on Font Awesome's classes.
- **Why it helps:** you can change the icon library or the styling class without touching the JS.
- **Trade-off / alternative:** a `js-` prefixed class or a `data-` attribute used only by scripts (`[data-share-toggle]`) is a common convention.

### Mobile-first (applied)

- **What it is:** base CSS for the small screen, with `min-width` queries that add layout.
- **Where it shows up here:** the comment on line 1 and `@media (min-width: 500px)`.
- **Why it helps:** the stacked card needs no overrides, and the row layout is added on top.
- **Trade-off / alternative:** 500px is early for a side-by-side card at `width: 50%` (250px wide). A breakpoint around 800px with a `max-width` on `main` fits the design better.

## Possible Improvements

Optional learning exercises, not requirements:

- **Replace the `<i>` with a real `<button>`**, with `aria-label`, `aria-expanded` and `Escape` to close, and make the social icons links. *Principle: semantic, accessible HTML.*
- **One state class and CSS media queries** instead of `window.innerWidth` in the click handler (walkthrough §1). This fixes the resize bug. *Principle: separation of concerns; single source of truth for the breakpoint.*
- **Fix the image crop with `object-fit`** on a sized image instead of `width: 150%` (walkthrough §5). *Principle: use the tool built for the job.*
- **Drop `:root { font-size: 13px }`** and size things in `rem` from the default 16px (or set `font-size: 81.25%`). A px root size overrides the user's browser font preference. *Principle: respect user settings (WCAG 1.4.4, resize text).*
- **Fix the invalid HTML** (`<figcaption>` inside `<picture>`), and replace the off-palette `snow` with a token. Optionally, swap the Font Awesome CDN (a whole icon font for 4 icons) for the starter's inline SVGs. *Principle: valid markup; performance.*
