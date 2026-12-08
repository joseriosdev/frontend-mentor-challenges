---
name: create-spec
description: Generate an implementation spec for a new Frontend Mentor challenge and save it to .claude/specs/<level>_<project_name>.md. Use when the user wants to plan or spec a new challenge before building it, giving the frontend tech, a folder of design images, a style-guide.md and the app description.
argument-hint: <tech> <images-folder> <style-guide.md> <description>
---

# Create a challenge spec

Produce a written spec for one Frontend Mentor challenge. The spec is the plan a developer (the user, or Claude in a later session) follows to build the project in this repo. **Do not write any implementation code** in this skill: only the spec file.

## Inputs

Arguments given: `$ARGUMENTS`

Expect four parameters, in this order:

1. **Frontend tech**: e.g. `HTML CSS JS`, `Web Components`, `React`, `Vue`, `Svelte`, `SolidJS`, `Angular`, `SASS`.
2. **Starter folder**: local path to starter folder with the challenge resources to extract: images (usually the Frontend Mentor starter's `design/` and/or `images/` folders). `style-guide.md`. And the app description / brief (text, or a path to the challenge `README.md`).

If any parameter is missing or a path does not exist, ask the user for it with AskUserQuestion before continuing. Don't guess paths.

## Steps

### 1. Read every input

- **Style guide**: read it fully. Extract: layout widths (mobile/desktop), colors (with names and their HSL/HEX values), typography (font families, weights, body size), and any extra notes.
- **Images**: list the folder recursively. **Open every design image** (`*.jpg`, `*.png`) with the Read tool and study it. Typical files: `mobile-design.jpg`, `desktop-design.jpg`, `active-states.jpg`, `*-preview.jpg`, and state variants like `*-error.jpg`, `*-success.jpg`, `*-dark.jpg`. Note layout, spacing, alignment, component hierarchy, hover/active/focus states and differences between mobile and desktop. Also list the assets (icons, svgs, illustrations, avatars) that the final page will use.
- **Description**: read it and extract the user stories ("Users should be able to...") and any data/API requirements.

### 2. Work out level and project name

- **Level**: one of `newbie`, `junior`, `intermediate`, `advanced`, `guru`. Infer it if the description, the images path (e.g. `docs/junior/...`) or the arguments say it. If it can't be inferred with confidence, **ask the user**.
- **Project name**: take it from the challenge title in the description, or the starter folder name with a trailing `-main` dropped (e.g. `interactive-rating-component-main` becomes `interactive_rating_component`).
- Convert both to **snake_case**: lowercase, words separated by `_`, no other symbols.
- Output file: `.claude/specs/<level>_<project_name>.md` (e.g. `.claude/specs/junior_advice_generator_app.md`). Create `.claude/specs/` if it doesn't exist. If the file already exists, ask before overwriting.

### 3. Write the spec

Use the template below. Fill every section from the inputs; write `N/A` only when a section truly doesn't apply. Be concrete: real color values, font sizes, measured spacing estimates, exact text content seen in the designs.

**Media queries are mandatory in every spec**, even when the design looks the same at all sizes. Always:
- Build **mobile first**, with the style guide's mobile width (usually `375px`) as the base.
- Define at least one breakpoint for desktop based on the style guide's desktop width (usually `1440px`). Add tablet (around `768px`) when the layout needs it in between.
- State, per breakpoint, what changes (grid/flex direction, column count, image swap, font sizes, spacing, hidden/shown elements).
- Use `min-width` queries and `rem`/`em` units; list the exact breakpoint values.

### 4. Finish

Tell the user the path of the spec, the level and name you picked, and any assumptions or open questions (things the designs leave unclear).

## Spec template

````markdown
# <level>_<project_name>

> Frontend Mentor challenge · Level: **<Level>** · Tech: **<tech>**

## 1. Overview
One paragraph: what the app is and what it does.

## 2. User stories
- [ ] Users should be able to ...
(Copy from the description; add implied ones such as "see hover states for all interactive elements" and "view the optimal layout depending on their device's screen size".)

## 3. Tech stack & project setup
- Tech: <tech>, and how it is used here.
- Location in repo: `docs/<level>/<kebab-case-project-name>/`
- File structure:
  ```
  docs/<level>/<project-name>/
  ├── index.html
  ├── ...
  └── images/
  ```
- Build/run notes (no bundler for plain HTML/CSS/JS; for a framework, say how it is built and that the build output goes in the folder above, or that it lives in a separate repo and is linked by URL).

## 4. Design tokens (from style-guide.md)
### Colors
| Token (CSS variable) | Value | Usage |
| --- | --- | --- |
| `--color-primary` | hsl(...) | buttons, links |

### Typography
| Token | Value |
| --- | --- |
| Font family | ... (Google Fonts link) |
| Weights | ... |
| Base size | ... |

### Spacing & radius
Estimated scale taken from the designs (e.g. 0.5rem, 1rem, 1.5rem, 2rem), border radii and shadows.

## 5. Layout & responsive behavior (media queries)
Mobile first.

| Breakpoint | Query | Layout |
| --- | --- | --- |
| Mobile (base) | none, `375px` design | ... |
| Tablet | `@media (min-width: 48rem)` | ... |
| Desktop | `@media (min-width: 90rem)` or chosen value | ... |

Detail what changes at each breakpoint: direction, columns, image swaps (`<picture>`/`srcset`), typography scale, spacing, visibility.

## 6. Components
For each component (top to bottom of the page):
### <Component name>
- **Purpose**
- **Structure**: semantic HTML elements
- **Content**: exact text, images/icons used
- **States**: default / hover / focus-visible / active / disabled / error / success
- **Responsive notes**

## 7. Behavior & logic
Interactivity, form validation rules and messages, state handling, data flow, API endpoints (URL, method, response shape, loading and error handling), persistence (localStorage etc.).

## 8. Assets
| File | Used in | Notes |
| --- | --- | --- |

## 9. Accessibility
Landmarks, heading order, alt text, labels for inputs, keyboard navigation, focus styles, color contrast, `aria-*` where needed, reduced motion.

## 10. Showcase entry
Entry to add to `docs/assets/rawProjectsData.json` under level `<level>`:
```json
{
  "url": "./<level>/<project-name>/",
  "img": "<preview image URL>",
  "name": "<Project Name>",
  "title": "<TECH - STACK>",
  "subtitle": ""
}
```
And a matching row in the root `README.md` project table.

## 11. Acceptance criteria
- [ ] Matches the mobile design at 375px and the desktop design at 1440px
- [ ] Layout adapts at every breakpoint in section 5 without horizontal scroll (down to 320px)
- [ ] All interactive states implemented
- [ ] All user stories in section 2 work
- [ ] Accessible: keyboard operable, visible focus, valid semantic HTML
- [ ] Showcase JSON and README updated

## 12. Open questions / assumptions
Anything the designs or description leave unclear.
````
