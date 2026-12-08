import { expect } from '@playwright/test'

// Shell actions moved into an ordinary native disclosure. Authentication and
// recovery assertions remain at each caller; this helper only opens the UI.
export async function openAccount(page) {
  const trigger = page.getByRole('button', { name: /^(账号 |Account )/ })
  await expect(trigger).toBeVisible()
  if (await trigger.getAttribute('aria-expanded') !== 'true') await trigger.click()
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  return page.locator('.account-panel')
}

export async function signOut(page, english = false) {
  const panel = await openAccount(page)
  await panel.getByRole('button', { name: english ? 'Sign out' : '退出登录', exact: true }).click()
}
