// Loaded by the existing frontend-integration entry. Actual main/router/layout,
// finite synthetic API responses only; no real OIDC/admission/CI cause claim.
import { test, expect } from '@playwright/test'
import { TunnelBrowser } from '../../scripts/runtime-env/tunnel-browser.mjs'
import { createTunnelHandlerJobs } from './fixtures/tunnel-handler-jobs.js'

const site = { id: '00000000-0000-4000-8000-000000000001', title: '有限站点归因', tenantId: 'alpha', ownerId: 'gva:boundary', enabled: true, version: 1 }
const app = { id: '00000000-0000-4000-8000-000000000002', siteId: site.id, title: '有限应用归因', tenantId: 'alpha', ownerId: 'gva:boundary', enabled: true, version: 1, publicHost: 'edge-a.boundary.test', targetURL: 'https://fixed.internal:8444' }
const me = { principal: { subject: 'gva:boundary' }, memberships: [{ tenantId: 'alpha', readScope: 'own', writeScope: 'own' }] }
const caps = { format: 'starter-capabilities/v3', fingerprint: 'finite-tunnel-attribution', namespaces: [{ namespace: { id: 'tenant:alpha', kind: 'tenant', tenantId: 'alpha' }, membership: { enabled: true, readScope: 'own', writeScope: 'own' }, permissions: {}, profiles: [], actions: { projects: { read: 'own', create: 'own' }, tunnel: { read: 'own', 'sites.read': 'own', 'agents.read': 'own', 'applications.read': 'own', 'applications.connect': 'own' } } }], enabledModules: ['projects', 'tunnel'], managedTenants: [], memberManagement: false, attachments: false, customers: false }
const envelope = data => ({ code: 0, data })
const signal = () => Promise.withResolvers()
async function finite(promise) {
  let timer
  try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(Error('named frontend schedule did not reach event')), 10000) })]) }
  finally { clearTimeout(timer) }
}
async function snapshot(page) {
  return page.evaluate(async () => {
    const { default: router } = await import('/src/router/index.js')
    const { application } = await import('/src/starter/context.js')
    const classify = value => {
      const path = String(value || '').replace(/^#/, '').split('?')[0]
      return path === '/starter/projects' ? 'projects' : /^\/starter\/tunnel\/sites\/[^/]+$/.test(path) ? 'tunnel-site' : path === '/starter' ? 'home' : path === '/login' ? 'login' : 'other'
    }
    return { hashRoute: classify(location.hash), routerCommitted: classify(router.currentRoute.value.path), applicationCommitted: classify(application.location), contextReady: application.status === 'ready' }
  })
}
async function owned(browser, baseURL, testInfo, operation) {
  const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1440, height: 1000 } }), report = { schedule: testInfo.title, classification: 'actual frontend, synthetic HTTP; not CI cause', observations: [], cleanup: {} }, jobs = createTunnelHandlerJobs(), releases = []
  let closed = false
  context.once('close', () => { closed = true })
  try {
    context.setDefaultTimeout(10000)
    await context.addInitScript(() => localStorage.setItem('starter.locale', 'zh-CN'))
    const page = await context.newPage()
    const tracked = work => r => jobs.track(() => work(r))
    const route = (pattern, work) => page.route(pattern, tracked(work))
    const contextRoute = (pattern, work) => context.route(pattern, tracked(work))
    await route('**/api/starter/me', r => r.fulfill({ json: envelope(me) }))
    await route('**/api/starter/capabilities', r => r.fulfill({ json: envelope(caps) }))
    await route('**/api/starter/tenants/**', r => {
      const path = new URL(r.request().url()).pathname
      const data = path.endsWith('/applications') ? [app] : path.endsWith('/agents') || path.endsWith('/projects') ? [] : path.endsWith('/sites/' + site.id) ? site : []
      return r.fulfill({ json: { ...envelope(data), meta: { limit: 20, offset: 0, hasMore: false } } })
    })
    const harness = Object.assign(new TunnelBrowser(), { context, page, caseKey: 'focused-frontend', c: { origins: { control: baseURL, a: 'https://' + app.publicHost } }, sites: { a: { site, applications: [{ ...app, transport: false }] } }, owned: [], events: [], responseObservers: [], coldObservations: [] })
    await operation({ context, page, harness, report, route, contextRoute, releases })
  } finally {
    try {
      for (const release of releases) release()
      await finite(jobs.join())
    } finally {
      try { await context.close() }
      finally {
        const summary = jobs.summary()
        report.cleanup.contextCloseEvent = closed; report.cleanup.pendingRouteHandlers = summary.pending; report.cleanup.rejectedRouteHandlers = summary.rejected
        report.cleanup.rejectedHandlerClasses = summary.rejectedClasses
        await testInfo.attach('finite-tunnel-attribution', { body: JSON.stringify(report, null, 2), contentType: 'application/json' })
      }
    }
    expect(closed).toBe(true); expect(report.cleanup.pendingRouteHandlers).toBe(0); expect(report.cleanup.rejectedRouteHandlers).toBe(0)
  }
}

