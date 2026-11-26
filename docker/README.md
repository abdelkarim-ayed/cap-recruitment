# Portable demo stack

A self-contained Compose bundle for a fresh clone on Windows (Docker Desktop)
or another Linux VM. It starts PostgreSQL, Redis, Mailpit, the API and the web
front end. All paths are relative to the repository root.

## Quick start

From the repository root:

```sh
node docker/docker-app.mjs up
# edit runtime/.env: set BETTER_AUTH_SECRET to a long random value
node docker/docker-app.mjs restart
node docker/docker-app.mjs seed
```

Windows PowerShell uses the same commands. The launcher picks `docker compose`
on Windows and `podman compose` elsewhere; override with `--engine docker` or
`DOCKER_APP_ENGINE`.

`up` creates `runtime/.env` from `docker/runtime.env.example` if it does not
exist. The stack always starts with processing disabled and file mail; it never
migrates, seeds or resets by itself.

## Commands

| Command | Effect |
| --- | --- |
| `up` | Start the whole stack. Runtime dir and secret file are prepared. |
| `down` | Remove containers; keeps named volumes and `runtime/`. |
| `stop` / `start` / `restart` | Control containers without data loss. |
| `status` | Show container state. |
| `logs` | Last 100 log lines. |
| `seed` | One-shot `demo:setup seed`: migrations + reserved fixtures; preserves an existing complete dataset. |
| `reset` | One-shot `demo:setup reset`: explicit recreation of the reserved dataset; preserves passwords, counters and unrelated data. |
| `key set|status|clear` | Run the RAM-only Jev key CLI inside the running API container. Hidden prompt; no key is stored in images, env files or the host. |
| `help` | Print usage. |

Stopping and starting does not re-seed. Data lives in the `pgdata` / `redisdata`
volumes and the bind-mounted `runtime/` directory. `down` deliberately does not
delete them.

## Ports

- Web UI: http://localhost:5173
- API: http://localhost:3000 (`/api/health/ready`)
- PostgreSQL: 55437, Redis: 56379, SMTP: 51025, Mailpit UI: 58025

Inside Compose the API uses `postgres:5432`, `redis:6379` and `mailpit:1025`;
nginx proxies `/api` to `http://api:3000`.

## Runtime data and caches

`runtime/.local` is bind-mounted to `/runtime/.local` in the API container:

- Private documents and file-captured mail stay on the host.
- `cv-cache` holds the PDF parser cache (PDF bytes hash + parser version/options
  → Markdown) and validated Jev response cache (exact hydrated request hash),
  separated by fixture/live mode.
- The durable send-attempt ledger lives in the Postgres volume, not in files.

No cache is cleared by `reset` or container restart. No provider key, spending
counter or Redis namespace is changed by this bundle. Live Jev mode stays
opt-in: keep the disabled defaults, load the key with `key set` when you
deliberately enable it, and reuse a fixed `PROCESSING_LIVE_SINCE` across
restarts. The former offline output-mocking mode is disabled in source.

## Direct Compose without the launcher

Copy `docker/runtime.env.example` to `runtime/.env`, set the secret, then:

```sh
docker compose -p recruitment-app -f docker/compose.yaml up -d
docker compose -p recruitment-app -f docker/compose.yaml run --rm api node apps/api/dist/demo/setup.js seed
docker compose -p recruitment-app -f docker/compose.yaml exec api node apps/api/dist/integrations/jev/jev-key-cli.js set
```

The launcher exists only to keep those commands consistent across machines.
