#!/bin/sh
set -eu

BACKUP_SCRIPT="/scripts/backup-db.sh"
# Minute past every hour to run (default :05 so it captures :00 ArmSoft syncs)
ALIGN_MINUTE="${BACKUP_ALIGN_MINUTE:-5}"

echo "[backup-loop] OnegaShop hourly backup scheduler started (max keep: ${BACKUP_MAX_KEEP:-100}, minute :$(printf '%02d' "$ALIGN_MINUTE"))"

# Wait briefly for Postgres readiness on startup
until pg_isready -h "${DATABASE_HOST:-postgres}" -p "${DATABASE_PORT:-5432}" -U "${DATABASE_USER:-postgres}" -d "${DATABASE_NAME:-onegashop}" >/dev/null 2>&1; do
  sleep 2
done

# Run an initial backup right away on container start
"$BACKUP_SCRIPT" || echo "[backup-loop] Initial backup failed; will retry on next hourly tick" >&2

# Sleep cleanly until the next :05 past every hour (e.g. 01:05, 02:05, 03:05...)
while true; do
  NOW_SEC="$(date +%s)"
  CUR_MIN="$(date +%M | sed 's/^0*//')"
  CUR_SEC="$(date +%S | sed 's/^0*//')"
  CUR_MIN="${CUR_MIN:-0}"
  CUR_SEC="${CUR_SEC:-0}"

  TARGET_OFFSET=$((ALIGN_MINUTE * 60))
  ELAPSED_IN_HOUR=$((CUR_MIN * 60 + CUR_SEC))

  if [ "$ELAPSED_IN_HOUR" -lt "$TARGET_OFFSET" ]; then
    SLEEP_SECS=$((TARGET_OFFSET - ELAPSED_IN_HOUR))
  else
    SLEEP_SECS=$((3600 - ELAPSED_IN_HOUR + TARGET_OFFSET))
  fi

  # Guard against sub-5s jitter double-runs
  if [ "$SLEEP_SECS" -lt 5 ]; then
    SLEEP_SECS=$((SLEEP_SECS + 3600))
  fi

  NEXT_RUN="$(date -d "@$((NOW_SEC + SLEEP_SECS))" -u +%Y-%m-%dT%H:%M:%SZ 2>/dev/null || echo "+${SLEEP_SECS}s")"
  echo "[backup-loop] Next scheduled backup in ${SLEEP_SECS}s (${NEXT_RUN})"

  sleep "$SLEEP_SECS"
  "$BACKUP_SCRIPT" || echo "[backup-loop] Scheduled backup failed; will retry next hour" >&2
done
