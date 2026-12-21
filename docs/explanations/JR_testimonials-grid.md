# Testimonials Grid Section: how it works

## Summary

A static section of five testimonial cards laid out as an asymmetric "bento" grid on desktop and a single column on mobile. It's only HTML/CSS, no JavaScript. The main things to take away:

- **CSS Grid placement**: making cards span columns and rows with `grid-column` / `grid-row`.
- **How the grid auto-placement algorithm fills the gaps** for cards you don't place by hand, and how it quietly rescues two invalid declarations here.
- **Swapping layout systems in a media query** (grid on desktop, flex column on mobile).
- Real weak spots: the web font never loads, the quotation-mark background is unused, and the testimonial markup isn't semantic.

### Stack

- HTML/CSS, no JavaScript
- **Tooling:** none: no build step, packages or automated tests

## The Flow

There's no runtime logic: the browser parses the HTML and applies the CSS.

```
<main>                        80vw wide, centred
 └─ <section class="grid">    4 equal columns, rows at least 250px
     ├─ .item.daniel    col 1-2, row 1
     ├─ .item.jona      col 3,   row 1      (auto-placed)
     ├─ .item.jean      col 1,   row 2      (auto-placed)
     ├─ .item.patrick   col 2-3, row 2
     └─ .item.kira      col 4,   rows 1-2   (tall card)
```

Each card is a `<div class="item <name>">` with a `<figure>` (avatar + name + "Verified Graduate"), a bold summary in `<strong>` and the full quote as text.

Below 600px the `.grid` stops being a grid and becomes a flex column, so the cards stack in HTML order.

## Files Changed

The project has no build step, no JavaScript and no `package.json`.

| File | Responsibility |
| --- | --- |
| [index.html](docs/junior/testimonials-grid-section-main/index.html) | The five testimonial cards |
| [testimonial-grid.css](docs/junior/testimonials-grid-section-main/testimonial-grid.css) | Base styles, the grid, per-card colours and placement, mobile query |
| `images/image-*.jpg` | The five avatars (binary assets) |
| `images/bg-pattern-quotation.svg` | Quotation-mark decoration for Daniel's card; **not used** in the CSS |

## Code Walkthrough

### 1. The grid container

