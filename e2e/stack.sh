#!/usr/bin/env bash
# Starts or stops a throw-away Choreion stack for the end-to-end tests (#15), separate from any
# other local stack: compose project "choreion-e2e", its own database volume and port.
#   ./stack.sh up     build the images from this checkout and start (waits until healthy)
#   ./stack.sh down   stop and delete everything, database included
set -euo pipefail
cd "$(dirname "$0")/.."
export COMPOSE_PROJECT_NAME=choreion-e2e
export CHOREION_HTTP_PORT="${E2E_PORT:-18190}"
export CHOREION_DB_PASSWORD=e2e
export CHOREION_ADMIN_EMAIL="${E2E_ADMIN_EMAIL:-admin@e2e.local}"
export CHOREION_ADMIN_PASSWORD="${E2E_ADMIN_PASSWORD:-e2e-admin-password}"
export CHOREION_ADMIN_NAME="Ada Admin"
export CHOREION_JWT_SECRET=e2e-secret-e2e-secret-e2e-secret-e2e-secret
export CHOREION_ENCRYPTION_KEY=MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTIzNDU2Nzg5MDE=
export CHOREION_PUBLIC_URL="http://localhost:${CHOREION_HTTP_PORT}"
export CHOREION_GUIDE_URL="${E2E_GUIDE_URL:-https://docs.example.test}"
export CHOREION_IMAGE_PREFIX=choreion-e2e
# Compose would otherwise read the developer's .env as well.
ENV_FILE=(--env-file /dev/null)
case "${1:-}" in
  up) docker compose "${ENV_FILE[@]}" up --build --wait --wait-timeout 300 ;;
  down) docker compose "${ENV_FILE[@]}" down -v --remove-orphans ;;
  *) echo "usage: $0 up|down" >&2; exit 2 ;;
esac
