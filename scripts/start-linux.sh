#!/usr/bin/env bash
# Builds and starts Prelegal in Docker. The database is recreated on every start.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose up --build -d
echo "Prelegal is running at http://localhost:8000"
