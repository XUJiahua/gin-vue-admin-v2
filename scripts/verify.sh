#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
setup_script="$PWD/scripts/preview-setup.mjs"
# EXIT observes the original status; commands remain under errexit (no if/|| wrapper).
active_stage=''
stage_end() {
  local status=$1
  if [[ -n "$active_stage" ]]; then
    local ended=$EPOCHREALTIME
    awk -v stage="$active_stage" -v category="$active_category" -v start="$stage_started" -v end="$ended" -v code="$status" \
      'BEGIN { printf "{\"format\":\"starter-stage/v1\",\"event\":\"end\",\"stage\":\"%s\",\"category\":\"%s\",\"startedAtEpoch\":%s,\"endedAtEpoch\":%s,\"durationMs\":%.3f,\"status\":\"%s\",\"exitCode\":%d}\n",stage,category,start,end,(end-start)*1000,code==0?"passed":"failed",code }' >&2
    active_stage=''
  fi
}
trap 'stage_end "$?"' EXIT
stage() {
  active_stage=$1 active_category=$2 stage_started=$EPOCHREALTIME
  shift 2
  printf '{"format":"starter-stage/v1","event":"start","stage":"%s","category":"%s","startedAtEpoch":%s}\n' "$active_stage" "$active_category" "$stage_started" >&2
  if [[ "${STARTER_PREVIEW_BUILD_MODE:-}" == disk ]]; then node "$setup_script" --budget-only >/dev/null; fi
  "$@"
  if [[ "${STARTER_PREVIEW_BUILD_MODE:-}" == disk ]]; then node "$setup_script" --budget-only >/dev/null; fi
  stage_end 0
}
stage preview-tests test node --test scripts/preview.test.mjs
stage module-install test python3 scripts/module-install.test.py
stage backend test bash scripts/verify-backend.sh
(
  trap 'stage_end "$?"' EXIT
  cd web
  stage frontend-install preparation corepack pnpm install --frozen-lockfile
  stage test-state test corepack pnpm run test:state
  stage lint-starter test corepack pnpm run lint:starter
  stage build preparation corepack pnpm run build
  stage e2e-app test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=frontend-integration stage e2e-frontend-integration test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=presentation stage e2e-presentation test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=roles stage e2e-roles test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=workorders stage e2e-workorders test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=admin-boundary stage e2e-admin-boundary test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=members stage e2e-members test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=attachments stage e2e-attachments test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=provisioning stage e2e-provisioning test corepack pnpm run test:e2e
  STARTER_E2E_SUITE=customers stage e2e-customers test corepack pnpm run test:e2e
)
stage generated test bash scripts/verify-generated.sh
