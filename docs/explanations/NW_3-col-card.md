# 3-Column Preview Card: how it works

## Summary

A static HTML/CSS component: three coloured car-category cards (Sedans, SUVs, Luxury), each with an icon, title, text and a "Learn More" button. They stack on mobile and sit side by side on desktop. There is no JavaScript. The main things to take away:

- **Mobile-first CSS Grid**: one column by default, and a `min-width` media query turns it into three.
- **One wrapper with `overflow: hidden` + `border-radius`** rounds only the outer corners of the whole group.
- **`:nth-child()`** gives each card its own colour without extra classes.
- **CSS specificity**: why the button's hover needed `!important`, and how a custom property removes that need.

### Stack

- HTML/CSS, no JavaScript
- Lexend Deca and Big Shoulders Display from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

## The Flow

There is no runtime logic, so "the flow" is how the browser builds the page:

```
index.html
 ├─ <head>: favicon, style.css, Google Fonts (Lexend Deca + Big Shoulders Display 700)
 └─ <body>                       flex, centres the card vertically and horizontally
     └─ <main class="card">      grid: 1 column → 3 columns at ≥ 900px
         └─ 3 × div.card-item    flex column: img, h2, p, a.btn
```

1. **Load:** the HTML loads `style.css` and two Google Fonts stylesheets. `display=swap` shows fallback text until the fonts arrive.
2. **Styles:** [style.css](docs/newbie/3-col-card/style.css) defines colour and font tokens on `:root`, resets margins and padding, and centres `main` inside a full-height flex `body`.
3. **Layout (mobile, the base):** `.card` is a one-column grid, so the three items stack.
4. **Layout (≥ 900px):** the media query changes it to `repeat(3, 1fr)` and narrows the card to 70% of the width.
5. **Interaction:** only the CSS hover on the buttons (with a 150 ms transition). The links point to `#`.

## Files

The project has no build step, so every file is source. Nothing is generated.

| File | Responsibility |
| --- | --- |
| [index.html](docs/newbie/3-col-card/index.html) | Structure and content: three card items |
| [style.css](docs/newbie/3-col-card/style.css) | Tokens, reset, centring, grid, per-card colours, button hover, media query |
| `icon-sedans.svg`, `icon-suvs.svg`, `icon-luxury.svg` | The card icons (binary assets, kept at the project root, with no `images/` folder) |

The favicon comes from the showcase (`../../assets/favicon.png`). That's the one path that leaves the project folder.

## Code Walkthrough

### 1. Mobile-first grid, with the rounded group

