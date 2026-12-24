# Operator test path (one fresh VM, ordered cases)

Run these on a **fresh** Linux VM (or Windows with Docker Desktop + Node), from
the repository root. Do them in order — each step builds on the previous state,
so you don't need to recreate the VM between cases.

## Prepare the VM (on your host, not inside this agent's LXC)

- Headless Linux VM via `virt-manager` or `virsh` on your host: 2 vCPU, 4 GB
  RAM, 25 GB disk, internet access for images and package installs.
- Inside the VM install **Podman + `podman-compose`** (or Docker Engine +
  Compose plugin) and **Node** (the launcher is `.mjs`; containers do not
  provide it). On SELinux hosts (Fedora), `:z` on the `runtime/` bind mount
  handles rootless container write access.
- Network: simplest is default NAT + SSH, then tunnel the ports from your host:
  `ssh -L 5173:localhost:5173 -L 58025:localhost:58025 -L 3000:localhost:3000 user@vm-ip`.
  If you prefer a bridged VM with its own LAN IP, all ports are reachable
  directly without tunnels. Avoid changing host-wide networking.

## Trajectory

| # | State / goal | Command | What to check |
|---|---|---|---|
| 1 | Fresh VM, empty DB, Mailpit, processing off | `node docker/docker-app.mjs demo` | Auto engine chosen and remembered in `runtime/engine`; `runtime/.env` + secret created; migrations + seed ran; UI `http://localhost:5173`, Mailpit `http://localhost:58025`. Sign in as `alex.martin@example.test` (recruiter) or `morgan.dubois@example.test` (admin) / `DemoRecruitment!2026` (OTP/password mail in Mailpit). Two seeded applications are still pending. |
| 2 | DB already has content | `node docker/docker-app.mjs demo` | Prints "Existing data found; seeding skipped". Data unchanged. `node docker/docker-app.mjs doctor` shows ready and key empty. |
| 3 | Force-seed on existing DB | `node docker/docker-app.mjs demo --seed` | Reserved dataset preserved, no duplicates, no overwrite of your edits. |
| 4 | Gmail sender instead of Mailpit | `node docker/docker-app.mjs demo --gmail` | Hidden prompt (or `SMTP_USER`/`SMTP_PASSWORD`/`MAIL_FROM` shell env). No secret file written. API container recreated; request a password reset/OTP and confirm it arrives in Gmail. `--gmail` does not include the live overlay. |
| 5 | Back to Mailpit | `node docker/docker-app.mjs demo` | API container recreated with Mailpit defaults; mail returns to Mailpit. |
| 6 | Real Jev extraction on seeded pending rows | `node docker/docker-app.mjs demo --live`, then `node docker/docker-app.mjs key set` | `--live` prints the key reminder; you load the key yourself. Within a minute the two pending seeded applications acquire real results in HR review/CSV (one call at a time). No provider call before the key is loaded. |
| 7 | Reset guard after live history | `node docker/docker-app.mjs demo --reset` | Refuses to reset the reserved dataset because live attempt history exists. Volumes and `runtime/` are untouched. |
| 8 | Clean-slate repeat (optional) | `node docker/docker-app.mjs down`, then remove `pgdata`/`redisdata` volumes and `runtime/` in the disposable VM, then `demo` | Fresh state again; secret regenerated, seed runs. Never do this on a real machine with data you care about. |

## Things that explain apparent surprises

- Any command that changes the API container's config (adding/removing
  `--gmail` or `--live`) **recreates `api` and clears its RAM key** — run
  `key set` again after such a change.
- `--live` and `--gmail` are independent overlays and can be combined:
  `demo --gmail --live`.
- `demo` never seeds a database that already has users, vacancies or
  applications; `--seed` / `--reset` are explicit.
- `demo --reset` recreates only the reserved demo rows in PostgreSQL; it does
  **not** delete Docker volumes.

See [README.md](README.md) for the normal launch and [demo-reference.md](demo-reference.md) for advanced options.
