# FAQ Accordion Card (React): how it works

> This project lives in its own repo: [joseriosdev/faq-cmp-frontendMentor](https://github.com/joseriosdev/faq-cmp-frontendMentor/tree/master). The showcase card links to its GitHub Pages deploy: <https://joseriosdev.github.io/faq-cmp-frontendMentor/>. File links below point to the `master` branch on GitHub.

## Summary

An FAQ accordion: a white card with an illustration on one side, and on the other an "FAQ" title and five questions. Clicking a question opens its answer, rotates the arrow, and closes any other open answer. It's built with **React 17 + Create React App (CRA)** and deployed to GitHub Pages with `gh-pages`. The main things to take away:

- **State lives in the parent** (`App`), and the children (`Cards`, `Card`) only receive props and call a callback. This is **lifting state up** and **one-way data flow**.
- **Immutable updates**: the click handler builds a new array of new objects instead of changing the old ones.
- **Rendering a list** with `map` and a stable `key`.
- Showing state with a **class name** (`card active`), so CSS decides what open looks like.
- Weak spots worth fixing: the clickable `<li>` isn't keyboard accessible, the state stores more than it needs, and the template leftovers (title, failing test, `defaultProps`) are still there.

### Stack

- React 17 + JavaScript, built with Create React App (Webpack and Babel)
- Plain CSS, Kumbh Sans web font
- **Tests:** Jest + Testing Library (only the template's demo test, which fails)
- **Linting:** ESLint, built into Create React App
- **Hosting:** GitHub Pages, with `gh-pages`

## The Flow

```
public/index.html  ─ <div id="root"> + Kumbh Sans font
src/index.js       ─ ReactDOM.render(<StrictMode><App/></StrictMode>, #root)   + index.css
 └─ <App>                         useState(cardInfo): 5 cards, card 1 open
     └─ <main className="component">
         ├─ <div><Img/></div>     illustration (absolute, sticks out of the card)
         └─ <div>
             ├─ <Title/>          <h1>FAQ</h1> (from defaultProps)
             └─ <Cards cards whenClick>
                 └─ <ul> 5 × <Card card whenClick>  → <li class="card [active]" onClick>
```

1. **Load:** the browser loads `index.html`, which only has an empty `<div id="root">`. The JS bundle CRA built runs [index.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/index.js), which imports the global CSS and renders `<App/>` into `#root`. Without JS, the page shows only the `<noscript>` message.
2. **State:** `App` calls `useState(cardInfo)`. The five questions, each with `isActive` (the second one starts open), become React state.
3. **Render:** `App` passes the array and the `whenClick` function to `Cards`. `Cards` maps each item to a `Card`. Each `Card` renders an `<li>` with class `card`, or `card active` if `isActive` is true.
4. **Click on a question:** the `<li>`'s `onClick` calls `whenClick(card.id)`. `App` builds a new array: the clicked card flips, and every other card closes. It then calls `setCards(newArray)`.
5. **Re-render:** React calls `App` again with the new state, compares the new output with the previous one, and updates only the changed `className`s in the DOM. CSS shows the answer, bolds the question and rotates the arrow for `.active`.
6. **Storage:** none. A reload goes back to the initial state.

## Files

`build/` (made by `npm run build`, git-ignored and pushed to the `gh-pages` branch) and `package-lock.json` (made by `npm install`) are generated, so I skip them. `src/logo.svg`, `src/App.css` (fully commented out, and never imported) and `public/logo*.png`, `manifest.json`, `robots.txt` are leftovers from the CRA template.

| File | Responsibility |
| --- | --- |
| [public/index.html](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/public/index.html) | HTML template: `#root`, font links, meta tags. CRA injects the bundle into it at build time |
| [src/index.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/index.js) | Entry point: imports global CSS, mounts `<App/>` in `StrictMode`, calls `reportWebVitals()` |
| [src/App.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/App.js) | The FAQ data, the state, the click handler, and the page layout |
| [src/Cmps/Cards.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/Cmps/Cards.js) | Renders the `<ul>` and one `Card` per item |
| [src/Cmps/Card.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/Cmps/Card.js) | One question/answer `<li>` with the arrow icon |
| [src/Cmps/Title.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/Cmps/Title.js) | The `<h1>`, with PropTypes and a default `"FAQ"` |
| [src/Cmps/Img.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/Cmps/Img.js) | The illustration inside a `<figure>` |
| [src/index.css](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/index.css) | All styles: tokens, reset, card layout, open/closed states, illustration offset, media query |
| `src/Imgs/icon-arrow-down.svg`, `src/Imgs/illustration.svg` | Assets **imported from JS**, so the bundler copies them with hashed file names |
| [src/App.test.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/App.test.js), [src/setupTests.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/setupTests.js) | CRA's default test (it fails, see *Tests*) and the jest-dom setup |

## Code Walkthrough

### 1. State in the parent, and the click handler

- Where: [App.js:40-52](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/App.js#L40-L52)
  ```js
  const [cards, setCards] = useState(cardInfo)

  const whenClick = (id) => {
  	setCards(cards.map( card => {
  		let c = {...card}
  		if (card.id === id) c.isActive = !card.isActive
  		else c.isActive = false
  		return c
  	}))
  }
  ```
- `useState(initial)` returns the current value and a setter. Calling the setter with a **new** value makes React re-render the component.
- **Immutability:** `map` returns a new array, and `{...card}` copies each object before changing it. React compares state by **reference** (`Object.is`). If you changed `card.isActive` in place and passed the same array back, React would see "same array, nothing changed" and skip the re-render. That's why the copies matter.
- The `else` branch closes every other card, so only one answer is open at a time. Clicking the open card toggles it closed. That's accordion behaviour.
- **Improvements:**
  - **Store less state.** The question and answer text never change, so they don't need to be state. Only *which* card is open changes. Keep the data as a constant **outside** the component and store just the id:
    ```js
    const FAQS = [ /* …same data, without isActive… */ ]   // module level: created once
    const [openId, setOpenId] = useState(1)
    const toggle = (id) => setOpenId(prev => (prev === id ? null : id))
    // in Card: isActive={faq.id === openId}
    ```
    `isActive` becomes **derived state**: it's computed during render, so it can never disagree with `openId`. It's also impossible to have two cards open by mistake.
  - **Use a functional update** (`setX(prev => …)`). Right now `whenClick` reads `cards` from the render it was created in (a **closure**). Two quick updates in the same render could both read the old `cards`. `prev => …` always gets the latest value.
  - `cardInfo` is declared **inside** `App`, so the array is rebuilt on every render even though `useState` only uses it the first time. Moving it to module level fixes that.

### 2. Passing data down, events up: `Cards` and `Card`

- Where: [Cards.js:3-17](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/Cmps/Cards.js#L3-L17), [Card.js:3-16](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/Cmps/Card.js#L3-L16)
  ```jsx
  cards.map(card => <Card key={card.id} card={card} whenClick={whenClick} />)

  <li className={card.isActive ? 'card active' : 'card'}
      onClick={() => whenClick(card.id)}>
  ```
- **Props go down** (`cards`, then one `card` each), and **events go up** (`whenClick(id)` calls the function `App` passed in). `Card` doesn't know where the state lives or how it changes; it just reports "I was clicked". That's **one-way data flow**: the data has exactly one owner.
- `key={card.id}` lets React match each `<li>` to the same item between renders. Use a **stable id** like this one, not the array index, whenever the list can be reordered or filtered.
- `onClick={() => whenClick(card.id)}` wraps the call in an arrow function so it runs **on click**. `onClick={whenClick(card.id)}` would call it **during render**, which would set state on every render and loop forever.
- Naming: React's convention for callback props is `on<Event>`, e.g. `onToggle`. `whenClick` works, but `onToggle` tells the reader what the event means, not just which DOM event caused it.

### 3. Open/closed look: one class, CSS does the rest

- Where: [index.css:57-90](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/index.css#L57-L90)
  ```css
  .card-answer { display: none; }
  .card.active .card-title  { font-weight: bold; }
  .card.active .card-answer { display: block; }
  .card.active .card-img    { transform: rotate(180deg); }
  ```
- React only switches **one class name**, and every visual change follows from CSS. This keeps JSX free of style logic: state in React, presentation in CSS.
- The answer is always rendered and hidden with `display: none`. The alternative is **conditional rendering** (`{isActive && <p>…</p>}`), which removes it from the DOM. Both are fine here. Keeping it in the DOM makes a CSS height animation possible later; with `display: none` there's nothing to animate.
- `.card:hover h3 { color: soft red }` is the hover effect. There's no `:focus` equivalent, because the card can't receive focus (see *Accessibility* below).

### 4. `Title`, PropTypes and `defaultProps`

- Where: [Title.js:1-13](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/Cmps/Title.js#L1-L13)
  ```js
  const Title = ({ title }) => <h1 className='main-title'>{title}</h1>
  Title.propTypes = { title: PropTypes.string }
  Title.defaultProps = { title: 'FAQ' }
  ```
- **PropTypes** checks prop types at runtime in development and logs a warning if a prop has the wrong type. It's the pre-TypeScript way to document a component's props.
- **Weak spots:**
  - `defaultProps` on function components is **deprecated** (React 18.3 warns, React 19 removed it). Use a default parameter: `const Title = ({ title = 'FAQ' }) => …`.
  - `prop-types` isn't listed in `package.json`. The import only works because some other package (installed by `react-scripts`) happens to pull it into `node_modules`. If that changes, the build breaks. Install what you import (`npm install prop-types`), or switch to TypeScript.

### 5. The illustration that sticks out of the card

- Where: [Img.js:3-14](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/Cmps/Img.js#L3-L14), [index.css:92-106](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/index.css#L92-L106)
  ```css
  figure { height: 100px; width: 100px; position: relative; margin: 0 auto; }
  .illustration { position: absolute; top: -100%; left: -200%; width: 350px; }
  ```
- `import illustration from '../Imgs/illustration.svg'` gives you a **URL string** from the bundler. CRA copies the file into `build/static/media/` with a hashed name, so browsers can cache it forever and still get the new file when it changes.
- The `<figure>` is a small 100 × 100 positioning box. The 350px image is positioned **outside** it with negative percentages (relative to the 100px figure: `top: -100%` = −100px, `left: -200%` = −200px), so it hangs over the card's edge like in the design.
  - It works, but the numbers depend on each other in ways that are hard to see. Change the figure's size and the image moves.
  - A clearer version: let the image column be `position: relative` and place the image with `right`/`top` and a fixed `width`, or use a negative margin.
- `alt='Illustration'` describes nothing useful, and the image is decorative, so `alt=""` is right.

## Tooling & Commands

This is a **build-step project**: JSX has to be compiled and bundled before a browser can run it. It uses **Create React App** (`react-scripts` 5): Webpack, Babel, Jest and ESLint, preconfigured behind four scripts.

CRA was **deprecated by the React team in February 2025**. For a new React project, use Vite (`npm create vite@latest <name> -- --template react`), as the typing-speed-test project in this repo does. The commands below are what *this* project uses.

### 1. Setting up from scratch

| Command | Run from | What it does |
| --- | --- | --- |
| `npx create-react-app faq-cmp` | parent folder | Scaffolds the project: `public/`, `src/`, the `package.json` scripts, React, ReactDOM, `react-scripts`, Testing Library and `web-vitals` |
| delete `src/logo.svg`, empty `App.css`, rewrite `App.js` / `App.test.js` | project root | Remove the demo. In this repo `App.css` was commented out instead of deleted, and `App.test.js` still has the demo test |
| `npm install gh-pages` | project root | Publishes the `build/` folder to a `gh-pages` branch. It was installed as a runtime dependency; `npm install -D gh-pages` is more accurate, because it's only used to deploy |
| `npm install prop-types` | project root | **Missing**, though it should be there: `Title.js` imports it (see walkthrough §4) |
| add `"homepage": "http://joseriosdev.github.io/faq-cmp-frontendMentor"` to `package.json` | — | Tells CRA the app is served from a **sub-path**, so built asset URLs start with `/faq-cmp-frontendMentor/` instead of `/` |
| add `"predeploy": "npm run build"` and `"deploy": "gh-pages -d build"` scripts | — | `npm run deploy` then builds first automatically (`pre<name>` scripts run before `<name>`) |

The scaffolder's `.gitignore` (ignoring `node_modules` and `build`) is **correct here**, unlike the build-step projects inside this monorepo. The build is published to its own branch, not committed to `master`.

Runtime dependencies: `react`, `react-dom`. Dev-ish ones listed under `dependencies` by CRA's template: `react-scripts`, `@testing-library/*`, `web-vitals`, `gh-pages`.

### 2. Everyday commands (run the project)

| Command | Run from | What it does |
| --- | --- | --- |
| `git clone https://github.com/joseriosdev/faq-cmp-frontendMentor.git` + `npm install` | anywhere | Gets the code and installs `node_modules` from the lockfile |
| `npm start` | project root | Dev server at `http://localhost:3000` with hot reload. Compiles JSX on the fly and shows errors in the page |
| `npm run build` | project root | Production bundle in `build/`: minified, with hashed file names, and URLs prefixed with the `homepage` path |
| `npx serve -s build` | project root | Previews the production build locally (it won't match the GitHub Pages sub-path exactly, since `serve` hosts at `/`) |
| `npm run deploy` | project root | Runs `predeploy` (build), then pushes `build/` to the `gh-pages` branch, which GitHub Pages serves |
| `npm run eject` | project root | **One-way**: copies all of CRA's hidden Webpack/Babel/Jest config into the project. Don't, unless you have to |

Linting: CRA runs ESLint (`eslintConfig: react-app`) inside `npm start` / `npm run build` and shows warnings in the terminal. There is no separate lint script. If the project moved into this monorepo, it would switch to Oxlint (`npm install -D oxlint`, `"lint": "oxlint"`), per the repo convention.

### 3. Tests

| Command | Run from | What it does |
| --- | --- | --- |
| `npm test` | project root | Jest in **watch mode**: reruns the tests related to changed files |
| `npm test -- --watchAll=false` | project root | A single run of every test (for CI) |
| `npm test -- App` | project root | Only test files whose path matches `App` |
| `npm test -- -t "opens"` | project root | Only tests whose name matches `opens` |

- The tests live next to the code (`src/*.test.js`). `setupTests.js` adds jest-dom matchers such as `toBeInTheDocument()`. Jest runs in **jsdom**, a simulated DOM in Node, with no real browser.
- **The only test fails.** [App.test.js](https://github.com/joseriosdev/faq-cmp-frontendMentor/blob/master/src/App.test.js) is CRA's demo, which looks for a "learn react" link that was deleted. Replacements that test behaviour through what the user sees:
  ```js
  test('opens the clicked question and closes the others', async () => {
    render(<App />)
    await userEvent.click(screen.getByText('How do I reset my password?'))
    expect(screen.getByText(/A reset link will be emailed/)).toBeVisible()
    expect(screen.queryByText(/No more than 2GB/)).not.toBeVisible()
  })
  ```
  The first case, "the second question is open at start", is even simpler. (`toBeVisible` checks the `display: none` only if the CSS is applied in jsdom. Conditional rendering + `queryByText(...)).toBeNull()` makes these tests independent of CSS.)
- To match this repo's convention you'd add a Playwright test against the built page, e.g. "keyboard: Tab to a question, press Enter, the answer appears". That test would fail today, which is the point (see below).

**What each tool does here:**
- **Webpack** bundles `src/` and its imports (JS, CSS, SVG) into a few files.
- **Babel** compiles JSX and modern JS.
- The **dev server** serves from memory with hot reload. `build` writes optimised files to disk.
- **`homepage`** sets `PUBLIC_URL` (used in `index.html` as `%PUBLIC_URL%`) so the sub-path works.
- **`gh-pages`** copies `build/` to a branch, and **Jest + Testing Library** render components in jsdom and query them the way a user would (by text and role).

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
| --- | --- | --- |
| Function components + JSX | src/Cmps/*.js, App.js | UI as functions that return markup-like syntax, compiled to `React.createElement` calls |
| `useState` | App.js:40 | Holds the cards and re-renders when they change |
| Lifting state up | App.js → Cards → Card | The parent owns the state, and children get it as props |
| Callback props | `whenClick` | How a child reports an event to the parent that owns the state |
| Immutable update (`map` + spread) | App.js:43-51 | New array and objects, so React sees the change by reference |
| List rendering + `key` | Cards.js:7-13 | One `Card` per item; `key` keeps identity between renders |
| Conditional `className` | Card.js:6 | Switches `card` / `card active` from state |
| PropTypes + `defaultProps` | Title.js | Runtime prop checking and defaults (the latter is deprecated) |
| Importing assets in JS | Card.js:1, Img.js:1 | The bundler returns a hashed URL for the SVG |
| `StrictMode` | index.js:8 | Development-only extra checks (double-invokes renders to surface impure code) |
| `ReactDOM.render` | index.js:7 | React 17's mount API (React 18+ uses `createRoot`) |
| CSS custom properties + `linear-gradient` | index.css:1-28 | Palette tokens and the violet→blue page background |
| `transform: rotate(180deg)` | index.css:88-90 | Flips the arrow when open |
| Absolute positioning with negative % | index.css:93-106 | Makes the illustration hang outside the card |
| Desktop-first `max-width: 700px` query | index.css:108-124 | Stacks image and FAQ on small screens |
| `homepage` + `gh-pages` | package.json | Sub-path build and deploy to GitHub Pages |

## Patterns & Principles

### Lifting state up and one-way data flow (applied)

- **What it is:** shared state lives in the closest common parent, flows down as props, and changes only through callbacks the parent provides.
- **Where it shows up here:** `App` owns `cards`, `Cards`/`Card` only display, and `whenClick` is the single way to change anything.
- **Why it helps:** "only one open at a time" needs knowledge of *all* cards, so it can only be decided where all cards are known. With one owner there's one place to look when debugging.
- **Trade-off / alternative:** an accordion item that manages its own `useState(open)` is simpler, but then you can't enforce "only one open". Beyond a few levels of prop passing, React Context or a store helps, but that would be overkill here.

### Presentational vs container components

- **What it is:** *container* components hold state and logic, and *presentational* components only turn props into markup.
- **Where it shows up here:** `App` is the container. `Cards`, `Card`, `Title` and `Img` are presentational (pure functions of their props).
- **Why it helps:** presentational components are trivial to reuse and test: give them props and check the output.
- **Trade-off / alternative:** with hooks the line is softer. Logic can move into a custom hook (`useAccordion()` returning `{ openId, toggle }`) instead of a container component.

### Minimal state and derived values

- **What it is:** store the smallest thing that can change, and compute everything else during render.
- **Where it shows up here:** not yet applied. The state holds all the static text plus five `isActive` flags, when only "which id is open" really changes.
- **Why it helps:** fewer values to keep in sync means fewer impossible states (two open cards can't happen with a single `openId`), and the update code drops to one line.
- **Trade-off / alternative:** if several cards could be open at once (a different design), store a `Set` of open ids, which is still smaller than copying the data.

### Accessibility-first semantic HTML (should have been applied)

- **What it is:** use the native element whose behaviour matches the job.
- **Where it shows up here:**
  - The clickable thing is an `<li>` with `onClick`. It **can't be reached with Tab or activated with Enter/Space**, and screen readers don't know it's interactive or whether it's open.
  - The headings jump from `<h1>` to `<h3>`.
  - The arrow has `alt='Arrow'`, which adds noise.
  - The page `<title>` is still "React App", and the meta description is still CRA's.
- **Why it helps:** an FAQ is read by everyone, including keyboard and screen-reader users. These fixes cost a few attributes.
- **Trade-off / alternative:** a real button inside the heading, with ARIA state:
  ```jsx
  <li className={isActive ? 'card active' : 'card'}>
    <h2 className="card-title">
      <button aria-expanded={isActive} aria-controls={`answer-${id}`} onClick={() => onToggle(id)}>
        {question} <img src={arrow} alt="" />
      </button>
    </h2>
    <p id={`answer-${id}`} className="card-answer" hidden={!isActive}>{answer}</p>
  </li>
  ```
  Or the zero-JS native version: `<details name="faq"><summary>question</summary>answer</details>`. Recent browsers support the shared `name` attribute, which makes a group of `<details>` behave as an exclusive accordion with no React state at all. That makes a good learning comparison.

## Possible Improvements

Optional learning exercises, not requirements:

- **Make the questions real buttons** with `aria-expanded` / `aria-controls`, plus a `:focus-visible` style next to the `:hover` one. Fix the heading levels, the `alt` texts, and the page `<title>`/description. *Principle: accessible, semantic HTML.*
- **Store only `openId`**, move the FAQ data to module level, and use a functional update. *Principle: minimal state; derived state; avoid stale closures.*
- **Replace the failing demo test** with 2-3 Testing Library tests (initial open card, toggling, only one open). *Principle: tests that describe user-visible behaviour.*
- **Clean up the template and dependencies:**
  - delete `App.css`, `logo.svg` and the CRA icons/manifest;
  - add `prop-types` to `package.json`, or drop it for default parameters;
  - move `gh-pages` to `devDependencies`;
  - replace `defaultProps` with a default parameter.

  *Principle: declare what you use; no dead code.*
- **Modernise the stack:**
  - move from CRA (deprecated) to Vite, and React 17 → 19 (`createRoot` instead of `ReactDOM.render`);
  - write the CSS mobile-first, and drop `:root { font-size: 12px }` (it ignores the user's browser font size), `width: 70vw` and `height: 100vh` in favour of a content-sized card with `max-width` and `min-height: 100dvh`.

  *Principle: maintained tooling; mobile-first, content-driven layout.*
