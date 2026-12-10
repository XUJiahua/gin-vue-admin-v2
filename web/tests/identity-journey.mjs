// One browser launch, all live identity clicks and evidence. No browser installation.
import { chromium, expect } from '@playwright/test'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
const origin = process.env.STARTER_IDENTITY_URL || 'http://127.0.0.1:28187'
const credentials = JSON.parse(await readFile(process.env.STARTER_IDENTITY_CREDENTIALS, 'utf8'))
const evidence = process.env.STARTER_IDENTITY_EVIDENCE
if (!evidence) throw Error('explicit private evidence directory required')
await mkdir(evidence, { recursive: true, mode: 0o700 })
const browser = await chromium.launch(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {})
const results = [], errors = [], shots = []
const suffix = Date.now().toString(36), tenant = `journey-${suffix}`
const password = credentials.password, temporary = credentials.temporaryPassword
let admin, owner, bare, role, member
function monitor(page) { page.setDefaultTimeout(8000); page.on('pageerror', error => errors.push(error.message)); page.on('dialog', dialog => dialog.accept()) }
async function shot(page, name, width = 1440) {
  await page.setViewportSize({ width, height: width < 500 ? 1000 : 1100 })
  await page.screenshot({ path: join(evidence, `${name}-${width}.png`), fullPage: true, animations: 'disabled' })
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.el-drawer__body')].some(el => el.clientWidth && el.scrollWidth > el.clientWidth + 1))) throw Error(`horizontal overflow: ${name}/${width}`)
  shots.push(`${name}-${width}.png`)
}
async function step(name, action) {
  try { await action(); results.push({ name, passed: true }); console.log(`PASS ${name}`) }
  catch (error) {
    const pages = browser.contexts().flatMap(c => c.pages())
    const diagnostic = []
    for (const [i, p] of pages.entries()) {
      if (p.isClosed()) continue
      await p.screenshot({ path: join(evidence, `failure-${results.length}-${i}.png`), fullPage: true }).catch(() => {})
      diagnostic.push({ url: p.url(), alerts: await p.getByRole('alert').allTextContents(), buttons: await p.getByRole('button').allTextContents() })
    }
    results.push({ name, passed: false, error: error.message, diagnostic }); console.log(`FAIL ${name}: ${error.message}`)
  }
}
async function api(token, path, method = 'GET', data, status = 200) {
  const response = await fetch(`${origin}/api${path}`, { method, headers: { 'Content-Type': 'application/json', 'x-token': token || '', Origin: origin }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) })
  const value = await response.json()
  if (response.status !== status) throw Error(`${method} ${path}: ${response.status} expected ${status}: ${value.msg || ''}`)
  return value.data
}
async function login(page, username, secret) {
  await page.goto(`${origin}/#/login`)
  await page.getByPlaceholder('请输入用户名').fill(username)
  await page.getByPlaceholder('请输入密码', { exact: true }).fill(secret)
  await page.getByRole('button', { name: /^登\s*录$/ }).click()
  await expect(page).not.toHaveURL(/#\/login$/)
}
async function goto(page, path) {
  // Independent scenarios reload the document, avoiding abandoned editor state.
  await page.goto(`${origin}/?journey=${Date.now()}/#${path}`)
  await expect(page).toHaveURL(url => url.hash === `#${path}`)
  await page.waitForLoadState('networkidle')
}
async function account(name) {
  return api(admin.token, '/starter/platform/accounts', 'POST', { username: `${name}.${suffix}`, displayName: `${name} ${suffix}`, email: `${name}.${suffix}@example.test`, temporaryPassword: temporary, reason: 'disposable live browser acceptance' })
}
async function formal(account, name) {
  const restricted = await api('', '/base/login', 'POST', { username: `${name}.${suffix}`, password: temporary })
  await api(restricted.token, '/starter/auth/change-password', 'POST', { currentPassword: temporary, newPassword: password })
  return api('', '/base/login', 'POST', { username: `${name}.${suffix}`, password })
}
const context = await browser.newContext({ locale: 'zh-CN', viewport: { width: 1440, height: 1100 }, permissions: ['clipboard-read', 'clipboard-write'] })
const page = await context.newPage(); monitor(page)
try {
  await step('01 first password restricted and formal login', async () => {
    // Existing private previews may already have completed first-login rotation.
    const probe = await fetch(`${origin}/api/base/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: credentials.username, password }) })
    const formalAlready = probe.ok
    await login(page, credentials.username, formalAlready ? password : temporary)
    if (page.url().includes('change-password')) {
      await expect(page.getByRole('heading', { name: '首次登录，请修改临时密码' })).toBeVisible()
      await shot(page, '01-first-password')
      await page.getByLabel('当前临时密码', { exact: true }).fill(temporary)
      await page.getByLabel('新密码', { exact: true }).fill(password)
      await page.getByLabel('再次输入新密码', { exact: true }).fill(password)
      await page.getByRole('button', { name: '修改密码并重新登录' }).click()
      await expect(page).toHaveURL(/#\/login/)
      await login(page, credentials.username, password)
    }
    admin = { token: await page.evaluate(() => localStorage.getItem('token')) }
    const me = await api(admin.token, '/starter/me'); admin.id = me.account.id
    await expect(page.getByRole('combobox', { name: '当前空间' })).toHaveValue('')
    await shot(page, '01-platform')
  })
  if (!admin) {
    admin = await api('', '/base/login', 'POST', { username: credentials.username, password })
    admin.id = (await api(admin.token, '/starter/me')).account.id
    await page.evaluate(token => localStorage.setItem('token', token), admin.token)
  }
  owner = await account('owner'); bare = await account('bare')
  const ownerLogin = await formal(owner, 'owner'), bareLogin = await formal(bare, 'bare')
  await step('02 create tenant readable slug, conflict retained, detail only actions', async () => {
    await goto(page, '/starter/platform/tenants?space=platform')
    await page.getByRole('button', { name: '开租户', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: '开租户', exact: true })
    await dialog.getByLabel('显示名', { exact: true }).fill(`Journey ${suffix}`)
    await expect(dialog.getByLabel('租户 ID', { exact: true })).toHaveValue(tenant)
    await dialog.getByLabel('显示名或邮箱', { exact: true }).fill(`owner.${suffix}@example.test`)
    await dialog.getByRole('button', { name: '搜索账号', exact: true }).click()
    await dialog.getByRole('radio').first().check()
    await dialog.getByLabel('创建原因', { exact: true }).fill('browser create slug tenant')
    await dialog.getByRole('button', { name: '创建租户', exact: true }).click()
    await expect(dialog).toBeHidden()
    const row = page.getByRole('row').filter({ hasText: `Journey ${suffix}` })
    await expect(row.getByRole('button')).toHaveCount(1)
    await expect(row).not.toContainText(tenant)
    await row.getByRole('button', { name: '租户详情' }).click()
    const drawer = page.getByRole('dialog', { name: '租户详情', exact: true })
    await expect(drawer.getByRole('button', { name: '复制租户 ID' })).toBeVisible()
    await expect(drawer.getByRole('button', { name: '将自己加入租户' })).toBeVisible()
    await shot(page, '02-tenant-detail')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: '开租户', exact: true }).click()
    await dialog.getByLabel('显示名', { exact: true }).fill('Conflicting retained form')
    await dialog.getByLabel('租户 ID', { exact: true }).fill(tenant)
    await dialog.getByLabel('显示名或邮箱', { exact: true }).fill(`owner.${suffix}@example.test`)
    await dialog.getByRole('button', { name: '搜索账号', exact: true }).click()
    await dialog.getByRole('radio').first().check()
    await dialog.getByLabel('创建原因', { exact: true }).fill('slug conflict retains form')
    await dialog.getByRole('button', { name: '创建租户', exact: true }).click()
    await expect(dialog.getByRole('alert')).toContainText('租户 ID 已被使用')
    await expect(dialog.getByLabel('显示名', { exact: true })).toHaveValue('Conflicting retained form')
    await expect(dialog.getByRole('button', { name: '采用建议' })).toBeVisible()
    await dialog.getByRole('button', { name: '采用建议' }).click()
    await expect(dialog.getByLabel('租户 ID', { exact: true })).not.toHaveValue(tenant)
    await shot(page, '02-tenant-conflict')
    await dialog.getByRole('button', { name: '取消', exact: true }).click()
  })
  // Independent setup if a selector failed; never hide a failed click result.
  try { await api(admin.token, `/starter/platform/tenants/${tenant}`) }
  catch { await api(admin.token, '/starter/platform/tenants', 'POST', { id: tenant, displayName: `Journey ${suffix}`, initialOwnerAccountId: owner.id, reason: 'independent remaining scenario setup' }) }
  await step('03 bare account copy, manual refresh and visibility membership check', async () => {
    const c = await browser.newContext({ locale: 'zh-CN' }), p = await c.newPage(); monitor(p)
    await p.goto(origin); await p.evaluate(token => localStorage.setItem('token', token), bareLogin.token)
    await goto(p, '/starter')
    await expect(p.getByText('尚未加入任何租户，请联系管理员')).toBeVisible()
    await p.getByRole('button', { name: '复制账号资料' }).click()
    await shot(p, '03-bare'); await shot(p, '03-bare', 390)
    const t = await api(admin.token, `/starter/platform/tenants/${tenant}`)
    await api(admin.token, `/starter/platform/tenants/${tenant}/members`, 'POST', { accountId: bare.id, tenantVersion: t.version, reason: 'bare account joins with no role' })
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(p.getByRole('combobox', { name: '当前空间' })).toHaveValue(tenant)
    await expect(p.getByRole('link', { name: '项目管理', exact: true })).toHaveCount(0)
    await c.close()
  })
  const oc = await browser.newContext({ locale: 'zh-CN' }), op = await oc.newPage(); monitor(op)
  await op.goto(origin); await op.evaluate(token => localStorage.setItem('token', token), ownerLogin.token)
  await step('04 matrix Chinese labels, aligned limits, preview and role create', async () => {
    await goto(op, `/starter/access?tenant=${tenant}`)
    await op.getByRole('button', { name: '新建角色', exact: true }).click()
    await op.getByLabel('角色名称', { exact: true }).fill(`Reader ${suffix}`)
    await expect(op.getByText('查看成员', { exact: true })).toBeVisible()
    await op.getByRole('combobox', { name: '项目 · 读取', exact: true }).selectOption('own')
    await op.getByLabel('变更原因', { exact: true }).fill('matrix browser')
    await shot(op, '04-matrix'); await shot(op, '04-matrix', 390)
    await op.getByRole('button', { name: '预览影响', exact: true }).click()
    await expect(op.getByRole('dialog', { name: '角色变更影响预览' })).toBeVisible()
    await op.getByRole('button', { name: '确认保存', exact: true }).click()
    await expect(op.getByRole('dialog', { name: '角色变更影响预览' })).toBeHidden()
    role = (await api(ownerLogin.token, `/starter/tenants/${tenant}/roles`)).find(r => r.name === `Reader ${suffix}`)
  })
  if (!role) role = (await api(ownerLogin.token, `/starter/tenants/${tenant}/roles`, 'POST', { name: `Reader fallback ${suffix}`, enabled: true, permissions: { 'projects.read': 'own' }, reason: 'independent remaining scenario setup' })).after
  await step('05 search and add member with role, duplicate status, member drawer preview', async () => {
    await goto(op, `/starter/members?tenant=${tenant}`)
    await op.getByRole('button', { name: '添加成员', exact: true }).click()
    const dialog = op.getByRole('dialog', { name: '添加成员', exact: true })
    await dialog.getByLabel('显示名或邮箱', { exact: true }).fill(`bare.${suffix}@example.test`)
    await dialog.getByRole('button', { name: '搜索账号', exact: true }).click()
    await expect(dialog.getByText('已在本租户（含停用成员）', { exact: true })).toBeVisible()
    await shot(op, '05-add-member'); await shot(op, '05-add-member', 390)
    await dialog.getByRole('button', { name: '新建本地账号并选择', exact: true }).click()
    const local = op.getByRole('dialog', { name: '新建本地账号', exact: true })
    await local.getByLabel('本地用户名', { exact: true }).fill(`inline.${suffix}`)
    await local.getByLabel('显示名', { exact: true }).fill(`Inline ${suffix}`)
    await local.getByLabel('邮箱（可选）', { exact: true }).fill(`inline.${suffix}@example.test`)
    await expect(local.getByLabel('临时密码', { exact: true })).toHaveAttribute('type', 'password')
    await local.getByLabel('临时密码', { exact: true }).fill(temporary)
    await local.getByLabel('创建原因', { exact: true }).fill('inline account remains bare on cancel')
    await local.getByRole('button', { name: '创建裸账号', exact: true }).click()
    await expect(local.getByRole('heading', { name: '临时密码仅显示这一次' })).toBeVisible()
    await local.getByRole('button', { name: '继续', exact: true }).click()
    await dialog.getByRole('button', { name: /^取消加入/ }).click()
    await expect(dialog).toBeHidden()
    const inline = (await api(admin.token, `/starter/platform/accounts?q=${encodeURIComponent(`inline.${suffix}@example.test`)}`)).find(a => a.email === `inline.${suffix}@example.test`)
    if (!inline?.bare) throw Error('cancelled inline account must remain bare')
    await op.getByRole('button', { name: '添加成员', exact: true }).click()
    await dialog.getByLabel('显示名或邮箱', { exact: true }).fill(`inline.${suffix}@example.test`)
    await dialog.getByRole('button', { name: '搜索账号', exact: true }).click()
    await dialog.getByRole('radio').check()
    await dialog.getByRole('checkbox', { name: role.name, exact: true }).check()
    await dialog.getByLabel('加入原因', { exact: true }).fill('explicitly join inline account with bounded role')
    await dialog.getByRole('button', { name: '添加成员', exact: true }).click()
    await expect(dialog).toBeHidden()
    const members = await api(ownerLogin.token, `/starter/tenants/${tenant}/members`)
    member = members.find(m => m.accountId === bare.id)
    await api(ownerLogin.token, `/starter/tenants/${tenant}/members/${member.id}/assignments`, 'PUT', { roleIds: [role.id], memberVersion: member.version, assignmentVersion: member.assignmentVersion, reason: 'give explicit read role' })
    await op.getByRole('button', { name: '刷新', exact: true }).click()
    await op.getByRole('row').filter({ hasText: `bare ${suffix}` }).getByRole('button', { name: '成员详情' }).click()
    const drawer = op.getByRole('dialog', { name: '成员详情', exact: true })
    await expect(drawer.getByRole('checkbox', { name: new RegExp(role.name) })).toBeChecked()
    await drawer.getByLabel('变更原因', { exact: true }).fill('pause and restore in browser')
    await drawer.getByRole('button', { name: '停用成员', exact: true }).click()
    const pause = op.getByRole('dialog', { name: '停用成员', exact: true })
    await pause.getByRole('button', { name: '确认', exact: true }).click()
    await expect(pause).toBeHidden()
    await expect(drawer.getByRole('button', { name: '启用成员', exact: true })).toBeEnabled()
    await drawer.getByLabel('变更原因', { exact: true }).fill('restore paused assignments')
    await expect(drawer.getByLabel('变更原因', { exact: true })).toHaveValue('restore paused assignments')
    await drawer.getByRole('button', { name: '启用成员', exact: true }).click()
    await op.getByRole('dialog', { name: '启用成员', exact: true }).getByRole('button', { name: '确认', exact: true }).click()
    await expect(drawer.getByRole('checkbox', { name: new RegExp(role.name) })).toBeChecked()
    await shot(op, '05-member-detail')
  })
  await step('06 platform protection 409 handover, password one time and issuer no-delete', async () => {
    await api(admin.token, `/starter/platform/accounts/${owner.id}`, 'PATCH', { version: (await api(admin.token, `/starter/platform/accounts/${owner.id}`)).version, enabled: false, reason: 'last owner must reject' }, 409)
    await goto(page, '/starter/platform/accounts?space=platform')
    await page.getByLabel('显示名或邮箱', { exact: true }).fill(`owner.${suffix}@example.test`)
    await page.getByRole('button', { name: '搜索', exact: true }).click()
    await page.getByRole('row').filter({ hasText: `owner ${suffix}` }).getByRole('button', { name: '账号详情' }).click()
    const drawer = page.getByRole('dialog', { name: '账号详情', exact: true })
    await drawer.getByLabel('操作原因', { exact: true }).fill('test 409 handover')
    await drawer.getByRole('button', { name: '停用 Starter 访问' }).click()
    await page.getByRole('dialog', { name: '确认账号状态变更' }).getByRole('button', { name: '确认', exact: true }).click()
    await expect(drawer.getByText('请先为以下租户交接所有者：')).toBeVisible()
    await shot(page, '06-account-protection')
    await page.keyboard.press('Escape')
    await page.getByLabel('显示名或邮箱', { exact: true }).fill(`bare.${suffix}@example.test`)
    await page.getByRole('button', { name: '搜索', exact: true }).click()
    await page.getByRole('row').filter({ hasText: `bare ${suffix}` }).getByRole('button', { name: '账号详情' }).click()
    await drawer.getByLabel('操作原因', { exact: true }).fill('one time temporary password evidence')
    await drawer.getByLabel('新临时密码', { exact: true }).fill(temporary)
    await drawer.getByRole('button', { name: '设置临时密码', exact: true }).click()
    const once = page.getByRole('dialog', { name: '临时密码仅显示这一次', exact: true })
    await expect(once.locator('code')).toHaveText(temporary)
    await expect(drawer.getByLabel('新临时密码', { exact: true })).toHaveValue('')
    await once.getByRole('button', { name: '关闭并清空', exact: true }).click()
    await expect(once).toBeHidden()
    await expect(page.locator('code').filter({ hasText: temporary })).toHaveCount(0)
  })
  await step('07 provider connection pending/failure and no save without test', async () => {
    await goto(page, '/starter/platform/providers?space=platform')
    await page.getByRole('button', { name: '新增身份提供方' }).click()
    const drawer = page.getByRole('dialog', { name: '身份提供方配置' })
    await drawer.getByLabel('名称', { exact: true }).fill('Rejected private provider')
    await drawer.getByLabel('Issuer', { exact: true }).fill('https://169.254.169.254')
    await drawer.getByLabel('Client ID', { exact: true }).fill('fixture')
    await drawer.getByLabel('变更原因', { exact: true }).fill('SSRF browser')
    await expect(drawer.getByRole('button', { name: '保存', exact: true })).toBeDisabled()
    await drawer.getByRole('button', { name: '测试连接', exact: true }).click()
    await expect(drawer.getByRole('alert')).toBeVisible()
    await expect(drawer.getByRole('button', { name: '保存', exact: true })).toBeDisabled()
    await expect(page.getByRole('button', { name: '删除', exact: true })).toHaveCount(0)
    await shot(page, '07-provider-ssrf')
  })
  await step('08 my account real local password controls and external empty state', async () => {
    await goto(op, `/starter/account?tenant=${tenant}`)
    await expect(op.getByRole('heading', { name: '我的账号', exact: true })).toBeVisible()
    await expect(op.getByLabel('当前密码', { exact: true })).toHaveAttribute('type', 'password')
    await expect(op.getByRole('heading', { name: '添加外部登录' })).toBeVisible()
    await shot(op, '08-my-account')
  })
  await oc.close()
} finally {
  await browser.close()
  if (errors.length) results.push({ name: 'browser page errors', passed: false, error: errors.join('\n') })
  await writeFile(join(evidence, 'summary.json'), JSON.stringify({ results, errors, screenshots: shots }, null, 2), { mode: 0o600 })
  await writeFile(join(evidence, 'index.html'), '<!doctype html><meta charset="utf-8"><title>身份体系真实交互验收</title><h1>身份体系真实交互验收</h1>' + shots.map(name => `<h2>${name}</h2><a href="${name}"><img src="${name}" style="max-width:100%"></a>`).join(''), { mode: 0o600 })
  console.log(JSON.stringify({ passed: results.filter(r => r.passed).length, failed: results.filter(r => !r.passed).length, evidence }))
  if (results.some(r => !r.passed)) process.exitCode = 1
}
