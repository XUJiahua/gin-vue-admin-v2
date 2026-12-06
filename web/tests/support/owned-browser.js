import { test as base, expect } from '@playwright/test'
// Production-TLS cases attach only to the runner's dedicated CA-trusting container.
const endpoint = process.env.STARTER_E2E_CDP
if (endpoint && !/^http:\/\/127\.0\.0\.1:\d+$/.test(endpoint)) throw new Error('owned loopback CDP endpoint required')
export const test = endpoint ? base.extend({
  browser: async ({ playwright }, use) => {
    const browser = await playwright.chromium.connectOverCDP(endpoint, { artifactsDir: process.env.STARTER_E2E_CDP_ARTIFACTS, isLocal: true })
    try { await use(browser) } finally { await browser.close() }
  }
}) : base
export { expect }
