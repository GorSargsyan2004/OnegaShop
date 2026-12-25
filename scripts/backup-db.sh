#!/bin/sh
set -eu

BACKUP_DIR="${BACKUP_DIR:-/backup}"
MAX_BACKUPS="${BACKUP_MAX_KEEP:-100}"
DB_HOST="${DATABASE_HOST:-postgres}"
DB_PORT="${DATABASE_PORT:-5432}"
DB_USER="${DATABASE_USER:-postgres}"
DB_NAME="${DATABASE_NAME:-onegashop}"
UPLOADS_DIR="${UPLOADS_DIR:-/uploads}"

mkdir -p "$BACKUP_DIR"

TS="$(date -u +%Y%m%d_%H%M%S)"
TARGET="$BACKUP_DIR/onegashop_${TS}.sql.gz"
TMP_FILE="${TARGET}.tmp"

echo "[backup] Starting PostgreSQL backup -> $TARGET"
PGPASSWORD="${DATABASE_PASSWORD}" pg_dump \
  -h "$DB_HOST" \
  -p "$DB_PORT" \
  -U "$DB_USER" \
  -d "$DB_NAME" \
  --no-owner \
  --no-acl \
  --clean \
  --if-exists \
  | gzip -9 > "$TMP_FILE"

# Verify gzip archive integrity and non-empty payload before committing atomically
if ! gzip -t "$TMP_FILE" || [ ! -s "$TMP_FILE" ]; then
  rm -f "$TMP_FILE"
  echo "[backup] ERROR: Generated backup archive failed integrity check!" >&2
  exit 1
fi

mv "$TMP_FILE" "$TARGET"
cp "$TARGET" "$BACKUP_DIR/latest.sql.gz.tmp"
mv "$BACKUP_DIR/latest.sql.gz.tmp" "$BACKUP_DIR/latest.sql.gz"

SIZE="$(du -h "$TARGET" | awk '{print $1}')"
echo "[backup] Saved $TARGET ($SIZE)"

# Also keep a fresh compressed snapshot of uploaded/mirrored media if mounted
if [ -d "$UPLOADS_DIR" ] && [ -n "$(ls -A "$UPLOADS_DIR" 2>/dev/null || true)" ]; then
  UPLOADS_TMP="$BACKUP_DIR/uploads_latest.tar.gz.tmp"
  if tar -czf "$UPLOADS_TMP" -C "$UPLOADS_DIR" . 2>/dev/null; then
    mv "$UPLOADS_TMP" "$BACKUP_DIR/uploads_latest.tar.gz"
  else
    rm -f "$UPLOADS_TMP"
  fi
fi

# Enforce strict retention cap (keep newest MAX_BACKUPS timestamped backups, delete oldest)
COUNT=0
REMOVED=0
for f in $(ls -1t "$BACKUP_DIR"/onegashop_*.sql.gz 2>/dev/null || true); do
  COUNT=$((COUNT + 1))
  if [ "$COUNT" -gt "$MAX_BACKUPS" ]; then
    rm -f "$f"
    REMOVED=$((REMOVED + 1))
  fi
done

KEPT=$((COUNT - REMOVED))
echo "[backup] Retention check complete: kept=${KEPT}/${MAX_BACKUPS}, removed=${REMOVED}"
