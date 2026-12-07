#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
node --test scripts/preview.test.mjs
python3 scripts/module-install.test.py
bash scripts/verify-backend.sh
(
  cd web
  corepack pnpm install --frozen-lockfile
  corepack pnpm run test:state
  corepack pnpm run lint:starter
  corepack pnpm run build
  corepack pnpm run test:e2e
  STARTER_E2E_SUITE=frontend-integration corepack pnpm run test:e2e
  STARTER_E2E_SUITE=presentation corepack pnpm run test:e2e
  STARTER_E2E_SUITE=product-experience corepack pnpm run test:e2e
  STARTER_E2E_SUITE=roles corepack pnpm run test:e2e
  STARTER_E2E_SUITE=workorders corepack pnpm run test:e2e
  STARTER_E2E_SUITE=admin-boundary corepack pnpm run test:e2e
  STARTER_E2E_SUITE=members corepack pnpm run test:e2e
  STARTER_E2E_SUITE=attachments corepack pnpm run test:e2e
  STARTER_E2E_SUITE=provisioning corepack pnpm run test:e2e
  STARTER_E2E_SUITE=customers corepack pnpm run test:e2e
)
bash scripts/verify-generated.sh
