# Advice Generator App: how it works

## Summary

A single card that shows a random piece of advice from the public [Advice Slip API](https://api.adviceslip.com/), with a round dice button that loads a new one. It's plain HTML/CSS + an 18-line vanilla JS file. The main things to take away:

- **Fetching data from an API** with `fetch()` and `async`/`await`, then writing it into the page with `textContent`.
- **Positioning a button half outside its card** with `position: absolute` + `translate`.
- **Swapping images per screen size** (desktop vs mobile divider).
- Spotting real weak spots: a "button" that isn't a `<button>`, no error handling, browser caching of the API response, and a variable that shadows the global `URL`.

### Stack

- HTML/CSS + vanilla JavaScript
- **API:** Advice Slip, called with `fetch()`
- Manrope from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

### Flow Diagram

```mermaid
flowchart TD
  load["window.onload"] --> update["updateUI()"]
  dice["Click on the dice"] --> update
  update --> fetchQuote["fetchQuote()"]
  fetchQuote -->|"GET /advice"| api(["Advice Slip API"])
  api -->|"JSON: slip"| slip["id and advice"]
  slip -->|"textContent"| card["Advice number and quote on the card"]
  card -->|"want another one?"| dice
```

## The Flow

```
index.html
 ├─ <head>: style.css (which @imports Manrope from Google Fonts), favicon
 └─ <body>                         flex, centres <main> in the viewport
     └─ <main>                     the card (position: relative)
         └─ <article>
             ├─ <h1>Advice #<span></span></h1>   ← id goes here
             ├─ <p></p>                           ← advice text goes here
             ├─ <picture> with two <img>          ← divider, desktop / mobile
             └─ <span class="btn" onclick="updateUI()">   ← dice
     └─ <script src="app.js">
```

1. **Load:** the HTML arrives with an **empty** `<p>` and `<span>`. The script runs at the end of `<body>`, grabs those two elements and sets `window.onload = updateUI`.
2. **First advice:** when the page (images included) has finished loading, `updateUI()` runs. It calls `fetchQuote()`, which requests `https://api.adviceslip.com/advice` and returns the `slip` object `{ id, advice }`.
3. **Render:** `updateUI` writes the advice (wrapped in quotes) into the `<p>` and the id into the `<span>`.
4. **Click on the dice:** the inline `onclick="updateUI()"` runs the same function again → new request → new text.
5. **Storage:** none. Every advice lives only in the DOM until the next click.

## Files Changed

The project has no build step and no `package.json`: every file is source.

| File | Responsibility |
| --- | --- |
| [index.html](docs/junior/advice-generator/index.html) | Card markup with empty slots for the id and the text |
| [style.css](docs/junior/advice-generator/style.css) | Colour tokens, reset, centred card, dice button, mobile media query |
| [app.js](docs/junior/advice-generator/app.js) | Fetches an advice and writes it into the page |
| `images/icon-dice.svg`, `images/pattern-divider-desktop.svg`, `images/pattern-divider-mobile.svg` | Icons (binary assets) |

## Code Walkthrough

### 1. Fetching the advice with `async`/`await`

- Where: [app.js:7-11](docs/junior/advice-generator/app.js#L7-L11)
  ```js
  async function fetchQuote() {
      const RESULT = await fetch(URL);
      const DATA = await RESULT.json();
      return DATA['slip'];
  }
  ```
- `fetch()` returns a **Promise** of a `Response`. `await` pauses this function (not the page) until it resolves. `RESULT.json()` is a second Promise because the body is read as a stream, so it needs its own `await`.
- The API answers `{ "slip": { "id": 117, "advice": "..." } }`, so the function returns only the part the UI needs. That's a small, good separation: **one function talks to the network, another updates the DOM**.
- Because it's `async`, `fetchQuote()` itself returns a Promise, which is why `updateUI` has to use `.then()` (or `await`) on it.
- **Weak spots:**
  - **No error handling.** If the network fails or the API is down, the Promise rejects, nothing is shown and the console logs "Uncaught (in promise)". `fetch` also does **not** reject on HTTP errors like 500; you have to check `RESULT.ok`.
  - **Caching.** The Advice Slip API caches its answer for about 2 seconds, and some browsers reuse the cached response, so clicking fast can show the **same** advice again. Passing `{ cache: 'no-store' }` to `fetch` avoids it.
  - **`const URL` shadows the global `URL` constructor** ([app.js:3](docs/junior/advice-generator/app.js#L3)). Nothing here uses `new URL(...)`, so it works, but a name like `API_URL` is safer.

### 2. Updating the UI

- Where: [app.js:13-18](docs/junior/advice-generator/app.js#L13-L18)
  ```js
  function updateUI() {
      fetchQuote().then(advice => {
          QUOTE.textContent = '"'+advice.advice+'"';
          ADVICE_NUM.textContent = advice.id;
      });
  }
  ```
- It uses **`textContent`, not `innerHTML`**. That's the right choice: the text comes from an outside API, and `textContent` never interprets it as HTML, so a malicious string can't inject markup or scripts (**XSS**).
- It mixes styles: `fetchQuote` uses `await`, `updateUI` uses `.then()`. Both work; picking one makes the code easier to read. An `async` version with a `try/catch` would also give you the missing error handling in one place:
  ```js
  async function updateUI() {
      try {
          const advice = await fetchQuote();
          QUOTE.textContent = `"${advice.advice}"`;
          ADVICE_NUM.textContent = advice.id;
      } catch {
          QUOTE.textContent = 'Could not load an advice. Try again.';
      }
  }
  ```
- `window.onload = updateUI` ([app.js:5](docs/junior/advice-generator/app.js#L5)) waits for **every** image and stylesheet. Since the script is already at the end of `<body>`, the elements exist, so calling `updateUI()` directly (or using `DOMContentLoaded`) starts the request sooner.
- The query selectors are very generic: `document.querySelector('p')` picks the first `<p>` in the whole page. Fine with one card, fragile as soon as the page grows. Classes or ids (`.advice__text`) are safer.

### 3. The dice button sitting on the card's edge

- Where: [style.css:49-66](docs/junior/advice-generator/style.css#L49-L66) and [index.html:19](docs/junior/advice-generator/index.html#L19)
  ```css
  .btn {
      position: absolute;
      right: 50%;
      top: 100%;
      transform: translate(50%, -50%);
      border-radius: 50%;
      ...
  }
  ```
- `main` is `position: relative`, so it becomes the **containing block** for the absolute dice.
- `top: 100%` puts the dice's top edge at the card's bottom edge; `translate(..., -50%)` then lifts it by half its own height, so it sits **exactly on the border line**. `right: 50%` + `translate(50%, ...)` centres it horizontally the same way. This is the classic **"absolute + translate" centring technique**: percentages in `top/right` refer to the parent, percentages in `translate` refer to the element itself.
- The icon is a `background-image` centred with `background-position: 50% 50%`, and the hover adds a neon `box-shadow` glow with a `transition`.
- **Accessibility bug:** the dice is a `<span>` with `onclick`. A span can't receive keyboard focus, doesn't react to Enter/Space and has no name for screen readers, so keyboard and screen-reader users can't get a new advice. Use a real button:
  ```html
  <button class="btn" type="button" aria-label="Get a new advice"></button>
  ```
  and attach the listener in JS (`addEventListener('click', updateUI)`) instead of an inline `onclick`, which keeps behaviour out of the HTML.

### 4. Desktop / mobile divider

- Where: [index.html:15-18](docs/junior/advice-generator/index.html#L15-L18) and [style.css:68-94](docs/junior/advice-generator/style.css#L68-L94)
- Both images are in the HTML; CSS hides one with `display: none` and shows the other, swapping them in the `max-width: 600px` media query.
- It works, but it's not how `<picture>` is meant to be used. `<picture>` takes `<source media="...">` children and **one** `<img>`, and the browser downloads only the image that matches:
  ```html
  <picture>
      <source media="(min-width: 600px)" srcset="./images/pattern-divider-desktop.svg">
      <img src="./images/pattern-divider-mobile.svg" alt="">
  </picture>
  ```
  That's **art direction** with no CSS and no wasted download.
- The divider is decorative, so `alt=""` is better than `alt="divider"`: screen readers skip it instead of reading "divider".

### 5. Layout and tokens

- `body` is a full-height flex container that centres the card ([style.css:17-27](docs/junior/advice-generator/style.css#L17-L27)). `height: 100vh` can be cut off on mobile browsers whose address bar changes size; `min-height: 100dvh` is the modern fix.
- Colours are **CSS custom properties** in `:root` ([style.css:3-9](docs/junior/advice-generator/style.css#L3-L9)), named in Spanish (`--azul-oscuro`). Consistent names matter more than the language, but English would match the style guide.
- The media query is **desktop-first** (`max-width: 600px` overrides desktop styles). The repo's newer projects go **mobile-first** (`min-width`), where the small-screen styles are the default and larger screens add to them.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| `fetch()` | app.js | Browser API to make HTTP requests; gets the advice from the API |
| `async` / `await`, Promises | app.js | Write asynchronous code that reads top to bottom |
| `Response.json()` | app.js | Parses the response body as JSON (also asynchronous) |
| `textContent` | app.js | Writes plain text into an element, safe against HTML injection |
| `window.onload` | app.js | Runs the first request once the page has loaded |
| Inline event handler (`onclick`) | index.html | Runs `updateUI` on click (better done with `addEventListener`) |
| `position: absolute` + `translate` | style.css | Places the dice centred on the card's bottom edge |
| Flexbox centring | style.css | Centres the card vertically and horizontally |
| CSS custom properties | style.css | Colour tokens from the style guide |
| `@import` of Google Fonts | style.css | Loads Manrope 800 |
| Media query (`max-width`) | style.css | Mobile padding and the mobile divider image |

## Patterns & Principles

### Separation of concerns (data vs UI)

- **What it is:** each piece of code has one job; getting data and showing data are different jobs.
- **Where it shows up here:** `fetchQuote()` only talks to the API; `updateUI()` only writes to the DOM.
- **Why it helps:** you could swap the API, or test `fetchQuote` alone, without touching the rendering.
- **Trade-off / alternative:** it's broken a little by the inline `onclick` in the HTML, which ties markup to a JS function name. `addEventListener` in `app.js` keeps all behaviour in one place.

### Treat outside data as untrusted

- **What it is:** anything from the network or the user may contain unexpected content.
- **Where it shows up here:** `textContent` instead of `innerHTML` in `updateUI`.
- **Why it helps:** no way for the API's text to become HTML or script in your page.
- **Trade-off / alternative:** if you really need HTML from outside, sanitize it first (e.g. DOMPurify, as the showcase page does for these explanations).

### Accessibility-first semantic HTML

- **What it is:** use the element whose built-in behaviour matches what it does.
- **Where it shows up here:** it's **missing** for the dice (`<span>` instead of `<button>`), and the `<html>` has no `lang` attribute.
- **Why it helps:** a `<button>` is focusable, works with Enter and Space and is announced as a button, all for free.
- **Trade-off / alternative:** a `<span>` with `role="button"`, `tabindex="0"` and key handlers is possible, but it's more code to get what `<button>` gives you.

## Possible Improvements

Optional learning exercises:

- Turn the dice into a `<button type="button" aria-label="...">` and attach the click with `addEventListener` (**semantic HTML, separation of concerns**).
- Add error handling: check `response.ok`, wrap the call in `try/catch` and show a friendly message (**fail gracefully**).
- Disable the button while a request is in flight and pass `{ cache: 'no-store' }` to `fetch`, so fast clicks don't repeat the same advice (**handle async states**).
- Replace the two `<img>` + CSS swap with `<picture><source media>` and `alt=""` (**use the platform**).
- Rewrite the CSS mobile-first with `min-width` queries, and rename `URL` to `API_URL` (**consistency, avoid shadowing globals**).
