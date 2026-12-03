# Realtime server stack options for "Нова земја"

Checked: **2026-12-02** (all five options, same day). Figures come from the sources linked in each section. "Unverified" = not confirmed from a source. Counts of open issues exclude pull requests (GitHub search `type:issue`); GitHub's own `open_issues_count` also includes PRs and is shown in brackets.

Needs being tested: 2–4 players/room joined by link; server-authoritative state with per-player hidden hands; live updates over WebSockets; rejoin via same link; game resumable for a week after everyone disconnects; no accounts; ~100 concurrent rooms at peak; minimal ops/cost; TypeScript; one maintainer.

## Comparison table

| | boardgame.io | Cloudflare Workers + Durable Objects | PartyServer (PartyKit) | Colyseus | Plain Node/Bun WS + SQLite (VPS / Fly.io) |
|---|---|---|---|---|---|
| Version / last release | 0.50.2, npm 2022-11-10 (git tag `v0.50.2`; no GitHub Releases) | Platform, no version. `wrangler` CLI not checked | `partyserver` 0.5.10, 2026-08-03; `partysocket` 1.3.0, 2026-06-23 | `colyseus` 0.18.12, 2026-11-07 (`@colyseus/core` 0.18.30, 2026-11-25) | `ws` 8.23.1 (2026-11-27); Bun 1.4.5 (2026-11-19); Node `node:sqlite` is "release candidate" |
| Maintenance | `main` last pushed 2026-10-30; 81 commits ahead of the last npm release; 58 open issues [73] | Cloudflare product; docs edited 2026-11-13 | `cloudflare/partykit` last push 2026-08-03; 62 open issues [64] | `colyseus/colyseus` last push 2026-11-28; 15 open issues [20] | n/a (your own code) |
| Announced deprecation | None found | None found. SQLite storage billing began Jan 2026 (see section) | **Hosted PartyKit platform shut down 2026-10-23**; legacy `partykit` CLI package frozen at 0.0.115 (2025-05-21) | None found. Pre-1.0 ("public roadmap for version 1.0") | none |
| Rooms | Matches via Lobby REST API (`matchID`) | One Durable Object per room, addressed by name/id | One `Server` (a Durable Object) per room name | Rooms with matchmaker; `private` rooms joinable by ID only | DIY (a `Map` of room objects) |
| Per-player hidden state | Yes: `playerView` / `PlayerView.STRIP_SECRETS` strips data before sending | DIY (send each socket its own view) | DIY | Yes: `StateView` per client (docs warn it is not optimised for large datasets) | DIY |
| Persistence | In-memory by default; `FlatFile` (node-persist, optional `ttl`) built in; Firebase/Azure/Postgres via third-party adapters | Built in: SQLite-backed storage per object; survives hibernation/eviction | Same as Durable Objects (`this.ctx.storage`); `onStart()` reloads after wake | Room state is in memory; `devMode` restore is local-development only | SQLite file on disk; you write it |
| Reconnect / rejoin | `matchID` + `playerID` + credentials; you store them client-side | WebSocket hibernation keeps clients connected while the object is evicted; client reconnect logic is yours | `partysocket` reconnects and buffers messages; seat identity is yours | `allowReconnection(client, seconds \| "manual")` + `client.reconnect(token)`; seat held in memory | DIY |
| Lobby | Yes (Lobby API + React `Lobby`) | No | No | Yes (`LobbyRoom`, matchmaker) | No |
| Hosting | Any Node host (docs mention Heroku, Render, Fly.io, Railway, nginx) | Cloudflare only | Cloudflare only (own account) | Any Node host, or Colyseus Cloud | Any VPS; Fly.io Machine + Volume |
| Cost at ~100 rooms | Host only. Not priced here: no hosting figure was found for it | Free plan likely enough; Paid = $5/mo minimum (my estimate below) | Same as Durable Objects | Self-host: host cost. Cloud: from $15/mo, no free tier | Fly `shared-cpu-1x` 256 MB $2.19/mo + 1 GB volume $0.15/mo; Hetzner price unverified |
| Lock-in | Low (MIT, own game-definition format) | High (runtime APIs are Cloudflare-specific) | High (Cloudflare) | Medium (framework, MIT; Cloud optional) | None |
| License | MIT | proprietary service | ISC | MIT | MIT (`ws`, `better-sqlite3`, Bun) |

