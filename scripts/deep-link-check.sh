#!/usr/bin/env bash
# Builds the production image, runs it on :8089 and checks how nginx serves /app:
# SPA deep links get index.html, hashed assets are cached for a year, /app redirects to /app/.
# Usage: scripts/deep-link-check.sh [--keep]   (--keep leaves the container running for the build smoke test)
set -euo pipefail
IMAGE=portal-test
NAME=portal-test
PORT=8089
BASE="http://localhost:$PORT"

KEEP=0; [ "${1:-}" = "--keep" ] && KEEP=1

# Registered before `docker run`: any failure removes the container; --keep only keeps it on success.
cleanup() { status=$?; if [ "$KEEP" = 0 ] || [ "$status" != 0 ]; then docker rm -f "$NAME" >/dev/null 2>&1 || true; fi; exit "$status"; }
trap cleanup EXIT

docker rm -f "$NAME" >/dev/null 2>&1 || true
docker build -t "$IMAGE" .
docker run -d --name "$NAME" -p "$PORT:80" "$IMAGE" >/dev/null

ready=0
for _ in $(seq 1 30); do if curl -sf "$BASE/app/" >/dev/null; then ready=1; break; fi; sleep 0.5; done
if [ "$ready" = 0 ]; then echo "FAIL container not ready: $BASE/app/ did not answer within 15s" >&2; docker logs "$NAME" >&2 || true; exit 1; fi

fail=0
check() { if eval "$2"; then echo "PASS $1"; else echo "FAIL $1"; fail=1; fi; }

for path in /app/me/keys /app/login /app/me/company; do
  check "$path serves index.html" "curl -s '$BASE$path' | grep -q '<div id=\"root\">'"
done
asset=$(curl -s "$BASE/app/me/keys" | grep -oE '/app/assets/[^"]+\.js' | head -1)
check "asset found in index.html ($asset)" "[ -n '$asset' ]"
check "$asset immutable cache" "curl -sI '$BASE$asset' | tr -d '\r' | grep -qi '^Cache-Control: public, max-age=31536000, immutable$'"
check "index.html no-cache" "curl -sI '$BASE/app/me/keys' | tr -d '\r' | grep -qi '^Cache-Control: no-cache$'"
check "/app -> 301 /app/" "curl -sI '$BASE/app' | tr -d '\r' | grep -q '^HTTP/1.1 301' && curl -sI '$BASE/app' | tr -d '\r' | grep -qi '^Location: /app/$'"
check "gzip_static serves .gz" "curl -sI -H 'Accept-Encoding: gzip' '$BASE$asset' | tr -d '\r' | grep -qi '^Content-Encoding: gzip$'"
exit $fail
