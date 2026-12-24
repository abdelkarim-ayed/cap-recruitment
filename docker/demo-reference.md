# Portable demo — reference details

Advanced or legacy options. Nothing here is needed for the normal path in
[README.md](README.md).

## Explicit seeding and reset

- `demo` seeds only when the database has no users, vacancies or applications.
- `demo --seed` attempts `demo:setup seed`: adds the reserved five-vacancy /
  25-scenario dataset if absent, preserves it if complete, and refuses if only
  part of it exists. It never updates existing rows.
- `demo --reset` (or `reset`) recreates only that reserved dataset in one
  transaction: it deletes the reserved rows and their private PDF objects, then
  reinserts them. Unrelated data, passwords, spending counters and the request
  ledger are preserved. **It does not delete Docker volumes.**
- Reset refuses when the reserved applications have real provider history or an
  active lease. In that case, start a fresh PostgreSQL volume for a clean reset.

## Mail capture without SMTP

`MAIL_DRIVER=file` in `runtime/.env` switches to private local file capture.
Mailpit's UI shows nothing in that mode; read a recipient with
`MAIL_DRIVER=file node apps/api/dist/integrations/mail/read-local-mail.js ADDRESS`
(with `RECRUITMENT_RUNTIME_ROOT` set when needed). This option is optional and
may be retired later; the standard path uses Mailpit or Gmail SMTP.

## Browser origins

`WEB_ORIGINS` defaults to `http://*` so the demo works on localhost, a LAN IP
or a VM without per-host edits, and the launcher prints a warning when a
wildcard is active. Override with a comma-separated list such as
`WEB_ORIGINS=http://localhost:5173,http://192.168.1.20:5173` for a shared
network. Container hostnames are only resolvable inside the Compose network and
cannot be used as browser origins.

## Engine and direct Compose

The launcher prefers Podman on Linux and Docker on Windows, records its choice
in `runtime/engine`, and accepts `--engine docker|podman|auto` or
`DOCKER_APP_ENGINE`. Switching engines for an existing stack uses a different
volume namespace, so keep the same engine for an existing database.

Equivalent direct commands:

```sh
docker compose -p recruitment-app -f docker/compose.yaml up -d
docker compose -p recruitment-app -f docker/compose.yaml -f docker/compose.live.yaml up -d
docker compose -p recruitment-app -f docker/compose.yaml run --rm api node apps/api/dist/demo/setup.js status
docker compose -p recruitment-app -f docker/compose.yaml exec api node apps/api/dist/integrations/jev/jev-key-cli.js set
```

`compose.live.yaml` is the overlay used by `demo --live` and `compose.gmail.yaml`
by `demo --gmail`; base commands and seeding never load them. Gmail credentials
are interpolated from the launcher's process environment, so no secret file is
needed. The commented Gmail block in `runtime.env.example` remains as an
optional file-based fallback (`runtime/.env` is gitignored; note the API also
dotenv-loads `/runtime/.env` through the bind mount, so the shell/overlay path
is preferable for secrets).

## Parameters

| Variable | Default | Notes |
| --- | --- | --- |
| `BETTER_AUTH_SECRET` | generated into `runtime/.env` | Secret; never committed. Existing values are never overwritten. |
| `WEB_ORIGIN`, `BETTER_AUTH_URL` | `http://localhost:5173`, `http://localhost:3000` | Used for links and auth base URL; keep consistent with the browser. |
| `WEB_ORIGINS` | `http://*` | Trusted browser origins; comma-separated or wildcard. |
| `DATABASE_URL`, `REDIS_URL` | Compose service names | Compose supplies these; Redis is required by health and the spending guard. |
| `RECRUITMENT_RUNTIME_ROOT` | `/runtime` | Fixed in the image and Compose; keep private state outside the source tree. |
| `PORT` | `3000` API, `5173` web | nginx listens on `${PORT}` when hosts inject a web port. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Mailpit values in `runtime/.env` | `demo --gmail` supplies Gmail values from shell/hidden prompt; file block is an optional fallback. |
| `MAIL_DRIVER` | unset (`smtp`) | Optional private file capture (`file`); may be deprecated. |
| `EXTRACTION_DRIVER`, `EXTRACTION_LIVE_CONSENT` | `disabled`, `synthetic` in Compose | Internal/legacy defaults; not part of the launch procedure and may be retired. |
| `PROCESSING_*` | disabled by default | Selected by the `demo --live` overlay; no manual edits needed. |

## Portability notes

- **Containers only.** Private storage uses POSIX file modes, `O_NOFOLLOW`, uid
  checks and atomic rename. Run Linux containers even on Windows Docker Desktop;
  native Windows execution is not supported.
- **Seed inputs.** `demo:setup seed` reads checked-in synthetic PDFs from
  `research/cv-extraction-lab/snapshot/`. Never exclude `research/` from
  `.dockerignore`.
- **Origin.** Use `http://localhost:5173`, not `127.0.0.1`, for the default
  local login flow.
- **File ownership.** One-shot setup containers write `runtime/.local` as the
  container user; the host user may need `sudo` to inspect those files. Do not
  change Compose `user:` without rethinking the file-mode guards. The
  `../runtime:/runtime:z` mount label lets SELinux-enabled hosts (Fedora)
  with rootless Docker or Podman write into `runtime/`.
- **Native PDF dependency.** Do not install with `--no-optional`; the native
  PDF parser needs its platform-specific optional package.
