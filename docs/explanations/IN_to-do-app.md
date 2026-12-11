# Todo App: how it works

## Summary

A todo list where you add tasks, mark them done, delete them, filter them (All / Active / Completed), clear the completed ones, reorder them with drag and drop, and switch between a light and a dark theme. It's vanilla HTML + CSS + two classic scripts, no build and no `package.json`. The main things to take away:

- **State → render**: one `todos` array is the data, and `renderTodos()` rebuilds the list from it after every change.
- **Theming with CSS custom properties**: one class on `<html>` swaps a whole palette.
- **The HTML Drag and Drop API** (`draggable`, `dragstart`, `dragover`, `drop`) and how to turn a drop into an array reorder.
- **Immutable updates** (`map`, `filter`, spread) versus mutations (`push`, `splice`).
- Being an intermediate challenge, it's also a good case study in **state that isn't modelled**: the current filter lives only in the DOM, and that causes three real bugs described below.

## The Flow

```
index.html
 ├─ <figure class="bg-img">        header background image (z-index: -1)
 ├─ <main class="container">
 │   ├─ <header>  <h1>TODO</h1>  <div class="toggle">  (moon/sun icon)
 │   └─ <form>
 │       ├─ <header id="input-typer">  circle + <input id="todo-input">
 │       └─ <section class="container__section--todos">
 │           └─ <nav class="desktop-btns-footer">  "n items left" | All Active Completed | Clear Completed
 ├─ <footer class="attribution">
 ├─ <script src="scripts/colorThemeToggle.js">
 └─ <script src="scripts/main.js">
```

1. **Load:** CSS paints the light theme (variables in `:root`) and the light background image. `colorThemeToggle.js` attaches a click listener to `.toggle` straight away. `main.js` waits for `DOMContentLoaded`, then everything it does lives inside that callback.
2. **Initial state:** `todos` starts with two hard-coded tasks. `renderTodos()` empties the list container, creates one `<div class="todo-item">` + `<hr>` per todo, puts the footer back at the end and updates "n items left".
3. **Add:** typing and pressing **Enter** pushes `{ id: Date.now(), text, completed: false }` into `todos` and re-renders.
4. **Toggle / delete:** clicking a todo's circle or its ✕ replaces `todos` with a new array (`map` / `filter`) and re-renders.
5. **Filter:** All / Active / Completed call `renderTodos(filteredList)` with a filtered copy and highlight the clicked filter.
6. **Clear Completed:** deletes every completed todo.
7. **Drag and drop:** dropping one todo on another moves it in the array (`splice` out, `splice` in) and re-renders.
8. **Theme toggle:** adds/removes `.dark` on `<html>` (CSS variables switch the colours) and sets the matching icon and background image as inline styles.
9. **Storage:** in memory only. A reload brings back the two starter todos.

## Files Changed

The project has no build step, no `package.json` and no tooling: every file is source.

| File | Responsibility |
| --- | --- |
| [index.html](docs/intermediate/to-do-app/index.html) | Static shell: header, input, empty list container with the footer nav |
| [css/style.css](docs/intermediate/to-do-app/css/style.css) | Light/dark palettes as custom properties, todo rows, checked state, filters, one `min-width: 500px` query |
| [scripts/colorThemeToggle.js](docs/intermediate/to-do-app/scripts/colorThemeToggle.js) | Light/dark switch: `.dark` class, icon and background image |
| [scripts/main.js](docs/intermediate/to-do-app/scripts/main.js) | State (`todos`), rendering, add/toggle/delete, filters, clear, drag and drop |
| `images/*` | Four backgrounds (light/dark × mobile/desktop), check, cross, sun and moon icons (binary assets) |

## Code Walkthrough

### 1. State and rendering

