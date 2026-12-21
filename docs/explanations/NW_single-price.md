# Single Price Grid Component: how it works

## Summary

A pricing card: a white top section ("Join our community"), then two coloured halves side by side, "Monthly Subscription" with the price and a Sign Up button, and "Why Us" with a list of benefits. On narrow screens the halves wrap into a column. It's static HTML/CSS with no JavaScript. The main things to take away:

- **Flexbox with `flex-wrap`** to switch from two columns to one.
- **The CSS box model**: why `width: 50%` + padding works here only because of `flex-shrink`, and what `box-sizing: border-box` fixes.
- **HTML whitespace collapsing**: why the "Why Us" list renders as one run-on line.
- How **tokens, utility classes and inline styles** can contradict each other.

### Stack

- HTML/CSS, no JavaScript
- Karla from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

## The Flow

There is no runtime logic, so "the flow" is how the browser builds the page:

```
index.html
 ├─ <head>: favicon, single-price-style.css, Karla 400/700
 └─ <body>
     └─ <main>                         white card, rounded, max-width 45vw, overflow hidden
         ├─ <section class="padding-1rem">   h2, green p, grey p
         └─ <section class="flex">           two .flex-item halves (50% each)
             ├─ div.flex-item                "Monthly Subscription", price, Sign Up
             └─ div.flex-item (inline bg)    "Why Us" + benefits
```

1. **Load:** the browser reads the CSS and the Karla font. No reset is applied, so `body` keeps the default 8px margin and headings keep their default margins.
2. **Card:** `main` is centred with `margin: 3rem auto` and limited to `max-width: 45vw`. `overflow: hidden` + `border-radius` clips the coloured halves to the rounded corners.
3. **Desktop (> 718px):** the two `.flex-item`s sit in a row at `width: 50%` each.
4. **≤ 718px:** `flex-wrap: wrap` and `width: 100%` stack them, and the card grows to 90vw.

## Files

The project has no build step, so every file is source. Nothing is generated.

| File | Responsibility |
| --- | --- |
| [index.html](docs/newbie/single-price/index.html) | Card content, including three inline `style` attributes |
| [single-price-style.css](docs/newbie/single-price/single-price-style.css) | Tokens, card, utility classes, flex halves, button, one media query |

There are no images. The favicon comes from the showcase (`../../assets/favicon.png`).

## Code Walkthrough

### 1. Two halves with Flexbox, wrapping on mobile

