// Additional mocked presentation coverage; original69 discovery remains frozen.
import { test, expect } from '@playwright/test'
const me = { principal: { subject: 'gva:alice' }, memberships: ['alpha', 'beta'].map((tenantId) => ({ tenantId, readScope: 'own', writeScope: 'own' })) }
const effective = (tenantId, actions) => ({ namespace: { id: `tenant:${tenantId}`, kind: 'tenant', tenantId }, membership: { enabled: true, readScope: 'own', writeScope: 'own' }, permissions: {}, profiles: [], actions })
const dataActions = Object.fromEntries(['projects', 'customers', 'attachments', 'workorders'].map((id) => [id, { read: 'own', create: 'own', update: 'own', delete: 'own' }]))
const caps = { format: 'starter-capabilities/v3', fingerprint: 'fixture-effective-actions', namespaces: [effective('alpha', { ...dataActions, members: { read: 'tenant', manage: 'tenant' } }), effective('beta', dataActions)], memberManagement: true, attachments: true, customers: true, managedTenants: ['alpha'], enabledModules: ['projects', 'customers', 'attachments', 'members', 'workorders'] }
async function context(page) {
  await page.route('**/api/starter/me', (route) => route.fulfill({ json: { code: 0, data: me } }))
  await page.route('**/api/starter/capabilities', (route) => route.fulfill({ json: { code: 0, data: caps } }))
  await page.route('**/api/starter/tenants/**', (route) => route.fulfill({ json: { code: 0, data: [], meta: { limit: 20, offset: 0, hasMore: false } } }))
}

test('tabs mark only the committed full tenant location as current', async ({ page }) => {
  await context(page)
  await page.goto('/#/starter/projects?tenant=alpha')
  await expect(page.getByRole('heading', { name: '项目管理' })).toBeVisible()
  await page.goto('/#/starter/projects?tenant=beta')
  await expect(page.locator('.tenant-label')).toHaveText(/^当前租户\s*beta$/)
  const tabs = page.getByRole('navigation', { name: '已打开页面' })
  await expect(tabs.getByRole('link', { name: '项目管理', exact: true })).toHaveCount(2)
  await expect(tabs.locator('a[aria-current=page]')).toHaveCount(1)
  await expect(tabs.locator('a[aria-current=page]')).toHaveAttribute('href', /tenant=beta$/)
  await tabs.locator('a[href$="tenant=alpha"]').click()
  await expect(page.locator('.tenant-label')).toHaveText(/^当前租户\s*alpha$/)
  await expect(tabs.locator('a[aria-current=page]')).toHaveCount(1)
  await expect(tabs.locator('a[aria-current=page]')).toHaveAttribute('href', /tenant=alpha$/)
})
