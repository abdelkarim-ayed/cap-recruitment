# Render deployment notes

Render does **not** run `docker/compose.yaml`. It builds one Docker image per
service (Dockerfile path `docker/api.Dockerfile` / `docker/web.Dockerfile`) or
pulls one image per service. The Compose file remains the local/VM path.

## API service

Deploy as a Docker web service from `docker/api.Dockerfile`. Set:

- `DATABASE_URL` → Render Postgres connection string.
- `REDIS_URL` → Render Key Value connection string.
- `BETTER_AUTH_SECRET` → generated secret.
- `WEB_ORIGIN` / `BETTER_AUTH_URL` → the public Render URLs. Keep the same
  origin in the browser; `localhost` is only for local/VM Compose.
- `RECRUITMENT_RUNTIME_ROOT` → persistent disk mount path, e.g. `/data`.
- Keep `EXTRACTION_DRIVER=disabled` and all `PROCESSING_*` defaults disabled.
  Choose `MAIL_DRIVER` for the host: `smtp` for a reachable SMTP provider, or
  `file` for private capture where SMTP is unavailable.
- `PORT` is injected by Render; the API already reads it.

Pre-deploy command for first boot (Render supports this for Docker services):

```sh
node apps/api/dist/demo/setup.js seed
```

It runs auth + database migrations and the reserved fixture seed. It is
idempotent for an existing complete dataset.

## Web service

Deploy `docker/web.Dockerfile` as a Docker web service. The nginx template now
listens on `${PORT}`, so Render's injected port works. Set `API_UPSTREAM` to the
API service URL (public HTTPS URL or private networking URL in the same region).

Alternatively use a Render Static Site from `apps/web/dist`, but then you must
configure the `/api` rewrite yourself; the bundled nginx is the simple path.

## Storage and free-tier limits

- Free web services have an **ephemeral filesystem**; `.local` documents, mail
  captures and caches are lost on restart or 15-minute spin-down.
- Persistent disks require a **paid** service. Attach one and set
  `RECRUITMENT_RUNTIME_ROOT` to its mount path.
- Free Render Postgres expires after 30 days and has 1 GB; free Key Value is
  in-memory only. The dormant Jev spending guard tolerates that, but the app
  database needs the paid/managed service for anything lasting.
- Free services block SMTP outbound ports; set `MAIL_DRIVER=file` for private
  capture rather than relying on the portable bundle's `smtp` default.
- Free services have no shell access or one-off jobs.

## Jev key on Render

There is no reliable container exec on hosted/free services. An admin signs in
and uses `GET /api/admin/jev/status` (returns only `{configured:boolean}`) and
`POST /api/admin/jev/key` with `{key}`. The key stays RAM-only and is lost on
restart; re-set it after the service wakes. Keep processing disabled unless you
have explicitly enabled the scoped live cohort with a fixed
`PROCESSING_LIVE_SINCE`.

No provider balance, model or usage endpoint is exposed. No agent key access.

## Not verified here

No Render deployment was performed while writing these notes. They reflect
Render's documented Docker/Disk/Free behaviour; first deploy still needs your
manual check.
