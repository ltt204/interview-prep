#!/bin/sh
# Go + React app on http://localhost:8000
set -e
cd "$(dirname "$0")/frontend"
[ -d node_modules ] || npm ci
npm run build
cd ../backend
# shortcut: imports only once; after editing questions.json, delete data/aptitude.db (this also loses new answers)
[ -f data/aptitude.db ] || go run ./cmd/import -source .. -db data/aptitude.db
exec go run ./cmd/server
