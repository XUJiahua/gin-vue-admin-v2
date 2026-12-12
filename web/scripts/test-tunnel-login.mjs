// Real browser/SFC/client/session and owned HTTP lifecycle, no real credentials/IdP.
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
import { nativeBrowserProcessGone } from './native-browser-process.mjs'
import { enterTunnelLogin, configureTunnelPresentation } from '../../scripts/runtime-env/tunnel-login.mjs'
import { administrator } from '../../scripts/runtime-env/tunnel-revocation.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const signal = () => { let resolve; const promise = new Promise(r => { resolve = r }); return { promise, resolve } }
async function bounded(promise) { let timer; try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(Error('owned HTTP phase did not finish')), 10000) })]) } finally { clearTimeout(timer) } }

test('account switch isolates old protected responses from actual Login provider readiness', { timeout: 60000 }, async t => {
  const output = await fs.mkdtemp(join(tmpdir(), 'starter-login-lifecycle-')); await fs.chmod(output, 0o700)
  const report = { classification: 'real browser/Login/client/session/hash router; synthetic HTTP, no real identity/IdP claim', sourceCommit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), sourceDirty: Boolean(execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' }).trim()), helperSHA256: createHash('sha256').update(await fs.readFile(join(root, '../scripts/runtime-env/tunnel-login.mjs'))).digest('hex'), sfcSHA256: createHash('sha256').update(await fs.readFile(join(root, 'src/view/login/index.vue'))).digest('hex'), observations: {}, pageErrors: [], navigations: [], cleanup: {} }
  const records = [], protectedReady = signal(), providerReady = signal(), ioErrors = []
  let vite, server, browser, context, browserPID, page, gate = false, provider, origin
  const data = {
    me: { code: 0, data: { account: { id: '00000000-0000-4000-8000-000000000003' }, tenantRoles: [], authentication: 'oidc', platformRoles: [] } },
    capabilities: { code: 0, data: { format: 'starter-capabilities/v4', fingerprint: 'synthetic-only', spaces: [], enabledModules: [] } }
  }
  function response(req, res, endpoint, status, body, hold) {
    const done = signal(), record = { endpoint, status, terminal: null, res, body: JSON.stringify(body), done: done.promise }
    records.push(record)
    res.on('finish', () => { if (!record.terminal) { record.terminal = 'finished'; done.resolve() } })
    res.on('close', () => { if (!record.terminal) { record.terminal = res.writableFinished ? 'finished' : 'closed-before-finish'; done.resolve() } })
    res.on('error', () => { ioErrors.push('owned-http-response-error') })
    res.writeHead(status, { 'content-type': 'application/json' }); res.flushHeaders()
    if (!hold) res.end(record.body)
    else if (endpoint === 'providers') { provider = record; providerReady.resolve() }
    else if (records.filter(r => ['me', 'capabilities'].includes(r.endpoint) && r.status === 401).length === 2) protectedReady.resolve()
    return record
  }
  async function release(record) {
    if (!record.terminal) record.res.end(record.body)
    await bounded(record.done)
  }
  t.after(async () => {
    try {
      if (page && !page.isClosed()) report.observations.final = await page.evaluate(() => ({ route: location.hash === '#/login' ? 'login' : location.hash === '#/starter' ? 'starter' : location.pathname === '/fixture-idp' ? 'synthetic-idp' : 'other', characterSet: document.characterSet, fixturePresent: Boolean(window.tunnelLoginFixture), loginPanel: Boolean(document.querySelector('.starter-login-panel')), headingCount: document.querySelectorAll('h1').length, session: window.tunnelLoginFixture?.snapshot() || null })).catch(() => ({ unavailable: true }))
      await Promise.all(records.map(release))
      await context?.close(); report.cleanup.contextClosed = Boolean(context)
    } finally {
      try { await browser?.close() } finally {
        try { await server?.close(); report.cleanup.browserGone = browserPID ? await nativeBrowserProcessGone(browserPID) : null } finally {
          await vite?.close(); report.cleanup.serverClosed = vite ? !vite.httpServer.listening : true
          report.cleanup.responses = records.map(({ endpoint, status, terminal }) => ({ endpoint, status, terminal }))
          report.cleanup.pendingResponses = records.filter(r => !r.terminal).length; report.cleanup.ioErrorCount = ioErrors.length
          await fs.writeFile(join(output, 'summary.json'), JSON.stringify(report, null, 2) + '\n', { mode: 0o600 })
        }
      }
    }
    assert.equal(report.cleanup.browserGone, true); assert.equal(report.cleanup.serverClosed, true); assert.equal(report.cleanup.pendingResponses, 0); assert.equal(ioErrors.length, 0)
    console.log(JSON.stringify({ ...report, privateSummary: join(output, 'summary.json') }))
  })
  const fixture = {
    name: 'finite-synthetic-login-http',
    configureServer(v) {
      v.middlewares.use((req, res, next) => {
        const path = new URL(req.url, 'http://fixture.invalid').pathname
        if (path === '/fixture-idp') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end('<!doctype html><meta charset="utf-8"><h1>合成 IdP 到达</h1>'); return }
        if (path === '/api/base/captcha') { response(req, res, 'captcha', 200, { code: 0, data: { captchaLength: 0, openCaptcha: false, picPath: '', captchaId: 'synthetic-only' } }, false); return }
        if (path === '/api/starter/auth/logout') { response(req, res, 'logout', 200, { code: 0, data: {} }, false); return }
        if (path === '/api/starter/auth/providers') { response(req, res, 'providers', 200, { code: 0, data: {providers: [{ id: 'fixture', name: '本任务 Keycloak', loginUrl: origin + '/fixture-idp' }],mode:'oidc',allowLocalPasswordLogin:false} }, gate); return }
        const endpoint = path === '/api/starter/me' ? 'me' : path === '/api/starter/capabilities' ? 'capabilities' : null
        if (!endpoint) { next(); return }
        const hasSyntheticCookie = (req.headers.cookie || '').split(';').some(s => s.trim() === 'fixture_session=synthetic-not-a-credential')
        response(req, res, endpoint, hasSyntheticCookie ? 200 : 401, hasSyntheticCookie ? data[endpoint] : { code: 7, msg: 'synthetic unauthorized' }, gate && !hasSyntheticCookie)
      })
    }
  }
  vite = await createServer({ root, configFile: false, envFile: false, cacheDir: join(output, 'vite-cache'), plugins: [fixture, vue()], resolve: { alias: { '@': join(root, 'src') } }, define: { 'import.meta.env.VITE_BASE_API': JSON.stringify('/api') }, server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false }, logLevel: 'silent' })
  await vite.listen(); const address = vite.httpServer.address(); assert.equal(address.address, '127.0.0.1'); origin = `http://127.0.0.1:${address.port}`
  server = await chromium.launchServer({ headless: true, host: '127.0.0.1', timeout: 10000, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}) }); browserPID = server.process().pid
  browser = await chromium.connect(server.wsEndpoint(), { timeout: 10000 }); report.browserVersion = browser.version()
  context = await browser.newContext({ locale: 'zh-CN' }); await context.addCookies([{ name: 'fixture_session', value: 'synthetic-not-a-credential', url: origin }]); page = await context.newPage(); page.setDefaultTimeout(10000)
  page.on('pageerror', error => report.pageErrors.push({ name: ['TypeError', 'ReferenceError', 'SyntaxError', 'Error'].includes(error.name) ? error.name : 'other', uninitialized: /before initialization|not initialized/.test(error.message), undefinedProperty: /undefined|not defined/.test(error.message), dynamicImport: /dynamically imported|module script/.test(error.message), nullProperty: /Cannot read properties of null/.test(error.message), notFunction: /is not a function/.test(error.message), stackModules: [...error.stack.matchAll(/\/(vue[^/? :]*|pinia[^/? :]*|element-plus[^/? :]*|index\.vue|app\.js|viewport\.js|presentation\.js)(?:[?:][^ )]*)?/g)].map(match => match[1]).slice(0, 8), renderInstance: /reading '(?:ce|isCE|emitsOptions|propsOptions|type)'/.test(error.message), appStore: /setBodyPrimaryColor|toggleTheme/.test(error.message) }))
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) { const current = new URL(frame.url()); report.navigations.push({ route: current.hash === '#/login' ? 'login' : current.hash === '#/starter' ? 'starter' : current.pathname === '/fixture-idp' ? 'synthetic-idp' : current.protocol === 'about:' ? 'blank' : 'other' }) } })
  const url = origin + '/tests/fixtures/tunnel-login.html'
  await page.goto(url + '#/starter'); await page.waitForFunction(() => window.tunnelLoginFixture?.snapshot().ready)
  const previousDocument = await page.evaluate(() => performance.timeOrigin), clear = context.clearCookies.bind(context), go = page.goto.bind(page)
  context.clearCookies = async (...args) => { await clear(...args); gate = true; await page.getByRole('button', { name: '请求旧账号状态', exact: true }).click(); await bounded(protectedReady.promise) }
  page.goto = async (destination, ...args) => {
    const result = await go(destination, ...args)
    if (destination !== url + '#/login') return result
    await bounded(providerReady.promise); await page.getByRole('heading', { name: '登录', exact: true }).waitFor()
    report.observations.documentSame = previousDocument === await page.evaluate(() => performance.timeOrigin)
    report.observations.loginShellPresent = await page.locator('.starter-login-panel').count() === 1
    await Promise.all(records.filter(r => ['me', 'capabilities'].includes(r.endpoint) && r.status === 401).map(release))
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)))
    report.observations.session = await page.evaluate(() => window.tunnelLoginFixture.snapshot())
    await release(provider); return result
  }
  await enterTunnelLogin(context, page, url + '#/login')
  await page.getByRole('heading', { name: '合成 IdP 到达', exact: true }).waitFor()
  report.observations.ssoReached = true
  assert.equal(report.observations.documentSame, false)
  assert.equal(report.observations.session.expired, false)
  assert.deepEqual(report.pageErrors, [])
  assert.equal(records.filter(r => r.endpoint === 'logout').length, 1)
  assert.equal(records.filter(r => r.endpoint === 'providers').length, 1)
  // Native public-origin storage in English navigator contexts; no identity/auth state.
  // Actual locale precedence is covered by existing locale units and real UI CI.
  report.presentation = []; report.presentationContextsClosed = []
  const publicOrigins = { control: 'http://control.localhost', a: 'http://edge-a.localhost', b: 'http://edge-b.localhost', idp: 'http://idp.localhost', streamA: 'http://stream-a.localhost', streamB: 'http://stream-b.localhost' }
  const documents = [...Object.entries(publicOrigins), ['other', 'http://other.localhost']]
  for (const owner of ['primary', 'administrative']) {
    const owned = await browser.newContext({ locale: 'en-US' })
    try {
      await configureTunnelPresentation(owned, publicOrigins)
      for (const [, base] of documents) await owned.route(base + '/locale-probe', route => route.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><meta charset="utf-8"><h1>公开呈现偏好测试</h1>' }))
      const probe = await owned.newPage(); probe.setDefaultTimeout(10000)
      probe.on('pageerror', () => report.pageErrors.push({ name: 'presentation-init-error' }))
      await probe.goto('about:blank') // Opaque documents must not access Starter storage.
      for (const [target, base] of documents) {
        await probe.goto(base + '/locale-probe')
        await probe.getByRole('heading', { name: '公开呈现偏好测试', exact: true }).waitFor()
        report.presentation.push({ owner, target, ...await probe.evaluate(() => ({ navigatorLanguage: navigator.language, preference: localStorage.getItem('starter.locale') })) })
      }
    } finally { await owned.close(); report.presentationContextsClosed.push(owner) }
  }
  assert.deepEqual(report.presentation.map(({ target, navigatorLanguage, preference }) => ({ target, navigatorLanguage, preference })), Array.from({ length: 2 }, () => documents.map(([target]) => ({ target, navigatorLanguage: 'en-US', preference: ['control', 'a', 'b'].includes(target) ? 'zh-CN' : null }))).flat())
  assert.deepEqual(report.presentationContextsClosed, ['primary', 'administrative'])
  // Exercise the actual role/member factory, not just its preference function.
  report.administratorSetupFailures = []
  for (const failure of ['configure', 'newPage']) {
    let child, closed = false
    const sentinel = Error('owned synthetic administrator setup failure')
    const owner = { async newContext(options) {
      child = await browser.newContext(options); child.once('close', () => { closed = true })
      if (failure === 'configure') child.addInitScript = async () => { throw sentinel }
      else child.newPage = async () => { throw sentinel }
      return child
    } }
    try {
      await assert.rejects(administrator({ browser: owner, c: { origins: publicOrigins } }), error => error === sentinel)
      assert.equal(closed, true)
      report.administratorSetupFailures.push({ failure, exactFactoryStage: true, contextClosedBeforeRejection: closed })
    } finally { await child?.close() }
  }
  assert.deepEqual(report.pageErrors, [])
})
