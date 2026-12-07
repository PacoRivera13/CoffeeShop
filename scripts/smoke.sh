#!/usr/bin/env bash
# Smoke test of a running compose stack on http://localhost:8080, normally the demo stack right after a fresh start:
#   docker compose -f docker-compose.yml -f docker-compose.demo.yml up -d --build && scripts/smoke.sh
# Waits for the API, checks the demo catalogue and the favicon, then runs the full purchase flow (npm run e2e:full) with
# the Admin from .env. Its KPI step expects the demo stock counts, so changing stock by hand makes it fail (down -v resets).
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
base_url="http://localhost:8080"
timeout_s="${SMOKE_TIMEOUT_S:-300}"
demo_products=("Chiapas Altura" "Veracruz Pluma" "Oaxaca Pluma Hidalgo" "Huehuetenango" "Yirgacheffe" "Cerrado")

fail() {
  echo "SMOKE FAILED: $*" >&2
  docker compose logs --tail=100 api worker >&2 || true
  exit 1
}

[[ -f .env ]] || fail "missing .env (cp .env.example .env)"
while IFS= read -r line || [[ -n "$line" ]]; do
  line="${line%$'\r'}"
  [[ -z "$line" || "$line" == \#* || "$line" != *=* ]] && continue
  export "${line%%=*}=${line#*=}"
done < .env
[[ -n "${Admin__Email:-}" && -n "${Admin__Password:-}" ]] || fail "set Admin__Email and Admin__Password in .env"

echo "Waiting up to ${timeout_s} s for ${base_url}/api/health..."
deadline=$((SECONDS + timeout_s))
until [[ "$(curl -s -o /dev/null -w '%{http_code}' "$base_url/api/health")" == "200" ]]; do
  (( SECONDS < deadline )) || fail "/api/health did not return 200 within ${timeout_s} s"
  sleep 3
done
echo "API is healthy."

catalog="$(curl -fsS "$base_url/api/products")" || fail "GET /api/products failed"
found=0
for name in "${demo_products[@]}"; do
  grep -qF "\"name\":\"$name\"" <<<"$catalog" && found=$((found + 1)) || echo "missing demo product: $name" >&2
done
(( found == ${#demo_products[@]} )) || fail "catalogue has $found of ${#demo_products[@]} demo products"
echo "Catalogue lists the ${#demo_products[@]} demo products."

[[ "$(curl -s -o /dev/null -w '%{http_code}' "$base_url/favicon.svg")" == "200" ]] || fail "/favicon.svg did not return 200"
echo "favicon.svg is served."

[[ -d web/node_modules ]] || fail "run 'npm ci && npm run e2e:install' in web first"
E2E_BASE_URL="$base_url" E2E_ADMIN_EMAIL="$Admin__Email" E2E_ADMIN_PASSWORD="$Admin__Password" \
  npm --prefix web run e2e:full || fail "npm run e2e:full failed"
echo "Smoke passed."
