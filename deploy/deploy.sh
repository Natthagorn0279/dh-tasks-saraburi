#!/usr/bin/env bash
# Run on the Ubuntu server from the source folder (/opt/dh-tasks/src), never from /opt/dh-tasks/next.
# Needs Node >= 20.9 and /opt/dh-tasks/.env. Building here avoids native-binary mismatches with Windows.
set -euo pipefail
APP=/opt/dh-tasks
[ "$(pwd)" = "$APP/src" ] || { echo "run from $APP/src"; exit 1; }

# Only the base path is needed at build time; read just that line (passwords may contain shell characters).
export NEXT_PUBLIC_BASE_PATH="$(grep '^NEXT_PUBLIC_BASE_PATH=' "$APP/.env" | cut -d= -f2- || true)"

npm ci
rm -rf .next                            # a stale Turbopack cache once shipped old CSS; always build clean
npm run build                           # output: standalone
rm -rf "$APP/next"
mkdir -p "$APP/next/.next"
cp -r .next/standalone/. "$APP/next/"
cp -r .next/static "$APP/next/.next/static"
[ -d public ] && cp -r public "$APP/next/public"
ln -sfn "$APP/next" "$APP/current"

node --env-file="$APP/.env" scripts/db.mjs migrate
node --env-file="$APP/.env" scripts/db.mjs seed   # creates the first admin only if no users exist
sudo systemctl restart dh-tasks
