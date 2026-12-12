// Real Vue Router/ElementPlus component gate; synthetic state, no API/SSO.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { chromium } from '@playwright/test'
import { identity, alive } from '../../scripts/runtime-env/core.mjs'
import { expectQualityDetailReady } from '../tests/helpers/quality-detail.js'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
test('detail assertions wait for real lazy route readiness and retain duplicate rejection', { timeout: 30000 }, async t => {
  const output = await fs.mkdtemp(join(tmpdir(), 'starter-quality-navigation-')); await fs.chmod(output, 0o700)
  const report = { classification: 'real router/component; synthetic state; no API/SSO', sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), helperSHA256: createHash('sha256').update(await fs.readFile(join(root, 'tests/helpers/quality-detail.js'))).digest('hex'), cleanup: {} }
  let vite, server, browser, owner, page
  t.after(async () => {
    try { await page?.evaluate(() => window.qualityNavigationFixture?.release()) } catch { /* browser still owned below */ }
    try { await browser?.close() } finally { try { await server?.close(); report.cleanup.browser = owner ? await alive(owner) ? 'survived' : 'exited' : 'not-created' } finally { await vite?.close(); report.cleanup.fixtureServer = vite?.httpServer?.listening ? 'survived' : 'closed'; await fs.writeFile(join(output, 'summary.json'), JSON.stringify(report, null, 2), { mode: 0o600 }) } }
    assert.notEqual(report.cleanup.browser, 'survived'); assert.equal(report.cleanup.fixtureServer, 'closed')
    console.log(JSON.stringify({ ...report, privateSummary: join(output, 'summary.json') }))
  })
  vite = await createServer({ root, configFile: false, envFile: false, cacheDir: join(output, 'vite-cache'), plugins: [vue()], resolve: { alias: { '@': join(root, 'src') } }, server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false }, logLevel: 'silent' })
  await vite.listen(); const address = vite.httpServer.address(); assert.equal(address.address, '127.0.0.1')
  server = await chromium.launchServer({ headless: true, host: '127.0.0.1', timeout: 10000, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}) })
  owner = await identity(server.process().pid); assert.ok(owner); browser = await chromium.connect(server.wsEndpoint(), { timeout: 10000 }); report.browserVersion = browser.version()
  const context = await browser.newContext(); page = await context.newPage(); page.setDefaultTimeout(5000)
  await page.goto(`http://127.0.0.1:${address.port}/tests/fixtures/quality-navigation.html`)
  await page.getByRole('button', { name: '编辑合成任务', exact: true }).click()
  await page.getByRole('button', { name: '取消', exact: true }).click()
  await page.evaluate(() => { location.hash = '/detail' })
  await page.waitForFunction(() => window.qualityNavigationFixture.requested())
  const { title, caption } = await page.evaluate(() => ({ title: window.qualityNavigationFixture.title, caption: window.qualityNavigationFixture.caption }))
  report.beforeRelease = { oldList: await page.getByRole('heading', { name: '合成任务列表', exact: true }).count(), detailHeading: await page.getByRole('heading', { name: title, exact: true }).count(), captionMatches: await page.getByRole('main').getByText(caption, { exact: true }).count() }
  let settled = false, failure
  const checking = expectQualityDetailReady(page, title, caption).catch(error => { failure = error }).finally(() => { settled = true })
  // Observation window only. It never waits out or masks a duplicate; the
  // async route remains held until after this finite verdict is recorded.
  await new Promise(resolve => setTimeout(resolve, 100))
  report.settledBeforeRouteRelease = settled; report.rejectedBeforeRouteRelease = Boolean(failure)
  await page.evaluate(() => window.qualityNavigationFixture.release()); await checking
  assert.equal(report.beforeRelease.oldList, 1); assert.equal(report.beforeRelease.detailHeading, 0)
  assert.equal(report.settledBeforeRouteRelease, false, 'detail check settled on the old pending-route view')
  assert.equal(Boolean(failure), false, 'detail check rejected a transitional old view')
  await page.evaluate(() => window.qualityNavigationFixture.duplicate())
  report.finalCaptionMatches = await page.getByRole('main').getByText(caption, { exact: true }).count()
  assert.equal(report.finalCaptionMatches, 2)
  assert.equal(await page.getByRole('main').getByRole('heading', { name: title, exact: true }).count(), 1)
  let duplicateRejected = false
  try { await expectQualityDetailReady(page, title, caption) } catch (error) { duplicateRejected = String(error).includes('strict mode violation') }
  report.finalDuplicateRejected = duplicateRejected; assert.equal(duplicateRejected, true)
  await context.close()
})
