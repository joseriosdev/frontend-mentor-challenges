# Backend tech defaults

Starting points, not rules. **Check versions, package names and commands in the official docs** before writing them into a spec. For a tech not listed, choose its most common small framework and fill the same rows.

## Per tech

| | Go | Rust | C# | Python |
| --- | --- | --- | --- | --- |
| HTTP | Standard library `net/http` | Axum | ASP.NET Core minimal APIs | FastAPI |
| Database access | `database/sql`; `modernc.org/sqlite` (no C compiler needed) or `pgx` | SQLx | EF Core | SQLAlchemy |
| Migrations | goose | SQLx CLI | EF Core (`dotnet ef`) | Alembic |
| GraphQL | gqlgen | async-graphql | Hot Chocolate | Strawberry |
| gRPC-Web | connect-go | tonic + tonic-web | Grpc.AspNetCore.Web | Needs a proxy; suggest another tech |
| SOAP | Suggest C# | Suggest C# | CoreWCF | Spyne (check it is maintained) |
| WebSockets | `github.com/coder/websocket` | Axum's own | SignalR | FastAPI's own |
| Lint and format | `go vet`, `gofmt` | `cargo clippy`, `cargo fmt` | `dotnet format` | Ruff |
| Tests | `go test`, `httptest` | `cargo test` | xUnit, `WebApplicationFactory` | pytest, `TestClient` |
| Check it is installed | `go version` | `cargo --version` | `dotnet --version` | `python --version` |
| winget id | `GoLang.Go` | `Rustlang.Rustup` | `Microsoft.DotNet.SDK.<version>` | `Python.Python.<version>` |
| Watch out for | Terminal must be reopened after installing | Also needs the Visual Studio C++ Build Tools on Windows | `appsettings.json` must be un-ignored | Use a `.venv` inside the backend folder |

## Hosting (only `hosted`)

Last checked 2026-12-25. Confirm the free tier before recommending it.

| Service | Fits | Catch |
| --- | --- | --- |
| **Render** (default) | Go, Rust and Python directly; C# with a Dockerfile, which Render builds | Sleeps after 15 idle minutes, about a minute to wake. Files are lost on restart. Its free Postgres expires after 30 days: use Neon |
| **Google Cloud Run** | Any language, in a container | Needs a card |
| **Northflank** | Any language, in a container | Sources disagree on whether it needs a card |
| **Netlify Functions** | JS/TS or Go | Shares the showcase's quota; `netlify.toml` already points its functions folder at the feed reader |
| **Cloudflare Workers** | JS/TS; Rust and Python with limits | Can't run a normal Go or C# server |

| Database | Type | Fits |
| --- | --- | --- |
| **Neon** (default) | Postgres | Any server |
| **Turso** | SQLite | Keeping SQLite while hosted; check the client for the tech |
| **MongoDB Atlas** | Documents | Only when documents fit the data better than tables |

On a monorepo host, the server may not see files outside its own folder. Run the seed from your machine against the online database, instead of from the server.

Skip Supabase and Vercel (the user's choice), Railway (trial credit only) and Koyeb (signups reported as restricted).
