# Blogr Landing Page: how it works

> The code lives in another repo: [Brownny87/blogr-landing-page-main](https://github.com/Brownny87/blogr-landing-page-main). Links below point to the commit this explanation was written from (`4213779`).

## Summary

A marketing landing page: a gradient hero with a navigation bar and dropdown menus, three content sections with large illustrations that bleed off the edges, and a dark footer. On screens up to 1000px the navigation turns into a hamburger menu. It's plain HTML/CSS + a 7-line JS file, written by **two people** in parallel. The main things to take away:

- **Collaborating with Git**: one branch per part of the page, a pull request, a temporary CSS file to avoid conflicts, and a final "consolidation" commit.
- **CSS-only dropdowns** with `li:hover > ul`.
- **A hamburger menu** made of one class toggle in JS; CSS does the rest.
- **`<picture>` + `<source media>`** to switch images per screen size.
- **Illustrations that overflow their container** with `transform`, `position: absolute` and `clip-path`, and the `overflow-x: hidden` that hides the side effect.
- Honest weak spots: the web fonts never load, a background declaration is invalid, the dropdowns don't work with the keyboard, and the two authors' CSS styles don't match.

### Stack

- HTML/CSS + vanilla JavaScript
- Git branches and a pull request for the teamwork
- **Tooling:** none: no build step, packages or automated tests

## How it was built (the collaboration)

The commit history tells the story:

```
master ── creacion de proyecto (Brownny87)
   ├── header      (Brownny87)  header, nav, dropdowns, hamburger menu → Estilo.css, Menu.js
   └── index-main  (Jose Rios)  <main> sections + footer → temporal.css
           │  merges 'header' in to stay up to date
   PR #2: header → master
   Merge branch 'header'
   Consolidacion: temporal.css merged into Estilo.css, files moved from
                  blogr-landing-page-main/ to the repo root
   Arreglo Hamburguesa iconos, Links desarrolladores (credits)
```

- **Splitting by area of the page** (header vs main) is the simplest way for two people to work in parallel: they rarely touch the same lines.
- **A temporary stylesheet** (`temporal.css`) was a smart move: if both had edited `Estilo.css` at the same time, every merge would have had conflicts. The price is a manual "consolidation" step at the end, and the two halves of the CSS still look like two different authors (see section 7, "Two CSS styles in one file").
- **What could be better:** commit messages like "commit porque sí" or "commit de prueba" don't tell the other person anything. Short messages that say *what* changed ("main: section B layout") make a shared history readable. Agreeing on naming (English or Spanish, utility classes or component classes) before starting avoids the mixed styles.

## The Flow

There's almost no runtime logic: the browser parses the HTML, applies the CSS, and one click listener runs for the hamburger.

```
<body>
 ├─ <header>                       gradient + pattern background, rounded bottom-left corner
 │   ├─ .container-cabeza
 │   │   ├─ .container-logos       logo + #hamburguesa (hidden above 1000px)
 │   │   └─ #container-navegacion  <nav> with 3 .lista items, each with a nested <ul> dropdown
 │   │                             + Login / Sign Up
 │   └─ .titulos                   h2 "A modern publishing platform", h4, two CTA links
 ├─ <main>
 │   ├─ section.section-a          "Designed for the future": 2 text blocks + editor illustration
 │   ├─ section.section-b          dark band: circles pattern + phones illustration + text
 │   ├─ section.section-c          laptop illustration + 2 text blocks
 │   └─ <footer>                   logo + 3 columns of links
 ├─ .attribution
 └─ <script src="Menu.js">
```

1. **Load:** the CSS lays out the desktop version: nav in a row, dropdowns hidden (`display: none`), hamburger hidden.
2. **Hovering a nav item (desktop):** `li:hover > ul` shows its dropdown, and the arrow icon rotates 180°. No JS.
3. **At 1000px or less:** the media query stacks everything in a column, hides `#container-navegacion` and shows the hamburger.
4. **Clicking the hamburger:** [Menu.js](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Menu.js) toggles `.container-navegacion--mostrar` (shows the menu card) and `.hamburguesa--open` (swaps the icon for the close ✕).
5. **Storage:** none.

## Files Changed

No build step and no `package.json`: every file is source.

| File | Author | Responsibility |
| --- | --- | --- |
| [index.html](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/index.html) | both | Header and nav (Brownny87), main sections and footer (Jose Rios) |
| [Estilo.css](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css) | both | Lines 1-201 and most of the media query: header (Brownny87). Lines 203-381 and the end of the media query: utilities, sections, footer (Jose Rios, from `temporal.css`) |
| [Menu.js](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Menu.js) | Brownny87 | Hamburger toggle |
| `images/*`, `design/*` | — | Illustrations, icons and the design reference images (binary assets) |
| `.vscode/settings.json` | — | Editor colours (Peacock extension); not part of the site |

## Code Walkthrough

### 1. The hero background: two layers, one invalid line

- Where: [Estilo.css:7-12](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L7-L12)
  ```css
  header {
    background-image: url(images/bg-pattern-intro.svg), -webkit-gradient(linear, left top, right top, from(#ff8f70), to(#ff3d54));
    background-repeat: no-repeat, linear-gradient(90deg, #ff8f70, #ff3d54);
    background-position: 25%;
    border-radius: 0 0 0 80px;
  }
  ```
- **Multiple backgrounds**: `background-image` takes a comma-separated list, painted **first on top**. Here the pattern sits over the orange-to-red gradient. That's the right technique.
- **Two problems:**
  - The gradient uses the **old `-webkit-gradient()` syntax** from ~2010. Browsers still accept it for compatibility, but the standard is `linear-gradient(90deg, #ff8f70, #ff3d54)`.
  - The standard gradient ended up in **`background-repeat`**, which only accepts keywords like `no-repeat`. One invalid value makes the **whole declaration invalid**, so the browser drops it and the pattern **repeats** (the default). Each property expects its own kind of value; the correct pair is:
    ```css
    background-image: url(images/bg-pattern-intro.svg), linear-gradient(90deg, #ff8f70, #ff3d54);
    background-repeat: no-repeat;
    ```
- `border-radius: 0 0 0 80px` rounds only the bottom-left corner: the four values go clockwise from top-left.

### 2. Dropdown menus with `:hover` only

- Where: [index.html:28-42](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/index.html#L28-L42), [Estilo.css:81-93](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L81-L93) and [Estilo.css:75-79](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L75-L79)
  ```css
  header .container-navegacion .menu ul ul { display: none; position: absolute; background: #fff; ... }
  header .container-navegacion .menu ul li:hover > ul { display: block; box-shadow: ...; }
  header .container-navegacion .menu ul .lista > a:hover img { transform: rotate(180deg); }
  ```
- Each nav item is an `<li>` holding a link **and** a nested `<ul>`: the right structure for a dropdown (a list inside a list item). The nested list is hidden; hovering the `<li>` shows it. `>` (**child combinator**) makes sure only the direct sub-list opens. `position: absolute` takes it out of the flow so it floats over the hero instead of pushing content down.
- The arrow rotates on hover, a nice detail with one `transform`.
- **Weak spots:**
  - **Keyboard and touch users can't open it.** `:hover` needs a mouse. Adding `li:focus-within > ul` opens it when a link inside gets keyboard focus, and phones get the same effect from a tap that focuses the link. A fully accessible menu uses a `<button aria-expanded>` per item and a little JS.
  - **The three items share `id="lista"`** ([index.html:28](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/index.html#L28), 43, 57). An `id` must be unique; the CSS already uses the `.lista` class, so the ids can go.
  - The arrow images have `alt="Illustration Laptop Default"`, copy-pasted from somewhere else. They're decorative: `alt=""`.
  - The arrow `<picture>` switches dark/light by **screen width** ([index.html:29-33](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/index.html#L29-L33)): light on the gradient (desktop), dark on the white mobile menu card. That's a correct use of `<source media>`.

### 3. The hamburger menu

- Where: [Menu.js](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Menu.js), [Estilo.css:398-439](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L398-L439)
  ```js
  button.addEventListener("click", () => {
      menuContainer.classList.toggle("container-navegacion--mostrar");
      button.classList.toggle("hamburguesa--open");
  }, false);
  ```
  ```css
  header .hamburguesa--open { content: url(images/icon-close.svg); }
  header .container-cabeza .container-navegacion--mostrar { display: flex; }
  ```
- The JS only **toggles state classes**; the CSS decides what each state looks like. That's good separation: JS owns *state*, CSS owns *looks*. The `--mostrar` / `--open` suffixes follow the **BEM modifier** convention.
- The icon swap is a little-known trick: `content: url(...)` on a **normal element** (not `::before`) replaces what the element renders with that image, so the `<div>` (and its hamburger `<img>`) shows the ✕ instead. It works in modern browsers, but it's surprising to read; swapping the `<img>`'s `src` in JS or showing/hiding two icons is more common.
- The final `false` is the old `useCapture` argument; it's the default, so it can be dropped.
- **Weak spot:** the trigger is a `<div>`, so keyboard users can't reach it and screen readers don't know it's a button or whether the menu is open. The accessible version:
  ```html
  <button id="hamburguesa" class="hamburguesa" aria-label="Open menu" aria-expanded="false" aria-controls="container-navegacion">
  ```
  with `button.setAttribute('aria-expanded', isOpen)` in the listener.

### 4. Utility classes for the main sections

- Where: [Estilo.css:224-282](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L224-L282), [index.html:88-110](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/index.html#L88-L110)
  ```html
  <section class="flex-col section-a container m-b-3">
    <div class="flex">
      <div class="flex-col">
        <div class="m-b-3 w-75"> <h4 class="m-b-2 section-subtitle">...</h4> ...
  ```
- `.flex`, `.flex-col`, `.w-75`, `.m-b-3` are **utility classes**: each does one small thing, and the HTML composes them, the same idea as Bootstrap's or Tailwind's utilities. It's fast to build with and keeps the CSS short.
- In the media query, `.flex { flex-direction: column; }` ([Estilo.css:557-559](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L557-L559)) turns **every** row into a column on mobile in one rule, and `.section-a > div { flex-direction: column-reverse }` puts the illustration above the text for that section only.
- **Weak spots:**
  - `.m-b-1 { margin-bottom: 0 0 1rem 0 }` is invalid (`margin-bottom` takes one value), so that class does nothing. It's unused, which is why nobody noticed.
  - Utility names like `m-b-3` are fine, but mixing them with long descendant selectors in the same file (the header's style) makes the CSS harder to follow.

### 5. Illustrations that bleed off the edges

- Where: [Estilo.css:284-347](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L284-L347)
  ```css
  .section-a div figure img { max-width: 500px; transform: scale(1.5) translate(140px, -50px); }

  .section-b figure > img {          /* the circles pattern */
    position: absolute; top: -400px; left: -200px; width: 800px;
    clip-path: polygon(0% 58%, 100% 58%, 100% 95%, 0% 95%);
  }
  #illustration-phones { position: relative; clip-path: none; width: 400px; z-index: 2; }
  ```
- The design has illustrations **larger than their column** that run off the screen edge and, for the phones, stick out above and below the dark band. Three tools do it:
  - **`transform: scale() translate()`** enlarges and shifts the image **visually** without changing the layout around it (transforms don't affect the flow).
  - **`position: absolute` with negative offsets** places the circles pattern outside its box.
  - **`clip-path: polygon(...)`** keeps only a horizontal band (58% to 95% of the height) of the circles, so they appear only inside the dark section.
- The phones override the `figure > img` rule with an **id selector** (higher specificity) to undo the clip and sit on top with `z-index: 2`.
- Because the images stick out to the right, the page would get a horizontal scrollbar; `body { overflow-x: hidden; }` ([Estilo.css:208](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L208)) hides it. That's the common fix, but it can also hide real layout bugs, so use it knowingly.
- **Magic numbers** (`-400px`, `140px`, `scale(1.5)`) are tuned for one screen size; between 1000px and very wide screens the positions drift. Percentages, `vw` or `clamp()` scale better.
- The editor illustration always uses the desktop image; `illustration-editor-mobile.svg` is in `images/` but unused. Section C shows how to do it with `<picture><source media>` ([index.html:130-133](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/index.html#L130-L133)).

### 6. Fonts and sizes

- Where: [Estilo.css:1-5](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L1-L5), [index.html:1-13](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/index.html#L1-L13)
- **The fonts never load.** The CSS asks for `'Overpass'` and `'Ubuntu'` (the style guide's fonts), but there's no Google Fonts `<link>` or `@import`, so every heading and link falls back to the system `sans-serif`. Unless the visitor happens to have them installed, the page doesn't match the design.
- `* { font-size: 16px; }` sets the size on **every element**, which breaks **inheritance**: a `<span>` inside a 50px heading would be 16px, not 50px, and `em` units stop meaning "relative to the parent". Setting the base size once on `html` (or not at all, the default is 16px) and letting it inherit is the usual approach.

### 7. Two CSS styles in one file

The merge shows in the stylesheet:

| | Header half (Brownny87) | Main half (Jose Rios) |
| --- | --- | --- |
| Naming | Spanish, component-based: `.container-navegacion`, `.hamburguesa--open` | English, utilities: `.flex-col`, `.m-b-3`, `.section-a` |
| Selectors | Long descendant chains: `header .container-cabeza .container-navegacion .menu ul .lista > a` | Short classes |
| Prefixes | Full vendor prefixes (`-webkit-box`, `-ms-flexbox`), as an autoprefixer tool outputs | None |
| Ids | Every element has both an `id` and a `class` with the same name | Classes only, one id for the phones |

- Neither style is wrong, but one file with both is harder to maintain. Agreeing on a convention first (naming language, BEM or utilities, whether to prefix) is part of working in a team.
- The vendor prefixes for flexbox haven't been needed since about 2015.
- The long selectors have **high specificity**: to override one later you need an even longer selector, or `!important` (which the footer ends up using: `align-items: flex-start !important`).
- Dead rules from the merge: `.list > a:hover` in the media query ([Estilo.css:535-543](https://github.com/Brownny87/blogr-landing-page-main/blob/4213779bb41f60be39606423ac57fefb9f3921f7/Estilo.css#L535-L543)) targets `.list`, but the class is `.lista`, so it never matches.

### 8. Semantic structure

- There is no `<h1>`: the hero title is an `<h2>`, its subtitle an `<h4>`, section titles `<h3>` and block titles `<h4>`. Headings should describe the outline (one `h1`, then `h2` for sections, `h3` inside them), not be picked for their size; CSS sets the size.
- The `<footer>` is **inside** `<main>`; the page footer belongs after it, as a sibling.
- Footer links are `<p class="footer-link">` with `cursor: pointer`: they look clickable but aren't links and can't be focused. They should be `<a>`s in a `<ul>`, like the header nav.
- Some `alt` texts don't describe anything useful: `alt="MDN"` on the laptop, `alt="bg illustration"` on a decorative pattern (`alt=""`).

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| Git branches, merges, pull request | repo history | Two people building the header and the main sections in parallel |
| Multiple backgrounds | header | Pattern layered over a gradient |
| `linear-gradient` (and legacy `-webkit-gradient`) | header | Orange-to-red hero background |
| Nested lists + `li:hover > ul` | nav | CSS-only dropdown menus |
| `position: absolute` | dropdowns, section B | Float dropdowns over content; place the circles pattern |
| `transform: rotate / scale / translate` | arrows, illustrations | Rotate arrows on hover; enlarge and shift illustrations without moving the layout |
| `clip-path: polygon()` | section B | Show only a band of the circles pattern |
| `z-index` | phones | Keep the phones above the pattern |
| `<picture>` + `<source media>` | nav arrows, section C | Different image per screen width (art direction) |
| `classList.toggle` | Menu.js | Open/close the mobile menu |
| `content: url()` on an element | `.hamburguesa--open` | Replace the hamburger icon with the close icon |
| Utility classes | main sections | Compose layout in the HTML (`flex`, `m-b-3`, `w-75`) |
| BEM-style modifiers | header | `--mostrar`, `--open` state classes |
| `overflow-x: hidden` | body | Hide the horizontal scroll caused by overflowing illustrations |
| Media query (`max-width: 1000px`) | end of Estilo.css | Hamburger, stacked layout, mobile images |

## Patterns & Principles

### Divide the work so people don't collide

- **What it is:** split a shared codebase along boundaries that rarely overlap, and integrate often.
- **Where it shows up here:** header vs main on separate branches and separate stylesheets; `index-main` merged `header` in midway to stay current.
- **Why it helps:** few merge conflicts and both people can work at the same time.
- **Trade-off / alternative:** separate files postpone the integration cost (the "Consolidacion" commit) and let the styles drift apart. A shared convention agreed at the start keeps the result consistent.

### Separation of concerns: JS for state, CSS for looks

- **What it is:** JS decides *which* state the UI is in; CSS decides how each state looks.
- **Where it shows up here:** `Menu.js` only toggles two classes; everything visual is in CSS.
- **Why it helps:** the menu can be restyled without touching JS, and the JS is tiny.
- **Trade-off / alternative:** the state should also be exposed to assistive tech (`aria-expanded`), which is a JS job too.

### Utility-first CSS

- **What it is:** small single-purpose classes combined in the HTML.
- **Where it shows up here:** `.flex`, `.flex-col`, `.w-75`, `.m-b-*` in the main sections.
- **Why it helps:** fast to build, little CSS, and one rule (`.flex { flex-direction: column }`) can change the whole mobile layout.
- **Trade-off / alternative:** HTML gets longer, and a utility changed in a media query changes it **everywhere** it's used. Component classes (`.feature`, `.feature__text`) keep each section independent.

### Low specificity

- **What it is:** prefer short, single-class selectors so rules are easy to override and reason about.
- **Where it shows up here:** broken in the header half (descendant chains of 5-7 parts) and patched with `!important` in the footer.
- **Why it helps:** fewer "why isn't my rule applying?" moments.

### Accessibility-first semantic HTML

- **What it is:** use elements that carry the right meaning and behaviour.
- **Where it shows up here:** good: nested lists for the nav, `<picture>`, `lang="en"`. Missing: a `<button>` for the hamburger, keyboard-accessible dropdowns, an `<h1>`, real links in the footer, unique ids and meaningful `alt` texts.

## Possible Improvements

Optional learning exercises:

- Load Overpass and Ubuntu from Google Fonts, fix the `background-image` / `background-repeat` pair with a standard `linear-gradient`, and move the base font size from `*` to `html` (**check the Network tab and DevTools' crossed-out declarations**).
- Make the hamburger a `<button>` with `aria-expanded`, and open the dropdowns with `:focus-within` as well as `:hover` (**accessibility**).
- Fix the heading outline (one `<h1>`, then `<h2>`/`<h3>`), move `<footer>` out of `<main>`, turn the footer `<p>`s into links and remove the duplicate `id="lista"` (**semantic HTML**).
- Unify the CSS: one naming convention, flat class selectors instead of long chains, drop the vendor prefixes and the dead `.list`/`.m-b-1` rules (**consistency, low specificity**).
- Rewrite it mobile-first with `min-width` queries, and use `illustration-editor-mobile.svg` through `<picture>` like section C (**mobile-first, art direction**).
