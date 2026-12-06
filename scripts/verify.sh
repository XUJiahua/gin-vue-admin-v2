#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node --test scripts/preview.test.mjs
bash scripts/verify-backend.sh
(
  cd web
  pnpm install --frozen-lockfile
  pnpm run test:state
  pnpm run lint:starter
  pnpm run build
  pnpm run test:e2e
  STARTER_E2E_SUITE=frontend-integration pnpm run test:e2e
  STARTER_E2E_SUITE=roles pnpm run test:e2e
  STARTER_E2E_SUITE=workorders pnpm run test:e2e
  STARTER_E2E_SUITE=admin-boundary pnpm run test:e2e
  STARTER_E2E_SUITE=members pnpm run test:e2e
  STARTER_E2E_SUITE=attachments pnpm run test:e2e
  STARTER_E2E_SUITE=provisioning pnpm run test:e2e
  STARTER_E2E_SUITE=customers pnpm run test:e2e
)
bash scripts/verify-generated.sh
