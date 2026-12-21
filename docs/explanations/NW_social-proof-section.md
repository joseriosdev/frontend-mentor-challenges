# Social Proof Section: how it works

## Summary

A testimonials section: a headline with an intro paragraph and three staggered "Rated 5 Stars" boxes on one side, then three dark testimonial cards that step down from left to right. Decorative patterns sit in the top-left and bottom-right corners. It's static HTML/CSS with no JavaScript. The main things to take away:

- **Two ways to make a stagger**: absolute positioning (rating boxes) vs relative offsets (cards), and what each costs.
- **Decorative backgrounds with `body::before` / `::after`**: no extra HTML elements.
- **CSS Grid for the three cards**, with `column-gap`, and why only setting the column gap matters on mobile.
- Accessibility points: five `alt="star"` images in a row, skipped heading levels, and quotes that aren't marked up as quotes.

### Stack

- HTML/CSS, no JavaScript
- Spartan from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

## The Flow

There is no runtime logic, so "the flow" is how the browser builds the page:

```
index.html
 ├─ <head>: X-UA-Compatible, Spartan 400/500/700, social-proof.css, favicon
 └─ <body>   ::before = top-left pattern, ::after = bottom-right pattern (z-index -1)
     └─ <main class="container">          80vw wide, centred
         ├─ <header class="header">        flex row: text (40%) | ratings (400px)
         │   ├─ div.main-msn               h1 + p
         │   └─ div.ratings  (relative, 200px tall)
         │       └─ 3 × div.rating-box     absolute, each shifted right and down
         └─ <section class="testimonies">  grid, 3 columns
             └─ 3 × div.testimonies-card   2nd and 3rd pushed down 1rem / 2rem
```

1. **Load:** the CSS defines the palette, resets margins and padding, and adds two pseudo-elements on `body` that carry the corner patterns.
2. **Header (desktop):** a flex row. The ratings box is a fixed 400 × 200 area, and inside it each `.rating-box` is absolutely placed at `top: 0 / 50 / 100px` and `left: -60 / -30 / 0px`. That makes the diagonal.
3. **Cards (desktop):** a 3-column grid. Cards 2 and 3 get `position: relative; top: 1rem / 2rem`, so they step down.
4. **Mobile (≤ 500px):**
   - the header turns into a centred column;
   - the rating boxes go back to normal flow (`position: static`);
   - the grid becomes one column;
   - the bottom pattern is hidden, and the top one switches to the mobile SVG.

## Files

The project has no build step, so every file is source. Nothing is generated.

| File | Responsibility |
| --- | --- |
| [index.html](docs/newbie/social-proof-section/index.html) | Header (headline, ratings) and the three testimonial cards |
| [social-proof.css](docs/newbie/social-proof-section/social-proof.css) | Tokens, reset, background pseudo-elements, both staggers, grid, mobile query |
| `Images/` | Desktop and mobile patterns, star icon, three customer photos (binary assets) |

The assets folder is **`Images`** with a capital I, and the HTML/CSS paths match it (`./Images/...`). On Windows and macOS, file names are case-insensitive, so `./images/` would also work locally. Netlify serves from Linux, where **`images` ≠ `Images`**, and a case mismatch is a 404 only in production. Lowercase folder names avoid that whole class of bug.

## Code Walkthrough

### 1. Stagger #1: absolutely positioned rating boxes

