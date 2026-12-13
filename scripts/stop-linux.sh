#!/usr/bin/env bash
# Stops and removes the Prelegal container.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down