- Where: [main.js:7-26](docs/intermediate/to-do-app/scripts/main.js#L7-L26)
  ```js
  let todos = [
    { id: 1, text: 'Talk with my Creator', completed: true },
    { id: 2, text: 'Prepare English class', completed: false }
  ];

  const renderTodos = (todosList = todos) => {
    const footer = document.querySelector('.desktop-btns-footer');
    todoContainer.innerHTML = '';
    todosList.forEach((todo, index) => { /* create row + <hr> */ });
    todoContainer.appendChild(footer);
    updateItemsLeft();
  };
  ```
- `todos` is the **single source of truth**: the DOM is never read to know what the tasks are, it's always **rebuilt** from the array. Every action follows the same shape: *change `todos`, call `renderTodos()`*.
- A clever detail: the footer `<nav>` lives inside the list container, so `innerHTML = ''` would destroy it. The code grabs a reference to it **first**; the element survives in memory, and `appendChild(footer)` puts it back at the end. `appendChild` on an existing node **moves** it, it doesn't copy it. It works, but it's fragile: putting the footer **outside** the container that gets cleared would remove the need for the trick.
- **Default parameter** `todosList = todos` lets the same function render the full list or a filtered one.
- Rebuilding everything on each change is simple and fine for a few dozen items. Frameworks do the same conceptually but only patch what changed (virtual DOM diffing or fine-grained reactivity).

### 2. Creating one todo row

- Where: [main.js:28-55](docs/intermediate/to-do-app/scripts/main.js#L28-L55)
  ```js
  div.innerHTML = `
    <div class="list-circle ${todo.completed ? 'checked' : ''}">
      <img src="images/icon-check.svg" class="${todo.completed ? 'd-inline-block' : 'd-none'}">
    </div>
    <p></p>
    <img class="delete-x" alt="x" src="./images/icon-cross.svg"/>
  `;
  div.querySelector('p').textContent = todo.text;
  ```
- The **structure** comes from a template string, but the **user's text** is set with `textContent`. That's exactly right: if the text went into the template, typing `<img src=x onerror=alert(1)>` as a todo would run script (**XSS**). Only trusted, code-written strings go through `innerHTML`.
- The completed state is shown with classes (`todo-done` on the row, the check image visible) and the CSS does the rest: gradient circle and line-through text ([style.css:116-123](docs/intermediate/to-do-app/css/style.css#L116-L123)).
- The click handlers capture `todo.id` in a **closure**: each row's `onclick` remembers its own id. They use `onclick =` while the drag handlers use `addEventListener`; both work, but picking one is more consistent.
- **Event delegation** would be the more scalable alternative: one `click` listener on `todoContainer` that checks `e.target.closest('.delete-x')` and reads the id from `data-id`. Rows are rebuilt on every render, so today each render creates and throws away several listeners per row.

### 3. Add, toggle, delete

- Where: [main.js:57-76](docs/intermediate/to-do-app/scripts/main.js#L57-L76) and [main.js:111-116](docs/intermediate/to-do-app/scripts/main.js#L111-L116)
  ```js
  const toggleTodo = (id) => {
    todos = todos.map(t => t.id === id ? { ...t, completed: !t.completed } : t);
    renderTodos();
  };
  const deleteTodo = (id) => {
    todos = todos.filter(t => t.id !== id);
    renderTodos();
  };
  ```
- Toggle and delete are **immutable updates**: they build a **new** array (and a new object for the toggled todo with the spread `{ ...t }`) instead of changing the old one. That's the style React and Redux require, and it avoids "who changed this?" bugs.
- `addTodo` mutates with `todos.push(...)` and drag and drop with `splice`. Mixing both styles isn't wrong, but choosing one makes the code predictable.
- `id: Date.now()` is a quick unique id; two todos added in the same millisecond would collide. `crypto.randomUUID()` avoids that.
- **Entering a todo:** the listener uses `keypress` ([main.js:111-116](docs/intermediate/to-do-app/scripts/main.js#L111-L116)), which is **deprecated**; `keydown` replaces it. Since the input is inside a `<form>`, listening to the form's **`submit`** event is even better: Enter submits the form natively, and `preventDefault()` stops the page reload. Without that `preventDefault()`, pressing Enter in a one-input form reloads the page.
- `updateItemsLeft` prints `1 items left`; a small ternary fixes the plural.

### 4. Filters: the state that isn't in the state

- Where: [main.js:120-164](docs/intermediate/to-do-app/scripts/main.js#L120-L164)
  ```js
  const auxBtns = document.querySelectorAll('.desktop-filter-set div');
  active.addEventListener('click', () => {
    renderTodos(todos.filter(todo => !todo.completed));
    auxBtns.forEach(btn => btn.classList.remove(classActiveFilter));
    active.classList.add(classActiveFilter);
  });
  ```
  (the real code checks `contains` before `remove`, which isn't needed: `remove` does nothing if the class is absent)
- Which filter is selected is **not** stored anywhere in JS; it only exists as the `active-filter` class in the DOM. That causes three bugs:
  1. **All three filters end up highlighted.** The filters are `<li>`s but the selector looks for `div`s (left over from an earlier version), so `auxBtns` is **empty** and the old highlight is never removed. The CSS hover rule `.desktop-filter-set div:hover` ([style.css:257-262](docs/intermediate/to-do-app/css/style.css#L257-L262)) has the same mismatch.
  2. **The filter forgets itself.** On "Active", tick a todo: `toggleTodo` calls `renderTodos()` with no argument, so the **full** list comes back while "Active" is still highlighted.
  3. **Drag and drop moves the wrong todo when filtered.** `data-index` is the index in the **filtered** list, but `splice` uses it on the **full** `todos` array.
- **The fix is one idea:** make the filter part of the state and derive the visible list from it on every render.
  ```js
  let filter = 'all';                       // 'all' | 'active' | 'completed'
  const visibleTodos = () => todos.filter(t =>
    filter === 'all' ? true : filter === 'active' ? !t.completed : t.completed);
  ```
  `renderTodos()` then always renders `visibleTodos()` and highlights the button whose filter matches; drag and drop uses todo **ids** instead of indexes.
- **Clear Completed** ([main.js:127-132](docs/intermediate/to-do-app/scripts/main.js#L127-L132)) loops over the completed todos calling `deleteTodo` for each, which **re-renders once per item**, and `todos.find(...).id` just looks up the id it already has. One line does it: `todos = todos.filter(t => !t.completed); renderTodos();`.
- **Mobile has no filters at all:** `.desktop-filter-set` is `display: none` below 500px, and the `.mobile-filter-set` styled in the CSS has no markup in the HTML.

### 5. Drag and drop

- Where: [main.js:78-109](docs/intermediate/to-do-app/scripts/main.js#L78-L109)
  ```js
  function handleDragStart(e) {
    this.style.opacity = '0.4';
    dragSrcEl = this;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', this.innerHTML);
  }
  function handleDrop(e) {
    const fromIndex = parseInt(dragSrcEl.dataset.index);
    const toIndex = parseInt(this.dataset.index);
    const movedItem = todos.splice(fromIndex, 1)[0];
    todos.splice(toIndex, 0, movedItem);
    renderTodos();
  }
  ```
- `draggable="true"` on each row enables the browser's native **HTML Drag and Drop API**:
  - `dragstart`: remember which row is being dragged (`dragSrcEl`) and dim it. `setData` is required by Firefox to start a drag at all, even though the data is never read here.
  - `dragover`: `preventDefault()` is what **allows a drop** on that element; by default elements refuse drops.
  - `drop`: translate "dropped A on B" into "move index A to index B" in the **array**, then re-render. The DOM isn't reordered by hand; the state is.
  - `dragend`: restore the opacity (the re-render already replaced the row, so this mostly matters when the drop is cancelled).
- The handlers are `function`s, not arrow functions, on purpose: inside a regular function used as a listener, **`this` is the element** the listener is attached to. An arrow function would not get that `this`.
- **Limits:** the native DnD API doesn't fire on **touch screens**, and it's not usable from the **keyboard**. Libraries like SortableJS use pointer events instead; for keyboard users, "move up/down" buttons are the usual accessible fallback.

### 6. Light and dark theme

- Where: [style.css:9-41](docs/intermediate/to-do-app/css/style.css#L9-L41) and [colorThemeToggle.js](docs/intermediate/to-do-app/scripts/colorThemeToggle.js)
  ```css
  :root     { --todo-bg-color: #fff;    --font-color: #4a485e; ... }
  html.dark { --todo-bg-color: #25273c; --font-color: #a2a4bc; ... }
  ```
- This is the strong part of the project. Every colour in the CSS is a `var(--...)`, and the dark palette **redefines the same variables** under `html.dark`. One class on `<html>` repaints the whole app, and `transition: all 300ms` on `body` animates it.
- The JS part is weaker: it switches the **icon and the background image** by writing inline `background` styles ([colorThemeToggle.js:14-26](docs/intermediate/to-do-app/scripts/colorThemeToggle.js#L14-L26)) and picks mobile vs desktop with `window.innerWidth < 500`. So:
  - Resizing the window after toggling keeps the wrong-size image (the check only runs on click).
  - The breakpoint is duplicated in JS and CSS.
  - Those rules belong in CSS, next to the variables:
    ```css
    html.dark .bg-img  { background-image: url(../images/bg-mobile-dark.jpg); }
    html.dark .toggle  { background-image: url(../images/icon-sun.svg); }
    @media (min-width: 500px) { html.dark .bg-img { background-image: url(../images/bg-desktop-dark.jpg); } }
    ```
    Then the JS is just `document.documentElement.classList.toggle('dark')`.
- Note the paths: the CSS uses `../images/` (relative to `css/style.css`) while the JS uses `./images/` (inline styles resolve relative to the **page**). Same image, two different relative paths: a common source of broken images.
- The theme isn't remembered between visits and doesn't follow the OS. `localStorage` and `matchMedia('(prefers-color-scheme: dark)')` would add both.

### 7. Script structure

- `main.js` wraps everything in a `DOMContentLoaded` callback, so its variables (`todos`, `renderTodos`...) are **local to that function** and don't leak into the global scope. That's **encapsulation through a closure**, the pre-ES-modules way to avoid globals.
- `colorThemeToggle.js` does not, so `colorThemeBtn` is a global. Both scripts are at the end of `<body>`, so the `DOMContentLoaded` wait isn't strictly needed; `type="module"` (or `defer`) would give each file its own scope and deferred execution for free.

## Tech & Concepts Used

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| CSS custom properties + a theme class | style.css | Light/dark palettes swapped by one class on `<html>` |
| HTML Drag and Drop API | main.js | `draggable`, `dragstart`, `dragover`, `drop`, `dragend`, `dataTransfer` for reordering |
| `Array.map` / `filter` / spread `{...t}` | main.js | Immutable toggle and delete |
| `Array.splice` | main.js | Remove and insert an item to reorder the array |
| Template literals + `innerHTML` | main.js | Build each row's structure |
| `textContent` | main.js | Insert user text safely (no XSS) |
| `data-*` attributes / `dataset` | main.js | Store each row's index for drag and drop |
| Closures | main.js | Each row's handlers remember its todo id; the whole app is scoped inside the `DOMContentLoaded` callback |
| `this` in regular-function listeners | main.js | The drag handlers get the row element as `this` |
| Default parameters | main.js | `renderTodos(todosList = todos)` |
| `DOMContentLoaded` | main.js | Run after the HTML is parsed |
| `position: absolute` + `translateY(-50%)` | style.css | Circle and ✕ positioned inside each row |
| `linear-gradient` | style.css | The checked circle's gradient |
| Mobile-first `min-width` media query | style.css | Wider container, desktop background, desktop filters at 500px+ |
| BEM-style class names | index.html, style.css | `container__header`, `container__section--todos` |

## Patterns & Principles

### Single source of truth / state → render

- **What it is:** keep the data in one place and derive the UI from it, instead of reading and patching the DOM.
- **Where it shows up here:** the `todos` array and `renderTodos()`.
- **Why it helps:** add, toggle, delete and reorder are each a few lines because none of them touch the DOM.
- **Trade-off / alternative:** the rule is broken for the filter (state kept in a CSS class), which is exactly where the bugs are. Every piece of UI state (`filter`, later the theme) belongs in JS state.

### Derived state

- **What it is:** values that can be computed from the state shouldn't be stored separately.
- **Where it shows up here:** "items left" is computed from `todos` on every render (good). The filtered list should be derived the same way, from `todos` + `filter`, instead of being passed in by each button.
- **Why it helps:** derived values can never be out of date.

### Immutability

- **What it is:** create new arrays/objects instead of changing existing ones.
- **Where it shows up here:** `toggleTodo` and `deleteTodo` (yes); `addTodo` and drag and drop (no).
- **Why it helps:** changes are explicit (`todos = ...`), easier to debug and compatible with frameworks and undo/redo.
- **Trade-off / alternative:** in a small vanilla app mutation is fine; the real value is being **consistent**.

### Separation of concerns (theme)

- **What it is:** JS decides *which* state the app is in; CSS decides *how* each state looks.
- **Where it shows up here:** the colours follow it (class + variables); the background and icon don't (inline styles from JS).
- **Why it helps:** one place for each concern, and responsive rules stay in the stylesheet where media queries live.

### Accessibility-first semantic HTML

- **What it is:** interactive things should be elements that are interactive by default.
- **Where it shows up here:** the theme toggle and the completion circle are `<div>`s, the filters are `<li>`s, "Clear Completed" is a `<p>`, and the delete ✕ is an `<img alt="x">`. None of them can be reached with Tab or activated with Enter. `<button type="button">` with an `aria-label` (and `aria-pressed` for the active filter) fixes all of them; a real `<input type="checkbox">` styled as the circle fits the "completed" toggle. The input also has no `<label>` (the placeholder isn't one).
- **Why it helps:** keyboard and screen-reader users can use the whole app, and buttons inside a `<form>` need `type="button"` so they don't submit it.

## Possible Improvements

Optional learning exercises:

- Add `let filter = 'all'` to the state, derive the visible list in `renderTodos()`, and fix the `div` → `li` selector; that solves the highlight, "forgotten filter" and wrong-item-drag bugs at once (**single source of truth**). Use todo ids instead of indexes for drag and drop.
- Save `todos` and the theme in `localStorage` and load them on start (**persistence**).
- Move the background and icon swap into CSS under `html.dark` and media queries; reduce the JS to a class toggle (**separation of concerns**).
- Replace the clickable `div`/`li`/`p`/`img` with buttons and checkboxes, add a `<label>`, use the form's `submit` event, and add the mobile filter bar the design shows (**accessibility, use the platform**).
- Use event delegation: one click listener on the list instead of two per row per render (**performance, simpler code**).
