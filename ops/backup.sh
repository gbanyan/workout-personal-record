#!/bin/sh
set -eu

repo_dir=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)
destination=${1:-"$repo_dir/backups/workout-$(date -u +%Y%m%dT%H%M%SZ).sqlite"}
case "$destination" in
  /*) ;;
  *) destination="$repo_dir/$destination" ;;
esac

if [ -e "$destination" ]; then
  echo "Refusing to overwrite existing backup: $destination" >&2
  exit 1
fi

destination_dir=$(CDPATH='' cd -- "$(dirname -- "$destination")" 2>/dev/null || true)
if [ -z "$destination_dir" ]; then
  mkdir -p -- "$(dirname -- "$destination")"
  destination_dir=$(CDPATH='' cd -- "$(dirname -- "$destination")" && pwd -P)
fi
destination_name=$(basename -- "$destination")
trap 'rm -f -- "$destination"' EXIT HUP INT TERM

cd "$repo_dir"
docker compose --profile ops run --rm --no-deps \
  -v "$destination_dir:/backup:rw" \
  ops node /app/ops/sqlite-backup.mjs "/app/data/workout.db" "/backup/$destination_name"

chmod 0600 "$destination"
trap - EXIT HUP INT TERM
echo "Backup ready: $destination"
