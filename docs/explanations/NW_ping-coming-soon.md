# Ping Coming Soon Page: how it works

## Summary

A "we're launching soon" landing page with a logo, a headline, an email subscribe form, a dashboard illustration and social links. Submitting the form checks the email with a regex and shows a red border plus an error message when it's invalid. It's HTML/CSS + a small vanilla JS validator. (The folder is `ping-coming-soom`, a known typo kept because the showcase links to it.) The main things to take away:

- **Client-side form validation**: how the browser's built-in validation (`type="email"` + `required`) and your own JS validation interact, and why here the JS message almost never shows.
- **Showing state with classes**, and why the error message text should live in the HTML, not in CSS `content`.
- **Mobile-first layout** with a flex form that changes from column to row.
- **Specificity** again: why `.red-border` needed `!important`.

### Stack

- HTML/CSS + vanilla JavaScript
- Font Awesome 4.7 icons, Libre Franklin from Google Fonts
- **Tooling:** none: no build step, packages or automated tests

## The Flow

```
index.html
 ├─ <head>: favicon, ping-coming-soon.css, Libre Franklin 300/600/700, Font Awesome 4.7 (CDN)
 └─ <body>
     ├─ <header class="header container">   logo, h1 "We are launching soon!", p
     ├─ <main class="main container">
     │   ├─ <form>  input.email + p.invalid-feedback + input.submit-btn
     │   └─ <figure> dashboard illustration
     ├─ <footer class="footer container">  3 social links + copyright
     └─ <script src="form-validation.js">
```

