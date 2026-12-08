---
name: feature
description: Manage the current challenge/feature workflow in this repo - load a spec, start, review, explain (educational walkthrough of the code, concepts and patterns) or complete (commit, merge, reset). Use when the user runs /feature or asks to load, start, review, explain or finish the current feature.
argument-hint: load|start|review|explain|complete [spec-name or description]
---

# Feature Workflow

Manages the full lifecycle of a feature (usually one Frontend Mentor challenge, or a change to the showcase page) from spec to merge.

This repo exists **to learn**. Every action should leave the user understanding more, not just with more code: explain the reasoning, name the concepts, and point out the trade-offs. Follow the "mentor, not shortcut" rule in CLAUDE.md.

## Working File

@.claude/context/current-feature.md

If the file does not exist, create it from the template in [templates/current-feature.md](templates/current-feature.md).

### File Structure

current-feature.md has these sections:

- `# Current Feature` - H1 heading with feature name when active
- `## Status` - Not Started | In Progress | Complete
- `## Project` - `<level>/<project-folder>` under `docs/` (or `main app` for the showcase page)
- `## Goals` - Bullet points of what success looks like
- `## Notes` - Additional context, constraints, or details from spec
- `## History` - Completed features (append only)

## Task

Execute the requested action: $ARGUMENTS

| Action | Description |
|--------|-------------|
| `load` | Load a spec from `.claude/specs/` or an inline description |
| `start` | Create the branch and implement the goals, explaining as you go |
| `review` | Check goals met, code quality, scope creep, repo conventions |
| `explain` | Educational walkthrough: what changed, how the code works, concepts, patterns and principles, and why |
| `complete` | Commit, merge into main, reset the working file, push |

See [actions/](actions/) for detailed instructions. Read only the file for the requested action.

## Commit messages

Use the repo convention from CLAUDE.md: a short message prefixed with the project it touches.

```
<project>: <what changed>
```

- `<project>` is the challenge name in lowercase words (`todo app`, `crowdfunding`, `ping coming soon`), or `main app` for the showcase page (`docs/index.html`, `docs/assets/`, `scss/`).
- Housekeeping commits on the workflow file itself use `chore:`, for example `chore: reset current-feature.md after completing todo app`.
- End every commit message with the attribution lines the environment asks for.

If no action is provided, explain the available options.
