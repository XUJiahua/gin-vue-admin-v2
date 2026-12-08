import { expect } from '@playwright/test'
// Shared by the real downstream case and its bounded navigation regression.
export async function expectQualityDetailReady(page, title, caption) {
  await expect(page.getByRole('main').getByText(caption, { exact: true })).toBeVisible()
}
