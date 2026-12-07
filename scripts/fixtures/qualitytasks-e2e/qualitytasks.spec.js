import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const personas = JSON.parse(readFileSync(process.env.STARTER_E2E_PERSONAS, 'utf8'))
const nameLabel = '任务的完整业务名称与编号说明（必填）'
const statusLabel = '当前任务的处理状态与异常说明'
async function login(page, user = 'alice') {
  await page.goto('/#/starter/qualitytasks')
  await page.getByPlaceholder('请输入用户名').fill(personas.usernames[user])
  await page.getByPlaceholder('请输入密码', { exact: true }).fill(personas.password)
  await page.getByRole('button', { name: /登\s*录/ }).click()
  await expect(page.getByRole('heading', { name: '产品质量任务管理' })).toBeVisible()
}
async function create(page) {
  await page.getByRole('button', { name: '新建产品质量任务' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: nameLabel }).fill('质量任务编号 Q-006')
  const response = page.waitForResponse((res) => res.request().method() === 'POST' && res.url().endsWith('/qualitytasks'))
  await dialog.getByRole('button', { name: '保存', exact: true }).click()
  const result = await response
  expect(result.status()).toBe(200)
  await expect(dialog).not.toBeVisible()
  return (await result.json()).data
}
for (const width of [320, 390, 1280]) test(`untouched generated long labels and declared captions at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 900 })
  await login(page)
  const record = await create(page)
  await expect(page.getByRole('cell', { name: '待处理 & "复核"', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '编辑', exact: true }).click()
  const dialog = page.getByRole('dialog')
  const combo = dialog.getByRole('combobox', { name: statusLabel })
  await combo.press('Enter')
  await page.getByRole('option', { name: '已关闭 / 完成', exact: true }).click()
  const geometry = await dialog.evaluate((el) => {
    const bounds = (node) => { const r = node.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, width: r.width, height: r.height } }
    return { viewport: innerWidth, dialog: bounds(el), labels: [...el.querySelectorAll('label')].map((label) => ({ text: label.textContent, font: getComputedStyle(label).fontSize, box: bounds(label) })), controls: [...el.querySelectorAll('input,button,[role="switch"]')].map(bounds) }
  })
  expect(geometry.dialog.width).toBeLessThanOrEqual(width)
  expect(geometry.dialog.x).toBeGreaterThanOrEqual(0)
  for (const label of geometry.labels) expect(label.box.right).toBeLessThanOrEqual(width)
  await info.attach('geometry-normal-text-size', { body: JSON.stringify(geometry), contentType: 'application/json' })
  await page.screenshot({ path: info.outputPath('long-label-form.png'), fullPage: true })
  const response = page.waitForResponse((res) => res.request().method() === 'PATCH' && res.url().endsWith('/' + record.id))
  await dialog.getByRole('button', { name: '保存', exact: true }).focus()
  await page.keyboard.press('Enter')
  expect((await (await response).json()).data.status).toBe('closed')
  await expect(page.getByRole('cell', { name: '已关闭 / 完成', exact: true })).toBeVisible()
})
test('hidden detail deep link, refresh, Back, invalid IDs and dirty tenant cancellation', async ({ page }) => {
  await login(page)
  const record = await create(page)
  const detail = `/#/starter/qualitytasks/detail/${record.id}?tenant=alpha`
  await page.goto(detail)
  await expect(page.getByRole('heading', { name: '质量任务编号 Q-006' })).toBeVisible()
  const navigation = page.getByRole('navigation', { name: '业务导航' })
  await expect(navigation.getByRole('link', { name: '产品质量任务详情' })).toHaveCount(0)
  await expect(navigation.getByRole('link', { name: '产品质量任务管理' })).toHaveAttribute('aria-current', 'location')
  const breadcrumb = page.getByRole('navigation', { name: '面包屑' })
  await expect(breadcrumb.getByRole('link', { name: '产品质量任务管理' })).toBeVisible()
  await expect(breadcrumb.locator('[aria-current="page"]')).toHaveText('产品质量任务详情')
  await expect(breadcrumb.getByRole('link', { name: '产品质量任务详情' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: '质量任务编号 Q-006' })).toBeVisible()
  await page.getByRole('textbox', { name: nameLabel }).fill('尚未保存')
  await page.getByRole('combobox', { name: '当前租户' }).press('Enter')
  await page.getByRole('option', { name: 'beta', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: '继续编辑' }).click()
  await expect(page).toHaveURL(/tenant=alpha/)
  await expect(page.getByRole('textbox', { name: nameLabel })).toHaveValue('尚未保存')
  await breadcrumb.getByRole('link', { name: '产品质量任务管理' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '离开', exact: true }).click()
  await expect(page.getByRole('heading', { name: '产品质量任务管理' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading', { name: '质量任务编号 Q-006' })).toBeVisible()
  for (const suffix of ['', '/invalid']) {
    await page.goto('/#/starter/qualitytasks/detail' + suffix + '?tenant=alpha')
    await expect(page.getByRole('alert')).toContainText('任务标识缺失或格式不正确')
  }
})
test('hidden detail ownership grants no read/create permissions', async ({ page }) => {
  await login(page, 'writer')
  await expect(page.getByRole('button', { name: '新建产品质量任务' })).toBeEnabled()
  await page.goto('/#/starter/qualitytasks/detail/00000000-0000-0000-0000-000000000001?tenant=alpha')
  await expect(page.getByText('403：没有此租户的页面访问权限')).toBeVisible()
  await expect(page.getByRole('button', { name: '保存详情' })).toHaveCount(0)
})
test('fault-injected-live unknown enum stays identifiable and is never silently replaced', async ({ page }) => {
  await login(page)
  const record = await create(page)
  await page.route('**/api/starter/tenants/alpha/qualitytasks?*', async (route) => {
    const response = await route.fetch(), body = await response.json()
    body.data = body.data.map((row) => row.id === record.id ? { ...row, status: 'unexpected_key' } : row)
    await route.fulfill({ response, json: body })
  })
  await page.getByRole('button', { name: '刷新', exact: true }).click()
  await expect(page.getByRole('cell', { name: '未知当前任务的处理状态与异常说明（unexpected_key）', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '编辑', exact: true }).click()
  await expect(page.getByRole('dialog').getByText('未知当前任务的处理状态与异常说明（unexpected_key）', { exact: true }).last()).toBeVisible()
  const response = page.waitForResponse((res) => res.request().method() === 'PATCH' && res.url().endsWith('/' + record.id))
  await page.getByRole('dialog').getByRole('button', { name: '保存', exact: true }).click()
  const result = await response
  expect(result.request().postDataJSON().status).toBe('unexpected_key')
  expect(result.status()).toBe(400)
})
