# Crowdfunding Product Page: how it works

## Summary

A product page for a crowdfunding campaign: stats (money raised, backers, days left), a progress bar, three rewards with limited stock, a "Back this project" modal where you pick a pledge, and a success modal. It's vanilla HTML/CSS + JS split into **ES modules**, with one **Web Component** (`<item-support-modal>`) for each pledge option in the modal. The main things to take away:

- **One data object as the single source of truth** ([db.js](docs/junior/crowdfunding/db.js)) and a `renderValues()` function that repaints the page from it.
- **A Web Component with Shadow DOM, slots, properties and custom events.** Data goes *down* as properties, user actions come *up* as events.
- **`Intl.NumberFormat`** for `$89,914` and `5,007` instead of hand-made string formatting.
- **Driving a pseudo-element from JS** through a CSS custom property (the progress bar).
- Honest weak spots: modals without focus management, clickable `<div>`/`<figure>`s, and data mixed with DOM references.

### Stack

- HTML/CSS + vanilla JavaScript (ES modules)
- Web Components (custom element, Shadow DOM, slots)
- Commissioner from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

## The Flow

```
index.html
 ├─ <head>  Commissioner font, styles.css
 │          <script type="module" src="Cmp_ItemSupportModal.js">   (deferred)
 ├─ <header> nav + burger;  .burger-menu overlay
 ├─ <main>   intro + bookmark  |  stats + #progress-bar  |  about + 3 .item-card
 ├─ <modal-container id="support-modal" class="d-none">   4 × <item-support-modal>
 ├─ <modal-container id="success-modal" class="d-none">
 └─ <script type="module" src="script.js">                        (deferred)

db.js  ◄── imported by both modules (same object instance)
```