- Where: [single-price-style.css:26-29](docs/newbie/single-price/single-price-style.css#L26-L29), [single-price-style.css:50-55](docs/newbie/single-price/single-price-style.css#L50-L55), [single-price-style.css:57-68](docs/newbie/single-price/single-price-style.css#L57-L68)
  ```css
  .flex { display: flex; max-width: 100%; }
  .flex-item { width: 50%; padding: 1rem 2rem; }
  @media (max-width: 718px) {
  	.flex { flex-wrap: wrap; }
  	.flex-item { width: 100%; padding: .5rem; }
  }
  ```
- By default flex items stay on **one line** (`flex-wrap: nowrap`). With `wrap`, an item that doesn't fit moves to the next line. Each item is 100% wide on mobile, so each one gets its own line.
- **The box-model subtlety:** there is no `box-sizing: border-box`, so `width: 50%` is the **content** width, and the padding is added on top. Each half is really 50% + 4rem, so the two together are wider than the row.
  - It doesn't overflow only because flex items have **`flex-shrink: 1`** by default: Flexbox shrinks them until they fit.
  - On mobile, with wrapping, there's no shrinking across lines: each item is `100% + 1rem` and overflows. `main`'s `overflow: hidden` hides the extra.
  - The fix is the standard reset `*, *::before, *::after { box-sizing: border-box; }`. Then `width` includes padding and border, and 50% means 50%.
- A cleaner way to say "two equal halves": `flex: 1` on each item, with no width at all. Or CSS Grid: `grid-template-columns: 1fr 1fr` → `1fr` on mobile.

### 2. Whitespace collapsing: the list that isn't a list

- Where: [index.html:36-42](docs/newbie/single-price/index.html#L36-L42)
  ```html
  <p>Tutorials by industry experts
  Peer &amp; expert code review
  Coding exercises
  …</p>
  ```
- In HTML, line breaks and runs of spaces inside text **collapse into a single space**. The browser shows: "Tutorials by industry experts Peer & expert code review Coding exercises…", one line of text, not the list in the design.
- The content **is** a list, so it should be marked up as one:
  ```html
  <ul class="benefits">
    <li>Tutorials by industry experts</li>
    <li>Peer &amp; expert code review</li> …
  </ul>
  ```
  Screen readers then announce "list, 7 items". `list-style: none` + `padding: 0` removes the bullets if the design doesn't want them.
- (`white-space: pre-line` would show the line breaks visually, but it fixes only the look. The meaning would still be "one paragraph".)

### 3. Tokens vs utility classes vs inline styles

- Where: [single-price-style.css:1-7](docs/newbie/single-price/single-price-style.css#L1-L7), [single-price-style.css:24-35](docs/newbie/single-price/single-price-style.css#L24-L35), [index.html:27](docs/newbie/single-price/index.html#L27), [index.html:33](docs/newbie/single-price/index.html#L33)
  ```css
  :root { --ligth-blue: #4abebd; --text-color-blue: #67d6d5; … }
  .padding-1rem { padding: 1rem 2rem }
  .dark-blue-font { color: var(--dark-blue) }
  ```
  ```html
  <span style="color: #67d6d5">per month</span>
  <div class="flex-item" style="background-color: #4abebd">
  ```
- The tokens exist, but the HTML repeats their raw values inline: `#67d6d5` is `--text-color-blue`, and `#4abebd` is `--ligth-blue` (also a typo: *light*). If the design changes that blue, the inline copies get forgotten.
- Two classes promise one thing and do another:
  - `.padding-1rem` actually sets `1rem 2rem`;
  - `.dark-blue-font` points at `#2bb3b1`, which is a teal.
  
  A class named after its **value** goes stale as soon as the value changes. Naming by **role** (`.card-intro`, `.price-note`, `.why-us`) doesn't have that problem.
- `.white-font` is defined but never used, so it's dead code.
- **Rule of thumb:** a token for each raw value, a class for each role, and no inline styles (they have the highest specificity and hide from anyone reading the stylesheet).

### 4. The card shell

- Where: [single-price-style.css:15-22](docs/newbie/single-price/single-price-style.css#L15-L22)
  ```css
  main {
  	border-radius: 10px;
  	overflow: hidden;
  	box-shadow: rgba(1,1,1, .1) 3px 3px 10px 4px;
  	margin: 3rem auto;
  	max-width: 45vw;
  }
  ```
- `margin: auto` on the left and right centres a block with a limited width. `overflow: hidden` clips the coloured halves to the rounded corners.
- `max-width: 45vw` ties the card width to the window: on a 2560px monitor the card is 1150px wide, much wider than the design. A fixed design max (`max-width: 635px; width: calc(100% - 2rem)`) behaves better.
- The breakpoint is **desktop-first** (`max-width: 718px`), while the repo convention is mobile-first. An unusual number like 718px usually means it was tuned by eye to the point where the layout broke. That's a fine way to find a breakpoint, but round it and write the query mobile-first.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| Flexbox row + `flex-wrap: wrap` | css:26-29, 58 | Two halves side by side that wrap into a column |
| `flex-shrink` (default 1) | implicit | Why the 50% + padding halves still fit on desktop |
| Box model (`content-box` default) | css:50-55 | Padding adds to `width` because there's no `border-box` reset |
| `overflow: hidden` + `border-radius` | css:17-18 | Clips the coloured halves to the card's rounded corners |
| `margin: auto` centring | css:20 | Centres the card horizontally |
| `box-shadow` (with spread) | css:19 | The 4th length (`4px`) is the spread: it grows the shadow before blurring |
| Custom properties | css:1-7 | Colour tokens (partly bypassed by the inline styles) |
| Utility classes | css:24-35 | Single-purpose classes named after values |
| Whitespace collapsing | index.html:36-42 | Line breaks in source text render as spaces |
| HTML entities `&dollar;`, `&amp;` | index.html:27-37 | `&amp;` is needed for `&`, and `&dollar;` is optional (`$` works) |
| Desktop-first `max-width` query | css:57 | Mobile overrides at ≤ 718px |

## Patterns & Principles

### Single source of truth (tokens), and keeping it

- **What it is:** define each value once and reference it everywhere.
- **Where it shows up here:** the `:root` tokens are a good start, but the inline `#67d6d5` and `#4abebd` duplicate two of them.
- **Why it helps:** a design change is one edit, with no hunt through the HTML.
- **Trade-off / alternative:** if a value is used only once, a token can feel like overkill. Colours from a style guide are almost always reused, though, so tokenise them.

### Name by role, not by value

- **What it is:** class names describe what something *is* (`.price-note`), not how it *looks* (`.green-font`, `.padding-1rem`).
- **Where it shows up here:** `.padding-1rem` (which isn't 1rem), `.dark-blue-font` (teal), `.green-font`.
- **Why it helps:** the look can change without renaming classes in the HTML, and names never lie.
- **Trade-off / alternative:** utility-first frameworks (Tailwind) *do* name by value, on purpose. That works because their names come from a fixed scale and are never redefined. Hand-made value names don't have that guarantee.

### Accessibility-first semantic HTML (partly applied)

- **What it is:** markup that matches the content's meaning.
- **Where it shows up here:**
  - Good: `<main>`, `<section>`, `lang`.
  - Weak: the benefits list is a `<p>`.
  - Weak: every heading is an `<h2>` and there's no `<h1>`.
  - Weak: the price is a styled `<span>` with no indication that it is the price.
- **Why it helps:** a list says how many items there are, and headings give the page a structure to navigate.
- **Trade-off / alternative:** make "Join our community" the `<h1>`, use `<ul>` for the benefits, and give the price a class plus a clear text structure ("$29 per month").

### Mobile-first (should have been applied)

- **What it is:** base CSS for small screens, with `min-width` queries that add layout.
- **Where it shows up here:** it's the other way round. The row is the base, and `max-width: 718px` undoes it.
- **Why it helps:** the stacked layout is the default flow (nearly free), and the row is the enhancement.
- **Trade-off / alternative:** `display: flex; flex-wrap: wrap;` with `flex: 1 1 300px` on each half wraps automatically when there's less than 600px, with no media query at all.

## Possible Improvements

Optional learning exercises, not requirements:

- **Add the reset** (`*, *::before, *::after { box-sizing: border-box; margin: 0 }`) and replace `width: 50%` with `flex: 1`. *Principle: predictable box model.*
- **Turn "Why Us" into a `<ul>`**, make the first heading an `<h1>`, and add a Frontend Mentor attribution footer like the other projects. *Principle: semantic, accessible HTML.*
- **Remove the three inline styles** and use the tokens or role-named classes instead. Rename `.padding-1rem` / `*-font` by role, fix `--ligth-blue`, and delete the unused `.white-font`. *Principle: single source of truth; names by role.*
- **Rewrite mobile-first** with a design-based `max-width` on the card instead of `45vw`. *Principle: mobile-first, content-driven layout.*
- **Add `rel="preconnect"` to `https://fonts.googleapis.com`**, plus `crossorigin` on the `fonts.gstatic.com` one. Without `crossorigin`, the preconnect can't be reused for font files, which are fetched in CORS mode. *Principle: performance.*
