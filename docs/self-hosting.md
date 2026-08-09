# Self-hosting runbook

This is a single Next.js standalone process with SQLite behind Caddy. The
application container is not published directly; the Caddy overlay is the
only public entry point.

## Prerequisites

- Docker Engine with Compose v2.
- A DNS name pointing at the VPS, or a private DNS name reachable over the
  VPN. For public automatic HTTPS, ports 80 and 443 must reach Caddy.
- A persistent Docker volume or disk with enough room for SQLite, backups, and
  Caddy certificates.

The supported runtime is Node.js `24.18.x` / `.nvmrc` `24.18.0`. Docker builds
use `node:24.18.0-bookworm-slim` and compile `better-sqlite3` inside the Linux
build stage. Do not copy a host `node_modules` directory into the image.

## First deployment

1. Copy `.env.example` to `.env` on the deployment host. Generate a real
   secret and set the exact browser origin:

   ```sh
   cp .env.example .env
   openssl rand -base64 32
   # Put the generated value in BETTER_AUTH_SECRET.
   # Set WORKOUT_DOMAIN, BETTER_AUTH_URL, and
   # BETTER_AUTH_TRUSTED_ORIGINS to the same HTTPS origin.
   ```

   `.env` is ignored by Git. Keep it in a secret manager or a root-readable
   deployment directory; do not add credentials to this repository.

2. Build and initialize a genuinely empty volume:

   ```sh
   docker compose build app
   docker compose --profile bootstrap run --rm bootstrap
   docker compose up -d app
   ```

   The bootstrap service refuses to run if `workout.db`, `workout.db-wal`, or
   `workout.db-shm` already exists. It applies the numbered SQL migrations and
   then idempotently seeds the exercise library; it is never an upgrade command.

3. Add Caddy when the environment values are ready:

   ```sh
   docker compose -f docker-compose.yml -f docker-compose.caddy.yml up -d --build
   docker compose ps
   ```

   Only Caddy publishes ports 80/443. The app is reachable only on the
   internal Compose network at `app:3000`. Caddy stores certificates in its
   own persistent volumes.

## Public HTTPS versus VPN-only

For a public service, use a real DNS name, set `BETTER_AUTH_URL` and
`BETTER_AUTH_TRUSTED_ORIGINS` to that exact `https://...` origin, and allow only
80/443 through the VPS firewall. Caddy's hostname site activates automatic
HTTPS; do not expose the app's port 3000.

For VPN-only access, do not forward 80/443 from the WAN. Set `CADDY_BIND_IP`
to the host's WireGuard/Tailscale/private interface address, use private DNS,
and use a certificate approach appropriate for that network (Caddy internal CA
or a DNS challenge). The Better Auth URL must still exactly match what the
phone browser uses. Firewall rules are an additional control, not a
replacement for authentication.

## Backups and WAL safety

Back up before every upgrade and on a schedule (cron/systemd timer/NAS task):

```sh
mkdir -p backups
ops/backup.sh backups/workout-$(date -u +%Y%m%dT%H%M%SZ).sqlite
ops/verify-backup.sh backups/workout-YYYYMMDDTHHMMSSZ.sqlite
```

`ops/backup.sh` runs in the migrator image and uses better-sqlite3's SQLite
Online Backup API while the app may be live. This is important because the app
uses WAL mode: do not copy only `data/workout.db` while the app is writing, and
do not delete or manually combine its `-wal`/`-shm` sidecars. Store backups on a
different disk/NAS and retain more than one generation. Restrict backup files
to mode 0600 and encrypt them before sending off-host.

To restore, first verify the file and ensure the app is stopped:

```sh
ops/verify-backup.sh /secure/backups/workout.sqlite
docker compose stop app
ops/restore.sh /secure/backups/workout.sqlite --replace
docker compose up -d app
docker compose ps
```

Without `--replace`, restore refuses to touch an existing database. With the
explicit flag, it preserves the current database and its sidecars next to the
restored file as `workout.db.before-restore-*`. Review that preserved copy
before removing it. Never use `docker compose down -v` during backup, restore,
upgrade, or rollback.

## Upgrade and rollback

1. Run and verify a backup.
2. Review the release notes and make sure any future versioned database
   migration is available. Do not run the empty-volume bootstrap against a
   non-empty volume.
3. Record the current image and commit, then build the new image:

   ```sh
   docker compose images app
   docker image tag workout-personal-record:local workout-personal-record:rollback
   docker compose build app
   docker compose up -d app
   ```

   The app applies pending numbered migrations before opening its Drizzle
   connection. The standalone image includes the exact `migrations/` files;
   startup fails instead of serving against a partially migrated schema.

4. Check `docker compose ps`, the app health status, and a login/read/write
   smoke test through Caddy. Keep the backup until the new release has been
   exercised.

If the new image fails, stop the app, restore the last known-good image tag in
the Compose configuration (or rebuild the previous commit), and start it
again. Restore the database only when the failed release changed data or the
rollback version requires the previous schema. Always use the verified backup
and the explicit restore script; never replace the volume with a blind file
copy.

## Disaster recovery

1. Provision a new VPS/NAS with Docker, firewall rules, and private storage.
2. Check out the exact application commit and copy `.env` from the secret
   manager. Recreate DNS/VPN routing and Caddy's 80/443 policy.
3. Build the image and create the Compose project, but do not run bootstrap if
   a backup will be restored.
4. Run `ops/restore.sh /secure/backups/workout.sqlite` while `app` is stopped;
   use `--replace` only when a partially created destination must be replaced.
5. Start app and Caddy, verify health, authentication, recent workouts, and a
   read-only export. Keep the original backup immutable until verification is
   complete.

The recovery objective is the interval between successful backup jobs. Test a
restore on a spare volume/NAS at least once per release so that credentials,
DNS, volume permissions, and the backup itself are known to work.