- Where: [social-proof.css:61-87](docs/newbie/social-proof-section/social-proof.css#L61-L87)
  ```css
  .header .ratings { position: relative; height: 200px; width: 400px; }
  .rating-box { width: inherit; height: 40px; position: absolute; top: 0px; left: -60px; }
  .rating-box:nth-child(2) { top: 50px; left: -30px }
  .rating-box:nth-child(3) { top: 100px; left: 0px; }
  ```
- `.ratings` is the **positioning context** (`relative`). Each box is placed by hand inside it, and `:nth-child()` picks the offsets per box.
- `width: inherit` copies the parent's **declared** `400px`, so every box has the same width.
- **The cost of `absolute`:** it takes the boxes **out of the normal flow**, so the parent no longer knows how tall they are. That's why `.ratings` needs a hard-coded `height: 200px`. If a label wraps to two lines, the boxes overlap. And all the offsets are pixel values.
- **A flow-based alternative:**
  ```css
  .ratings { display: grid; gap: 1rem; }
  .rating-box:nth-child(2) { margin-left: 2rem; }
  .rating-box:nth-child(3) { margin-left: 4rem; }
  ```
  The parent grows with its content, and the mobile query only has to reset the margins.

### 2. Stagger #2: relatively offset testimonial cards

- Where: [social-proof.css:91-115](docs/newbie/social-proof-section/social-proof.css#L91-L115)
  ```css
  .testimonies { display: grid; grid-template-columns: repeat(3, 1fr); column-gap: 1rem; padding-bottom: 2.5rem; }
  .testimonies-card { position: relative; }
  .testimonies-card:nth-child(2) { top: 1rem; }
  .testimonies-card:nth-child(3) { top: 2rem; }
  ```
- `position: relative` + `top` moves an element **visually**, but **its original space stays reserved**. The grid still thinks every card starts at the top, so the shifted cards would stick out below the section.
  - `padding-bottom: 2.5rem` on `.testimonies` reserves room for that overhang.
- That's a fair trade-off for a small visual nudge. Alternatives that change the real layout: `margin-top` on cards 2 and 3 plus `align-items: start` on the grid, or `transform: translateY()` (visual only, like `top`, and GPU-friendly when animated).
- **The accidental mobile spacing:** the mobile query sets one column but doesn't reset `top: 1rem / 2rem`, and the grid only has `column-gap`, so there's **no row gap**. The 1rem spacing between stacked cards is a side effect of those leftover offsets:
  - card 2 drops by 1rem;
  - card 3 drops by 2rem, which is 1rem more than card 2.

  It looks right by coincidence. Use `gap: 1rem` (rows and columns), and reset `top: 0` in the mobile query, so the spacing is on purpose.

### 3. Corner patterns with `body::before` and `::after`

- Where: [social-proof.css:15-37](docs/newbie/social-proof-section/social-proof.css#L15-L37) and [social-proof.css:139-145](docs/newbie/social-proof-section/social-proof.css#L139-L145)
  ```css
  body::after {
  	content: '';
  	width: 100vw; height: 80vh;
  	position: absolute;
  	top: 100%; left: 100%;
  	transform: translate(-100%, -100%);
  	background: url(./Images/bg-pattern-bottom-desktop.svg) no-repeat right center/contain;
  	z-index: -1;
  }
  ```
- A pseudo-element with `content: ''` is a real box you can style, without adding HTML. The patterns are decorative, so CSS is the right place for them.
- `top: 100%; left: 100%` places the box's top-left corner at the bottom-right of its containing block. `translate(-100%, -100%)` pulls it back by its own full size, so its **bottom-right** corner sits there. It's the same "percent of parent + percent of self" combination as centring, used here to anchor to a corner.
- **Subtlety:** `body` isn't `position: relative`, so the containing block is the **initial containing block** (the first screen), not the whole page. On a page taller than the viewport, "bottom-right" means the bottom of the first screen. `body { position: relative }` plus `right: 0; bottom: 0` anchors it to the page and needs no transform.
- `z-index: -1` puts the patterns behind the content. That works because `body` doesn't create a stacking context here. On mobile, the `background` shorthand swaps in the mobile SVG, and `display: none` removes the bottom pattern.

### 4. The header row

- Where: [social-proof.css:44-59](docs/newbie/social-proof-section/social-proof.css#L44-L59) and [social-proof.css:147-154](docs/newbie/social-proof-section/social-proof.css#L147-L154)
- On desktop `.header` is a flex row with `space-between`: the text takes 40% and the ratings 400px. Below 500px it becomes a centred column.
- Between 500px and about 1000px the layout is squeezed:
  - `.container` is 80vw;
  - the ratings need 400px plus their negative left offsets;
  - the headline is 40% of what's left at 2.5rem.

  There is only one breakpoint, set for phones. A second one (e.g. stacking the header below ~1000px) or a `flex-wrap` layout would cover tablets.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| `position: absolute` in a `relative` parent | css:61-87 | Hand-placed diagonal of rating boxes |
| `position: relative` + `top` | css:100-115 | Visual offset of cards 2 and 3; the original space is kept |
| `:nth-child()` | css:81-87, 111-115 | Per-item offsets without extra classes |
| `width: inherit` | css:68 | Copies the parent's declared width |
| `::before` / `::after` with `content: ''` | css:18-37 | Decorative corner patterns without HTML |
| `translate(-100%, -100%)` | css:35 | Anchors the bottom-right corner of the pattern |
| `z-index: -1` | css:26, 36 | Puts the patterns behind the content |
| CSS Grid `repeat(3, 1fr)` + `column-gap` | css:91-98 | Three equal testimonial columns (with no row gap) |
| Flexbox row → column | css:44-48, 147-150 | Header layout per breakpoint |
| `background` shorthand `no-repeat center center/contain` | css:25, 34, 142 | Position and size in one declaration |
| Desktop-first `max-width` query | css:138 | Single mobile breakpoint |
| `X-UA-Compatible` meta | index.html:5 | Legacy Internet Explorer hint. It's obsolete and safe to remove |

## Patterns & Principles

### Prefer normal flow over manual positioning

- **What it is:** let the layout engine (flow, flex, grid) place things, and use `absolute` only for overlays that really must ignore the flow.
- **Where it shows up here:** the rating boxes are fully hand-placed, so their parent needs a fixed height and every offset is in pixels. The cards use `relative` nudges (much lighter) plus a padding to compensate.
- **Why it helps:** flow-based layouts adapt to longer text, translations and font changes. Absolute layouts break silently.
- **Trade-off / alternative:** `absolute` is the right tool for tooltips, badges and decorations (like the `::before`/`::after` patterns here). For a stagger, margins or grid placement are sturdier.

### Decoration in CSS (applied)

- **What it is:** purely decorative visuals live in CSS, not in the HTML.
- **Where it shows up here:** the corner patterns are `body::before`/`::after`, with no empty `<div>`s (compare the profile-card project).
- **Why it helps:** the HTML stays content-only, screen readers skip it, and swapping images for mobile is one CSS rule.
- **Trade-off / alternative:** multiple backgrounds on `body` do the same with one declaration, but pseudo-elements are easier to size and transform separately.

### Accessibility-first semantic HTML (partly applied)

- **What it is:** markup that communicates structure and meaning to assistive technology.
- **Where it shows up here:**
  - Good: `<main>`, `<header>`, `<section>`, and one `<h1>`.
  - Weak: each rating has **five images with `alt="star"`**, so a screen reader says "star, star, star, star, star" three times.
  - Weak: name and "Verified Buyer" are both `<h3>` with no `<h2>` before them (a skipped level), and "Verified Buyer" isn't a heading.
  - Weak: the testimonials are plain `<p>`s, not quotes. The photo `alt="costumer profile picture"` has a typo (customer) and doesn't name the person.
- **Why it helps:** shorter, meaningful announcements and a correct heading outline make the page navigable.
- **Trade-off / alternative:**
  ```html
  <div class="stars" role="img" aria-label="5 out of 5 stars"> <img src="…" alt=""> ×5 </div>
  <figure class="testimonies-card">
    <figcaption><img src="…" alt=""> <span class="cx-name">Colton Smith</span> <span>Verified Buyer</span></figcaption>
    <blockquote><p>We needed the same printed design…</p></blockquote>
  </figure>
  ```
  The photo can use `alt=""` because the name is right next to it.

### Readable naming

- **What it is:** class names a newcomer can understand without decoding.
- **Where it shows up here:** `.main-msn`, `.cx-img`, `.cx-name`. "msn" and "cx" (customer) are private abbreviations, while `.testimonies-card__header` follows BEM. The custom properties use PascalCase (`--VeryDarkMagenta`), unlike the kebab-case in the other projects.
- **Why it helps:** code is read far more often than it's written.
- **Trade-off / alternative:** BEM throughout (`.intro__text`, `.testimonial__avatar`, `.testimonial__name`) and kebab-case tokens.

## Possible Improvements

Optional learning exercises, not requirements:

- **Rebuild the rating stagger in normal flow** (grid + growing `margin-left`), remove the fixed `height: 200px`, and use `gap` (not just `column-gap`) on the cards, resetting `top` on mobile. *Principle: prefer flow; spacing on purpose, not by accident.*
- **Add a tablet breakpoint and write the CSS mobile-first:** one column → stacked header with a 3-column grid → side-by-side header. *Principle: mobile-first, test the in-between widths.*
- **Accessibility:** one labelled star group per rating, `<blockquote>`/`<figure>` testimonials, `<h2>` (or plain text) for names, and fixed `alt` text. *Principle: semantic, accessible HTML.*
- **Anchor the bottom pattern to the page** (`body { position: relative }` + `right: 0; bottom: 0`) instead of the initial viewport. *Principle: understand containing blocks.*
- **Tidy-ups:**
  - rename `Images/` to `images/` (updating every path in one commit);
  - drop the `X-UA-Compatible` meta;
  - add the missing `crossorigin` on the `fonts.gstatic.com` preconnect;
  - expand the abbreviated class names.
  
  *Principle: avoid environment-specific bugs; readability.*
