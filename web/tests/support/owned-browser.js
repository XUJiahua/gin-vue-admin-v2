import { test as base, expect, chromium } from '@playwright/test'
// Production-TLS cases attach only to the runner's dedicated CA-trusting container.
const endpoint = process.env.STARTER_E2E_CDP
if (endpoint && !/^http:\/\/127\.0\.0\.1:\d+$/.test(endpoint)) throw new Error('owned loopback CDP endpoint required')
export const test = endpoint ? base.extend({
  browser: async ({}, use) => {
    const browser = await chromium.connectOverCDP(endpoint, { artifactsDir: process.env.STARTER_E2E_CDP_ARTIFACTS, isLocal: true })
    try { await use(browser) } finally { await browser.close() }
  }
}) : base
export { expect }
