# Self-host on the existing VPS, not Cloudflare

The game runs on our already-paid Contabo VPS (Germany, Ubuntu): one server process serves the frontend and the WebSockets, each **Соба** is kept in SQLite on the VPS disk, and Caddy terminates HTTPS. Cloudflare Durable Objects would have meant no ops and a likely free tier, but it ties the room layer to Cloudflare; the VPS costs nothing extra and keeps us portable.

## Consequences

- We own OS updates, the firewall and TLS renewal (Caddy automates the last).
- Every deploy drops the WebSockets for a few seconds; clients must reconnect on their own, and game state survives because it is in SQLite.
- Rooms that have to be deleted after 7 days without a move need our own periodic sweep (no platform alarms).
