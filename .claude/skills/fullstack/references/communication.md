# How the frontend can talk to the backend

"API" is the umbrella term; these are all styles of API.

## Request/response: the client asks, the server answers

| Value | Style | How it works | Pick it when | Watch out for |
| --- | --- | --- | --- | --- |
| `rest` | REST | URLs are resources, HTTP verbs are actions | CRUD apps; **the default** | Too much or too little data per request |
| `graphql` | GraphQL | One endpoint; the client asks for the exact fields | Nested data shown in many different ways | Caching, N+1 queries, query depth limits |
| `json-rpc` | JSON-RPC | Call named actions (`settleDebt`) | Many actions, few resources | Fewer conventions, everything is a POST |
| `trpc` | tRPC | RPC sharing TypeScript types with the client | TypeScript on both sides **only** | Not for Go, Rust, C# or Python |
| `grpc-web` | gRPC-Web / Connect | Strict `.proto` contract, code generated for both sides | Learning contract-first design; best with Go or C# | Browsers can't use plain gRPC: the server must support gRPC-Web or Connect, or sit behind a proxy |
| `soap` | SOAP | XML messages with a WSDL contract | Practising legacy enterprise systems; best with C# | Verbose, weak support in Go, Rust and browsers |
| `hypermedia` | Hypermedia (HTMX) | The server returns HTML | Simple static projects | Doesn't fit React, Vue, Svelte, Solid or Angular; demo mode needs its own HTML |

## Real time: the server sends data at any moment

Usually combined with a request/response style: `rest+sse`.

| Value | Style | Direction | Pick it when | Watch out for |
| --- | --- | --- | --- | --- |
| `polling` | Polling | Client keeps asking | Rare updates | Wasted requests; stop when the tab is hidden |
| `sse` | Server-Sent Events | Server → client | Notifications, live feeds, progress; **the default for one-way updates** | `EventSource` can't send custom headers, so it suits cookies better than JWT |
| `websocket` | WebSockets | Both ways | Chat, multiplayer, collaboration | Reconnection, message format and `Origin` check are yours to write |
| `signalr` | SignalR | Both ways | Real time with C# | C# servers only |
| `webrtc` | WebRTC | Browser ↔ browser | Video, audio, peer-to-peer games | Still needs a server to connect the peers, and sometimes a TURN relay |
| `webtransport` | WebTransport | Both ways over HTTP/3 | Experiments | Needs HTTP/3 and certificates; check browser support |

Webhooks are server to server, so they are not an option here.
