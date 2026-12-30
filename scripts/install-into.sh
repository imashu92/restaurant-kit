#!/bin/bash
# Puts this version of the kit into an app: npm run install-into -- ../biryani-app
# The app keeps the packed kit in vendor/, so it builds anywhere (Vercel, CI) without access to this repository,
# and stays on its version until someone runs this again.
set -euo pipefail
app=$(cd "${1:?Usage: npm run install-into -- <app folder>}" && pwd)
cd "$(dirname "$0")/.."
version=$(node -p 'require("./package.json").version')
file="restaurant-kit-$version.tgz"
if [ -f "$app/vendor/$file" ]; then
  echo "This app already has $version. Raise \"version\" in package.json first." >&2
  exit 1
fi
mkdir -p "$app/vendor"
npm pack --silent --pack-destination "$app/vendor" >/dev/null
cd "$app"
npm install --no-audit --no-fund "./vendor/$file"
find vendor -name 'restaurant-kit-*.tgz' ! -name "$file" -delete
echo "Installed restaurant-kit $version. Now run the app's checks."
