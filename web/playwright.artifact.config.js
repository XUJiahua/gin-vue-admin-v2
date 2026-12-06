import { defineConfig } from '@playwright/test'
import { readFileSync } from 'node:fs'
const target = JSON.parse(readFileSync(process.env.STARTER_E2E_TARGET, 'utf8'))
if (target.format !== 'starter-environment/v1' || target.mode !== 'test' || target.targetKind !== 'artifact' || target.state !== 'ready') throw new Error('verified owned artifact test target required')
export default defineConfig({
  testDir: './tests', projects: [{ name: 'embedded', testMatch: '**/delivery.spec.js' }],
  workers: 1, fullyParallel: false, retries: 0,
  use: { baseURL: target.origins.local, headless: true, trace: 'retain-on-failure',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {} }
})
