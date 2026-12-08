# Explain Action

The goal of this action is **learning**. Write as a mentor explaining the code to someone who wants to be able to build it again alone: the big picture first, then the details, always with the *why*.

## Steps

1. Read current-feature.md to understand what was implemented and why.
2. Find the changed files:
   - On a feature branch: `git diff main --name-only`
   - On `main` with uncommitted work: `git diff HEAD --name-only` plus untracked files from `git status --porcelain`
   - If $ARGUMENTS names a project folder or file (after "explain"), explain that instead, even if it has no changes.
3. Read each changed file fully (skip images and other binaries; just list them).
4. Produce the explanation using the output format below.

## Guidelines

- **Big picture before details.** Start with the flow (what happens from page load to user interaction), then zoom into files.
- **Explain the why, not only the what.** For every important decision, say why it was done that way and what the alternative would be.
- **Name things.** When code uses a concept or pattern, give it its proper name so the user can search for it (e.g. "event delegation", "BEM", "observer pattern", "single source of truth").
- **Quote small snippets** (3-10 lines) from the real code when explaining a key part. Never paste whole files.
- **Be honest.** If something in the code is a weak spot, a shortcut or violates a principle, say so and suggest how to improve it. That is also learning.
- **Match the level.** Explain basics briefly for newbie/junior challenges, go deeper on intermediate and above. Don't lecture on things the code doesn't use.
- Link files as markdown links relative to the repo root, with line numbers for key parts, e.g. [script.js:42](docs/junior/todo-app/script.js#L42).

## Output Format

## Summary

2-4 sentences: what was built and what the main learning points are.

## The Flow

Step-by-step description (numbered list, or a small ASCII diagram if it helps) of how the app works at runtime:
page load → what runs first → how state is created → how the UI is rendered → what happens on each user interaction → where data is stored.

## Files Changed

**path/to/file.js** (new)
What this file is responsible for and why it exists as a separate file.

**path/to/other.css** (modified)
What changed and why.

## Code Walkthrough

For each important piece of logic (not every line), one subsection:

### <Name of the piece, e.g. "Rendering the task list">

- Where: [file.js:20-45](path/to/file.js#L20-L45)
- What it does, in plain words.
- A short snippet of the key lines.
- How it works, step by step.
- Why it's written this way.

## Tech & Concepts Used

A table of the web platform features, APIs and techniques the code relies on:

| Concept | Where | What it is / why it's used here |
|---------|-------|---------------------------------|
| e.g. CSS Grid `grid-template-areas` | style.css | Lays out the cards in 2D; easier than flex for this design |
| e.g. `localStorage` | db.js | Persists tasks between visits without a backend |

## Patterns & Principles

For each programming pattern or principle that was applied (or should have been):

### <Pattern or principle, e.g. "Separation of concerns">

- **What it is:** short general definition.
- **Where it shows up here:** the concrete file/function.
- **Why it helps:** the benefit in this code (readability, reuse, testability, fewer bugs...).
- **Trade-off / alternative:** when you would not use it, or another way to do it.

Typical candidates in this repo: separation of concerns (HTML/CSS/JS, state vs rendering), single source of truth, DRY, single responsibility, event delegation, observer/pub-sub, component-based design (Web Components), modules and encapsulation (ES modules), mobile-first & progressive enhancement, BEM / CSS custom properties, accessibility-first semantic HTML. Only list the ones that actually apply.

## Possible Improvements

2-5 bullets: concrete things that would make the code better, each with the principle behind it. Mark them as optional learning exercises, not requirements.

## Check Your Understanding

3-5 short questions the user should be able to answer after reading (e.g. "What would break if the click listener were attached to each button instead of the list?"). Don't include the answers unless the user asks.