test('TN focused held capabilities across callback projects and original site launch', async ({ browser, baseURL }, testInfo) => {
  await owned(browser, baseURL, testInfo, async ({ page, harness, report, route, contextRoute, releases }) => {
    const held = signal(), release = signal(), callbackArmed = signal()
    releases.push(release.resolve)
    await route('**/api/starter/capabilities', async r => { held.resolve(); await release.promise; await r.fulfill({ json: envelope(caps) }) })
    let postCount = 0
    await route('**/api/starter/tenants/alpha/tunnel/applications/' + app.id + '/launch', r => { postCount++; return r.fulfill({ json: envelope({ entryURL: 'https://' + app.publicHost + '/_starter/entry' }) }) })
    // A routed HTTP redirect only intercepts the first request in Playwright.
    // Keep this synthetic destination fully owned without creating a TLS server.
    const destinationRequests = []
    await contextRoute('https://' + app.publicHost + '/**', r => {
      const entry = new URL(r.request().url()).pathname === '/_starter/entry'
      destinationRequests.push(entry ? 'entry' : 'destination')
      return r.fulfill({ contentType: 'text/html; charset=utf-8', body: entry ? '<!doctype html><script>location.replace("/")</script>' : '<!doctype html><h1>合成边缘到达</h1>' })
    })
    await page.goto(baseURL + '/#/starter/projects')
    await finite(held.promise)
    const liveMe = await page.evaluate(async () => (await fetch('/api/starter/me')).status)
    expect(liveMe).toBe(200)
    report.observations.push({ phase: 'URL and independent live-me boundary', liveMe, ...await snapshot(page) })
    const goto = page.goto.bind(page), waitForURL = page.waitForURL.bind(page)
    let siteNavigations = 0
    page.goto = async (...args) => { siteNavigations++; return goto(...args) }
    page.waitForURL = (...args) => { const result = waitForURL(...args); callbackArmed.resolve(); return result }
    const launched = harness.controlCallback().then(() => harness.launch('a', false, { probe: false })).then(value => ({ status: 'fulfilled', value }), error => ({ status: 'rejected', error }))
    await finite(callbackArmed.promise)
    report.observations.push({ phase: 'callback wait armed before capabilities release', siteNavigations, ...await snapshot(page) })
    expect(siteNavigations).toBe(0)
    release.resolve()
    const result = await launched
    report.originalLaunch = { status: result.status, postCount, attribution: harness.attribution, privateErrors: harness.privateFailures }
    report.observations.push({ phase: 'both original waits settled', ...await snapshot(page) })
    if (result.status === 'rejected') throw result.error
    expect(postCount).toBe(1)
    expect(siteNavigations).toBe(1)
    await expect(result.value.getByRole('heading', { name: '合成边缘到达', exact: true })).toBeVisible()
    expect(destinationRequests).toEqual(['entry', 'destination'])
    report.syntheticDestinationRequests = destinationRequests
    expect(report.observations.at(-1).routerCommitted).toBe('tunnel-site')
  })
})

for (const status of [429, 200]) test('TN focused required projects lazy dependency ' + status, async ({ browser, baseURL }, testInfo) => {
  await owned(browser, baseURL, testInfo, async ({ page, report, route }) => {
    let requests = 0
    const received = signal()
    await route('**/src/view/starter/projects.vue*', async r => {
      const u = new URL(r.request().url())
      if (u.searchParams.has('vue')) return r.continue()
      requests++; received.resolve()
      return status === 429 ? r.fulfill({ status, contentType: 'text/plain', body: 'finite required dependency rejected' }) : r.continue()
    })
    await page.goto(baseURL + '/#/starter')
    await expect(page.getByRole('heading', { name: '工作台', exact: true })).toBeVisible()
    await page.evaluate(async () => {
      const { default: router } = await import('/src/router/index.js')
      window.finiteImportObservation = []
      router.onError(error => window.finiteImportObservation.push({ at: Date.now(), name: error.name === 'TypeError' ? 'TypeError' : 'other', dynamicImport: /dynamically imported|module script/.test(error.message) }))
    })
    const moduleResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/src/view/starter/projects.vue' && !new URL(response.url()).searchParams.has('vue')).then(response => ({ response }), error => ({ error }))
    try {
    await page.goto(baseURL + '/#/starter/projects')
    await finite(received.promise)
    const moduleResult = await moduleResponse
    if (moduleResult.error) throw moduleResult.error
    const actualStatus = moduleResult.response.status()
    let renderError
    try { await page.getByRole('button', { name: '新建项目', exact: true }).waitFor(); report.originalRender = 'fulfilled' }
    catch (error) { report.originalRender = 'rejected'; report.failureClass = error.name; renderError = error }
    finally { report.requiredModule = { label: 'actual projects route component', status, actualStatus, requests }; report.observations.push({ ...await snapshot(page), importErrors: await page.evaluate(() => window.finiteImportObservation) }) }
    expect(requests).toBe(1)
    expect(actualStatus).toBe(status)
    if (status === 429) {
      expect(renderError?.name).toBe('TimeoutError')
      await expect(page.getByRole('button', { name: '新建项目', exact: true })).toHaveCount(0)
      expect(report.observations.at(-1).routerCommitted).toBe('home')
      expect(report.observations.at(-1).applicationCommitted).toBe('home')
      expect(report.observations.at(-1).importErrors).toEqual([{ at: expect.any(Number), name: 'TypeError', dynamicImport: true }])
    } else if (renderError) throw renderError
    } finally { await moduleResponse }
  })
})
