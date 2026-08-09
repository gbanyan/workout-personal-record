#!/bin/sh
set -eu

DB_PATH=/app/data/workout.db

if [ ! -f "$DB_PATH" ]; then
  echo "Refusing to start: $DB_PATH does not exist." >&2
  echo "For a new volume, run: docker compose --profile bootstrap run --rm bootstrap" >&2
  echo "For an existing database, restore a verified backup with ops/restore.sh." >&2
  exit 1
fi

exec node server.js
