# Profile Card Component: how it works

## Summary

A centred profile card: a patterned header strip, a round avatar sitting on the edge between the strip and the white body, the name, age and city, and three stats (followers, likes, photos). Two decorative circles sit in the page background. It's static HTML/CSS with no JavaScript. The main things to take away:

- **Centring an element on an edge** with `position: absolute` + `top` + `translate(-50%, -50%)`.
- **Decorative backgrounds**: here two empty `<div>`s with `position: fixed`, and how a single `body` with multiple backgrounds does it better.
- **BEM naming**, and how the names here bend the BEM rules, plus a mix of BEM and utility classes.
- Why sizes in `vw`/`vh` make a card fragile, and why `figcaption` and heading misuse matter.

### Stack

- HTML/CSS, no JavaScript
- **Tooling:** none: no build step, packages or automated tests

## The Flow

There is no runtime logic, so "the flow" is how the browser builds the page:

```
index.html
 ├─ <head>: css.css, favicon, inline .attribution styles   (no web font loaded)
 └─ <body>                            flex column, space-between, full viewport
     ├─ div.bg-pattern-top            fixed, decorative circle
     ├─ <main class="profile-card">   relative, overflow hidden, centred with margin: auto
     │   ├─ div.profile-card__bg-pattern     top 40%: the patterned strip
     │   ├─ <figure><img avatar></figure>    absolute, centred on the strip's bottom edge
     │   └─ <figcaption …>                   name + age, city, <hr>, 3 stats in a row
     ├─ div.bg-pattern-bottom         fixed, decorative circle
     └─ div.attribution
```

1. **Load:** the browser reads `css.css`. No font is loaded, so the text uses the system `sans-serif` instead of the design's font.
2. **Page:** `body` is a full-viewport flex column. `margin: auto` on the card centres it in the free space.
3. **Card:** the top 40% is the pattern strip. The avatar is absolutely positioned at `top: 40%` and pulled up by half its own height, so it straddles the edge.
4. **Background:** two empty divs show the circle SVGs as `background`s, fixed to the viewport.
5. **Mobile (≤ 500px):** the card widens to 92vw, and the circles move and rotate 180°.

## Files

The project has no build step, so every file is source. Nothing is generated.

| File | Responsibility |
| --- | --- |
| [index.html](docs/newbie/profile-card-component/index.html) | Card markup, two decorative divs, attribution (plus a commented-out old attempt on line 46) |
| [css.css](docs/newbie/profile-card-component/css.css) | Reset, page layout, utility classes, card, avatar, background circles, mobile query |
| `images/` | `bg-pattern-card.svg`, `bg-pattern-top.svg`, `bg-pattern-bottom.svg`, `image-victor.jpg` (binary assets) |

The favicon comes from the showcase (`../../assets/favicon.png`).

## Code Walkthrough

### 1. The avatar on the edge

