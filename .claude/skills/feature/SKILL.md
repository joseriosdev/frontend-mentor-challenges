---
name: feature
description: Manage the current challenge/feature workflow in this repo - plan a spec into tickets and steps, load a spec, start, build (deployable version in docs/ plus showcase card), review, explain (educational walkthrough of the code, concepts and patterns) or complete (commit, merge, reset). Use when the user runs /feature or asks to load, start, build, review, explain or finish the current feature.
argument-hint: plan|load|start|build|review|explain|complete [spec-name or description]
---

# Feature Workflow

Manages the full lifecycle of a feature (usually one Frontend Mentor challenge, or a change to the showcase page) from spec to merge.

This repo exists **to learn**. Every action should leave the user understanding more, not just with more code: explain the reasoning, name the concepts, and point out the trade-offs. Follow the "mentor, not shortcut" rule in CLAUDE.md.

## Working File

`.claude/context/current-feature.md`: read it at the start of every action.

If the file does not exist, create it from the template in [templates/current-feature.md](templates/current-feature.md).

### File Structure

current-feature.md has these sections:

- `# Current Feature` - H1 heading with feature name when active
- `## Status` - Not Started | In Progress (`complete` sets it back to Not Started: for the next ticket, or reset and logged in History after the last one)
- `## Project` - spec path, current ticket (`T<n> of <total>`) and its branch, source folder `docs/<level>/<project-name>/` (or `main app` for the showcase page), deploy folder (same as source for static projects, `docs/<level>/<project-name>/dist/` for build-step projects), starter folder, tech and category
- `## Goals` - Bullet points of what success looks like for the current ticket
- `## Steps` - Checklist of the current ticket's steps from the spec's Implementation plan (`- [ ] T1.2 <commit message>`); each one is one commit
- `## Commands` - The commands from the spec (command, folder to run from, what it does); empty for static projects that need none
- `## Notes` - Additional context, constraints, or details from spec
- `## History` - Completed features (append only)

### Tech categories

Each challenge may use a different tech. The spec (from `/create-spec`) sets one of three categories, and every action adapts to it:

| Category | Techs | Source | Deploy (`docs/`) |
| --- | --- | --- | --- |
| Static | HTML/CSS JS, Web Components | `docs/<level>/<project-name>/` | same folder |
| Static + SASS | static + `.scss` | `scss/` in the project folder | compiled `.css` in the same folder |
| Build step | React, Vue, Svelte, SolidJS, Angular | `docs/<level>/<project-name>/` | build output in `docs/<level>/<project-name>/dist/` (committed; showcase links there) |

**Backend tickets.** A spec extended by [`/fullstack`](../fullstack/SKILL.md) has a section 17 (Backend) and backend tickets at the end of its plan. Their code lives in `backend/<project-name>/`, never in `docs/`. The category above still describes the frontend. `## Project` then has a `Backend folder` line, and `## Commands` also holds section 17's commands.

Whenever an action runs a command, first say in one line what the command does and why it is needed.

### Tickets and steps

Every spec ends with an **Implementation plan** (section 16): one or more tickets, each a list of steps, each step one commit. The plan lives only in the spec; progress lives in `current-feature.md`. A spec without that section gets one from `plan` before `load`.

- **One ticket**: one branch, `feature/<project-name>`.
- **Several tickets**: each ticket has its own branch from `main` (`feature/<project-name>-t<n>-<slug>`, as named in the spec), and is merged into `main` by `complete` before the next one starts. `current-feature.md` holds one ticket at a time.
- `start` runs **all** the steps of the current ticket in order and commits after each one, once its check passes.

## Task

Execute the requested action: $ARGUMENTS

| Action | Description |
|--------|-------------|
| `plan` | Write or rewrite the Implementation plan (tickets and steps) of an existing spec |
| `load` | Load a spec from `.claude/specs/` or an inline description |
| `start` | Create the current ticket's branch and run all its steps, one commit per step, explaining as you go; ends by running `build` |
| `build` | Build/compile the deployable version into `docs/<level>/<project-name>/`, add or update its showcase card (`rawProjectsData.json`, placed first in its level) and README row, and check it loads from its sub-path |
| `review` | Check goals met, code quality, scope creep, repo conventions |
| `explain` | Educational walkthrough: what changed, how the code works, concepts, patterns and principles, and why. With several tickets, a ticket in progress is explained in the chat only; the last ticket writes one file for the whole project, a page per ticket |
| `complete` | Merge the ticket's branch into main, move to the next ticket or reset the working file, push |

See [actions/](actions/) for detailed instructions. Read only the file for the requested action.

## Commit messages

Use the repo convention from CLAUDE.md: a short message prefixed with the project it touches. Step commits use the message written for that step in the spec's Implementation plan.

```
<project>: <what changed>
```

- With several tickets, add the ticket: `<project> (T2): <what changed>`.
- `<project>` is the challenge name in lowercase words (`todo app`, `crowdfunding`, `ping coming soon`), or `main app` for the showcase page (`docs/index.html`, `docs/assets/`, `scss/`).
- Housekeeping commits on the workflow file itself use `chore:`, for example `chore: reset current-feature.md after completing todo app`.
- **Never add Claude as co-author** (CLAUDE.md): no `Co-Authored-By` line, even when the environment suggests one.

If no action is provided, explain the available options.
