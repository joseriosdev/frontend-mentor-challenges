# Interactive Rating Component: how it works

## Summary

A two-state card: the user picks a rating from 1 to 5 and presses Submit, and the card switches to a "Thank you!" screen that shows the chosen value. It's HTML/CSS + a 10-line vanilla JS submit handler. The main things to take away:

- **Native radio buttons styled as circles.** The real `<input>` is invisible but still there, so you keep "only one can be selected" and arrow-key navigation for free.
- **CSS state selectors**: `:checked + div` styles the selected number with no JS.
- **Handling a form's `submit` event** with `preventDefault()` to swap two sections.
- Spotting a few real bugs: duplicate `id`s, a selector whose comma makes it global, and a too-generic `querySelector`.

### Stack

- HTML/CSS + vanilla JavaScript
- Overpass from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

## The Flow

```
index.html
 ├─ <head>: favicon, css.css, Overpass (variable font, weights 100–900)
 └─ <body>
     └─ <main>                       flex column, centres the visible section
         ├─ <section id="survey">    visible: star, h1, p, <form> with 5 radios + Submit
         ├─ <section id="result">    hidden by CSS (#result { display: none })
         └─ <script src="js.js">
```

1. **Load:** the CSS hides `#result`, so only the survey card shows. The script runs at the end of `<body>` and attaches one `submit` listener to the form.
2. **Choosing a number:** each number is a `<label>` wrapping an invisible radio. Clicking anywhere on the circle checks that radio, and `input:checked + div` paints it orange. **No JS runs at this point.**
3. **Submit** (click or Enter): [js.js](docs/newbie/interactive-rating/js.js) runs:
   1. `preventDefault()` stops the browser from reloading the page (the form has no `action`).
   2. It finds the checked radio.
   3. It hides `#survey` and shows `#result`.
   4. It writes the value (or `0` if none was chosen) into the `<span>`.
4. **End:** the thank-you state stays until the page reloads. There's no way back and nothing is stored.

## Files

The project has no build step, so every file is source. Nothing is generated.

| File | Responsibility |
| --- | --- |
| [index.html](docs/newbie/interactive-rating/index.html) | Both states' markup: survey form and result card |
| [css.css](docs/newbie/interactive-rating/css.css) | Tokens, reset, card, round radio buttons, states, media queries |
| [js.js](docs/newbie/interactive-rating/js.js) | Submit handler that swaps the states and shows the value |
| `images/icon-star.svg`, `images/illustration-thank-you.svg` | Star icon and thank-you illustration (binary assets) |

## Code Walkthrough

### 1. Invisible radios stretched over a round label