1. **Load:** the CSS sets `:root { font-size: 20px }`, so every `rem` is 20px. The script runs at the end of `<body>` and removes `.red-border` from the input (it's also hard-coded in the HTML).
2. **Layout (mobile, the base):** the form is a column: input on top, full-width button below.
3. **Layout (≥ 500px):** the form becomes a row, with the input at 66% and the button at 33%.
4. **Submit:**
   1. The **browser** checks `required` and `type="email"` first. If those fail, it shows its own bubble and **the `submit` event never fires**.
   2. If they pass, [form-validation.js](docs/newbie/ping-coming-soom/form-validation.js) runs `preventDefault()` and tests the value against a regex.
   3. If the regex fails, it adds `.red-border` to the input and `.is-invalid` to the feedback `<p>`. The CSS `::before` of that `<p>` then shows "Please provide a valid email".
   4. If it passes, it removes both classes. Nothing is sent anywhere.

## Files

The project has no build step, so every file is source. Nothing is generated.

| File | Responsibility |
| --- | --- |
| [index.html](docs/newbie/ping-coming-soom/index.html) | Structure: header, form, illustration, footer |
| [ping-coming-soon.css](docs/newbie/ping-coming-soom/ping-coming-soon.css) | Tokens, reset, mobile-first layout, form styles, the error message (as CSS `content`) |
| [form-validation.js](docs/newbie/ping-coming-soom/form-validation.js) | Submit handler with the regex check and the error classes |
| `logo.svg`, `illustration-dashboard.png` | Logo and illustration (binary assets, at the project root) |

The social icons come from **Font Awesome 4.7 via CDN**. The favicon comes from the showcase (`../../assets/favicon.png`).

## Code Walkthrough

### 1. The validator and how it interacts with native validation

- Where: [form-validation.js:6-19](docs/newbie/ping-coming-soom/form-validation.js#L6-L19) and [index.html:27-31](docs/newbie/ping-coming-soom/index.html#L27-L31)
  ```js
  form.addEventListener('submit', evt => {
  	evt.preventDefault();
  	const regex = /^([a-zA-Z0-9_\-\.]+)@([a-zA-Z0-9_\-\.]+)\.([a-zA-Z]{2,7})$/;
  	if(regex.test(email.value)) { /* remove error classes */ }
  	else { email.classList.add('red-border'); feedBackText.classList.add('is-invalid'); }
  });
  ```
  ```html
  <input type="email" name="email" class="email red-border" placeholder="Your email address..." required>
  ```
- **The browser validates first.** With `required` and `type="email"`, an empty or malformed value is blocked by the browser **before** the `submit` event is dispatched. So for most mistakes (empty field, `abc`, `abc@`), the user sees the browser's grey bubble, not the design's red message.
- The JS message only appears for values the browser accepts but the regex rejects, e.g. `a@b`: valid per the HTML spec, but it has no `.tld`.
- **Two ways to make the custom message the only one:**
  1. Add **`novalidate`** to the `<form>`. The browser skips its checks and always fires `submit`, and the JS takes full control.
  2. Keep native validation but customise it with the **Constraint Validation API**: listen to the input's `invalid` event, call `preventDefault()` on it to hide the bubble, and show your message. `email.validity.valid` / `validity.typeMismatch` tell you why it failed, with no regex needed.
- **About the regex:** emails can't be fully validated with a regex. This one rejects long TLDs (`{2,7}` excludes `.technology`) and `+` addresses (`name+tag@gmail.com`). The browser's `type="email"` check is the spec's definition, and the only real proof is sending a confirmation email.
- **A good candidate for a unit test:** move the check into a pure function `isValidEmail(value)` in its own module, and test it with `node --test`.

### 2. The error message lives in CSS

- Where: [ping-coming-soon.css:33-47](docs/newbie/ping-coming-soom/ping-coming-soon.css#L33-L47)
  ```css
  .invalid-feedback { width: 0%; position: relative; }
  .is-invalid::before {
  	content: 'Please provide a valid email';
  	position: absolute;
  	top: -10px;
  	width: 50vw;
  	transform: translateX(-40vw);
  }
  ```
- The `<p class="invalid-feedback">` is empty. The text comes from `::before { content: ... }` when `.is-invalid` is added.
- **Why this is a weak spot:**
  - **Content in CSS.** The message is part of the meaning, so it belongs in HTML (or set from JS). Screen-reader support for generated content is inconsistent, and nothing ties the message to the input.
  - **Fragile positioning.** A 0-width `<p>` with a pseudo-element moved by `-40vw` / `-25vw` lines up only at some window widths, because the offsets follow the **viewport**, not the form.
- **The accessible version:**
  ```html
  <input type="email" id="email" aria-describedby="email-error" …>
  <p id="email-error" class="invalid-feedback" aria-live="polite"></p>
  ```
  ```js
  error.textContent = 'Please provide a valid email';
  email.setAttribute('aria-invalid', 'true');
  ```
  Then style `[aria-invalid="true"]` for the red border. The same attribute drives both the look and what screen readers hear.

### 3. `.red-border` and specificity

- Where: [ping-coming-soon.css:73-83](docs/newbie/ping-coming-soom/ping-coming-soon.css#L73-L83) and [ping-coming-soon.css:124-126](docs/newbie/ping-coming-soom/ping-coming-soon.css#L124-L126)
  ```css
  .main form .email { border: solid 1px var(--gray); }      /* (0,2,1) */
  .red-border { border: solid 1px var(--red) !important; }   /* (0,1,0) */
  ```
- `.main form .email` has 2 classes + 1 element, which beats a single class. That's why `!important` was needed.
- Better: a selector with matching weight, like `.main form .email.red-border`, or `.email[aria-invalid="true"]` placed after the base rule.
- Also: `class="email red-border"` is hard-coded in the HTML, then removed by JS on load ([form-validation.js:4](docs/newbie/ping-coming-soom/form-validation.js#L4)). Without JS the field would always look like an error. Remove the class from the HTML and that line from the JS.

### 4. Mobile-first form layout

- Where: [ping-coming-soon.css:66-98](docs/newbie/ping-coming-soom/ping-coming-soon.css#L66-L98) and [ping-coming-soon.css:128-146](docs/newbie/ping-coming-soom/ping-coming-soon.css#L128-L146)
  ```css
  .main form { display: flex; flex-direction: column; align-items: center; }
  @media (min-width: 500px) {
  	.main form { flex-direction: row; }
  	.main form .email { width: 66%; margin-right: .5rem; }
  	.main form .submit-btn { width: 33%; }
  }
  ```
- The base is the stacked mobile form, and `min-width: 500px` adds the row. This is the **mobile-first** approach the repo asks for.
- 66% + 33% + `.5rem` margin adds up to a little over 100%. Flexbox shrinks the items to fit (`flex-shrink: 1` by default), so it doesn't overflow. `flex: 2` / `flex: 1` with `gap: .5rem` says the same thing without the maths.
- In the row layout the error `<p>` sits **between** the input and the button as a third flex item. That's why its width is 0 and the message is pushed around with `translateX`. Moving the `<p>` after the button, with `flex-wrap: wrap` and `flex-basis: 100%`, puts it on its own line below, with no magic offsets.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| `type="email"` + `required` | index.html:28 | Native validation and the right mobile keyboard (with `@`) |
| Form `submit` event + `preventDefault()` | form-validation.js:6-7 | Runs the check and stops the page from reloading |
| Regular expression + `.test()` | form-validation.js:10-12 | Pattern check on the email string |
| `classList.add/remove` | form-validation.js:13-17 | Turns the error state on and off |
| `::before` + `content` | css:38-47 | Generates the error text from CSS (a weak spot, see walkthrough §2) |
| `::placeholder` | css:23-26 | Styles the input's placeholder text |
| Mobile-first `min-width` query + flex direction switch | css:128-146 | Column on mobile, row from 500px |
| Specificity + `!important` | css:124-126 | Forces the red border over a heavier selector |
| `:root { font-size: 20px }` | css:8 | Makes `1rem` = 20px. It ignores the user's browser font-size setting |
| Icon font (Font Awesome 4.7 CDN) | index.html:11, 39-41 | Social icons as font glyphs |

## Patterns & Principles

### Progressive enhancement (work with the platform's validation)

- **What it is:** start from what HTML does on its own, then let JS improve it without fighting it.
- **Where it shows up here:** native validation and the JS validation both exist but don't cooperate. The browser's bubble wins for most errors, so the custom message rarely appears.
- **Why it helps:** choose one owner. Either the platform (customised with the Constraint Validation API) or your JS (`novalidate`). Then the UX is consistent.
- **Trade-off / alternative:** native-only validation is the least code but the hardest to style. `novalidate` + JS gives full control over the look, and the JS has to handle every case.

### Separation of concerns: content in HTML, look in CSS, state in JS

- **What it is:** each layer owns one kind of thing.
- **Where it shows up here:** the error **text** lives in CSS `content`, and the initial `.red-border` lives in HTML and gets removed by JS. Each concern is in the wrong layer.
- **Why it helps:** with the text in the HTML (or set by JS) and the state as an attribute (`aria-invalid`), screen readers announce it, translators can find it, and CSS only styles it.
- **Trade-off / alternative:** CSS `content` is fine for **decorative** text (icons, quote marks, separators), not for messages.

### Pure functions for testable logic

- **What it is:** a function whose output depends only on its input, with no DOM and no side effects.
- **Where it shows up here:** the regex check is mixed into the DOM handler.
- **Why it helps:** `isValidEmail(value)` can be unit-tested in milliseconds with `node --test`, and the handler gets shorter.
- **Trade-off / alternative:** for a one-line check you could just use `email.validity.valid` and skip both the regex and the test.

### Accessibility-first semantic HTML (partly applied)

- **What it is:** markup that works for keyboard and screen-reader users.
- **Where it shows up here:**
  - Good: landmarks, one `<h1>`, a real `<form>`.
  - Weak: the input has **no label** (a placeholder isn't one, and it disappears as you type).
  - Weak: the social links are `<a href="#"><i></i></a>` with **no accessible name**.
  - Weak: `outline: none` on the input and button removes the focus indicator.
  - Weak: the submit button has `name="email"`, the same name as the input, so a real submit would send `email` twice.
- **Why it helps:** these are the first things an accessibility audit flags.
- **Trade-off / alternative:**
  - add `<label for="email" class="visually-hidden">Email address</label>`;
  - add `aria-label="Facebook"` on each social link;
  - replace `outline: none` with a `:focus-visible` style;
  - drop `name` from the submit button.

## Possible Improvements

Optional learning exercises, not requirements:

- **Make one owner for validation**: `novalidate` + JS, or the Constraint Validation API. Then the design's message shows for every invalid input. *Principle: progressive enhancement.*
- **Move the error text into the HTML** with `aria-describedby`, `aria-live` and `aria-invalid`. Style `[aria-invalid="true"]` instead of `.red-border !important`, and place the message under the form with `flex-wrap` instead of `translateX(-40vw)`. *Principle: separation of concerns; accessible errors.*
- **Extract `isValidEmail()` into an ES module** with 3-5 `node --test` cases. *Principle: pure functions are testable.*
- **Accessibility fixes:** a visually hidden label, names for the social links, `:focus-visible` instead of `outline: none`, and better `alt` text (`alt="Ping"` for the logo, `alt="Dashboard preview"` for the illustration). *Principle: accessible forms and links.*
- **Tidy-ups:**
  - remove `class="red-border"` from the HTML and the JS line that removes it;
  - use CSS `width: 100%` instead of the invalid `width="100%"` attribute on the `<img>`;
  - remove `name="email"` from the submit button;
  - drop the `20px` root font size.
  
  *Principle: valid HTML; respect user settings.*
