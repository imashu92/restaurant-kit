#!/bin/bash
# Installs the packed kit into a fresh copy of example/, the way a new user would, and runs a command there:
#   npm run example            starts it on http://localhost:3000
#   npm run example -- build   any script from example/package.json
set -euo pipefail
cd "$(dirname "$0")/.."
kit=$PWD
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
npm pack --silent --pack-destination "$work" >/dev/null
mkdir "$work/app"
(cd example && tar --exclude=node_modules --exclude=.next -cf - .) | tar -xf - -C "$work/app"
cd "$work/app"
npm pkg set "dependencies.restaurant-kit=file:$(ls "$work"/restaurant-kit-*.tgz)"
npm install --no-audit --no-fund --silent
for script in "${@:-dev}"; do npm run "$script"; done
