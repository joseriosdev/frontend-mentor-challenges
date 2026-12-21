# Four Card Feature Section: how it works

## Summary

A static landing-page section built with only HTML/CSS: a centred header and four feature cards. On desktop the cards sit in a staggered "plus" shape, and on mobile they stack in one column. There is no JavaScript. The main things to take away:

- **CSS Grid line placement.** Each card spans two rows, and that makes the stagger, with no margins or `position` tricks.
- **CSS custom properties** as a small design-token palette.
- **A media query that resets the placement** so the grid goes back to normal auto-placement on small screens.
- Spotting weak points in older code: desktop-first breakpoints, fixed heights, heading order and `alt` text.

### Stack

- HTML/CSS, no JavaScript
- Poppins from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

## The Flow

There is no runtime logic, so "the flow" is how the browser builds the page:

```
index.html
 ├─ <head>: favicon, main.css, inline .attribution styles, Google Fonts (Poppins 200/400/600)
 └─ <body>
     ├─ <main class="container">
     │   ├─ <header class="header">   h2 + h1 + p, centred
     │   └─ <section class="grid">    4 × div.card, each placed on the grid by its modifier class
     └─ <footer>                      Frontend Mentor attribution
```

1. **Load:** the browser reads the HTML. `preconnect` opens the connections to Google Fonts early, then the Poppins stylesheet loads. `display=swap` shows the fallback `sans-serif` until Poppins arrives, so the text never stays invisible.
2. **Styles:** [main.css](docs/newbie/four-cards/main.css) defines the colour tokens on `:root`, resets margins and padding, and sets `box-sizing: border-box` everywhere.
3. **Layout (desktop, > 500px):** `.grid` creates 3 columns × 4 rows. Each card class (`.supervisor`, `.team-builder`...) says which column it goes in and which rows it covers.
4. **Layout (≤ 500px):** the media query switches to one column and sets every card to `grid-row: auto`, so the cards fall back to HTML order.
5. **Interaction:** none. The page is pure presentation.

## Files

The project has no build step, so every file is source. Nothing is generated.

| File | Responsibility |
| --- | --- |
| [index.html](docs/newbie/four-cards/index.html) | Structure and content: header, four cards, attribution footer |
| [main.css](docs/newbie/four-cards/main.css) | Tokens, reset, typography, grid layout, mobile media query |
| `images/icon-*.svg` | The four card icons (binary assets, copied from the starter) |

The favicon comes from the showcase: `../../assets/favicon.png`. This is the one path that leaves the project folder. It works on the deployed site, but the project is no longer fully self-contained.

## Code Walkthrough

### 1. The staggered layout: a 3 × 4 grid where each card spans 2 rows