- Where: [style.css:47-52](docs/newbie/3-col-card/style.css#L47-L52) and [style.css:96-101](docs/newbie/3-col-card/style.css#L96-L101)
  ```css
  .card {
  	display: grid;
  	grid-template-columns: 1fr;
  	overflow: hidden;
  	border-radius: 10px;
  }
  @media (min-width: 900px) {
  	.card { grid-template-columns: repeat(3, 1fr); width: 70%; }
  }
  ```
- The base CSS is the **mobile** layout (one column), and the media query **adds** the desktop layout. This is the **mobile-first** approach the repo now requires. Here it was already done right.
- `border-radius` on the wrapper rounds the wrapper's box. The coloured items inside are square, so their corners would poke out. `overflow: hidden` **clips** the children to the rounded shape. The result:
  - in a column, only the top of the first card and the bottom of the last are rounded;
  - in a row, the left and right ends are rounded.
  
  One rule works for both layouts.
- Grid items stretch to the height of their row by default (`align-items: stretch`). So on desktop the three columns are **equal height** even though their text has different lengths. Before Grid and Flexbox, that was a hard problem.
- **Weak spot:** `width: 70%` at exactly 900px gives about 630px for three columns. That's cramped. `max-width: 900px` + `width: 100%` (or `min()`) scales better.

### 2. Each card as a flex column

- Where: [style.css:54-77](docs/newbie/3-col-card/style.css#L54-L77)
  ```css
  .card-item {
  	display: flex;
  	flex-direction: column;
  	justify-content: space-around;
  	align-items: flex-start;
  	padding: 2.5rem;
  }
  ```
- Inside each card the content flows top to bottom, a **one-dimensional** layout, so Flexbox is the right tool. Grid for the outer 2D structure and Flexbox for the inside of each item is a very common pairing.
- `align-items: flex-start` keeps the button at its own `150px` width. With the default `stretch`, the button would fill the card's full width.
- `justify-content: space-around` spreads the free vertical space. That space only exists on desktop, where the stretched cards are taller than their content. Because of this, the buttons don't line up exactly when the texts differ in length. `margin-top: auto` on `.btn` would push all three buttons to the bottom and line them up.

### 3. Colours per card with `:nth-child()`, and the `!important` problem

- Where: [style.css:79-93](docs/newbie/3-col-card/style.css#L79-L93) and [style.css:32-45](docs/newbie/3-col-card/style.css#L32-L45)
  ```css
  .card-item:nth-child(1) { background-color: var(--orange); }
  .card-item:nth-child(1) a { color: var(--orange); }
  .btn:hover {
  	background-color: transparent;
  	color: var(--white) !important;
  }
  ```
- `:nth-child(n)` picks an item by its position, so the HTML needs no `sedans`/`suvs` classes. The button text takes the same colour as its card background, which makes the button look like a "cut-out".
- **Why `!important` was needed:** this is **specificity**.
  - `.card-item:nth-child(1) a` = 1 class + 1 pseudo-class + 1 element = **(0,2,1)**.
  - `.btn:hover` = 1 class + 1 pseudo-class = **(0,2,0)**.
  
  The first selector is more specific, so it wins and the hover colour is ignored. `!important` forces it through, but it's a sledgehammer: the next override will need `!important` too.
- **A better way:** give each card a custom property and let the button read it:
  ```css
  .card-item:nth-child(1) { --accent: var(--orange); }
  .card-item { background: var(--accent); }
  .btn { color: var(--accent); }
  .btn:hover { color: var(--white); }   /* same specificity as .btn, later in the file → wins */
  ```
- Also, `:nth-child` ties the colour to the **position**. If you reorder the cards in the HTML, Sedans turns blue. A modifier class (`card-item--sedans`) ties the colour to the **content** instead. Choose based on whether the colour belongs to the slot or to the thing in it.

### 4. Design tokens, including fonts

- Where: [style.css:1-8](docs/newbie/3-col-card/style.css#L1-L8)
- Colours **and font stacks** are custom properties. `h1…h6` use `--big-font` and everything else uses `--regular-font`.
- Small issues:
  - The fallback for Big Shoulders Display is `cursive`. If the web font fails, the titles turn into script lettering. `sans-serif` is the closer match.
  - `--regular-font` ends in `;;`. That's harmless, but it's a typo.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| Mobile-first media query (`min-width`) | style.css:96 | Base CSS is one column; desktop adds three columns |
| CSS Grid + `repeat(3, 1fr)` | style.css:47-52, 98 | Three equal columns that stretch to equal height |
| Flexbox column | style.css:54-61 | Stacks icon, title, text and button inside each card |
| `overflow: hidden` + `border-radius` | style.css:50-51 | Clips the square children to the wrapper's rounded corners |
| `:nth-child()` | style.css:79-93 | Picks each card by position to give it its colour |
| Specificity and `!important` | style.css:44 | Hover colour loses to a more specific selector unless forced |
| `transition` | style.css:40 | Animates the hover change over 150 ms |
| Custom properties (colours and fonts) | style.css:1-8 | Tokens defined once on `:root` |
| Flex centring on `body` with `min-height: 100vh` | style.css:16-26 | Centres the component in the viewport |
| `text-transform: uppercase` | style.css:72 | The titles are written normally in the HTML and shown uppercase. Screen readers read the normal text |

## Patterns & Principles

### Mobile-first & progressive enhancement (applied)

- **What it is:** write the simplest layout (the small screen) as the base, and add complexity in `min-width` queries.
- **Where it shows up here:** the one-column grid is the default, and only `@media (min-width: 900px)` changes it.
- **Why it helps:** mobile loads the least CSS and nothing gets "undone". The desktop query only *adds* to the base.
- **Trade-off / alternative:** for a layout this simple you could skip the media query altogether with `grid-template-columns: repeat(auto-fit, minmax(250px, 1fr))`. That's an **intrinsic layout**: the browser decides the column count from the available space.

### Single source of truth (tokens)

- **What it is:** define each value once and reference it everywhere.
- **Where it shows up here:** the colours and font stacks on `:root`.
- **Why it helps:** changing the orange is one edit, and the card background and button text stay in sync automatically.
- **Trade-off / alternative:** the per-card values are still repeated (background in one rule, link colour in another). A per-card `--accent` property (walkthrough §3) makes each card's colour a single source too.

### Avoid `!important`: keep specificity low and flat

- **What it is:** write selectors with similar, low specificity so that source order decides who wins, not escalating weight.
- **Where it shows up here:** `.card-item:nth-child(1) a` is heavier than `.btn:hover`, so `!important` was needed.
- **Why it helps:** every `!important` makes the next override harder, so styles turn into an arms race.
- **Trade-off / alternative:** a custom property, or styling the colour on `.btn` itself instead of on `... a`. `!important` is still fine for utility classes that must always win (e.g. `.visually-hidden`).

### Accessibility-first semantic HTML (partly applied)

- **What it is:** markup that describes the content correctly for assistive technology.
- **Where it shows up here:**
  - Good: `lang`, `<main>`, and headings for each card.
  - Weak: there is no `<h1>` at all.
  - Weak: all three icons have `alt="car icon"`, which tells a screen-reader user nothing new. The icons are decorative, so `alt=""` is right.
  - Weak: all three links say "Learn More". Someone listing the links with a screen reader hears "Learn More" three times with no context.
- **Why it helps:** screen-reader users browse by headings and by lists of links.
- **Trade-off / alternative:** add a visually hidden `<h1>`. Give each link more context, e.g. `Learn More<span class="visually-hidden"> about sedans</span>`, or `aria-describedby` pointing at the card's heading.

## Possible Improvements

Optional learning exercises, not requirements:

- **Replace the `!important` with a per-card `--accent` custom property** (walkthrough §3). *Principle: low, flat specificity; single source of truth.*
- **Line up the buttons with `margin-top: auto`** on `.btn`, and use `max-width` instead of `width: 70%` on desktop. *Principle: content-driven layout.*
- **Fix the fonts:**
  - Put both families in one Google Fonts URL (`family=Lexend+Deca&family=Big+Shoulders+Display:wght@700`). That's one request instead of two.
  - Add `crossorigin` to the `fonts.gstatic.com` preconnect. Font files are fetched in CORS mode, so a preconnect without it opens a connection the fonts can't reuse.
  - Change the `cursive` fallback to `sans-serif`.
  
  *Principle: performance.*
- **Accessibility:** a hidden `<h1>`, `alt=""` on the decorative icons, distinct link text. *Principle: semantic, accessible HTML.*
- **Tidy the CSS:**
  - Put each rule on its own line (`}.btn:hover {`, `}.card-item:nth-child(2) {` are easy to miss).
  - Use `transition: background-color 150ms, color 150ms, border-color 150ms` instead of `all`. `all` also animates properties you didn't mean to animate.
  - Use a unitless `line-height: 1.5` instead of `24px`.
  
  *Principle: readability and predictability.*
