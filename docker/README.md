# Portable demo stack

A self-contained Compose bundle for a fresh clone on Windows (Docker Desktop)
or another Linux VM. It starts PostgreSQL, Redis, Mailpit, the API and the web
front end. All paths are relative to the repository root. For hosted deployment
notes, see [RENDER.md](RENDER.md).

## Quick start

From the repository root:

```sh
node docker/docker-app.mjs up
node docker/docker-app.mjs seed
```

Windows PowerShell uses the same commands. The launcher uses `docker compose`
everywhere. On the local LXC box use `node docker/docker-app.mjs --engine podman
up` or set `DOCKER_APP_ENGINE=podman`. The launcher checks that `docker compose`
is available and prints an install hint if the plugin is missing.

`up` creates `runtime/.env` from the template if absent and generates a real
`BETTER_AUTH_SECRET` when the placeholder is present. A one-shot `migrate`
service runs auth and database migrations before the API starts. The stack
starts with processing disabled and Mailpit SMTP mail by default; it never
seeds or resets by itself. Set `MAIL_DRIVER=file` in the shell before `up` to
use the private file-capture adapter instead.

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

- Private documents stay on the host. With the default `smtp`, mail goes to the
  Mailpit sink (UI on 58025); with `MAIL_DRIVER=file`, captures stay on the host.
- `cv-cache` holds the PDF parser cache (PDF bytes hash + parser version/options
  → Markdown) and validated Jev response cache (exact hydrated request hash),
  separated by fixture/live mode.
- The durable send-attempt ledger lives in the Postgres volume, not in files.

No cache is cleared by `reset` or container restart. No provider key, spending
counter or Redis namespace is changed by this bundle. Live Jev mode stays
opt-in: keep the disabled defaults, load the key with `key set` when you
deliberately enable it, and reuse a fixed `PROCESSING_LIVE_SINCE` across
restarts. On hosted runs without container exec, an admin can set the same
RAM-only credential through `POST /api/admin/jev/key`; `GET /api/admin/jev/status`
returns only `{configured:boolean}`. The former offline output-mocking mode is
disabled in source.

## Portability notes

- **Containers only.** The app uses POSIX file modes, `O_NOFOLLOW`, uid checks
  and atomic rename. Run the Linux containers even on Windows Docker Desktop;
  native Windows execution is not supported.
- **Seed inputs.** `demo:setup seed` reads SHA-256-checked PDFs/Markdown from
  `research/cv-extraction-lab/snapshot/` in the build context. Never exclude
  `research/` from `.dockerignore`. The legacy `demo:seed` script is dev-only
  and is not used here.
- **Paths.** `RECRUITMENT_RUNTIME_ROOT=/runtime` is fixed in the image and
  Compose; without it runtime state is written into the source tree. For native
  non-Compose runs, set it explicitly to your writable runtime directory.
- **Origin.** Use `http://localhost:5173`, not `127.0.0.1`, or Better Auth
  rejects writes as untrusted Origin.
- **Redis.** `/api/health/ready` pings Redis and the Jev spending guard uses it.
  Removing Redis requires code changes to both, not just a Compose edit.
- **File ownership.** One-shot setup containers write `runtime/.local` as the
  container user, so the host user may need `sudo` to inspect or delete those
  files. Do not change Compose `user:` without rethinking the file-mode guards.
- **Native PDF dependency.** Do not install with `--no-optional`; pdf-inspector
  needs its platform-specific optional package (musl/glibc/msvc).

## Parameters

Compose supplies most values; override them only for hosted or native runs.

| Variable | Default here | Notes |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | generated into `runtime/.env` | Secret; never committed. The launcher generates it when the template placeholder is found. |
| `WEB_ORIGIN`, `BETTER_AUTH_URL` | `http://localhost:5173`, `http://localhost:3000` | Must match the browser origin exactly, including a host proxy port. |
| `DATABASE_URL`, `REDIS_URL` | Compose service names | Use managed service URLs on a host; Redis is required by health and the spending guard. |
| `RECRUITMENT_RUNTIME_ROOT` | `/runtime` | Keep fixed in Compose; point to a persistent disk mount on a host. Without it, runtime state lands in the source tree. |
| `PORT` | `3000` API, `5173` web | The nginx template listens on `${PORT}`; hosts may inject their own web port. |
| `MAIL_DRIVER` | `smtp` (Mailpit) | Set `MAIL_DRIVER=file` in the shell before `up` for private file capture instead; Compose interpolation reads the shell, not `runtime/.env`. |
| `EXTRACTION_DRIVER`, `PROCESSING_READER`, `PROCESSING_EXECUTOR`, `PROCESSING_RUNNER` | `disabled` | Safe defaults. Live Jev is opt-in with fixed budgets and a fixed `PROCESSING_LIVE_SINCE`; do not loosen for a demo. |

## Direct Compose without the launcher

Copy `docker/runtime.env.example` to `runtime/.env` (the launcher does this and
generates the secret for you). If `docker compose version` fails, install the
Compose plugin or place the official CLI binary in `~/.docker/cli-plugins/`;
Docker Desktop already includes it. Then:

```sh
docker compose -p recruitment-app -f docker/compose.yaml up -d
docker compose -p recruitment-app -f docker/compose.yaml run --rm api node apps/api/dist/demo/setup.js seed
docker compose -p recruitment-app -f docker/compose.yaml exec api node apps/api/dist/integrations/jev/jev-key-cli.js set
```

The launcher exists only to keep those commands consistent across machines.
