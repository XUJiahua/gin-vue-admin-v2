import { defineConfig } from '@playwright/test'
import { readFileSync } from 'node:fs'
const target = JSON.parse(readFileSync(process.env.STARTER_E2E_TARGET, 'utf8'))
if (process.env.STARTER_E2E_SUITE !== 'oidc-embedded' || process.env.STARTER_E2E_STRICT_TLS !== '1' || target.mode !== 'test' || target.state !== 'ready' || target.targetKind !== 'artifact' || target.tls?.state !== 'prepared' || !target.origins.local.startsWith('https://localhost:')) throw new Error('explicit owned strict TLS artifact target required')
export default defineConfig({ testDir: './tests', projects: [{ name: 'oidc-embedded', testMatch: '**/oidc.spec.js' }],
  workers: 1, fullyParallel: false, retries: 0,
  use: { locale: 'zh-CN', baseURL: target.origins.local, headless: true, trace: 'retain-on-failure' }
})
