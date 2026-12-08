// Acceptance-only account transition; no production authentication policy.
export async function enterTunnelLogin(context, page, loginURL) {
  await context.clearCookies()
  await page.setViewportSize({ width: 1440, height: 1000 })
  // Cookie removal alone does not retire the old SPA/session or its responses.
  await page.goto('about:blank')
  await page.goto(loginURL)
  await page.getByRole('button', { name: '使用 本任务 Keycloak 登录', exact: true }).click()
}

// Only the compiled Starter public origins own this presentation preference.
export async function configureTunnelPresentation(context, origins) {
  await context.addInitScript(({ control, a, b }) => {
    if ([control, a, b].includes(location.origin)) localStorage.setItem('starter.locale', 'zh-CN')
  }, { control: origins.control, a: origins.a, b: origins.b })
}
