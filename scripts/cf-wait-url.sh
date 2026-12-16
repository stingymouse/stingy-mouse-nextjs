#!/usr/bin/env bash
#
# Waits until a URL responds successfully (HTTP 2xx/3xx), then exits 0.
# Used by the Cloudflare Workers Builds workflow to wait for Worker Preview
# or production URLs to come up after a build/deploy.
#
# Usage:
#   scripts/cf-wait-url.sh --url <https://...> [--timeout-sec 1200] [--poll-sec 30]
#
# Exit codes: 0 = URL reachable, 1 = timeout or bad arguments.

set -euo pipefail

URL=""
TIMEOUT_SEC=1200
POLL_SEC=30

while [[ $# -gt 0 ]]; do
  case "$1" in
    --url) URL="${2:-}"; shift 2 ;;
    --timeout-sec) TIMEOUT_SEC="${2:-}"; shift 2 ;;
    --poll-sec) POLL_SEC="${2:-}"; shift 2 ;;
    *)
      echo "Unknown argument: $1" >&2
      exit 1
      ;;
  esac
done

if [[ -z "$URL" ]]; then
  echo "Usage: $0 --url <https://...> [--timeout-sec N] [--poll-sec N]" >&2
  exit 1
fi

DEADLINE=$(( $(date +%s) + TIMEOUT_SEC ))

while true; do
  NOW=$(date +%s)
  if [[ "$NOW" -ge "$DEADLINE" ]]; then
    echo "Timed out after ${TIMEOUT_SEC}s waiting for ${URL} to respond." >&2
    exit 1
  fi

  CODE=$(curl -s -o /dev/null -w '%{http_code}' -L --max-time 30 "$URL") || CODE=000
  if [[ "$CODE" =~ ^[23] ]]; then
    echo "URL is live (HTTP ${CODE}): ${URL}" >&2
    exit 0
  fi

  echo "${URL} returned HTTP ${CODE}; waiting..." >&2
  sleep "$POLL_SEC"
done