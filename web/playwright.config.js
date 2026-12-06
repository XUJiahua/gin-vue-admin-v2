import { defineConfig } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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
process.env.STARTER_E2E_ACCESS_STATE ||= join(tmpdir(), `starter-access-${randomUUID()}.json`)
if (suite === 'provisioning') process.env.STARTER_E2E_PROVISIONING_STATE ||= join(tmpdir(), `starter-provision-${randomUUID()}.json`)
const port = Number(process.env.STARTER_E2E_BACKEND_PORT || 18888)
const webPort = Number(process.env.STARTER_E2E_WEB_PORT || 18080)
if (![port, webPort].every(p => Number.isInteger(p) && p > 1024 && p < 65536) || port === webPort) throw new Error('invalid fixture ports')
process.env.VITE_SERVER_PORT = String(port)
export default defineConfig({
  testDir: './tests',
  projects: [{ name: suite, testMatch: `**/${spec.file}.spec.js` }],
  fullyParallel: false, workers: 1, retries: 0,
  use: {
    baseURL: `http://127.0.0.1:${webPort}`, headless: true,
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {},
    trace: 'retain-on-failure'
  },
  webServer: process.env.STARTER_E2E_TARGET ? undefined : [
    { command: 'cd ../server && go run -tags=starter_e2e ./internal/starter/e2e', url: `http://127.0.0.1:${port}/health`, timeout: 180000, reuseExistingServer: false },
    { command: `corepack pnpm exec vite --host 127.0.0.1 --port ${webPort} --strictPort --mode test`, url: `http://127.0.0.1:${webPort}`, timeout: 60000, reuseExistingServer: false }
  ]
})
