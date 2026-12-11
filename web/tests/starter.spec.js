import { test, expect } from '@playwright/test'

// Row actions live in a per-record menu whose trigger names the record.
async function rowAction(page, name, action) {
  await expect(page.getByRole('menu').filter({ visible: true })).toHaveCount(0)
  await page.getByRole('button', { name: `“${name}”的更多操作`, exact: true }).filter({ visible: true }).click()
  await page.getByRole('menuitem', { name: action, exact: true }).filter({ visible: true }).click()
}
async function signIn(page, username, home = false) {
  await page.goto(home ? '/#/starter?tenant=alpha' : '/#/starter/projects?tenant=alpha')
  await expect(page).toHaveURL(/#\/login/)
  await page.getByPlaceholder('请输入用户名').fill(username)
  await page.getByPlaceholder('请输入密码', { exact: true }).fill((process.env.STARTER_E2E_PASSWORD || 'starter-e2e-password'))
  await page.getByRole('button', { name: /登\s*录/ }).click()
  if (home) {
    await expect(page.getByRole('combobox', { name: '当前空间', exact: true })).toHaveValue('alpha')
    await page.getByRole('navigation', { name: '业务导航' }).getByRole('link', { name: '项目管理', exact: true }).click()
  }
  await expect(page.getByRole('heading', { name: '项目管理' })).toBeVisible()
  await expect(page.getByText('暂无记录')).toBeVisible()
}

test('authenticated owner CRUD and tenant switch', async ({ page }) => {
  await signIn(page, 'alice', true)
  await expect(page.getByText('Bob private')).toHaveCount(0)
  await expect(page.getByText('Beta confidential')).toHaveCount(0)
  await page.getByRole('button', { name: '新建项目' }).click()
  await page.getByRole('dialog').getByRole('textbox').fill('Browser project')
  const created = page.waitForResponse(response => response.request().method() === 'POST' && new URL(response.url()).pathname === '/api/starter/tenants/alpha/projects')
  await page.getByRole('dialog').getByRole('button', { name: /OK|确定|确认|保存/i }).click()
  expect((await created).status()).toBe(200)
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('cell', { name: 'Browser project', exact: true })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: '已新建项目“Browser project”。' })).toBeVisible()
  await rowAction(page, 'Browser project', '编辑')
  await page.getByRole('dialog').getByRole('textbox').fill('Browser revised')
  const updated = page.waitForResponse(response => response.request().method() === 'PATCH' && new URL(response.url()).pathname.startsWith('/api/starter/tenants/alpha/projects/'))
  await page.getByRole('dialog').getByRole('button', { name: /OK|确定|确认|保存/i }).click()
  expect((await updated).status()).toBe(200)
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('cell', { name: 'Browser revised', exact: true })).toBeVisible()
  await rowAction(page, 'Browser revised', '删除')
  await expect(page.getByRole('dialog')).toContainText('Browser revised')
  await page.getByRole('dialog').getByRole('button', { name: '删除', exact: true }).click()
  await expect(page.getByText('暂无记录')).toBeVisible()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await page.getByRole('combobox', { name: '当前空间' }).selectOption('beta')
  await expect(page).toHaveURL(/[?&]tenant=beta(&|$)/)
  await page.getByRole('navigation', { name: '业务导航' }).getByRole('link', { name: '项目管理', exact: true }).click()
  await expect(page.getByRole('cell', { name: 'Beta confidential', exact: true })).toBeVisible()
  await expect(page.getByText('Bob private')).toHaveCount(0)
})

test('read-only tenant member cannot write', async ({ page, request }) => {
  const response = await request.post(`http://127.0.0.1:${process.env.STARTER_E2E_BACKEND_PORT || 18888}/base/login`, { data: { username: 'reader', password: (process.env.STARTER_E2E_PASSWORD || 'starter-e2e-password') } })
  const result = await response.json()
  expect(result.code, result.msg).toBe(0)
  await page.addInitScript((token) => localStorage.setItem('token', token), result.data.token)
  await page.goto('/#/starter/projects?tenant=alpha')
  await expect(page.getByRole('cell', { name: 'Bob private', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '新建项目' })).toBeDisabled()
  await page.getByRole('button', { name: '“Bob private”的更多操作', exact: true }).click()
  await expect(page.getByRole('menuitem', { name: '编辑', exact: true }).filter({ visible: true })).toBeDisabled()
  await expect(page.getByRole('menuitem', { name: '删除', exact: true }).filter({ visible: true })).toBeDisabled()
})

test('anonymous browser is sent to login', async ({ page }) => {
  await page.goto('/#/starter/projects?tenant=alpha')
  await expect(page).toHaveURL(/#\/login/)
})
