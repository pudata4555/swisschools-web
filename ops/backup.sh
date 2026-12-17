#!/usr/bin/env bash
#
# Back up what it would actually take to rebuild this site.
#
# The Virtualmin backup covers mail, DNS, SSL and /home/swisschools. It does
# not cover the application, which lives under /home/administrator, and its
# database dump was effectively empty. This covers both of those gaps:
#
#   - a real dump of the swisschools database, which holds the catalogue,
#     the programme content, the editable site wording and the student data
#   - the application directory, minus the parts that are rebuilt or
#     re-downloaded (node_modules, .next, .git) and minus the secrets file
#
# Secrets are deliberately excluded. api/.env holds database credentials and
# the JWT secret; a backup that carries them turns every copy into a
# liability. Keep that file somewhere a password manager can reach.
#
# Usage:
#   ops/backup.sh            # write a backup into ~/backups
#   ops/backup.sh /some/dir  # write it somewhere else
#
set -euo pipefail

APP_DIR="/home/administrator/swisschools-web"
DEST="${1:-/home/administrator/backups}"
KEEP_DAYS=14
STAMP="$(date +%Y-%m-%d_%H%M)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

mkdir -p "$DEST"

# --- database -----------------------------------------------------------
# Credentials come from api/.env so they are never written into this script.
if [[ ! -f "$APP_DIR/api/.env" ]]; then
  echo "backup: no $APP_DIR/api/.env, cannot read the database settings" >&2
  exit 1
fi

# The line is quoted and may carry a trailing comment, so take the value from
# inside the quotes rather than everything after the first '='.
DB_LINE="$(grep -E '^[[:space:]]*DATABASE_URL=' "$APP_DIR/api/.env" | head -1)"
DB_URL="$(printf '%s' "$DB_LINE" | sed -E 's/^[[:space:]]*DATABASE_URL=//; s/^"([^"]*)".*$/\1/; s/^'\''([^'\'']*)'\''.*$/\1/; s/[[:space:]]*#.*$//')"
if [[ -z "$DB_URL" ]]; then
  echo "backup: DATABASE_URL not found in api/.env" >&2
  exit 1
fi

# mysql://user:pass@host[:port]/dbname[?socket=/path&...]
# The query string can itself contain slashes, so the database name is taken
# between the first slash after the host and the first question mark — not
# after the last slash, which lands in the socket path.
rest="${DB_URL#*://}"
creds="${rest%%@*}"
hostpart="${rest#*@}"
DB_USER="${creds%%:*}"
DB_PASS="${creds#*:}"

hostport="${hostpart%%/*}"
DB_HOST="${hostport%%:*}"
DB_PORT=""
[[ "$hostport" == *:* ]] && DB_PORT="${hostport#*:}"

dbpath="${hostpart#*/}"
DB_NAME="${dbpath%%\?*}"
QUERY=""
[[ "$dbpath" == *\?* ]] && QUERY="${dbpath#*\?}"
DB_SOCKET=""
if [[ "$QUERY" == *socket=* ]]; then
  DB_SOCKET="${QUERY#*socket=}"
  DB_SOCKET="${DB_SOCKET%%&*}"
fi

if [[ -z "$DB_NAME" ]]; then
  echo "backup: could not read the database name out of DATABASE_URL" >&2
  exit 1
fi

echo "backup: dumping database $DB_NAME"
conn=(--user="$DB_USER")
if [[ -n "$DB_SOCKET" ]]; then
  conn+=(--socket="$DB_SOCKET")
else
  conn+=(--host="$DB_HOST")
  [[ -n "$DB_PORT" ]] && conn+=(--port="$DB_PORT")
fi

MYSQL_PWD="$DB_PASS" mysqldump \
  "${conn[@]}" \
  --single-transaction --quick --default-character-set=utf8mb4 \
  --routines --events --no-tablespaces \
  "$DB_NAME" > "$WORK/$DB_NAME.sql"

rows=$(grep -c '^INSERT INTO' "$WORK/$DB_NAME.sql" || true)
if [[ "$rows" -lt 1 ]]; then
  echo "backup: the dump has no rows in it — refusing to write an empty backup" >&2
  exit 1
fi
echo "backup: dump has $rows INSERT statements"

# --- application --------------------------------------------------------
echo "backup: archiving the application"
# The --exclude flags have to come before the path, or tar ignores them.
tar -czf "$WORK/app.tar.gz" \
  --exclude='*/node_modules' \
  --exclude='*/.next' \
  --exclude='*/.git' \
  --exclude='*/api/.env' \
  --exclude='*/.env.local' \
  --exclude='*/public/media/*.mp4' \
  -C "$(dirname "$APP_DIR")" "$(basename "$APP_DIR")"

# --- one file -----------------------------------------------------------
OUT="$DEST/swisschools-$STAMP.tar.gz"
cat > "$WORK/README.txt" <<EOF
SwisSchools backup taken $STAMP on $(hostname)

  $DB_NAME.sql   full dump of the application database
  app.tar.gz     /home/administrator/swisschools-web, without node_modules,
                 .next, .git, api/.env or the banner video

Not included, on purpose:
  api/.env           database credentials and the JWT secret
  banner video       large and unchanging; keep a copy with the design assets

To restore:
  tar -xzf <this file>
  mysql -u <user> -p $DB_NAME < $DB_NAME.sql
  tar -xzf app.tar.gz -C /home/administrator
  cd /home/administrator/swisschools-web && npm install && npm run build
  cd api && npm install && npx prisma generate
  pm2 start api/ecosystem.config.cjs && pm2 start ecosystem.config.js && pm2 save
EOF

tar -czf "$OUT" -C "$WORK" "$DB_NAME.sql" app.tar.gz README.txt
echo "backup: wrote $OUT ($(du -h "$OUT" | cut -f1))"

# --- prune --------------------------------------------------------------
find "$DEST" -maxdepth 1 -name 'swisschools-*.tar.gz' -mtime "+$KEEP_DAYS" -print -delete |
  sed 's/^/backup: pruned /' || true

echo "backup: done"
