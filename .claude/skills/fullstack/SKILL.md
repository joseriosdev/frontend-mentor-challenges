---
name: fullstack
description: Extend an existing challenge spec in .claude/specs/ with a real backend - communication architecture (REST, GraphQL, gRPC-Web, SSE, WebSockets...), API contract, database, optional auth, demo mode with sample data, run instructions, tests and new backend tickets. Use when the user runs /fullstack or asks to add a backend, server, API or database to a spec or project, giving the backend tech (Go, Rust, C#, Python...).
argument-hint: <spec-name> <backend tech> [architecture] [auth|no-auth] [local|hosted] [extra notes]
---

# Add a backend to a spec

Extends one existing spec so it also covers a backend. The result is a plan that `/feature` builds later. **Do not write implementation code, scaffold folders or install anything** in this skill: it only edits the spec.

The user is learning. They know what REST, SOAP and GraphQL are, and are new to most backend tooling. Explain each choice in the spec in one plain line, and explain a tool the first time it appears.

## Inputs

Arguments given: `$ARGUMENTS`

1. **Spec** (required): a file in `.claude/specs/`, with or without `.md`. Try a partial match (`*{name}*.md`); if several match, ask which one.
2. **Backend tech** (required): e.g. `go`, `rust`, `c#`, `python`.
3. **Architecture** (optional): how the frontend talks to the backend, e.g. `rest`, `graphql`, `rest+sse`. See [references/communication.md](references/communication.md).
4. **Auth** (optional): `auth` or `no-auth`. `auth:cookies`, `auth:jwt` and `auth:oauth` also give the type.
5. **Where it runs** (optional): `local` or `hosted`.
6. **Extra notes** (optional): anything else.

Recognise arguments 3-5 by value, in any order. Never assume a missing one: ask (step 2).

## Fixed decisions

The user already agreed to these. Don't ask about them again:

- Backend code lives in `backend/<project-name>/` at the repo root, **never inside `docs/`**: Netlify publishes everything in `docs/`.
- The original spec is edited in place. Finished tickets stay exactly as they are; backend tickets go at the end of the plan.
- **SQLite is the default database.** Offer Postgres only when the project would gain from it (rules in step 2).
- Never propose Supabase or Vercel. The user keeps their free tiers for other things.
- The Netlify site always works without the backend, using sample data.

## Steps

### 1. Read the project

- Read the whole spec, `.claude/context/current-feature.md`, and [references/communication.md](references/communication.md).
- If the project is already built, read its data layer, types, stored data (`localStorage` keys) and sample data in `docs/<level>/<project-name>/`. The code wins over the spec when they differ.
- Work out what a backend would really own here: shared data, rules the browser can't be trusted with, secrets, live updates. If the project gains nothing from one (e.g. a static landing page), say so and ask before continuing.
- Find which tickets are finished: `## History` in `current-feature.md` and `git log --oneline --grep "<project words>"`. A project with a single ticket is logged without a ticket number.

**Stop and ask** in these cases:

- **The spec already has a backend section** (section 17): ask whether to rework it. If yes, replace section 17 and only the backend tickets that aren't finished.
- **The spec already plans another backend** (e.g. Supabase tickets): show the unfinished tickets affected, and ask whether to replace them, keep both, or cancel. Only then may unfinished non-backend tickets change.
- **A ticket of this spec is In Progress**: warn that the plan will change under it.

### 2. Ask what is missing

Use AskUserQuestion, at most 4 questions per call. Put the recommended option first and give a reason that fits **this** project. Each question must make sense alone, because the user may only see the dialog. Skip what the arguments answer.

| Question | How to ask it |
| --- | --- |
| **Architecture** | Offer the 3 styles that fit this project best plus "See all the options". If they pick that, print the tables from `references/communication.md` and ask again. Combine styles only when the project needs live updates. |
| **Auth** | "Does this project need users to sign in?" Recommend `no-auth` unless the data belongs to different people. |
| **Auth type** (only with auth) | Session cookies (default), JWT, or OAuth, each with its trade-off. |
| **Local or hosted** | Explain: `local` (default) means the backend only runs on your machine; `hosted` puts it online on a free service. In both, visitors can always use the demo. |
| **Database** (only when Postgres is worth it) | Ask when it is `hosted` (most free servers erase their disk on restart, so a SQLite file would be lost), when many users write at once, or when the user wants to practise Postgres. Options: SQLite (local only), Postgres in Docker, Postgres on Neon. |
| **Hosting service** (only `hosted`) | Recommend from [references/backend-tech.md](references/backend-tech.md). Check the current free tier on the provider's site first: they change often. |

Reject combinations that can't work and explain why, e.g. tRPC with Go, or SQLite on a host without a permanent disk.

Pick frameworks and libraries yourself from `references/backend-tech.md` and list them as decisions with a one-line reason. Check current versions and commands in the official docs instead of relying on memory.

### 3. Edit the spec

Change only these parts:

| Part | Change |
| --- | --- |
| Header line | Add the backend tech: `· Backend: **Go + SQLite (REST, local)**` |
| Section 2, Learning goals | Add a `### Backend` block: the request's path in one arrow chain, the patterns used, and what to practise |
| Section 13, Showcase entry | `subtitle` gets `Fullstack` (keep an existing tag: `Collaborative · Fullstack`); add the backend tech to `title` and the database and tools to `tools`; add a `techInfo.json` description for each tech new to the repo |
| Section 16, Implementation plan | Update the ticket count and append the backend tickets |
| Section 17, Backend | New, from the template below |
| Any sentence that is now false (e.g. "no server") | Correct that sentence, pointing to section 17 |

Don't renumber sections: other parts of the spec refer to them. Never write secrets or local machine paths into the spec.

### 4. Finish

Check the edit with `git diff` on the spec: finished tickets must be unchanged. Then tell the user:

- the decisions made, and by whom (them or you);
- the new tickets, one line each;
- what they must install or create themselves (toolchain, Docker, accounts), with the commands;
- what a visitor to the live site will see.

If `current-feature.md` has this spec loaded, its steps may be out of date: say so. Suggest `/feature load <spec>` to start the next ticket. Don't commit.

## Rules for the content

### Demo mode and API mode

The frontend has **one data layer with two versions** behind the same functions: `sample` (sample data in the browser) and `api` (the real server). Components never know which one is active. If the project already has a data layer, extend it instead of adding another.

| | `local` | `hosted` |
| --- | --- | --- |
| Netlify site | Always `sample` | `api`; offers `sample` when the server is asleep or down |
| Notice shown | "Demo data. Run the real backend" with a link to `backend/<project-name>/README.md` on GitHub (URL from `git remote get-url origin`) | While waiting: "Waking up the server, this can take a minute" with a "Use demo data" button |
| Run instructions | Install, database, seed, run | The same, plus deployment |

- **Choosing the mode must be explicit**, never a guess from a failed request:
  - *Vite:* `VITE_API_MODE=api` in `.env.development`, and in `.env.production` only when `hosted`. Without it, `sample`. In development, Vite's `server.proxy` forwards the API path to the backend, so the browser sees one origin and CORS isn't needed. Use an equivalent npm script to run the dev server in demo mode.
  - *Angular:* the same with environment files and a proxy config.
  - *Static projects:* there is no dev server, so locally the backend also serves the project's folder, and `js/config.js` picks `api` only when the page's port is the backend's port.
- With `local`, the committed build must contain no API address and make no API requests.
- Never switch to demo data silently after the user has seen real data, and never mix the two. Failed saves show an error and keep the form.
- **Sample data has one source:** the seed command loads the same file the demo uses, so both show the same content. Seeding twice must not duplicate rows, and it must never erase existing data unless a `--reset` flag is given.
- With auth, demo mode opens as a sample user with no sign-in form, and says that accounts need the real backend.

### API

- Every path starts with `/api/<project-name>/`: all projects share one Netlify origin. Include `GET /api/<project-name>/health`. (gRPC and SignalR use their own paths; put them under the same prefix when the library allows it.)
- Give the full contract: for REST, a table with method, path, request, response, status codes and errors, plus one JSON example per resource. For other styles, the equivalent (GraphQL schema, `.proto` file, list of WebSocket messages).
- One error shape for the whole API. For REST use Problem Details (RFC 9457) with a field list for validation errors.
- **The server never trusts the browser**: it validates every input and recalculates totals, prices and scores itself. Name the rules that exist on both sides and which tests keep them equal.
- Say how the frontend shows loading, empty, error and offline states, and which updates are optimistic.
- For live styles, also state reconnection, missed messages and when connections close.

### Server and data

- Start with three layers: **handlers** (HTTP) → **services** (rules, no HTTP or SQL) → **repositories** (SQL). Suggest hexagonal or vertical slices only for big projects, with the reason.
- Database changes are migration files, never edits by hand. List every table with columns, types, constraints and indexes. Money is stored as whole cents, dates in UTC.
- Locally the server listens on `127.0.0.1` only. Give the project a fixed port: the first free one from `8101`, checking the other specs.
- Settings come from environment variables. Commit an `.env.example` without real values, and never `.env`.

### Security

- Always: parameterised SQL, a body size limit, no internal details in error messages, and no secrets in the frontend build.
- CORS only if the browser really calls another origin, and then with the exact origins, never `*`.
- `hosted` without auth means anyone can write: state the limits (rate limit, row cap or scheduled reset, or read-only).
- With auth:
  - Passwords hashed with Argon2id through a maintained library. Same message for a wrong email and a wrong password. Rate limit sign-in.
  - Every query filters by the signed-in user, and a test proves that user B can't read or change user A's data.
  - *Cookies:* `HttpOnly`, `Secure`, `SameSite=Lax`, path `/api/<project-name>/`, sessions stored in the database, and an `Origin` check on requests that change data.
  - *JWT:* short-lived access token kept in memory, refresh token in an `HttpOnly` cookie, never in `localStorage`. All projects share one origin, so any of them could read it.
  - *OAuth:* authorization code with PKCE and `state`, the secret only on the server, and the exact steps to register the app with the provider.
- **`hosted` with cookies:** the site and the server are on different domains, so browsers may block the cookie. Send API calls through a Netlify rewrite in `netlify.toml` (status 200) so everything is one origin. Netlify stops waiting after 26 seconds, so waking a sleeping server needs repeated short health checks. Don't assume the rewrite supports WebSockets: check the docs, or connect directly with a single-use ticket.

### Tests

Small, like the rest of the repo. These are **on top of** the spec's section 11:

- **Unit tests, at most 7:** the services' rules, without a database.
- **API tests, 3 to 5:** real requests against a temporary database: the main path, a validation error, not found, and with auth the "other user" case.
- **Browser tests:** the existing ones keep running on the committed build in demo mode, without a backend (`hosted`: mock the API). Add **at most one** that uses the real backend, behind its own script (`test:e2e:api`) so `/feature build` doesn't need the server.

### Commands

Same format as section 5: number, command, folder, what it does, in the order they are run.

- Start with a check that the toolchain exists and its Windows install command (`winget`). Mark once-per-machine steps.
- Cover: install dependencies, start the database, migrate, seed, run the server, run the frontend in API mode, run it in demo mode, lint, test, build, reset the data.
- Commands must work in PowerShell. Say which ones need their own terminal.
- With Postgres in Docker: explain Docker in 2-3 lines, include the `compose.yaml` (exact image version, port bound to `127.0.0.1`, named volume), and add start, stop, reset and the common errors (Docker Desktop not open, port in use). Docker runs only the database; the server runs on Windows.

### .gitignore

The root file ignores every `*.json`. List the exact lines for this project:

- Un-ignore the JSON files the backend needs (`appsettings.json`, `package.json`...), but never ones with secrets.
- Ignore `.env`, the database files (`*.db`, `*.db-shm`, `*.db-wal`) and the tech's build folders (`bin/`, `obj/`, `target/`, `.venv/`, `__pycache__/`), all limited to `backend/<project-name>/`.
- Commit lock files (`go.sum`, `Cargo.lock`...).

### Tickets

Follow the ticket and step rules in [create-spec/SKILL.md](../create-spec/SKILL.md) ("The implementation plan is mandatory"), with these additions:

- Number them after the last existing ticket. Branch: `feature/<project-name>-t<n>-<slug>`. The first one depends on the last frontend ticket.
- Usually 2 or 3: **server and data** (scaffold, migrations, services, endpoints, seed), **connect the frontend** (data layer, demo notice, loading and error states), **auth** (only when chosen), and **deploy** (only when `hosted`). A small API without auth can be a single ticket.
- `main` stays deployable after each one. The demo on Netlify must work the whole time.
- The first step of the first ticket creates `backend/<project-name>/` and its `.gitignore` rules. The last step of the last ticket writes the backend's `README.md`, rebuilds the frontend and updates the showcase card and README row.

## Template for section 17

````markdown
## 17. Backend

Added by `/fullstack` on <date>. Code: `backend/<project-name>/` · Port: <port>

### Decisions
| Choice | Picked | Why |
| --- | --- | --- |
| Backend tech | ... | ... |
| Architecture | ... | ... |
| Auth | ... | ... |
| Runs | local / hosted on ... | ... |
| Database | ... | ... |
| Framework and libraries | ... | ... |

### What the backend owns
What moves to the server, what stays in the browser, and what happens to data already saved in `localStorage`.

### File structure
Backend files, plus the frontend files that are added or changed.

### Backend commands
| # | Command | Run from | What it does |
| --- | --- | --- | --- |

### Environment variables
| Name | Example | What it is for | Secret |
| --- | --- | --- | --- |

### Data model
Tables, constraints, indexes, and how the sample data maps to them.

### API contract
Endpoints, schema or messages; examples; error shape.

### Server rules
Validation and calculations, with their messages.

### Demo mode and API mode
How the mode is chosen, the notice text, and loading, error and offline states.

### Auth
Flow, screens, session length, sign-out, what needs an account. (`N/A` when not chosen)

### Security
The rules that apply to this project.

### Backend tests
Unit (max 7), API (3-5), browser with the real backend (max 1).

### Run instructions
The content of `backend/<project-name>/README.md`: from a fresh clone to a running app, plus common problems.

### Deployment
Service, settings, database, order of steps, limits of the free tier, and how to undo it. (`N/A` when `local`)

### Backend .gitignore rules
Exact lines, and the `git check-ignore -v --no-index` checks.

### Backend acceptance criteria
- [ ] The Netlify build works in demo mode with the backend off, without failed requests
- [ ] Following the run instructions from a fresh clone starts the whole app
- [ ] Demo and seeded backend show the same content
- [ ] Data survives restarting the server
- [ ] Invalid data sent directly to the API is refused
- [ ] No secret, `.env` or database file is committed
- [ ] (auth) One user can't read or change another user's data
- [ ] ...
````