- Where: [css.css:31-59](docs/newbie/profile-card-component/css.css#L31-L59)
  ```css
  .profile-card { position: relative; overflow: hidden; }
  .profile-card__bg-pattern { height: 40%; background: url(images/bg-pattern-card.svg); }
  .profile-card__profile-pic {
  	position: absolute;
  	top: 40%; left: 50%;
  	transform: translate(-50%, -50%);
  	border: white 5px solid; border-radius: 50%;
  }
  ```
- `top: 40%` matches the strip's `height: 40%`, so the image's **top-left corner** lands exactly on the strip's bottom edge, in the middle of the card.
- `translate(-50%, -50%)` then moves the image back by **half of its own** width and height. Its **centre** ends up on the edge: half over the pattern, half over the white body.
- `top`/`left` percentages refer to the **parent** (the card), and `translate` percentages to the **element itself**. Combining the two is the standard "centre on a point" technique.
- The white `border` plus `border-radius: 50%` makes the ring that separates the avatar from the pattern.
- **Coupling:** the `40%` lives in two rules. If you change one, the avatar drifts off the edge. A custom property (`--strip: 40%`) used in both keeps them in sync.

### 2. Decorative background circles

- Where: [css.css:73-86](docs/newbie/profile-card-component/css.css#L73-L86) and [index.html:15](docs/newbie/profile-card-component/index.html#L15), [index.html:45](docs/newbie/profile-card-component/index.html#L45)
  ```css
  .bg-pattern-bottom, .bg-pattern-top {
  	width: 400px; height: 400px;
  	position: fixed;
  	left: 15vw;
  	-z-index: -1;
  	background: url(images/bg-pattern-bottom.svg) no-repeat center center/contain;
  }
  ```
- The `background` shorthand `no-repeat center center/contain` means: don't tile, centre on both axes, and scale to fit (`/` separates the **position** from the **size**).
- `position: fixed` places the circles relative to the **viewport**, so they don't scroll with the page.
- **`-z-index: -1` is a typo.** The leading `-` makes it an unknown property, and the browser silently ignores it. The circles still appear behind the card only because the card has `position: relative; z-index: 10`. Without that, the later `bg-pattern-bottom` div could paint over the card.
- **Simpler alternative:** decorative images don't need elements. `body` can hold several backgrounds in one rule:
  ```css
  body {
    background:
      url(images/bg-pattern-top.svg) no-repeat right 50vw bottom 50vh,
      url(images/bg-pattern-bottom.svg) no-repeat left 50vw top 50vh,
      #19a1ad;
  }
  ```
  That's two fewer empty `<div>`s, no `z-index`, and screen readers have nothing to skip.

### 3. Class naming: BEM mixed with utilities

- Where: [css.css:20-29](docs/newbie/profile-card-component/css.css#L20-L29), [index.html:23-42](docs/newbie/profile-card-component/index.html#L23-L42)
  ```html
  <figcaption class="profile-card__profile-description flex colum">
    <div class="profile-card__profile-description--main-title">
      <h1 class="profile-card__profile-description--title">Victor Crest …
  ```
- **BEM** = Block (`profile-card`), Element (`__avatar`), Modifier (`--large`):
  - `__` means "a part of the block";
  - `--` means "a **variation** of a block or element".
- Here `--main-title`, `--title` and `--subtitle` are used as **parts**, not variations, so they should be elements. Real BEM names would also be shorter, because BEM keeps elements flat (no element of an element):
  ```
  .profile-card__name   .profile-card__age   .profile-card__city
  .profile-card__stats  .profile-card__stat-value  .profile-card__stat-label
  ```
- Next to the BEM names there are **utility classes**: `.flex`, `.colum` (a typo for column), `.flex-even`, `.mr-top`, `.mr-top-sm`. That's the utility-first idea behind Tailwind: one small class per property.
  - Both approaches are valid, but mixing them means a reader has to look in two places to understand one element. Pick one per project.
- There's also an **inline style** (`style="font-size: 1.2rem"`, [index.html:25](docs/newbie/profile-card-component/index.html#L25)) that overrides the subtitle's `.7rem`. Inline styles beat every class selector and are easy to miss, so a `.profile-card__age` class is clearer.

### 4. Sizing in viewport units

- Where: [css.css:6-15](docs/newbie/profile-card-component/css.css#L6-L15), [css.css:31-41](docs/newbie/profile-card-component/css.css#L31-L41), [css.css:88-104](docs/newbie/profile-card-component/css.css#L88-L104)
- The card is `width: 25vw; height: 60vh`:
  - at 900px wide the card is only 225px;
  - on a short or landscape screen, 60vh can be smaller than the content, and `overflow: hidden` **cuts the stats off**.
- `body { width: 100vw; height: 100vh }`: `100vw` includes the scrollbar (horizontal scroll on desktop), and the fixed `100vh` gets in the way on mobile browsers with dynamic toolbars.
- The design's card has a fixed design width (350px). `width: min(350px, 100% - 2rem)` with **no height** lets the content decide its height and still fits small screens, so no media query is needed for the card.
- The only media query is **desktop-first** (`max-width: 500px`), while the repo convention is mobile-first.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| Absolute centring with `translate(-50%, -50%)` | css.css:49-59 | Puts the avatar's centre on the strip's bottom edge |
| `position: relative` + `overflow: hidden` on the card | css.css:31-41 | The positioning context for the avatar, and it clips the pattern to the rounded corners |
| `position: fixed` | css.css:76 | Pins the decorative circles to the viewport |
| `background` shorthand (`center center/contain`) | css.css:79, 83 | Position and size in one declaration |
| `transform: rotate(180deg)` | css.css:96, 102 | Flips the circles on mobile |
| Flexbox column + `margin: auto` | css.css:6-15, 38 | Centres the card in the page's free space |
| BEM-style class names | index.html, css.css | Block / element / modifier naming (bent here, see walkthrough §3) |
| Utility classes | css.css:20-24 | Small single-purpose classes (`.flex`, `.mr-top`) |
| `hr` with `opacity` | css.css:17 | The faint divider above the stats |
| `vw` / `vh` units | css.css:8-9, 36-37 | Sizes relative to the viewport (fragile here) |
| Desktop-first `max-width` query | css.css:88 | Mobile adjustments |

## Patterns & Principles

### BEM (block, element, modifier)

- **What it is:** a naming convention: `.block`, `.block__element`, `.block--modifier`. Every selector is a single class, so specificity stays flat and names show where a style belongs.
- **Where it shows up here:** `profile-card`, `profile-card__bg-pattern` and `profile-card__profile-pic` are correct. The `--title` / `--subtitle` names use the modifier syntax for elements.
- **Why it helps:** you can read a class name and know its component and role. There are no nested selectors, so overrides stay predictable.
- **Trade-off / alternative:**
  - BEM names get long;
  - utility-first (Tailwind) avoids naming altogether;
  - scoped styles (CSS Modules, framework component styles) avoid collisions without long names.

  Whatever you choose, use it consistently.

### Decoration belongs in CSS, not in the DOM

- **What it is:** purely decorative images should be CSS backgrounds (or pseudo-elements), not elements in the HTML.
- **Where it shows up here:** half applied. The circles are CSS backgrounds, but on two **empty `<div>`s** added only to hold them.
- **Why it helps:** the HTML stays content-only, and assistive technology has nothing meaningless to walk through.
- **Trade-off / alternative:** multiple backgrounds on `body` (walkthrough §2), or `body::before` / `::after` (the approach used in the social-proof project).

### Accessibility-first semantic HTML (partly applied)

- **What it is:** markup whose structure matches the content's meaning.
- **Where it shows up here:**
  - Good: `<main>`, `lang`, and avatar `alt` text.
  - Weak: the `<figcaption>` is **outside** the `<figure>`, which is invalid (it must be inside, as the first or last child).
  - Weak: the city is an `<h2>`, and every stat number is an `<h3>`. A screen-reader user browsing headings hears "80K, 803K, 1.4K" as section titles.
- **Why it helps:** headings are a navigation tool, and numbers with labels are data.
- **Trade-off / alternative:** put the figcaption inside the figure, make the city a `<p>`, and mark the stats up as a description list:
  ```html
  <dl class="profile-card__stats">
    <div><dt>Followers</dt><dd>80K</dd></div> …
  </dl>
  ```
  Then use `flex-direction: column-reverse` so the number shows above its label.

## Possible Improvements

Optional learning exercises, not requirements:

- **Size the card by content:** `width: min(350px, 100% - 2rem)`, no fixed height, `min-height: 100dvh` on `body` instead of `100vw`/`100vh`. Write it mobile-first. *Principle: content-driven, mobile-first layout.*
- **Move the circles onto `body` as multiple backgrounds** and delete the two empty divs (and the invalid `-z-index`). *Principle: decoration in CSS; less markup.*
- **Fix the semantics:** figcaption inside the figure, `<p>` for the city, a `<dl>` for the stats. *Principle: semantic, accessible HTML.*
- **Pick one naming system** (proper BEM elements, or utilities) and remove the inline `style`. Add a shared `--strip` custom property for the 40% (walkthrough §1), and colour tokens for the raw hex values. *Principle: consistency; single source of truth.*
- **Load the design's font** (Kumbh Sans, per the style guide) with `preconnect` + `display=swap`. Add the `box-sizing: border-box` reset used in the other projects. Delete the commented-out `<img>` on line 46. *Principle: fidelity to the design; no dead code.*
