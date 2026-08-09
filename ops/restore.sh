#!/bin/sh
set -eu

if [ "$#" -lt 1 ] || [ "$#" -gt 2 ]; then
  echo "Usage: $0 /path/to/workout-backup.sqlite [--replace]" >&2
  exit 2
fi

repo_dir=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
backup_path=$1
replace_flag=${2:-}
case "$backup_path" in
  /*) ;;
  *) backup_path="$repo_dir/$backup_path" ;;
esac

if [ ! -f "$backup_path" ]; then
  echo "Backup file not found: $backup_path" >&2
  exit 1
fi
if [ -n "$replace_flag" ] && [ "$replace_flag" != "--replace" ]; then
  echo "Only --replace is supported as the optional second argument" >&2
  exit 2
fi

cd "$repo_dir"
app_id=$(docker compose ps -q app 2>/dev/null || true)
if [ -n "$app_id" ] && [ "$(docker inspect -f '{{.State.Running}}' "$app_id")" = "true" ]; then
  echo "Refusing restore while app is running. Stop it first: docker compose stop app" >&2
  exit 1
fi

backup_dir=$(CDPATH='' cd -- "$(dirname -- "$backup_path")" && pwd -P)
backup_name=$(basename -- "$backup_path")
restore_args=""
if [ "$replace_flag" = "--replace" ]; then
  restore_args="--replace"
fi

# The helper first verifies the backup, writes a temporary database using the
# Online Backup API, then atomically installs it. Existing data is preserved
# beside the restored database when --replace is explicitly requested.
docker compose --profile ops run --rm --no-deps \
  -v "$backup_dir:/restore:ro" \
  ops sh -c "node /app/ops/sqlite-restore.mjs /restore/$backup_name /app/data/workout.db $restore_args"

echo "Restore complete. Start the app after reviewing the preserved pre-restore file, if any:"
echo "  docker compose up -d app"