- Where: [testimonial-grid.css:54-62](docs/junior/testimonials-grid-section-main/testimonial-grid.css#L54-L62)
  ```css
  .grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr 1fr;
      grid-auto-rows: minmax(250px, auto);
      grid-gap: 1rem;
  }
  ```
- `1fr 1fr 1fr 1fr` makes four **equal columns** that share the free space (`repeat(4, 1fr)` is the shorter way to write it).
- The rows are not declared; they're created **implicitly** as cards need them, and `grid-auto-rows: minmax(250px, auto)` says each of those rows is at least 250px and grows with its content.
- `grid-gap` is the old name of `gap`. It still works, but `gap` is the current property.
- `border-radius` + `overflow: hidden` + `box-shadow` on the grid itself round and shadow the **whole section**, not each card. The design has a shadow per card; moving the `box-shadow` to `.item` matches it better.

### 2. Placing the cards

- Where: [testimonial-grid.css:70-94](docs/junior/testimonials-grid-section-main/testimonial-grid.css#L70-L94)
  ```css
  .daniel  { grid-column: 1/span 2; grid-row: 1fr; }
  .jean    { grid-column: 0/span 2; }
  .patrick { grid-column: 2/4; }
  .kira    { grid-row: 1/3; grid-column: 4/5; }
  ```
- Grid placement uses **line numbers**: four columns have lines 1 to 5. `2/4` means "from line 2 to line 4" (columns 2 and 3); `1/span 2` means "start at line 1 and cover 2 columns"; `1/3` on rows makes Kira **two rows tall**.
- **Two of these declarations are invalid**, and the browser **drops** an invalid declaration entirely:
  - `grid-row: 1fr` on Daniel: `fr` is a track **size**, not a line, so it's ignored. Daniel's row is left to the browser.
  - `grid-column: 0/span 2` on Jeanette: there's no line 0 (lines start at 1, or count back from -1), so the whole declaration is ignored and Jeanette gets the default: **one** column, auto-placed.
- **Why the layout still looks right:** the **auto-placement algorithm** places Kira first (both row and column are set), then walks the grid filling the first free spot for each remaining card in HTML order: Daniel at row 1 cols 1-2, Jonathan at row 1 col 3, Jeanette at row 2 col 1, Patrick at row 2 cols 2-3. That's exactly the design. If Jeanette's `span 2` had worked, she'd have taken two columns and pushed Patrick to a third row.
- Lesson: when something "works", check **why**. DevTools' grid overlay (the `grid` badge in the Elements panel) shows line numbers and which declarations are crossed out as invalid.
- A more readable way to describe a fixed layout like this is **`grid-template-areas`**:
  ```css
  .grid {
      grid-template-areas:
          "daniel  daniel  jona    kira"
          "jean    patrick patrick kira";
  }
  .daniel { grid-area: daniel; }
  ```
  The layout is then drawn in the CSS, and each card only says its name.

### 3. The card content

- Where: [index.html:15-32](docs/junior/testimonials-grid-section-main/index.html#L15-L32), [testimonial-grid.css:19-52](docs/junior/testimonials-grid-section-main/testimonial-grid.css#L19-L52)
  ```html
  <figure>
    <img src="images/image-daniel.jpg" alt="profile picture">
    <figcaption>Daniel Clifford<br><span>Verified Graduate</span></figcaption>
  </figure>
  <p><strong>I received a job offer mid-course...</strong></p>
  “ I was an EMT for many years... ”
  ```
- `figure` is a flex row that puts the round avatar (`border-radius: 50%`) next to the name.
- `strong` is turned into a block with margins so the summary sits on its own line.
- Light cards (Jeanette, Kira) override the default white text with `color: #191919` and their `span` with black.
- **Weak spots:**
  - The long quote is a **bare text node** directly in the `<div>`, not in a `<p>`, so it can't be styled or targeted on its own.
  - A testimonial is a quotation, so **`<blockquote>`** (inside a `<figure>` with the author in `<figcaption>`) describes it better than `<div>` + `<strong>`. The `“ ”` characters could then come from CSS (`quotes`) instead of the text.
  - `alt="profile picture"` is read out for every card. The name is already next to the image, so `alt=""` (decorative) or `alt="Daniel Clifford"` is better.
  - `span { ... }` and `img { ... }` are **global** selectors: any future `<span>` on the page becomes thin and italic. Class selectors (`.item__role`) keep styles scoped.

### 4. Fonts and sizes

- Where: [testimonial-grid.css:1-12](docs/junior/testimonials-grid-section-main/testimonial-grid.css#L1-L12)
- **Bug:** the `@import` URL points to the Google Fonts **specimen web page** (`fonts.google.com/specimen/...`), not to a stylesheet, so no font is loaded and the text falls back to the system sans-serif. The challenge's font is Barlow Semi Condensed, and the real URL looks like `https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@500;600&display=swap`. The Network tab in DevTools shows the failed request.
- `:root { font-size: 12px; }` sets the base size in pixels, which **overrides the user's browser font-size setting** (an accessibility issue). Leaving the root at its default (usually 16px) and using `rem` for sizes respects it.
- `line-height: 18px` is a fixed value; a unitless one (`1.5`) scales with the font size.

### 5. Mobile layout

- Where: [testimonial-grid.css:96-101](docs/junior/testimonials-grid-section-main/testimonial-grid.css#L96-L101)
  ```css
  @media (max-width: 600px) {
      .grid { display: flex; flex-direction: column; }
  }
  ```
- Switching the container to flex makes all the `grid-column` / `grid-row` rules **do nothing** (they only apply to grid items), so the cards stack in HTML order. Simple and effective.
- But the stack has **no gap**: `grid-gap` applies to grid, and `gap` would apply to flex too. Keeping `display: grid` with `grid-template-columns: 1fr` and resetting the placements is the other option.
- This is **desktop-first** (`max-width`). Mobile-first would make the single column the default and add the 4-column grid inside `@media (min-width: ...)`, which is what the repo's newer projects do.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| CSS Grid, `fr` unit | .grid | 2D layout with four equal columns |
| `grid-auto-rows` + `minmax()` | .grid | Implicit rows with a minimum height that grow with content |
| `grid-column` / `grid-row` with line numbers and `span` | card classes | Make cards wider or taller |
| Grid auto-placement | .jona, .jean, .daniel's row | Browser fills empty cells in source order |
| Flexbox | figure, mobile .grid | Avatar next to name; stacked cards on mobile |
| Media query (`max-width`) | end of the CSS | Single-column layout under 600px |
| `<figure>` / `<figcaption>` | index.html | Avatar with its caption (name and role) |
| `border-radius: 50%` | img | Round avatars |

## Patterns & Principles

### Let the layout engine do the work (but know what it does)

- **What it is:** place only what must be placed and let auto-placement fill the rest.
- **Where it shows up here:** only Daniel, Patrick and Kira really need explicit placement; Jonathan and Jeanette land in the right cells on their own.
- **Why it helps:** less CSS, fewer numbers to keep in sync.
- **Trade-off / alternative:** it's easy to depend on it **by accident**, as with the invalid `0/span 2`. For a fixed design, `grid-template-areas` makes the intent explicit.

### Mobile-first & progressive enhancement

- **What it is:** write the simplest layout (mobile) as the default and add complexity for larger screens with `min-width` queries.
- **Where it shows up here:** the opposite is done: desktop first, then undone for mobile.
- **Why it helps:** small screens download and parse only what they need, and the default is the most robust layout.

### Semantic HTML

- **What it is:** pick elements that describe the content, not just its looks.
- **Where it shows up here:** `<figure>`/`<figcaption>` for the author is a good start; the quotes themselves should be `<blockquote>` and the paragraphs `<p>`.
- **Why it helps:** screen readers announce quotations, and styles can target each part with a clear selector.

## Possible Improvements

Optional learning exercises:

- Fix the font `@import` with the real `fonts.googleapis.com/css2?...` URL for Barlow Semi Condensed (**check the Network tab**).
- Rewrite the placement with `grid-template-areas` and remove the invalid `grid-row: 1fr` and `grid-column: 0/span 2` (**explicit over accidental**).
- Add the quotation-mark SVG to Daniel's card as a `background-image` positioned top-right (**finish the design**).
- Make it mobile-first: one-column grid with `gap` by default, four columns in `@media (min-width: ...)`.
- Use `<blockquote>`, `<p>`, class selectors instead of global `span`/`img`, and `alt=""` for the avatars (**semantics, scoped styles, accessibility**).
