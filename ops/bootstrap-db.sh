#!/bin/sh
set -eu

DB_PATH=/app/data/workout.db

if [ -e "$DB_PATH" ] || [ -e "$DB_PATH-wal" ] || [ -e "$DB_PATH-shm" ]; then
  echo "Refusing bootstrap: an existing SQLite database or WAL sidecar was found at /app/data." >&2
  echo "This command is only for a genuinely empty volume; it never replaces existing data." >&2
  exit 1
fi

mkdir -p /app/data
npm run db:push -- --force
npm run db:seed
chown -R 1001:1001 /app/data
echo "Database bootstrapped and seeded at $DB_PATH"
