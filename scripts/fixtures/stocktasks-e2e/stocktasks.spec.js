import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const personas = JSON.parse(readFileSync(process.env.STARTER_E2E_PERSONAS, 'utf8'))
async function login(page, name) {
  await page.goto('/'); await page.getByPlaceholder('请输入用户名').fill(personas.usernames[name])
  await page.getByPlaceholder('请输入密码', { exact: true }).fill(personas.password)
  await page.getByRole('button', { name: /登\s*录/ }).click()
  await expect(page.getByRole('heading', { name: '工作台' })).toBeVisible()
}
async function token(request, name) {
  const response = await request.post('/api/base/login', { data: { username: personas.usernames[name], password: personas.password } })
  expect(response.status()).toBe(200); const body = await response.json(); expect(body.code).toBe(0); return body.data.token
}
test('module contribution discovers stocktasks; explicit command grant preserves owner and read-only ceilings', async ({ page, browser }) => {
  await login(page, 'alice')
  await page.getByRole('navigation', { name: '业务导航' }).getByRole('link', { name: '库存任务管理' }).click()
  const endpoint = '/api/starter/tenants/alpha/stocktasks'
  const alice = await token(page.request, 'alice'), bob = await token(page.request, 'bob')
  const foreign = await page.request.post(endpoint, { headers: { 'x-token': bob }, data: { stock: 21, enabled: false } })
  expect(foreign.status()).toBe(200)
  await page.getByRole('button', { name: '新建库存任务' }).click()
  await page.getByRole('dialog').getByRole('spinbutton', { name: '库存量' }).fill('9')
  const created = page.waitForResponse((response) => response.request().method() === 'POST' && response.url().endsWith('/stocktasks'))
  await page.getByRole('dialog').getByRole('button', { name: '保存' }).click()
  const record = (await (await created).json()).data
  const row = page.getByRole('row').filter({ has: page.getByRole('cell', { name: '9', exact: true }) })
  await expect(row).toBeVisible(); await expect(page.getByRole('cell', { name: '21', exact: true })).toHaveCount(0)
  await expect(row.getByRole('button', { name: '启用库存任务', exact: true })).toBeDisabled()
  expect((await page.request.post(endpoint + '/' + record.id + '/activate', { headers: { 'x-token': alice }, data: { version: record.version } })).status()).toBe(403)
  const operator = await token(page.request, 'operator'), headers = { 'x-token': operator }, access = '/api/starter/tenants/alpha/access'
  const roles = (await (await page.request.get(access + '/roles', { headers })).json()).data
  const role = roles.roles.find((value) => value.name === 'Business ' + personas.subjects.alice)
  expect(role).toBeTruthy()
  const change = { kind: 'role', expectedRevision: roles.namespace.revision, role: { id: role.id, name: role.name, description: role.description, administrative: role.administrative, enabled: role.enabled, version: role.version, permissions: { ...role.permissions, 'stocktasks.activate': 'own' } } }
  const preview = await page.request.post(access + '/roles/preview', { headers, data: change }); expect(preview.status()).toBe(200)
  const applied = await page.request.patch(access + '/roles/' + role.id, { headers, data: { ...change, previewHash: (await preview.json()).data.previewHash } }); expect(applied.status()).toBe(200)
  await page.getByRole('button', { name: '刷新权限', exact: true }).click()
  await row.getByRole('button', { name: '启用库存任务', exact: true }).click()
  await expect(row.getByRole('cell', { name: 'true', exact: true })).toBeVisible()
  expect((await page.request.post(endpoint + '/' + record.id + '/activate', { headers: { 'x-token': alice }, data: { version: record.version } })).status()).toBe(409)
  const context = await browser.newContext({ baseURL: new URL(page.url()).origin }), reader = await context.newPage()
  try {
    await login(reader, 'reader'); await reader.getByRole('navigation', { name: '业务导航' }).getByRole('link', { name: '库存任务管理' }).click()
    await expect(reader.getByRole('button', { name: '新建库存任务' })).toBeDisabled()
    await expect(reader.getByRole('button', { name: '启用库存任务', exact: true }).first()).toBeDisabled()
    const readerToken = await token(reader.request, 'reader')
    expect((await reader.request.post(endpoint + '/' + record.id + '/activate', { headers: { 'x-token': readerToken }, data: { version: record.version + 1 } })).status()).toBe(403)
  } finally { await context.close() }
})
