import { signOut, chooseLanguage } from './helpers/account.js'
// 008-B live production presentation cases; separate from the fixed business/security denominator.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const application = JSON.parse(readFileSync(new URL('../application.json', import.meta.url), 'utf8'))
const personas = JSON.parse(readFileSync(process.env.STARTER_E2E_PERSONAS, 'utf8'))
// Only the login page keeps tools in a disclosure; the application header shows them directly.
async function tools(page) {
  const disclosure = page.locator('details.starter-tools-disclosure')
  // Wait for either the login disclosure or the signed-in account button before deciding.
  await expect(disclosure.or(page.getByRole('button', { name: /^(账号|Account) / })).first()).toBeAttached()
  if (!await disclosure.count()) return
  if (await disclosure.locator('summary').isVisible() && !await disclosure.evaluate(node => node.open)) {
    await disclosure.locator('summary').focus(); await page.keyboard.press('Enter')
    await expect(disclosure).toHaveJSProperty('open', true)
  }
}
async function noNotice(page) {
  await expect(page.locator('body > div').filter({ hasText: /^本框架版权归属 北京翻转极光科技有限责任公司$/ })).toHaveCount(0)
  const shape = await page.locator('.starter-viewport').evaluate(node => ({ bottom: node.getBoundingClientRect().bottom, height: innerHeight, padding: getComputedStyle(node).paddingBottom, overflow: document.documentElement.scrollWidth > innerWidth }))
  expect(shape.bottom).toBeCloseTo(shape.height, 0); expect(shape.padding).toBe('0px'); expect(shape.overflow).toBe(false)
}
test('008-B production initial HTML and routed brand keep special text literal', async ({ browser, page, baseURL }, info) => {
  const initialContext = await browser.newContext({ javaScriptEnabled: false, locale: 'zh-CN' })
  try {
    const initialPage = await initialContext.newPage()
    const response = await initialPage.goto(new URL('/#/login', baseURL).href)
    expect(response.status()).toBe(200)
    await expect(initialPage).toHaveTitle(application.name['zh-CN'])
    const description = initialPage.locator('meta[name=description]')
    await expect(description).toHaveAttribute('content', application.subtitle['zh-CN'])
    expect(await description.evaluate(node => [...node.attributes].map(attribute => attribute.name).sort())).toEqual(['content', 'name'])
    await expect(initialPage.locator('link[rel=icon]')).toHaveAttribute('href', application.favicon || '/application-mark.svg')
    await info.attach('initial-production-brand', { body: JSON.stringify({ javascriptEnabled: false, title: await initialPage.title(), description: await description.getAttribute('content'), name: application.name }), contentType: 'application/json' })
  } finally { await initialContext.close() }
  await page.goto('/#/starter/projects?tenant=alpha')
  const languageControl = page.locator('details.starter-tools-disclosure').getByRole('combobox')
  for (const language of ['en-US', 'zh-CN']) {
    await tools(page)
    await expect(languageControl).toHaveAccessibleName(/^(语言|Language)$/)
    await languageControl.selectOption(language)
    await expect(page.locator('.starter-login-brand')).toHaveText(application.name[language])
    if (application.subtitle[language]) await expect(page.locator('.starter-login-description')).toHaveText(application.subtitle[language])
    await expect(page).toHaveTitle((language === 'en-US' ? 'Sign in' : '登录') + ' · ' + application.name[language])
  }
  await page.getByPlaceholder('请输入用户名').fill(personas.usernames.alice)
  await page.getByPlaceholder('请输入密码', { exact: true }).fill(personas.password)
  await page.getByRole('button', { name: /登\s*录/, exact: true }).click()
  await expect(page.getByRole('heading', { name: '项目管理', exact: true })).toBeVisible()
  for (const language of ['zh-CN', 'en-US']) {
    // In the application, language is chosen from the account menu.
    await chooseLanguage(page, language)
    const name = application.name[language], heading = language === 'en-US' ? 'Projects' : '项目管理'
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name, exact: true })).toBeVisible()
    await expect(page).toHaveTitle(heading + ' · ' + name)
    await page.screenshot({ path: info.outputPath('literal-brand-' + language + '.png'), fullPage: true, animations: 'disabled' })
  }
})
for (const language of ['zh-CN', 'en-US']) for (const width of [1440, 1280, 390, 320]) test(`008-B production brand and unreserved viewport ${language} at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 900 })
  const english = language === 'en-US', name = application.name[language]
  const response = await page.goto('/#/starter/projects?tenant=alpha')
  const initialHTML = await response.text()
  expect(initialHTML).toContain('<title>')
  // The initial document is zh-CN before the navigator/preference is applied.
  const initial = await page.request.get('/')
  expect(await initial.text()).toContain(application.name['zh-CN'].replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;'))
  await tools(page)
  await page.locator('select').selectOption(language)
  await expect(page.locator('.starter-login-brand')).toHaveText(name)
  if (application.subtitle[language]) await expect(page.locator('.starter-login-description')).toHaveText(application.subtitle[language])
  await expect(page).toHaveTitle((english ? 'Sign in' : '登录') + ' · ' + name)
  const favicon = page.locator('link[rel=icon]')
  await expect(favicon).toHaveAttribute('href', application.favicon || '/application-mark.svg')
  expect((await page.request.get(await favicon.getAttribute('href'))).ok()).toBe(true)
  await noNotice(page)
  await page.screenshot({ path: info.outputPath('login.png'), fullPage: true, animations: 'disabled' })
  await page.getByPlaceholder(english ? 'Enter your username' : '请输入用户名').fill(personas.usernames.alice)
  await page.getByPlaceholder(english ? 'Enter your password' : '请输入密码', { exact: true }).fill(personas.password)
  await page.getByRole('button', { name: english ? 'Sign in' : /登\s*录/, exact: true }).click()
  await expect(page.getByRole('heading', { name: english ? 'Projects' : '项目管理', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name, exact: true })).toBeVisible()
  await noNotice(page)
  for (const theme of ['light', 'dark', 'forced']) {
    await tools(page)
    if (theme === 'dark') await page.getByRole('button', { name: english ? 'Switch to dark theme' : '切换主题：使用深色', exact: true }).click()
    if (theme === 'forced') await page.emulateMedia({ forcedColors: 'active' })
    const logo = application.logo[theme === 'light' ? 'light' : 'dark']
    if (logo) {
      await expect(page.locator('.application-logo img')).toHaveAttribute('src', logo)
      await expect.poll(() => page.locator('.application-logo img').evaluate(image => image.complete && image.naturalWidth > 0)).toBe(true)
    } else await expect(page.locator('[data-application-logo=neutral]')).toBeVisible()
    const button = page.getByRole('button', { name: english ? 'About this app' : '关于应用', exact: true })
    let requests = 0
    const count = () => requests++
    page.on('request', count)
    await button.focus(); await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: english ? 'About this app' : '关于应用', exact: true })
    await expect(dialog.getByRole('heading', { name, exact: true })).toBeVisible()
    if (application.about[language]) await expect(dialog.getByText(application.about[language], { exact: true })).toBeVisible()
    await expect(dialog.locator('a')).toHaveCount(application.links.length)
    for (const link of application.links) await expect(dialog.getByRole('link', { name: link.label[language], exact: true })).toHaveAttribute('href', link.href)
    await expect(dialog.getByRole('button', { name: english ? 'Close About this app' : '关闭关于应用', exact: true })).toBeFocused()
    const region = dialog.getByRole('region')
    await region.focus(); await page.keyboard.press('End')
    await expect.poll(() => region.evaluate(node => node.scrollTop + node.clientHeight >= node.scrollHeight - 2)).toBe(true)
    await page.screenshot({ path: info.outputPath(theme + '-about.png'), fullPage: true, animations: 'disabled' })
    // Closing resumes the existing preview poll; measure About only while open.
    page.off('request', count); expect(requests).toBe(0)
    await page.keyboard.press('Escape'); await expect(button).toBeFocused()
    await noNotice(page)
  }
  await page.emulateMedia({ forcedColors: 'none' })
  await page.goto('/#/starter/customers?tenant=alpha')
  await expect(page.getByRole('heading', { name: english ? 'Customers' : '客户管理', exact: true })).toBeVisible()
  await noNotice(page)
  await tools(page)
  await signOut(page, english)
  await expect(page.getByPlaceholder(english ? 'Enter your username' : '请输入用户名')).toBeVisible()
  await noNotice(page)
})

test('008-B fault-injected-live delayed login chrome still opens the mobile language control', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 900 })
  let release
  const gate = new Promise(resolve => { release = resolve })
  await page.route('**/assets/*.js', async route => { await gate; await route.continue() })
  const requested = page.waitForRequest(request => new URL(request.url()).pathname.startsWith('/assets/') && new URL(request.url()).pathname.endsWith('.js'))
  try {
    await page.goto('/#/login', { waitUntil: 'commit' })
    await requested
    const opening = tools(page)
    // Observe the document while the actual application scripts are still held.
    await page.evaluate(() => document.readyState)
    release()
    await opening
    await expect(page.locator('details.starter-tools-disclosure')).toHaveJSProperty('open', true)
    await expect(page.locator('select')).toBeVisible()
    await page.locator('select').selectOption('en-US')
    await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible()
    await expect(page.locator('.application-name')).toHaveText(application.name['en-US'])
    await page.screenshot({ path: info.outputPath('delayed-login-language.png'), fullPage: true, animations: 'disabled' })
  } finally { release() }
})

test('008-B production local SVG sprite renders every original symbol through the public SVG use API', async ({ page }, info) => {
  await page.goto('/#/login')
  const symbols = page.locator('#application-svg-symbols symbol')
  await expect(symbols).toHaveCount(7)
  // Browser capability probe against the real production sprite, not a substitute application UI.
  const geometry = await symbols.evaluateAll(nodes => nodes.map(symbol => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('width', '48'); svg.setAttribute('height', '48'); svg.setAttribute('viewBox', symbol.getAttribute('viewBox'))
    const use = document.createElementNS(svg.namespaceURI, 'use'); use.setAttributeNS('http://www.w3.org/1999/xlink', 'href', '#' + symbol.id)
    svg.append(use); document.body.append(svg)
    const box = use.getBBox()
    return { id: symbol.id, width: box.width, height: box.height }
  }))
  for (const symbol of geometry) { expect(symbol.width).toBeGreaterThan(0); expect(symbol.height).toBeGreaterThan(0) }
  await info.attach('production-svg-rendering', { body: JSON.stringify(geometry), contentType: 'application/json' })
  await page.screenshot({ path: info.outputPath('production-svg-probe.png'), fullPage: true, animations: 'disabled' })
})

const fallbackTitle = application.logo.light || application.logo.dark
  ? '008-B fault-injected-live configured logo 404 falls back in both public consumers'
  : '008-B empty logos use the neutral mark in both public consumers'
test(fallbackTitle, async ({ page }, info) => {
  let failures = 0
  for (const path of new Set(Object.values(application.logo).filter(Boolean))) await page.route('**' + path, async route => { failures++; await route.fulfill({ status: 404, body: '' }) })
  await page.goto('/#/starter/projects?tenant=alpha')
  await expect(page.locator('[data-application-logo=neutral]')).toBeVisible()
  await expect(page.locator('.application-logo img')).toHaveCount(0)
  await page.getByPlaceholder('请输入用户名').fill(personas.usernames.alice)
  await page.getByPlaceholder('请输入密码', { exact: true }).fill(personas.password)
  await page.getByRole('button', { name: /登\s*录/ }).click()
  await expect(page.getByRole('heading', { name: '项目管理', exact: true })).toBeVisible()
  await expect(page.locator('[data-application-logo=neutral]')).toBeVisible()
  await expect(page.locator('.application-logo img')).toHaveCount(0)
  await page.getByRole('button', { name: '切换主题：使用深色', exact: true }).click()
  await expect(page.locator('[data-application-logo=neutral]')).toBeVisible()
  if (application.logo.light || application.logo.dark) expect(failures).toBeGreaterThanOrEqual(2)
  await info.attach('logo-fallback-kind', { body: JSON.stringify({ kind: failures ? 'fault-injected-live-static-404' : 'live-empty-logo', failures }), contentType: 'application/json' })
})
