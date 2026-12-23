# Portable demo stack

One command starts the whole app on Windows (Docker Desktop) or Linux (Docker or
Podman): PostgreSQL, Redis, Mailpit, migrations, API and web UI. All paths are
relative to the repository root. For hosted deployment notes, see [RENDER.md](RENDER.md).

## First launch

```sh
node docker/docker-app.mjs demo
```

That prepares `runtime/.env`, generates a sign-in secret, starts the stack,
applies migrations, seeds the demo dataset if the database is empty, and prints
the URLs and demo accounts. Open **http://localhost:5173**.

No email or AI provider is needed for the first launch: mail goes to Mailpit
(UI on http://localhost:58025) and processing stays off until you turn it on.

## Already have data

`demo` never overwrites or deletes existing data. If the database already has
users, vacancies or applications, seeding is skipped and the existing data is
left untouched. Migrations still run on startup.

## Use real Jev extraction

```sh
node docker/docker-app.mjs demo --live
```

Then load your key when prompted by the command output:

```sh
node docker/docker-app.mjs key set
```

The key stays in the running API's RAM only — never in env files, images or
Git. `key status` and `key clear` are also available. The script prints a
reminder and does not make provider calls on its own.

## Send mail with Gmail instead of Mailpit

```sh
node docker/docker-app.mjs demo --gmail
```

The script asks (hidden) for `SMTP_USER` and a Gmail 2FA App Password, or reads
`SMTP_USER` / `SMTP_PASSWORD` / `MAIL_FROM` from your shell environment. They
are passed straight into the API container as environment variables — no secret
file, image or Git commit. `MAIL_FROM` defaults to `Cap Recruitment <SMTP_USER>`;
Gmail requires that address to be your account or a verified send-as alias.

Can be combined with `--live`: `demo --gmail --live`.

## Commands

| Command | Effect |
| --- | --- |
| `demo` | Start everything; migrate; seed only if the database is empty |
| `demo --live` | Same, with real Jev extraction enabled |
| `demo --gmail` | Same, with Gmail SMTP instead of Mailpit |
| `up` | Start and migrate; never seeds |
| `stop` / `start` / `restart` / `status` / `logs` | Everyday container control |
| `down` | Remove containers; keeps volumes and `runtime/` |
| `doctor` | Read-only container state, readiness and key status |
| `key set\|status\|clear` | Load, inspect or clear the RAM-only Jev key |

Engine selection is automatic: Podman is preferred on Linux, Docker on Windows,
and the choice is remembered in `runtime/engine`. Force one with
`--engine docker` or `--engine podman`.

## Ports and data

- Web UI: http://localhost:5173 · API: http://localhost:3000 (`/api/health/ready`)
- PostgreSQL: 55437, Redis: 56379, SMTP: 51025, Mailpit UI: 58025
- Data lives in the `pgdata` / `redisdata` volumes and the bind-mounted
  `runtime/` directory. `down` keeps all of them. No reset clears caches,
  spending counters or Redis namespaces.

## Advanced options

Explicit seeding/reset, private file mail capture, origin restrictions, direct
Compose commands and legacy settings are documented in
[demo-reference.md](demo-reference.md).
