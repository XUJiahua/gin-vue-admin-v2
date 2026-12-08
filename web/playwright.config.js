import { defineConfig } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { suites, selectSuites } from '../scripts/runtime-env/suites.mjs'

for (const key of ['APPLICATION', 'ROLES', 'CUSTOMERS', 'PROVISIONING', 'ATTACHMENTS', 'MEMBERS', 'ADMIN_BOUNDARY', 'MODULE']) {
  if (process.env[`STARTER_E2E_${key}`]) throw new Error(`retired ambiguous selection STARTER_E2E_${key}; use explicit project/suite`)
}
// pnpm test:e2e has a documented app-only default; runner always supplies an explicit suite.
const [suite] = selectSuites(process.env.STARTER_E2E_SUITE || 'app')
if ((process.env.STARTER_E2E_SUITE || 'app').includes(',')) throw new Error('one Dataset per suite; use scripts/test-e2e.mjs for multiple suites')
const spec = suites[suite]
if (spec.kind !== 'dev-fixture') throw new Error('artifact suites require a verified EnvironmentDescriptor')
if (suite === 'oidc' && !process.env.STARTER_E2E_KEYCLOAK_ISSUER) throw new Error('oidc dependency missing')
if (suite !== 'oidc' && process.env.STARTER_E2E_KEYCLOAK_ISSUER) throw new Error('IdP provided to non-OIDC suite')
if (!process.env.STARTER_E2E_TARGET) throw new Error('use pnpm test:e2e or scripts/test-e2e.mjs; lifecycle is owned by the runner')
const target = JSON.parse(readFileSync(process.env.STARTER_E2E_TARGET, 'utf8'))
if (target.format !== 'starter-environment/v1' || target.mode !== 'test' || target.targetKind !== 'dev-fixture' || target.state !== 'ready') throw new Error('verified dev-fixture target required')
if (String(target.slot) !== process.env.STARTER_E2E_WEB_PORT || String(target.backendPort) !== process.env.STARTER_E2E_BACKEND_PORT) throw new Error('fixture port/descriptor mismatch')
export default defineConfig({
  testDir: './tests',
  projects: [{ name: suite, testMatch: suite === 'frontend-integration' ? ['**/application.spec.js', '**/tunnel-attribution.spec.js'] : `**/${spec.file}.spec.js` }],
  fullyParallel: false, workers: 1, retries: 0,
  use: { locale: 'zh-CN',
    baseURL: target.origins.local, headless: true,
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {},
    trace: 'retain-on-failure'
  }
})