- Where: [main.css:48-90](docs/newbie/four-cards/main.css#L48-L90)
  ```css
  .grid {
  	display: grid;
  	grid-gap: 1rem;
  	grid-template-columns: repeat(3, 1fr);
  	grid-template-rows: repeat(4, 1fr);
  }
  ```
- The trick is to picture the grid with **4 rows instead of 2**. Every card covers 2 of them, so a card can start "half a card" lower than its neighbour:

  ```
          col 1        col 2         col 3
  row 1                Team Builder
  row 2   Supervisor   Team Builder  Calculator
  row 3   Supervisor   Karma         Calculator
  row 4                Karma
  ```
- Grid **lines** are numbered from 1, between the tracks. `grid-row: 2/4` means "from line 2 to line 4", which covers rows 2 and 3:
  ```css
  .supervisor { grid-column: 1/2; grid-row: 2/4; }   /* main.css:86-90 */
  .karma {                                           /* main.css:78-84 */
  	grid-column-start: 2; grid-column-end: 3;
  	grid-row-start: 3;    grid-row-end: 5;
  }
  ```
- `.supervisor` and `.calculator` use the **shorthand** (`grid-row: 2/4`). `.team-builder` and `.karma` use the **longhands** (`grid-row-start` / `grid-row-end`). They do exactly the same thing. Using both styles in one file isn't wrong, but choose one. `grid-row: 2 / span 2` is a third option that reads as "start at 2, take 2 rows".
- Why Grid rather than Flexbox: the cards line up in **two directions** (columns *and* half-rows). Flexbox lays things out along one axis. You would need nested flex columns plus a `margin-top` hack on the middle column to fake the stagger.

### 2. The card: a coloured top border driven by a modifier class

- Where: [main.css:55-62](docs/newbie/four-cards/main.css#L55-L62)
  ```css
  .card {
  	padding: 1rem;
  	height: 180px;
  	border-top: solid 3px transparent;
  	border-radius: 4px;
  	box-shadow: 3px 7px 12px rgba(0, 0, 50, .2);
  }
  ```
- The base `.card` sets the border's **width and style** with a `transparent` colour. Each modifier only changes `border-top-color` (e.g. `.team-builder { border-top-color: var(--rojo); }`).
  - That's a good split: shared things live in one place, and each variant overrides just one property.
- The icon goes to the right with `display: block; margin-left: auto;` ([main.css:99-103](docs/newbie/four-cards/main.css#L99-L103)). A block element with an auto left margin gets pushed to the right edge of its parent. This is the classic way to right-align a block without flexbox.
- **Weak spot:** `height: 180px` is fixed. Between about 500 and 700px wide the columns are narrow, the text wraps onto more lines, and the content can spill past the card. Use `min-height` instead, or no height at all, so the grid rows decide.

### 3. Going back to one column on mobile

- Where: [main.css:107-124](docs/newbie/four-cards/main.css#L107-L124)
  ```css
  @media (max-width: 500px) {
  	.grid { grid-template-columns: 1fr; grid-template-rows: auto; }
  	.team-builder, .calculator, .karma, .supervisor {
  		grid-column: 1/2;
  		grid-row: auto;
  	}
  }
  ```
- Explicit `grid-row` values would keep the desktop row positions, even in one column. Setting `grid-row: auto` hands the cards back to **auto-placement**, and auto-placement follows the **source order** of the HTML: Supervisor, Team Builder, Karma, Calculator.
  - So the HTML order is the mobile order. Choosing the order of the `div`s is a layout decision too.
- `max-width: 500px` makes this **desktop-first**: the base CSS is the desktop layout, and the media query *undoes* it for small screens. The repo convention now is **mobile-first** (`min-width`). See *Possible Improvements*.

### 4. Design tokens with custom properties

- Where: [main.css:1-9](docs/newbie/four-cards/main.css#L1-L9)
  ```css
  :root {
  	--rojo: hsl(0, 78%, 62%);
  	--very-dark-blue: hsl(234, 12%, 34%);
  	--grayish-blue: hsl(229, 6%, 66%);
  }
  ```
- All the colours from the style guide are declared once on `:root` and used with `var(--name)`. Changing a colour is now a one-line edit. That's the **single source of truth** idea applied to CSS.
- The names describe the **colour** (`--rojo`, `--azul`), not the **role** (`--accent-supervisor`, `--text-muted`). If the design swapped red for purple, `--rojo` would be a lie. The names also mix Spanish and English. Role-based names make the tokens easier to maintain.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| CSS Grid, line-based placement | main.css:48-90 | Puts each card between numbered grid lines. Spanning 2 of 4 rows creates the stagger |
| `fr` unit + `repeat()` | main.css:51-52 | `1fr` = one equal share of the free space. `repeat(3, 1fr)` avoids writing `1fr 1fr 1fr` |
| Grid auto-placement | main.css:122 | `grid-row: auto` lets the browser place items in source order on mobile |
| CSS custom properties | main.css:1-9 | Colour tokens declared once and reused with `var()` |
| Universal reset + `box-sizing: border-box` | main.css:11-15 | Removes default margins, and makes padding and border count inside the declared width/height |
| `margin-left: auto` on a block | main.css:101 | Pushes the icon to the right edge of the card |
| `box-shadow` | main.css:61 | The soft shadow under each card (offset x/y, blur, colour with alpha) |
| `rem` units | throughout | Relative to the **root** (`html`) font size, 16px by default, **not** to `body { font-size: 15px }`. So `.8rem` is 12.8px |
| Media query (`max-width`) | main.css:107 | Switches to one column at ≤ 500px (desktop-first) |
| Google Fonts with `preconnect` + `display=swap` | index.html:18-20 | Starts the font connection early, and shows fallback text instead of invisible text while loading |
| Semantic landmarks (`main`, `header`, `section`, `footer`) | index.html:26-64 | Give screen-reader users regions they can jump between |
| `meta viewport` | index.html:5 | Without it, mobile browsers render at ~980px wide and the media query would never fire |

## Patterns & Principles

### Separation of concerns (structure vs presentation)

- **What it is:** each layer has one job. HTML says *what* the content is, and CSS says *how* it looks.
- **Where it shows up here:** the HTML contains no layout information. The stagger lives entirely in `main.css`, so you could restyle the section without touching the markup.
- **Why it helps:** the content stays readable and accessible even with CSS off, and layout changes are made in one file.
- **Trade-off / alternative:** the inline `<style>` for `.attribution` in [index.html:13-16](docs/newbie/four-cards/index.html#L13-L16) breaks this slightly. It's starter code, but moving it into `main.css` keeps every style in one place.

### Base class + modifier (a light form of BEM)

- **What it is:** one class holds the shared styles (`.card`), and a second class adds the variant (`.supervisor`). BEM names this explicitly as `.card` + `.card--supervisor`.
- **Where it shows up here:** `class="card supervisor"`. Each modifier sets only its grid position and border colour.
- **Why it helps:** DRY. Padding, shadow and radius are written once, not four times.
- **Trade-off / alternative:** `.calculator` or `.karma` as bare global class names could collide with other styles in a bigger site. BEM-style `.card--karma` makes it obvious that the class belongs to the card.

### Single source of truth (design tokens)

- **What it is:** each value is defined in one place, and everything else refers to it.
- **Where it shows up here:** the `:root` custom properties.
- **Why it helps:** a colour change is one edit, with no find-and-replace across the file.
- **Trade-off / alternative:** name the tokens by role, not by colour (see walkthrough §4). Font sizes and spacing could be tokens too.

### Mobile-first (should have been applied)

- **What it is:** write the base CSS for the smallest screen, then *add* layout with `min-width` media queries as space grows.
- **Where it shows up here:** it doesn't. The base CSS is the 3-column desktop grid, and `max-width: 500px` undoes it.
- **Why it helps:** the simple one-column layout needs almost no CSS, so mobile gets the least code, and you add complexity instead of overriding it. It's now mandatory in this repo's specs.
- **Trade-off / alternative:** desktop-first isn't *broken*. It's just more override code. Mobile-first version:
  ```css
  .grid { display: grid; gap: 1rem; }               /* 1 column by default */
  @media (min-width: 900px) {
    .grid { grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(4, 1fr); }
    .supervisor { grid-area: 2 / 1 / 4 / 2; }
    /* ...other cards */
  }
  ```

### Accessibility-first semantic HTML (partly applied)

- **What it is:** the markup should describe the content correctly for assistive technology.
- **Where it shows up here:**
  - Good: the landmarks, `lang="en"`, and a real `<h1>`.
  - Weak: `<h2>` comes **before** `<h1>` ([index.html:28-29](docs/newbie/four-cards/index.html#L28-L29)), so the heading outline is upside down.
  - Weak: every icon has `alt="image"`, so a screen reader announces "image" four times and learns nothing.
- **Why it helps:** screen-reader users navigate by headings, and they hear the `alt` text out loud.
- **Trade-off / alternative:**
  - Make both header lines one `<h1>` with two spans: `<h1><span class="main-subtitle">Reliable, efficient delivery</span> Powered by Technology</h1>`.
  - The icons are decorative (the title already says what the card is), so use `alt=""` to make screen readers skip them.

## Possible Improvements

Optional learning exercises, not requirements:

- **Switch to mobile-first** (`min-width` media query, one-column base). *Principle: progressive enhancement*, plus the repo convention. While you're there, pick a breakpoint where 3 columns really fit. At 501px the three cards are very cramped.
- **Replace `height: 180px` with `min-height`** (or remove it) so long text can't overflow the card. *Principle: content-driven layout. Let the content size the box, not the other way round.*
- **Fix the heading order and the `alt` text** (one `<h1>`, `alt=""` on the decorative icons). Consider `<article class="card">`, or a `<ul>` of `<li>` cards, instead of `<div>`s. *Principle: semantic, accessible HTML.*
- **Tidy the CSS:**
  - Use `gap` instead of the legacy alias `grid-gap`.
  - Choose one placement syntax (`grid-area: 2 / 1 / 4 / 2` or `grid-row: 2 / span 2`).
  - Put each rule on its own line (`}.main-title {` on line 38 is easy to miss).
  - Remove the empty `class=""` on `<html>`.
  - Rename the tokens by role.

  *Principle: consistency and readability.*
- **Add 1-2 Playwright tests** for the desktop stagger and the mobile stacking (see *Tests* above). *Principle: verify layout behaviour automatically, not only by eye.*
