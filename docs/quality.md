# Reproducible quality checks

Use Node.js `24.18.0` from `.nvmrc`. A fresh local verification is:

```sh
nvm install
nvm use
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

The same sequence is available as `npm run verify`; `npm run verify:clean`
starts with `npm ci`. `npm test` uses the Node test runner through `tsx` and
passes when the repository has no test files yet, so adding a test still needs
to be part of the relevant lane's work.

`npm run clean-start` removes only `.next`, builds, and starts the production
server. It never removes `data/workout.db` or any other user data.

## Native ABI verification

The previous checkout could fail during build when host `better-sqlite3` was
compiled for Node ABI 141 while the active runtime required ABI 147. The
Dockerfile copies only `package.json`/`package-lock.json` into the dependency
stage and sets `npm_config_build_from_source=true`, so the native module is
compiled for the target Linux image and Node 24 ABI. Host `node_modules` is
ignored by Docker.

Run a container verification on the architecture used in production:

```sh
docker build --progress=plain -t workout-personal-record:verify .
docker compose --profile bootstrap run --rm bootstrap
docker compose up -d app
docker compose ps
docker inspect --format '{{json .State.Health}}' "$(docker compose ps -q app)"
docker compose logs --tail=100 app
```

The build stage applies the numbered migrations to a disposable schema-only database so Next can render
server components during `next build`; it is not copied into the runtime
image. Runtime SQLite comes only from the persistent `workout_data` volume.
For Caddy syntax and the full proxy stack, use:

```sh
docker compose -f docker-compose.yml -f docker-compose.caddy.yml config
docker compose -f docker-compose.yml -f docker-compose.caddy.yml up -d --build
```

Do not use `docker compose down -v` as a cleanup shortcut: it deletes the
persistent database volume. Stop/remove only the explicitly named test project
after first taking any data you care about through `ops/backup.sh`.