- Where: [index.html:28-33](docs/newbie/interactive-rating/index.html#L28-L33) and [css.css:78-113](docs/newbie/interactive-rating/css.css#L78-L113)
  ```html
  <label>
    <input type="radio" name="rating" id="one" value="1">
    <div><div class="tag">1</div></div>
  </label>
  ```
  ```css
  .ratings label { position: relative; width: var(--main-ball); height: var(--main-ball); border-radius: 50%; overflow: hidden; }
  input[type="radio"] { position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
  ```
- All five radios share `name="rating"`, so the browser lets **only one be checked at a time**. With the radio focused, the arrow keys move between them. You get all of that for free by using the native control.
- The input is hidden with `opacity: 0`, **not** `display: none`. That's the key decision: `display: none` removes the input from the keyboard tab order and from screen readers. `opacity: 0` keeps it focusable and clickable.
  - Stretching it absolutely over the whole circle means a click anywhere on the circle lands on the real input.
- **Weak spot:** with the input invisible, the browser's focus ring is invisible too. Keyboard users can't see where they are. Add a visible focus style:
  ```css
  input[type="radio"]:focus-visible + div { outline: 2px solid var(--orange); }
  ```
- **Bug:** every input has `id="one"`. An `id` must be **unique** in the document. Because each `<label>` wraps its input, no `id`s are needed at all, so just delete them.

### 2. Styling the selected state with `:checked + div`

- Where: [css.css:102-113](docs/newbie/interactive-rating/css.css#L102-L113)
  ```css
  input[type="radio"]:checked + div {
      position: absolute; top: 0; left: 0; width: 100%; height: 100%;
      background-color: var(--orange);
  }
  input[type="radio"]:checked + div .tag { color: var(--grey-stronger); }
  ```
- `+` is the **adjacent sibling combinator**: "the `div` that comes right after a checked radio". CSS can't style a parent from its child (`:has()` can now, but this predates it), so the trick is to put the styled element **after** the input.
- When checked, that sibling `div` stretches over the circle and turns orange. The `.tag` number inside is centred with the absolute + `translate(-50%, -50%)` technique ([css.css:115-121](docs/newbie/interactive-rating/css.css#L115-L121)).
- This "**radio/checkbox hack**" (CSS-only state) is a good habit: state the browser already tracks doesn't need JS.
- Today you could put a single class on the label and write `label:has(:checked) { background: var(--orange) }`, with no extra wrapper divs.

### 3. The submit handler: swapping the two states

- Where: [js.js:1-10](docs/newbie/interactive-rating/js.js#L1-L10)
  ```js
  document.querySelector('form').addEventListener('submit', function(e) {
      e.preventDefault();
      const selected = document.querySelector('input[type="radio"]:checked');
      document.getElementById('survey').style.display = 'none';
      document.getElementById('result').style.display = 'block';
      const span = document.querySelector('span');
      span.textContent = !selected ? '0' : selected.value;
  });
  ```
- Listening to **`submit` on the form**, not `click` on the button, means Enter also works. This is the right event.
- `preventDefault()` cancels the default action (a GET reload to the same URL).
- `textContent` (not `innerHTML`) writes plain text, so a value can never inject HTML. Good habit.
- Weak spots:
  - **Submitting with nothing selected shows "You selected 0 out of 5"**. The JS handles a case the form should prevent. Add `required` to the first radio: the browser then blocks the submit and asks the user to pick one (for a radio group, `required` on any one radio covers the whole group).
  - `document.querySelector('span')` returns the **first `<span>` in the whole page**. It works only because there is exactly one. Add a `<span>` anywhere above it and the number goes to the wrong place. Use `#result .final span`, or give it an `id`.
  - `style.display = ...` puts inline styles in the HTML. Toggling the `hidden` attribute (`survey.hidden = true; result.hidden = false;`) is shorter and semantic.
  - Screen-reader users get no notice that the content changed. Moving focus to the result heading (`<h1 tabindex="-1">` + `.focus()`) tells them.

### 4. The selector with a comma bug

- Where: [css.css:138-142](docs/newbie/interactive-rating/css.css#L138-L142)
  ```css
  #result h1, p {
      text-align: center;
  }
  ```
- A comma separates **independent** selectors. This reads as "`#result h1`" **and** "every `p` in the page", not "`#result h1` and `#result p`".
- So the survey paragraph is centred too, but the design shows it left-aligned.
- The fix is `#result h1, #result p`. A good reminder: every part of a selector list must be complete on its own.

### 5. Sizing the card in viewport units

- Where: [css.css:17-25](docs/newbie/interactive-rating/css.css#L17-L25), [css.css:45-53](docs/newbie/interactive-rating/css.css#L45-L53) and [css.css:160-170](docs/newbie/interactive-rating/css.css#L160-L170)
- `body { width: 100vw; height: 100vh }`:
  - `100vw` includes the vertical scrollbar's width, so on desktop with a scrollbar it causes a horizontal scroll.
  - `100vh` on mobile ignores the browser's address bar. Use `min-height: 100dvh` (the *dynamic* viewport height) and no width.
- `section { width: 30vw; height: 60vh }` ties the card to the screen instead of its content:
  - On a short landscape phone, 60vh is too little and the content spills out.
  - On a 4K monitor the card is huge.

  `max-width: 412px; width: 100%` and no fixed height let the content decide.
- The media queries are **desktop-first** (`max-width: 900px`, `max-width: 500px`): they shrink the card back down. The repo convention is now mobile-first.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| Radio group (`name="rating"`) | index.html:29-53 | Native single choice with arrow-key navigation |
| `<label>` wrapping its input | index.html:28-33 | Clicking anywhere on the label checks the radio, with no `for`/`id` needed |
| `opacity: 0` (not `display: none`) | css.css:100 | Hides the input visually but keeps it focusable and clickable |
| `:checked` + adjacent sibling `+` | css.css:104-113 | Styles the selected number with CSS only |
| Absolute centring with `translate(-50%, -50%)` | css.css:64-69, 115-121 | Centres the star and the numbers inside their circles |
| Form `submit` event + `preventDefault()` | js.js:1-3 | Handles click and Enter, and stops the page reload |
| `textContent` | js.js:9 | Writes the value as plain text (safe from HTML injection) |
| Custom properties (colours **and** size) | css.css:1-9 | `--main-ball` keeps every circle the same size from one value |
| `linear-gradient` background | css.css:52 | The card's subtle diagonal gradient |
| Variable font + `font-optical-sizing` | index.html:11, css.css:21 | One Overpass file covers all weights 100–900 |
| Desktop-first `max-width` queries | css.css:160-170 | Shrinks the card width on smaller screens |

## Patterns & Principles

### Use the platform: native controls before custom ones

- **What it is:** reach for the HTML element that already has the behaviour, and restyle it, instead of rebuilding it from `<div>`s and JS.
- **Where it shows up here:** the rating is five real radios in a `<form>`, and the button is a real submit button.
- **Why it helps:** single selection, keyboard support, form submission with Enter, and screen-reader announcements ("radio button, 3 of 5, checked") all come for free.
- **Trade-off / alternative:** a `div` + click handler version would need `role="radiogroup"`, `aria-checked`, roving `tabindex` and key handlers to match it. Only go custom when the native element can't be styled to the design.

### Separation of concerns: CSS for visual state, JS for flow

- **What it is:** let each layer handle what it's best at.
- **Where it shows up here:**
  - The *selected* look is pure CSS (`:checked`), and JS only handles *changing screens*. That's a good split.
  - JS still sets inline `style.display`, which is presentation.
- **Why it helps:** the visual rules stay in the stylesheet, where you'd look for them.
- **Trade-off / alternative:** toggle the `hidden` attribute, or a class on `<main>` (`main.is-done #survey { display: none }`). JS then only states *which step* you're on.

### Validate with the form, not after it

- **What it is:** declare the constraints in HTML (`required`, `type`, `min`...) and let the browser enforce them before `submit` fires.
- **Where it shows up here:** it's missing. The JS falls back to `'0'` when nothing is selected.
- **Why it helps:** the impossible state ("0 out of 5") can't happen, and the user gets a native, accessible message.
- **Trade-off / alternative:** for a custom message, use the Constraint Validation API (`setCustomValidity`, `reportValidity()`).

### Specific selectors over global ones

- **What it is:** scope selectors (in CSS and in `querySelector`) to the component they belong to.
- **Where it shows up here:** `document.querySelector('span')` and the `#result h1, p` comma bug both reach the whole page by accident.
- **Why it helps:** adding new markup elsewhere can't break this component.
- **Trade-off / alternative:** an `id` or a dedicated class for the element JS writes to; `#result p` for the CSS.

## Possible Improvements

Optional learning exercises, not requirements:

- **Add `required` to the radio group** and drop the `'0'` fallback. *Principle: let the platform validate; make impossible states impossible.*
- **Fix the three bugs:**
  - remove the five duplicate `id="one"`;
  - change `#result h1, p` to `#result h1, #result p`;
  - target the result `<span>` specifically.
  
  *Principle: valid HTML; scoped selectors.*
- **Add a `:focus-visible` style** for the invisible radios and the button, give the star `alt=""` (right now it has no `alt` at all), and move focus to the "Thank you!" heading after submitting. *Principle: keyboard and screen-reader accessibility.*
- **Swap screens with the `hidden` attribute** instead of `style.display`. *Principle: separation of concerns.*
- **Size the card by content** (`max-width` + `width: 100%`, no `vh` height, `min-height: 100dvh` on body), mobile-first. *Principle: content-driven, mobile-first layout.*
