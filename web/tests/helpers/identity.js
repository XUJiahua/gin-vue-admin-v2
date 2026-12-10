import { expect } from '@playwright/test'

export const fixturePassword = () => process.env.STARTER_E2E_PASSWORD || 'starter-e2e-password'
export const tenantBase = '/api/starter/tenants/alpha'
export async function loginToken(request, username = 'alice') {
  const response = await request.post('/api/base/login', { data: { username, password: fixturePassword() } })
  expect(response.status()).toBe(200)
  return (await response.json()).data.token
}
export async function signIn(page, username = 'alice', path = '/starter/projects?tenant=alpha') {
  await page.goto(`/#${path}`)
  await expect(page).toHaveURL(/#\/login/)
  await page.getByPlaceholder('请输入用户名').fill(username)
  await page.getByPlaceholder('请输入密码', { exact: true }).fill(fixturePassword())
  await page.getByRole('button', { name: /^登\s*录$/ }).click()
  await expect(page).not.toHaveURL(/#\/login$/)
  return { 'x-token': await page.evaluate(() => localStorage.getItem('token')) }
}
export async function json(request, path, headers, method = 'get', data, status = 200) {
  const response = await request[method](path, { headers, ...(data === undefined ? {} : { data }) })
  expect(response.status(), `${method} ${path}`).toBe(status)
  return (await response.json()).data
}
export async function createRole(request, headers, name, permissions = { 'projects.read': 'own' }) {
  return (await json(request, `${tenantBase}/roles`, headers, 'post', { name, enabled: true, permissions, reason: 'disposable browser acceptance' })).after
}
export async function freshAccount(page, headers, stem) {
  const username = `browser.${stem}.${Date.now().toString(36)}`
  const account = await json(page.request, `${tenantBase}/accounts`, headers, 'post', { username, displayName: username, email: `${username}@example.test`, temporaryPassword: fixturePassword(), reason: 'disposable browser acceptance' })
  return { ...account, username }
}
export async function addThroughUI(page, account, roleName) {
  await page.getByRole('button', { name: '添加成员', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: '添加成员', exact: true })
  await dialog.getByLabel('显示名或邮箱', { exact: true }).fill(account.email)
  await dialog.getByRole('button', { name: '搜索账号', exact: true }).click()
  await dialog.getByRole('radio').check()
  if (roleName) await dialog.getByRole('checkbox', { name: roleName, exact: true }).check()
  await dialog.getByLabel('加入原因', { exact: true }).fill('browser reviewed membership')
  return dialog
}
export const memberRow = (page, name) => page.getByRole('row').filter({ hasText: name })
export async function memberState(page, drawer, action) {
  await drawer.getByLabel('变更原因', { exact: true }).fill(`browser ${action}`)
  await drawer.getByRole('button', { name: action, exact: true }).click()
  await page.getByRole('dialog', { name: action, exact: true }).getByRole('button', { name: '确认', exact: true }).click()
}