1. **Parsing:** the HTML is parsed completely. Number slots (`#money`, `#bamboo-left`...) are empty and both modals are hidden with `.d-none`.
2. **Modules run** (they're deferred, so the DOM already exists), in document order:
   1. `Cmp_ItemSupportModal.js` imports `db.js`, which looks up the DOM elements and builds `defaultValues`. Then `customElements.define('item-support-modal', ...)` **upgrades** the four `<item-support-modal>` tags already in the page: each runs its `constructor` (builds its Shadow DOM) and `connectedCallback` (reads its price and stock from `defaultValues`).
   2. `script.js` imports the **same** `db.js` (a module is evaluated only once), attaches all the event listeners and registers a `DOMContentLoaded` handler.
3. **`DOMContentLoaded`:** `renderValues()` paints every number with the formatters, sets the progress bar width and disables sold-out rewards (Mahogany starts at 0). `handleBookmark(..., false)` paints the bookmark in its "off" state.
4. **Interactions:**
   - **Burger:** toggles `.open` on the menu, `.ex` on the icon (turns it into an X) and `.overflow-hidden` on `<body>` to stop scrolling behind it.
   - **Bookmark:** toggles `isBookmarked` and recolours the SVG and the label.
   - **"Back this project":** opens the support modal with nothing selected. **"Select Reward"** on a card opens it with that reward pre-selected and scrolled into view.
   - **Picking an option in the modal:** the card fires `selected-card` → `script.js` deselects all others (radio behaviour) → the chosen card shows its pledge input.
   - **Continue:** the card validates the amount; if valid it fires `pledge` → `script.js` updates the data (stock −1, money + amount, backers +1), calls `renderValues()`, and swaps the support modal for the success modal.
   - **Closing:** the X, "Got it!", a click on the dark backdrop, or **Escape**.
5. **Storage:** in memory only. A reload resets everything to the values in `db.js`.

## Files Changed

The project has no build step and no `package.json`: every file is source. Because it uses ES modules, it must be served over HTTP (`npx serve docs` from the repo root); opening `index.html` with `file://` fails.

| File | Responsibility |
| --- | --- |
| [index.html](docs/junior/crowdfunding/index.html) | Page and modal markup; slots for every number; reward content passed into the components through `slot`s |
| [styles.css](docs/junior/crowdfunding/styles.css) | Tokens, layout, burger, progress bar, modals, utilities (`.d-none`, `.overflow-hidden`), one `min-width: 500px` query |
| [db.js](docs/junior/crowdfunding/db.js) | The campaign data (money, backers, stock, prices) plus the DOM element each value is shown in |
| [script.js](docs/junior/crowdfunding/script.js) | The page controller: listeners, modals, bookmark, pledge handling, rendering |
| [Cmp_ItemSupportModal.js](docs/junior/crowdfunding/Cmp_ItemSupportModal.js) | The `<item-support-modal>` Web Component: one selectable pledge option |
| `images/*` | Logos, icons, hero images (binary assets) |

## Code Walkthrough

### 1. The data object: `db.js`

- Where: [db.js:12-29](docs/junior/crowdfunding/db.js#L12-L29)
  ```js
  export const defaultValType = Object.freeze({ MONEY: 0, NUMBER: 1, OTHER: 2 });
  export const defaultValues = {
    money_raised:     { value: 89914, type: defaultValType.MONEY, element: moneyElmt },
    item_bamboo_left: { value: 101,   type: defaultValType.NUMBER, element: bambooLeftElmt },
    ...
    get progress_bar() {
      const percent = Math.min((this.money_raised.value / this.money_goal.value) * 100, 100);
      return { value: percent, type: defaultValType.OTHER, element: barElmt };
    }
  };
  ```
- Every value the page shows lives here, once. Each entry says **what** the value is (`value`), **how** to format it (`type`) and **where** to show it (`element`).
- `defaultValType` is an **enum** made with `Object.freeze`, so nobody can add or change a member by accident.
- `progress_bar` is a **getter**: it isn't stored, it's **computed** from `money_raised` and `money_goal` every time it's read. That's **derived state**: after a pledge you only change the money, and the bar is right automatically. `Math.min(..., 100)` caps it so the bar can't overflow once the goal is passed.
- Getters defined in an object literal are **enumerable**, so `Object.keys(defaultValues)` in `renderValues()` includes `progress_bar` too.
- **Weak spot:** the name says "db", but the file also does `document.getElementById(...)`. That couples the **data** to the **view**: you can't import this file in a unit test (no DOM) or reuse the data on another page. A cleaner split keeps plain data here (`{ money_raised: 89914, ... }`) and a separate map of key → element in `script.js`.
- **Naming convention as logic:** stock keys start with `item_` and `confirmPledgeAvailability` relies on `key.startsWith('item_')`. It works, but it's **stringly typed**: rename a key and it silently stops working. An explicit field (`kind: 'stock'`) is sturdier.

### 2. Rendering everything from the data

- Where: [script.js:124-135](docs/junior/crowdfunding/script.js#L124-L135) and [script.js:183-210](docs/junior/crowdfunding/script.js#L183-L210)
  ```js
  function renderValues() {
    Object.keys(defaultValues).forEach(key => {
      const val = defaultValues[key];
      updateNum(val);
      confirmPledgeAvailability(key, val);
    });
    getSupportCards().forEach(card => card.refresh());
  }
  ```
- One function repaints **every** value from the data. Change the data, call `renderValues()`, done. This is the "**state → render**" idea that frameworks like React automate.
- `updateNum` picks a formatter by `type`:
  ```js
  const moneyFormatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  obj.element.textContent = moneyFormatter.format(obj.value);   // 89914 → "$89,914"
  ```
  `Intl.NumberFormat` handles thousands separators, currency symbol and locale rules. Creating the formatter **once** at module level ([script.js:13-18](docs/junior/crowdfunding/script.js#L13-L18)) is cheaper than creating it on every call.
- `confirmPledgeAvailability` finds the main-page card that contains the stock element with the **`:has()` selector**:
  ```js
  const cardElmt = document.querySelector(`.item-card:has(#${val.element.id})`);
  btn.disabled = !available;
  btn.textContent = available ? 'Select Reward' : 'Out of Stock';
  ```
  "The `.item-card` that has `#bamboo-left` inside it" is a neat way to go from a child to its card. `btn.disabled` gives the right behaviour for free: no clicks, no focus, and the `button:disabled` style.

### 3. The progress bar: a CSS variable set from JS

- Where: [styles.css:268-286](docs/junior/crowdfunding/styles.css#L268-L286) and [script.js:195](docs/junior/crowdfunding/script.js#L195)
  ```css
  #progress-bar::before {
    content: '';
    position: absolute;
    width: var(--before-progress-w, 78%);
    ...
  }
  ```
  ```js
  obj.element.style.setProperty('--before-progress-w', `${obj.value}%`);
  ```
- The filled part is a `::before` **pseudo-element**. JS can't select or style a pseudo-element directly, but CSS custom properties **inherit**, so setting `--before-progress-w` on `#progress-bar` reaches its `::before`. This is a very useful bridge between JS and CSS.
- `78%` is the **fallback** used until JS runs.
- **Improvement:** a `<progress value="89914" max="100000">` element would also tell screen readers "90% complete". Right now the bar is purely visual.

### 4. The Web Component: `<item-support-modal>`

- Where: [Cmp_ItemSupportModal.js:205-331](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L205-L331)
- **Template once, clone per instance** ([Cmp_ItemSupportModal.js:3-4](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L3-L4), [:214-215](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L214-L215)):
  ```js
  const template = document.createElement('template');
  template.innerHTML = `<style>...</style><main>...</main>`;
  // in the constructor:
  this.attachShadow({mode: 'open'});
  this.shadowRoot.appendChild(template.content.cloneNode(true));
  ```
  The HTML string is parsed **once** when the module loads, and each of the four cards gets a cheap deep clone.
- **Shadow DOM** gives the card its own private DOM and CSS. The `main`, `header`, `button` rules inside the template **don't leak** to the page, and the page's `main`/`header` rules don't leak in. CSS custom properties **do** cross the boundary, which is why `var(--cyan)` works inside it.
- **Slots** let the page pass content in:
  ```html
  <item-support-modal cost="bamboo_cost" left="item_bamboo_left">
    <div slot="title">Bamboo Stand</div>
    <div slot="description">You get an ergonomic stand...</div>
  </item-support-modal>
  ```
  The component draws the frame (radio circle, price, stock, input); the page supplies the words.
- **Attributes as configuration:** `cost` and `left` are **keys into `defaultValues`**, not values. The component reads the real numbers from `db.js` in `refresh()` ([:278-299](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L278-L299)). With no attributes, `hasReward` is false and the card becomes "Pledge with no reward" (price and stock hidden, minimum $1).
- **Lifecycle:** `connectedCallback` runs when the element is put in the page. It can run **again** if the element is moved, so the `_initialized` flag ([:255-256](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L255-L256)) prevents adding the listeners twice. That's a real-world detail many tutorials skip.
- **The `selected` property** ([:232-248](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L232-L248)): a **setter** that updates everything that depends on selection (border glow, footer visibility, `aria-checked`) in one place. It refuses to select a sold-out card (`&& this.isAvailable`) and resets the input to the minimum only when the card is **freshly** selected.

### 5. Talking to the page: properties down, events up

- Where: [Cmp_ItemSupportModal.js:301-328](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L301-L328) and [script.js:72-74](docs/junior/crowdfunding/script.js#L72-L74), [script.js:100-121](docs/junior/crowdfunding/script.js#L100-L121)
  ```js
  // component
  this.dispatchEvent(new CustomEvent('pledge', {
    detail: { leftKey: this.hasReward ? this.leftKey : null, amount },
    bubbles: true,
    composed: true
  }));
  // page
  supportModalElmt.addEventListener('pledge', (e) => handlePledge(e.detail));
  ```
- A card **doesn't know about the other cards** or about the money. When clicked it only *asks* to be selected (`selected-card` event); `script.js` decides and sets `card.selected = card === selectedCard` on all of them. That's how four independent components get **radio behaviour**: a parent coordinates them, the classic **mediator** role.
- `bubbles: true` lets the event travel up to `#support-modal`; `composed: true` lets it **cross the Shadow DOM boundary**. Without `composed`, an event fired from inside a shadow root stops at the host.
- `handlePledge` is where the data changes:
  ```js
  if (leftKey) {
    const stock = defaultValues[leftKey];
    if (stock.value <= 0) return;
    stock.value--;
  }
  defaultValues.money_raised.value += amount;
  defaultValues.total_backers.value++;
  renderValues();
  ```
  Change the data, then re-render: the main-page card, the modal card and the stats all update together because they all read from the same object.
- `e.stopPropagation()` on Continue ([:270-274](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L270-L274)) stops the click from also reaching `main`'s "select me" listener.
- **Validation** ([:312-321](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L312-L321)): `Number('')` is `0`, so an empty input fails the `amount < this.cost` check. Invalid input gets a red border and focus. Decimals like `25.5` still pass; `Number.isInteger` would reject them if you wanted whole dollars.

### 6. Modals and the burger menu

- Where: [script.js:37-69](docs/junior/crowdfunding/script.js#L37-L69), [script.js:79-98](docs/junior/crowdfunding/script.js#L79-L98), [styles.css:43-68](docs/junior/crowdfunding/styles.css#L43-L68)
- `<modal-container>` and `<my-modal>` are custom tag names that are **never defined**. The browser treats them as plain elements (any tag with a hyphen is valid), and the CSS styles them by tag name: a fixed full-screen dark backdrop and a centred white box (`top: 50%; left: 50%; translate(-50%, -50%)`).
- Open/close is a class toggle (`d-none`) plus `overflow-hidden` on `<body>` so the page behind doesn't scroll.
- Closing on backdrop click uses `e.target === modal`: the click counts only if it landed on the backdrop itself, not on something inside the box.
- **Weak spots (accessibility):**
  - Focus isn't moved into the modal when it opens, isn't trapped inside it, and isn't returned to the button that opened it. A keyboard user keeps tabbing through the page behind. The native **`<dialog>`** element with `showModal()` does all of that (plus Escape and an inert background) for free.
  - The close X is a `<figure>`, the burger a `<div>` and the bookmark's click handler sits on a `<div>`: only mouse users can use the first two. Use `<button>`s with an `aria-label`.
  - The pledge options use `role="radio"` and `aria-checked` (good), but they have no `role="radiogroup"` wrapper and don't support arrow keys, which is what screen-reader users expect from radios.

### 7. The bookmark

- Where: [script.js:137-181](docs/junior/crowdfunding/script.js#L137-L181)
- It reads colours from the CSS with `getComputedStyle(document.documentElement).getPropertyValue('--cyan')` and writes them as **inline styles** on the SVG and the button, both on click and on hover.
- It works, but it's 45 lines of JS for something CSS does in a few: toggle one class (`.bookmark-container.is-on`) in JS and put the colours and the `:hover` states in the stylesheet. JS owns **state**, CSS owns **looks**.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| ES modules (`import`/`export`, `type="module"`) | all JS | Split code into files; modules are deferred and evaluated once, so both scripts share one `defaultValues` |
| Custom Elements (`customElements.define`, `HTMLElement`) | Cmp_ItemSupportModal.js | Defines the reusable `<item-support-modal>` tag |
| Shadow DOM | Cmp_ItemSupportModal.js | Private DOM and scoped CSS for each card |
| `<template>` + `cloneNode(true)` | Cmp_ItemSupportModal.js | Parse the card markup once, clone it per instance |
| `<slot name="...">` | index.html, component | Let the page put its own title and description in the card |
| `CustomEvent` with `bubbles` + `composed` | component, script.js | Card → page communication across the shadow boundary |
| Getters/setters | db.js, component | Derived `progress_bar`; `selected` that updates the UI when set |
| `Object.freeze` | db.js | Immutable enum of value types |
| `Intl.NumberFormat` | script.js, component | `$89,914`, `5,007` |
| CSS custom properties from JS | script.js, styles.css | Width of the progress bar's `::before` |
| `:has()` selector | script.js | Find the card that contains a given stock element |
| `data-*` attributes / `dataset` | index.html, script.js | "Select Reward" buttons say which reward they open |
| `scrollIntoView({ behavior: 'smooth' })` | script.js | Bring the pre-selected reward into view in the modal |
| `role="radio"`, `aria-checked`, `aria-disabled`, `tabindex` | component | Make a custom clickable header behave like a radio for assistive tech |
| Mobile-first `min-width` media query | styles.css | Mobile layout is the default; 500px+ switches to rows and shows the nav |

## Patterns & Principles

### Single source of truth

- **What it is:** each piece of data is stored in exactly one place; everything else reads from it.
- **Where it shows up here:** `defaultValues` in [db.js](docs/junior/crowdfunding/db.js). The main page, the modal cards and the progress bar all read from it.
- **Why it helps:** after a pledge, stock is decremented once and both the main card and the modal card show the new number. No chance of them disagreeing.
- **Trade-off / alternative:** the object is mutated directly from `script.js` (`stock.value--`). Fine at this size; in bigger apps you'd change state only through functions (`pledge(key, amount)`) so every change happens in one place.

### State → render

- **What it is:** UI is a function of state. Change the state, then call one render function, instead of patching individual DOM nodes everywhere.
- **Where it shows up here:** `handlePledge` changes data, then calls `renderValues()`.
- **Why it helps:** fewer "forgot to update that label" bugs; one place to look when a number is wrong.
- **Trade-off / alternative:** it repaints everything, even what didn't change. Irrelevant here; frameworks solve it with diffing or fine-grained reactivity.

### Component-based design (Web Components)

- **What it is:** package markup, style and behaviour into a reusable element with a clear public API.
- **Where it shows up here:** `<item-support-modal>`: inputs are the `cost`/`left` attributes, slots and the `selected` property; outputs are the `selected-card` and `pledge` events. The header comment ([:193-204](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L193-L204)) documents that API.
- **Why it helps:** four pledge options with one class; the page doesn't care how a card draws its input.
- **Trade-off / alternative:** the component imports `db.js` directly, so it only works with this page's data. Passing the price and stock in as properties would make it truly reusable (and testable on its own).

### Properties down, events up (and a mediator)

- **What it is:** a parent passes data to children; children report what happened with events and never touch their siblings. The parent coordinates.
- **Where it shows up here:** `script.js` sets `card.selected` and calls `card.refresh()`; cards fire `selected-card` and `pledge`.
- **Why it helps:** cards stay independent; the "only one selected" rule lives in one place (`selectSupportCard`).
- **Trade-off / alternative:** a native `<input type="radio" name="pledge">` inside each card would give radio behaviour and arrow keys for free, but radios can't share a `name` across separate shadow roots, which is why the coordination is done by hand.

### Separation of concerns

- **What it is:** keep data, behaviour and presentation apart.
- **Where it shows up here:** done well in the file split (data / controller / component / styles). Broken in two places: `db.js` holds DOM elements, and the bookmark sets colours as inline styles from JS.
- **Why it helps:** you can test the data logic without a browser and restyle without touching JS.
- **Trade-off / alternative:** see Possible Improvements.

### Accessibility-first semantic HTML

- **What it is:** use elements whose built-in behaviour matches their job.
- **Where it shows up here:** good: real `<button>`s for main actions, `btn.disabled` for sold-out rewards, ARIA on the custom radio. Missing: modals aren't `<dialog>`, burger/close/bookmark aren't buttons, nav items aren't links, and several stats use `<h1>` for numbers (a page should have one main heading).
- **Why it helps:** keyboard and screen-reader users can use the whole page.

## Possible Improvements

Optional learning exercises:

- Replace `<modal-container>` with `<dialog>` and `showModal()`: focus trapping, Escape and the backdrop come free (**use the platform**).
- Make the burger, the close X and the bookmark real `<button>`s with `aria-label`s, and move the bookmark colours into CSS behind one class (**semantic HTML, separation of concerns**).
- Split `db.js` into pure data plus a key → element map in `script.js`, then write a few `node --test` unit tests for the pledge logic (stock never below 0, progress capped at 100) (**testability**).
- Pass price and stock into `<item-support-modal>` as properties instead of importing `db.js` inside it (**loose coupling**).
- Remove the commented-out tutorial code at the bottom of [Cmp_ItemSupportModal.js](docs/junior/crowdfunding/Cmp_ItemSupportModal.js#L333-L412); keep notes in a markdown file instead (**clean code**).
