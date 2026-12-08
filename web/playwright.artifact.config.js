import { defineConfig } from '@playwright/test'
import { readFileSync } from 'node:fs'
const target = JSON.parse(readFileSync(process.env.STARTER_E2E_TARGET, 'utf8'))
if (target.format !== 'starter-environment/v1' || target.mode !== 'test' || target.targetKind !== 'artifact' || target.state !== 'ready') throw new Error('verified owned artifact test target required')
const suite = process.env.STARTER_E2E_SUITE
let files
if (suite === 'embedded') files = ['**/delivery.spec.js']
else if (suite === 'module-quality') files = ['**/module-quality.spec.js', '**/starter-visual.spec.js', '**/branding.spec.js']
else if (/^module:[a-z][a-z0-9]{1,30}$/.test(suite || '')) {
  files = JSON.parse(process.env.STARTER_E2E_MODULE_FILES || 'null')
  const prefix = 'modules/' + suite.slice(7) + '/'
  if (!Array.isArray(files) || !files.length || files.some((file) => !file.startsWith(prefix) || !/^[-a-z0-9]+\.spec\.js$/.test(file.slice(prefix.length)))) throw new Error('exact source-owned module spec files required')
  files = files.map((file) => '**/' + file)
} else throw new Error('explicit artifact suite required')
export default defineConfig({
  testDir: './tests', projects: [{ name: suite, testMatch: files }],
  workers: 1, fullyParallel: false, retries: 0,
  use: { locale: 'zh-CN', baseURL: target.origins.local, headless: true, trace: 'retain-on-failure',
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {} }
})
