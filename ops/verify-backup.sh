#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 /path/to/workout-backup.sqlite" >&2
  exit 2
fi

repo_dir=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
backup_path=$1
case "$backup_path" in
  /*) ;;
  *) backup_path="$repo_dir/$backup_path" ;;
esac

if [ ! -f "$backup_path" ]; then
  echo "Backup file not found: $backup_path" >&2
  exit 1
fi

backup_dir=$(CDPATH='' cd -- "$(dirname -- "$backup_path")" && pwd -P)
backup_name=$(basename -- "$backup_path")
cd "$repo_dir"
docker compose --profile ops run --rm --no-deps \
  -v "$backup_dir:/restore:ro" \
  ops node /app/ops/sqlite-verify.mjs "/restore/$backup_name"