## 1. boardgame.io

Sources: [repo](https://github.com/boardgameio/boardgame.io), [npm](https://www.npmjs.com/package/boardgame.io), [README](https://raw.githubusercontent.com/boardgameio/boardgame.io/main/README.md), [package.json](https://raw.githubusercontent.com/boardgameio/boardgame.io/main/package.json), [secret state](https://boardgame.io/documentation/#/secret-state), [storage](https://boardgame.io/documentation/#/storage), [deployment](https://boardgame.io/documentation/#/deployment), [multiplayer](https://boardgame.io/documentation/#/multiplayer), [Server API](https://raw.githubusercontent.com/boardgameio/boardgame.io/main/docs/documentation/api/Server.md), [Lobby API](https://raw.githubusercontent.com/boardgameio/boardgame.io/main/docs/documentation/api/Lobby.md).

- **Version/date:** 0.50.2, published to npm 2022-11-10 (npm registry `time` field). The repo has no GitHub Releases, only tags (latest `v0.50.2`). `main` is 81 commits ahead of that tag (GitHub compare API). `main`'s package.json already says `0.50.2` and `engines.node >=22.12`.
- **Maintenance:** `main` pushed 2026-10-30; 55 commits in 2026 (many are dependency bumps). Latest fix on `main`, 2026-10-26: "validate numPlayers when creating a match (#1336)". Unreleased fixes like that are not on npm. 58 open issues. No deprecation notice found. Stars 12,507. License MIT.
- **Provides:** server-authoritative game master (clients run moves optimistically, server overrides); WebSocket sync via socket.io (default transport; replaceable); Lobby REST API to create/join matches with per-player credentials; `playerView` to remove secret data before it is sent; storage adapters; client bindings for React/vanilla JS; bots, game log/time-travel.
- **Persistence:** default is an in-memory map. Built-in `FlatFile` (node-persist) with optional `ttl`. Postgres/Firebase/Azure via third-party adapters linked from the docs. MongoDB "used to be supported but is not in sync with the latest release". A custom adapter implements `StorageAPI.Async`.
- **Hosting:** any long-running Node server; the docs say the single-port pattern works on "Render, Fly.io or Railway". Heroku no longer has a free tier (docs). Running it on Cloudflare Workers: unverified; it depends on Koa and socket.io.
- **Cost:** none of its own. Host cost only (see section 5).
- **Lock-in:** low (MIT, plain JS game objects). Your rules are written in its `moves`/`phases`/`ctx` model, which you would rewrite to leave.
- **Risks:** npm release is four years old while `main` moves; the project's docs say hidden-state moves must be marked `client: false`; credentials are issued by the Lobby API, so "same link" rejoin needs the credential kept in the browser or in the link (my inference, not stated in the docs).
- **Needs not covered:** durable week-long resume needs you to wire a persistent adapter (FlatFile or third-party) and run cleanup yourself; no hosting included; "rejoin by the same link" with no stored credentials is not provided.

## 2. Cloudflare Workers + Durable Objects

Sources: [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), [DO limits](https://developers.cloudflare.com/durable-objects/platform/limits/), [WebSockets / hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/), [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).

- **Version/date:** managed service, no release number.
- **Maintenance:** limits page `dateModified` 2026-11-13. SQLite-backed storage billing was scheduled to start January 2026 (target 2026-01-07, per the pricing page, linking the [changelog](https://developers.cloudflare.com/changelog/post/2025-12-12-durable-objects-sqlite-storage-billing/)); only SQLite-backed objects are available on the Free plan; key-value-backed objects only for accounts that already have them.
- **Provides:** one single-threaded object per room (unlimited objects); WebSocket Hibernation API (clients stay connected while the object is evicted and idle time is not billed; protocol ping/pong is answered without waking it); per-connection `serializeAttachment` data; SQLite storage per object (10 GB each); alarms (a way to schedule cleanup, e.g. deleting rooms after a week). No game framework, no lobby, no secret-state helper: you write per-player views yourself.
- **Hosting:** Cloudflare only.
- **Pricing (page figures):**
  - Free plan: 100,000 requests/day; 13,000 GB-s duration/day; 5 million rows read/day, 100,000 rows written/day; 5 GB stored (total). Daily limits reset 00:00 UTC; exceeding one makes that operation fail.
  - Paid plan: $5/month minimum for the account. Requests 1 million/month included, then $0.15/million; incoming WebSocket messages are billed at 20:1. Duration 400,000 GB-s/month included, then $12.50/million GB-s (128 MB assumed). Rows written 50 million included then $1.00/million; stored data 5 GB-month included then $0.20/GB-month. Outgoing WebSocket messages and egress are not charged.
  - A spending limit can be set ([spend management](https://developers.cloudflare.com/durable-objects/platform/spend-management/)).
- **Estimate for the assumed load (my arithmetic from the pricing page; the traffic model is my assumption):** 100 rooms × 4 players = 400 sockets, each sending 6 messages/min for 8 h/day, ~10 ms of CPU per message, hibernation on. That is 1.152 M messages/day → 57,600 billed requests/day (20:1) and ~1,440 GB-s/day, both under the Free daily limits. Over a 30-day month on Paid that is about 1.8 M requests and 43,200 GB-s, so usage cost is about $0.15 on top of the $5 minimum. Row writes were not modelled: they depend on how often you save state (limit 100,000/day on Free).
- **One-week resume:** stored data stays until you remove it (pricing FAQ: "billed for stored data until the data is removed"), so a week's inactivity needs nothing extra; a room only costs storage. Deleting old rooms is yours to implement (alarms).
- **Lock-in:** high. Code uses `DurableObject`, `WebSocketPair`, `wrangler`; no self-host path was checked (unverified).
- **Risks:** Durable Object constructor re-runs on wake, so state must be reloaded; a non-hibernating (`ws.accept()`) socket bills duration for as long as it is connected (Example 3 on the pricing page: ~$419/month for 100 always-on objects); soft limit of 1,000 requests/second per object; Free daily caps fail operations hard.
- **Needs not covered:** no game/rules framework; no lobby; no built-in hidden-hand filtering; no client reconnect logic beyond what you write (or `partysocket`).

## 3. PartyKit / PartyServer

Sources: [PartyKit shutdown post (2026-10-09)](https://blog.partykit.io/posts/hosted-platform-shutdown), [PartyKit blog index](https://blog.partykit.io/), [cloudflare/partykit repo](https://github.com/cloudflare/partykit), [PartyServer README](https://github.com/cloudflare/partykit/tree/main/packages/partyserver), [partysocket README](https://github.com/cloudflare/partykit/tree/main/packages/partysocket), [partykit/partykit repo](https://github.com/partykit/partykit), npm: [partyserver](https://www.npmjs.com/package/partyserver), [partysocket](https://www.npmjs.com/package/partysocket), [partykit](https://www.npmjs.com/package/partykit).

- **Ownership/status:** PartyKit joined Cloudflare ([post, 2024-04-05](https://blog.partykit.io/posts/partykit-is-joining-cloudflare)). The old `partykit/partykit` repo README now says development continues in `cloudflare/partykit`. The hosted platform (`*.partykit.dev`, `npx partykit deploy`) shut down on **2026-10-23**, with room data deleted. Its replacement is **PartyServer**, which runs as a normal Worker + Durable Objects on your own Cloudflare account. The post says PartyServer, partysocket and y-partyserver "are actively maintained" at `cloudflare/partykit`, and that PartyServer works on the Workers free plan. PartyServer's README calls itself "a Work in Progress". License ISC (repo LICENSE, copyright Sunil Pai, Cloudflare address).
- **Version/date:** `partyserver` 0.5.10, 2026-08-03 (GitHub release `partyserver@0.5.10`, same day). `partysocket` 1.3.0, 2026-06-23. Legacy `partykit` CLI 0.0.115, 2025-05-21.
- **Maintenance:** 20 commits to `cloudflare/partykit` from 2026-06-01 to the last push 2026-08-03; 62 open issues. Nothing found after 2026-08-03 (as of the check).
- **Provides:** room-per-name routing, `onStart/onConnect/onMessage/onClose/onAlarm` hooks, `broadcast`, connection tags and per-connection `setState` (up to 2 KB), a `hibernate: true` option, `partysocket` (auto-reconnect, message buffering). Persistence is whatever Durable Object storage you call. The PartyServer README doesn't mention a lobby, per-player hidden-state helper or game rules.
- **Hosting/cost:** Cloudflare only; same pricing as section 2.
- **Lock-in:** high (Cloudflare, and a thin layer over Durable Objects; moving off means rewriting the server class).
- **Risks:** pre-1.0 API; the previous hosted product was shut down with about two weeks' notice from the post to deploy cut-off, showing the brand's offerings can change; maintainer-side activity after 2026-08 was not seen.
- **Needs not covered:** game framework, lobby, hidden-hand helper, durable-state logic, link-to-seat identity (all DIY on top of Durable Objects).

## 4. Colyseus

Sources: [repo](https://github.com/colyseus/colyseus), [README (license MIT)](https://raw.githubusercontent.com/colyseus/colyseus/master/README.md), [pricing page](https://colyseus.io/pricing/), docs: [index](https://docs.colyseus.io/llms.txt), [reconnection](https://docs.colyseus.io/room/reconnection.md), [StateView](https://docs.colyseus.io/state/view.md), [visibility](https://docs.colyseus.io/matchmaker/visibility.md), [devMode](https://docs.colyseus.io/server/devmode.md), [deployment](https://docs.colyseus.io/deployment.md); npm: [colyseus](https://www.npmjs.com/package/colyseus), [@colyseus/core](https://www.npmjs.com/package/@colyseus/core).

- **License:** MIT (README, pricing FAQ). Free to self-host, including commercially.
- **Version/date:** `colyseus` 0.18.12 (2026-11-07); `@colyseus/core` 0.18.30 (2026-11-25); GitHub release tag `0.18` 2026-08-25. Docs target 0.18; README links a roadmap "for version 1.0", so it is pre-1.0.
- **Maintenance:** last push 2026-11-28; 100+ commits since 2026-09-01 (API cap of 100 was reached); 15 open issues [20]. No deprecation found. Single named lead (`endel`); project funding is Colyseus Cloud plus sponsors (README).
- **Provides:** authoritative rooms, matchmaking (`private` rooms: "anyone holding the room ID can enter through `joinById()`", suited to invite links), `LobbyRoom`, `StateView` for per-client visibility, reconnection (`allowReconnection(client, seconds)`, or `"manual"` to hold the seat until your code rejects it; `client.reconnect()` with a stored token), TypeScript SDK and React hooks, uWebSockets/Bun transports.
- **Persistence:** room state lives in the process. `devMode` restores rooms across restarts but is documented "for local development only" and not for production. The framework has an official `@colyseus/database` package for players/saves, not for resuming rooms (per the docs index description; not read in full). Resuming a game after a server restart means serialising the state yourself.
- **Hosting needs:** a long-running Node process (docs: compile TypeScript, PM2, nginx/Apache TLS proxy; Vultr marketplace image; Docker). More than one process needs Redis presence and a shared driver. Managed: Colyseus Cloud from **$15/month per location**, no CCU limits, no free tier ("Not at the moment"), 99.9% SLA, clusters in beta at +$100/month.
- **Cost at 100 rooms:** self-hosted = your server (see section 5 prices); Cloud $15/month minimum. Whether one small instance holds 100 rooms was not measured (the pricing page says load-test).
- **Lock-in:** medium. Rooms/state schema/SDK are Colyseus-specific; the engine is MIT and self-hostable.
- **Risks:** seat holds and rooms are in memory, so a restart ends the one-week resume unless you persist; pre-1.0; `StateView` "not optimised" for large data.
- **Needs not covered:** week-long resume across restarts; free managed hosting; turn/rules engine (you write the room logic).

## 5. Plain Node or Bun WebSocket server + SQLite on a VPS or Fly.io

Sources: [Fly.io pricing](https://docs.fly.io/about/pricing/), [Fly.io volumes](https://docs.fly.io/volumes/overview/), [Bun SQLite](https://bun.sh/docs/api/sqlite), [Node `node:sqlite`](https://nodejs.org/api/sqlite.html), npm: [ws](https://www.npmjs.com/package/ws), [bun](https://www.npmjs.com/package/bun), [better-sqlite3](https://www.npmjs.com/package/better-sqlite3); [Hetzner Cloud](https://www.hetzner.com/cloud/).

- **Versions/dates:** `ws` 8.23.1 (2026-11-27, MIT); Bun 1.4.5 (2026-11-19, MIT; `bun:sqlite` is built in and synchronous; WAL mode recommended by its docs); `better-sqlite3` 13.2.0 (2026-11-14, MIT). Node's `node:sqlite` (v22.5+) is at stability 1.2 "release candidate" in the Node v26.14.0 docs, so it can change; `DatabaseSync` is a deprecated alias for `Database`.
- **Provides:** nothing beyond the primitives; every need in the brief (rooms, secret state, reconnect, resume, cleanup) is yours.
- **Hosting/cost:**
  - Fly.io (pricing page): `shared-cpu-1x` 256 MB $2.19/month, 512 MB $3.69/month, 1 GB $6.70/month (Ashburn/Secaucus, always on); volume $0.15/GB/month; outbound data $0.02/GB (North America/Europe); inbound free; shared IPv4 and IPv6 free. Free plan for a personal org: $1 credit without a card, $5 of usage/month once a card is added, up to 3 Machines. Billing is by the second while a Machine runs; stopped Machines pay only rootfs ($0.15/GB/month), so auto-stop is possible but a stopped Machine closes all WebSockets.
  - Hetzner VPS: price not extractable from the page fetched (the "starting from" figure is blank); **unverified**.
  - Typical use: one machine with the SQLite file on a volume.
- **One-week resume:** state in SQLite survives process restarts and idle weeks; load a room on first connection after restart.
- **Lock-in:** none (standard Node/Bun, SQLite file).
- **Risks:** single machine = downtime on deploys/host failure. Fly docs: a volume "exists on one server", is not network storage, and is not replicated; the docs warn that one Machine plus one volume risks downtime and data loss and recommend at least two volumes with replication (LiteFS or app-level). Snapshots are daily, 5-day default retention (configurable 1–60 days) and "shouldn't be your primary backup method". TLS/WebSocket proxy, restarts, backups and abuse limits are yours.
- **Needs not covered:** all of: rooms, hidden-hand filtering, lobby, reconnection protocol, persistence code, high availability, and cleanup of week-old games. Only "no accounts, TypeScript, lowest lock-in" are met by construction.

## Not checked

- Hetzner or any other VPS price; Fly.io `fly.toml`/Dockerfile specifics; socket.io vs raw `ws` fallback behavior behind proxies.
- Whether boardgame.io runs on Workers/Deno; whether a SQLite adapter for boardgame.io exists.
- Measured memory/CPU per room for any option; the Cloudflare estimate uses my assumed message rates.
