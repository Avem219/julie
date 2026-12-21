# Deployment guide

Julie is one Node process (no npm dependencies) with a SQLite file and a folder for uploads.

## Requirements
- Node.js **22.18 or newer** (built-in TypeScript type stripping and `node:sqlite`, which Node still labels experimental).
- A persistent disk for the database and uploads. HTTPS in front (Caddy, nginx, a platform load balancer, ...).
- **One instance only.** SQLite is a single-writer file and the sign-in/API rate limiters live in memory, so do not run several copies behind a load balancer.

## First deployment
1. Copy the full Julie package to the server. Run the backend with `BACKEND/` as the working directory. Create a user for it and a data directory: `/var/lib/julie` (owned by that user).
2. Set the environment (see `BACKEND/.env.example`). Minimum for production: `NODE_ENV=production`, `API_KEY_HASH_PEPPER` (`openssl rand -hex 32`), `DATABASE_PATH`, `STORAGE_LOCAL_DIR`. The server **refuses to start** without the pepper.
3. Start it: `node server/index.ts` (or `npm start`). Check `GET /api/health` returns `{"status":"ok"}`.
4. Open the site, create your account with **Sign up**, then promote it on the server (there is deliberately no self-service admin):
   `npm run make-admin -- you@example.com`
5. Sign in, open **Administration**: review plans (**Subscriptions**), set the site banner or close sign-ups (**System Settings**), add subjects (**Courses & Resources**).
6. Do **not** run `npm run seed` in production (it refuses). Seed data is for development only.

## Reverse proxy and HTTPS
Caddy example (automatic certificates):
```
julie.example.com {
    encode gzip
    reverse_proxy 127.0.0.1:3000
}
```
Set `TRUST_PROXY=1` only when Julie listens on localhost/private network behind the proxy, so per-IP rate limits see real client addresses. Cookies are marked `Secure` and HSTS is sent whenever `NODE_ENV=production`, so serve the site over HTTPS only.

## Running as a service (systemd sketch)
```
[Service]
User=julie
WorkingDirectory=/opt/julie/BACKEND
EnvironmentFile=/etc/julie.env
ExecStart=/usr/bin/node server/index.ts
Restart=on-failure
```
The process shuts down cleanly on SIGINT/SIGTERM. Request logs are one JSON line per request on stdout (collect with journald or your platform).

## Backups and restore
- Backup (safe while running): `npm run backup -- /backups/julie-$(date +%F).db` (a consistent snapshot; refuses to overwrite). Also copy the `STORAGE_LOCAL_DIR` folder.
- Restore: stop Julie, replace the database file with the snapshot (delete any `*.db-wal` / `*.db-shm` beside it), start Julie.
- Test a restore before you need one. The repository tests restore a snapshot and compare table counts, but only you can test your own disk, schedule and retention.

## Upgrades
Schema changes are additive (`CREATE TABLE IF NOT EXISTS`, plus small `ALTER` migrations at start-up); there are no destructive migrations yet. Always take a backup first, stop, replace files, start, check `/api/health`. Rollback = previous files + the backup.

## Docker
A `Dockerfile` is included but **was not built or run** during development. Treat it as a starting point and smoke-test it.

## Integrations you must provide
- **Payments:** connect your provider so that it calls `POST /api/payments/webhook` with headers `x-julie-timestamp` and `x-julie-signature` (HMAC-SHA256 hex of `"<timestamp>.<raw body>"` using `PAYMENT_WEBHOOK_SECRET`) and a JSON body `{ externalRef, status, amountCents, currency }`. Checkout (`POST /api/payments/checkout`) creates the pending payment priced from the plan; money movement with your provider is yours to implement. Until then the app shows payments as "not connected".
- **Julie AI:** set `AI_PROVIDER=anthropic`, `AI_API_KEY`, `AI_MODEL`. The adapter has not been run against the live API.

## Before real users arrive
See `docs/READINESS.md` for the honest checklist of what has and has not been verified.
