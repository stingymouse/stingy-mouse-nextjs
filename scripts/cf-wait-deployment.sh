#!/usr/bin/env bash
#
# Waits for a Cloudflare Pages deployment (created by the git integration) to
# finish building and become reachable, then prints its URL on stdout.
#
# Cloudflare Pages builds happen on Cloudflare's side (git integration); this
# script only observes the deployments REST API and the deployed URL, so no
# build toolchain is needed in CI.
#
# Usage:
#   scripts/cf-wait-deployment.sh --branch <branch> --since <ISO8601 timestamp>
#                                 [--timeout-sec 1200] [--poll-sec 30]
#
# Required environment variables:
#   CLOUDFLARE_API_TOKEN   API token with "Pages Read" permission
#   CLOUDFLARE_ACCOUNT_ID  Cloudflare account ID
#   CF_PAGES_PROJECT       Pages project name
#
# Exit codes: 0 = deployment reachable (URL printed), 1 = misconfig/failure/timeout.

set -euo pipefail

BRANCH=""
SINCE=""
TIMEOUT_SEC=1200
POLL_SEC=30

while [[ $# -gt 0 ]]; do
  case "$1" in
    --branch) BRANCH="${2:-}"; shift 2 ;;
    --since) SINCE="${2:-}"; shift 2 ;;
    --timeout-sec) TIMEOUT_SEC="${2:-}"; shift 2 ;;
    --poll-sec) POLL_SEC="${2:-}"; shift 2 ;;
    *)
      echo "Unknown argument: $1" >&2
      exit 1
      ;;
  esac
done

if [[ -z "$BRANCH" || -z "$SINCE" ]]; then
  echo "Usage: $0 --branch <branch> --since <ISO8601 timestamp> [--timeout-sec N] [--poll-sec N]" >&2
  exit 1
fi

for required in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID CF_PAGES_PROJECT; do
  if [[ -z "${!required:-}" ]]; then
    echo "Missing required environment variable: ${required}" >&2
    exit 1
  fi
done

API_URL="https://api.cloudflare.com/client/v4/accounts/${CLOUDFLARE_ACCOUNT_ID}/pages/projects/${CF_PAGES_PROJECT}/deployments?per_page=10"
PAYLOAD_FILE="$(mktemp)"
trap 'rm -f "$PAYLOAD_FILE"' EXIT

# Newest deployment on this branch created after $1; once $2 is 1, falls back
# to the newest deployment in the window on any branch (PR preview deployments
# can carry a branch label that differs from the pushed branch name).
PICK_JQ='
  [ .result[]? | select(.created_on >= $since) ] as $window
  | ($window | map(select(.branch == $branch))) as $branchMatches
  | (if ($branchMatches | length) > 0 then $branchMatches elif $allowFallback == 1 then $window else [] end)
  | sort_by(.created_on) | last // empty | .url // empty
'

# True when a deployment on this branch (created after $1) reports a failed
# build. Field names vary across API versions, so several status paths are
# probed defensively; a missing field simply never matches.
FAILED_JQ='
  [ .result[]?
    | select(.branch == $branch)
    | select(.created_on >= $since)
    | select(
        ((.latest_step.status // .latest_step.stage.status // .status // "")
          | tostring
          | test("fail|error|cancel|abort"; "i"))
      )
  ] | length > 0
'

fetch_deployments() {
  local code
  code=$(curl -s -o "$PAYLOAD_FILE" -w '%{http_code}' --max-time 30 \
    -H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}" \
    "$API_URL") || code=000

  case "$code" in
    200) return 0 ;;
    401 | 403)
      echo "Cloudflare API auth failed (HTTP ${code}). Check CLOUDFLARE_API_TOKEN (needs Pages Read permission)." >&2
      exit 1
      ;;
    404)
      echo "Pages project '${CF_PAGES_PROJECT}' not found in this account (HTTP 404). Check CF_PAGES_PROJECT and CLOUDFLARE_ACCOUNT_ID." >&2
      exit 1
      ;;
    *)
      echo "Cloudflare API returned HTTP ${code}; retrying..." >&2
      return 1
      ;;
  esac
}

DEADLINE=$(( $(date +%s) + TIMEOUT_SEC ))
# PR preview deployments may only appear a few minutes after the push; only
# start accepting "any branch in window" matches after this grace period.
FALLBACK_AT=$(( $(date +%s) + 180 ))

while true; do
  NOW=$(date +%s)
  if [[ "$NOW" -ge "$DEADLINE" ]]; then
    echo "Timed out after ${TIMEOUT_SEC}s waiting for a reachable deployment of branch '${BRANCH}'." >&2
    echo "Check the Cloudflare dashboard build logs, and confirm branch build controls still auto-deploy this branch (previews behind a Cloudflare Access policy cannot be verified anonymously)." >&2
    exit 1
  fi

  if fetch_deployments; then
    if jq -e --arg branch "$BRANCH" --arg since "$SINCE" "$FAILED_JQ" "$PAYLOAD_FILE" > /dev/null; then
      echo "Cloudflare reports the latest deployment for '${BRANCH}' failed. See the project's build logs in the dashboard." >&2
      exit 1
    fi

    ALLOW_FALLBACK=0
    if [[ "$NOW" -ge "$FALLBACK_AT" ]]; then
      ALLOW_FALLBACK=1
    fi

    URL=$(jq -r --arg branch "$BRANCH" --arg since "$SINCE" --argjson allowFallback "$ALLOW_FALLBACK" "$PICK_JQ" "$PAYLOAD_FILE")

    if [[ -n "$URL" ]]; then
      CODE=$(curl -s -o /dev/null -w '%{http_code}' -L --max-time 30 "$URL") || CODE=000
      if [[ "$CODE" =~ ^[23] ]]; then
        echo "$URL"
        exit 0
      fi
      echo "Deployment ${URL} found but not reachable yet (HTTP ${CODE}); waiting..." >&2
    else
      echo "No deployment for branch '${BRANCH}' created since ${SINCE} yet; waiting..." >&2
    fi
  fi

  sleep "$POLL_SEC"
done