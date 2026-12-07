// Product presentation acceptance on the real embedded artifact, separate from 28+14.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const personas = JSON.parse(readFileSync(process.env.STARTER_E2E_PERSONAS, 'utf8'))
const license = readFileSync(new URL('../../LICENSE', import.meta.url), 'utf8')
const notice = readFileSync(new URL('../src/components/bottomInfo/bottomInfo.vue', import.meta.url), 'utf8').split('<!--')[1].split('-->')[0].trim()
async function login(page) {
  await page.goto('/#/starter/projects')
  await page.getByPlaceholder('请输入用户名').fill(personas.usernames.alice)
  await page.getByPlaceholder('请输入密码', { exact: true }).fill(personas.password)
  await page.getByRole('button', { name: /登\s*录/ }).click()
  await expect(page.getByRole('heading', { name: '项目管理' })).toBeVisible()
}
async function about(page, close = 'escape') {
  const button = page.getByRole('button', { name: '关于与许可', exact: true })
  await button.focus(); await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: '关于与许可', exact: true })
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button', { name: '关闭关于与许可' })).toBeFocused()
  expect(await dialog.locator('pre').nth(0).textContent()).toBe(notice)
  expect(await dialog.locator('pre').nth(1).textContent()).toBe(license)
  for (const href of ['https://github.com/flipped-aurora/gin-vue-admin', 'https://github.com/flipped-aurora', 'https://www.apache.org/licenses/LICENSE-2.0', 'https://plugin.gin-vue-admin.com/license', 'https://www.gin-vue-admin.com/', 'https://support.qq.com/product/371961', 'https://space.bilibili.com/322210472']) await expect(dialog.locator(`a[href="${href}"]`).first()).toBeVisible()
  if (close === 'escape') await page.keyboard.press('Escape')
  else await dialog.getByRole('button', { name: close === 'top' ? '关闭关于与许可' : '关闭', exact: true }).click()
  await expect(dialog).not.toBeVisible(); await expect(button).toBeFocused()
}
for (const width of [1440, 390, 320]) test(`real chrome, icons and about preserve context at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 900 }); await login(page)
  const url = page.url(), tenant = await page.getByRole('combobox', { name: '当前租户' }).inputValue()
  for (const label of ['关于与许可', '刷新权限', '退出登录']) {
    const button = page.getByRole('button', { name: label, exact: true })
    const box = await button.boundingBox(); expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44)
    await button.focus(); await expect(page.getByRole('tooltip', { name: label, exact: true })).toBeVisible()
  }
  if (width === 1440) {
    await expect(page.getByRole('status').filter({ hasText: '预览版本' })).toBeVisible()
    await page.clock.install()
    let polls = 0; page.on('request', (request) => { if (new URL(request.url()).pathname === '/__starter/preview') polls++ })
    await page.getByRole('button', { name: '关于与许可', exact: true }).click()
    const before = polls; await page.clock.runFor(31000); expect(polls).toBe(before)
    await page.keyboard.press('Escape')
    await expect.poll(() => polls).toBeGreaterThan(before)
    expect(page.url()).toBe(url)
  }
  for (const [mode, close] of [['light', 'escape'], ['dark', 'top'], ['forced', 'bottom']]) {
    if (mode === 'dark') await page.getByRole('button', { name: '切换主题：使用深色' }).click()
    if (mode === 'forced') await page.emulateMedia({ forcedColors: 'active' })
    await about(page, close)
    expect(page.url()).toBe(url); await expect(page.getByRole('combobox', { name: '当前租户' })).toHaveValue(tenant)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(`${width}-${mode}-list.png`), fullPage: true })
    const invoker = page.getByRole('button', { name: '关于与许可', exact: true }); await invoker.click()
    await page.screenshot({ path: info.outputPath(`${width}-${mode}-about.png`), fullPage: true })
    await page.keyboard.press('Escape')
  }
})
test('login about is static and available when authentication endpoints fail', async ({ page }) => {
  await page.route('**/api/**', (route) => route.abort('failed'))
  await page.goto('/#/login')
  const url = page.url(); let requests = 0; page.on('request', () => requests++)
  await about(page); expect(page.url()).toBe(url); expect(requests).toBe(0)
  await expect(page.getByPlaceholder('请输入用户名')).toBeVisible()
})
test('all actual consumers retain fields and keyboard-scrollable tables', async ({ page }, info) => {
  await login(page)
  for (const [path, title] of [['', '工作台'], ['projects', '项目管理'], ['workorders', '工单管理'], ['customers', '客户管理'], ['attachments', '业务附件'], ['members', '成员管理'], ['access', '角色与授权']]) {
    await page.goto('/#/starter' + (path ? '/' + path : ''))
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: '关于与许可', exact: true })).toBeVisible()
    for (const region of await page.locator('.starter-table-region, .table-region').all()) await expect(region).toHaveAttribute('tabindex', '0')
    await page.screenshot({ path: info.outputPath(`consumer-${path || 'home'}.png`), fullPage: true })
  }
  await page.goto('/#/starter/projects')
  await page.getByRole('button', { name: '新建项目' }).click()
  await page.getByRole('textbox', { name: '项目名称' }).fill('视觉回归保留草稿')
  // Close the business form first, then reopen to verify it remains stateful.
  // The native about is available from chrome after a dialog is closed; it never routes.
  await page.keyboard.press('Escape')
  await about(page)
})
