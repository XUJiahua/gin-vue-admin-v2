// Ten-field, three-group generated module: extreme values on the unmodified generated page.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
const personas = JSON.parse(readFileSync(process.env.STARTER_E2E_PERSONAS, 'utf8'))
async function login(page) {
  await page.goto('/#/starter/fieldmatrix?tenant=alpha')
  await page.getByPlaceholder('请输入用户名').fill(personas.usernames.alice)
  await page.getByPlaceholder('请输入密码', { exact: true }).fill(personas.password)
  await page.getByRole('button', { name: /登\s*录/ }).click()
  await expect(page.getByRole('heading', { name: '字段压力样例管理', exact: true })).toBeVisible()
}
const longTitle = '超长合同名称'.repeat(40).slice(0, 200)
const extreme = { title: longTitle, reference: 'X'.repeat(64), counterparty: '某某科技股份有限公司华东区域总部销售与渠道合作部门'.repeat(4).slice(0, 120), status: 'review', amount: -1000000, term: 120, renewable: false, confidential: true, summary: '第一条 合同标的。'.repeat(250).slice(0, 2000), notes: '需要提醒他人的备注。'.repeat(60).slice(0, 500) }
for (const width of [1440, 390]) test(`extreme values keep the generated list, detail and editor usable at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 900 })
  await login(page)
  const token = await page.evaluate(() => localStorage.getItem('token'))
  // Generated strings reject control characters, including embedded newlines.
  const invalid = await page.request.post('/api/starter/tenants/alpha/fieldmatrix', { headers: { 'x-token': token }, data: { ...extreme, notes: '第一行\n第二行' } })
  expect(invalid.status()).toBe(400)
  expect((await invalid.json()).error.field).toBe('notes')
  const created = await page.request.post('/api/starter/tenants/alpha/fieldmatrix', { headers: { 'x-token': token }, data: extreme })
  expect(created.status()).toBe(200)
  const record = (await created.json()).data
  await page.getByRole('button', { name: '刷新数据', exact: true }).click()
  const link = page.getByRole('link', { name: longTitle, exact: true }).filter({ visible: true })
  await expect(link).toBeVisible()
  if (width >= 1024) {
    // Name, two declared business columns and update time; integers right-aligned.
    await expect(page.getByRole('columnheader')).toHaveCount(5)
    await expect(page.getByRole('cell', { name: '-1,000,000', exact: true })).toHaveCSS('text-align', /right|end/)
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('list.png'), fullPage: true, animations: 'disabled' })
  await link.click()
  await expect(page.getByRole('heading', { name: longTitle, exact: true })).toBeVisible()
  for (const group of ['基本信息', '金额与期限', '说明']) await expect(page.getByRole('heading', { name: group, exact: true })).toBeVisible()
  await expect(page.getByText('法务审核中（等待双方确认修改意见）', { exact: true }).filter({ visible: true }).first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('detail.png'), fullPage: true, animations: 'disabled' })
  await page.getByRole('button', { name: '编辑', exact: true }).filter({ visible: true }).click()
  const dialog = page.getByRole('dialog')
  // More than eight fields: the editor spans the viewport and groups fields.
  const box = await dialog.boundingBox()
  expect(box.width).toBeGreaterThanOrEqual(width - 1)
  for (const group of ['基本信息', '金额与期限', '说明']) await expect(dialog.getByRole('group', { name: group })).toBeVisible()
  await expect(dialog.getByRole('textbox', { name: '合同摘要', exact: true })).toHaveValue(extreme.summary)
  await expect(dialog.getByRole('textbox', { name: '备注', exact: true })).toHaveValue(extreme.notes)
  await expect(dialog.getByRole('spinbutton', { name: '合同金额（元，可为负数表示退款）', exact: true })).toHaveValue('-1000000')
  await page.screenshot({ path: info.outputPath('editor.png'), animations: 'disabled' })
  await dialog.getByRole('button', { name: '取消', exact: true }).click()
  await expect(dialog).toBeHidden()
  expect((await page.request.delete(`/api/starter/tenants/alpha/fieldmatrix/${record.id}`, { headers: { 'x-token': token }, data: { version: record.version } })).status()).toBe(200)
})
