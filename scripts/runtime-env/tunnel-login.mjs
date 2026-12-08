// Acceptance-only account transition; no production authentication policy.
export async function enterTunnelLogin(context, page, loginURL) {
  await context.clearCookies()
  await page.setViewportSize({ width: 1440, height: 1000 })
  // Cookie removal alone does not retire the old SPA/session or its responses.
  await page.goto('about:blank')
  await page.goto(loginURL)
  await page.getByRole('button', { name: '使用 本任务 Keycloak 登录', exact: true }).click()
}

// URL/live identity alone precede the actual router/context commit. Keep both
// public predicates in the original single callback window, including failures.
export async function waitForTunnelControlCallback(page, origin) {
  const deadline = Date.now() + 10000
  const remaining = () => Math.max(1, deadline - Date.now())
  const results = await Promise.allSettled([
    page.waitForURL(u => u.origin === origin && !u.pathname.includes('/callback') && !u.hash.startsWith('#/login'), { timeout: remaining() }),
    page.getByRole('main').getByRole('heading', { name: '项目管理', exact: true }).waitFor({ state: 'visible', timeout: remaining() })
  ])
  const failure = results.find(result => result.status === 'rejected')
  if (failure) throw failure.reason
}

// Only the compiled Starter public origins own this presentation preference.
export async function configureTunnelPresentation(context, origins) {
  await context.addInitScript(({ control, a, b }) => {
    if ([control, a, b].includes(location.origin)) localStorage.setItem('starter.locale', 'zh-CN')
  }, { control: origins.control, a: origins.a, b: origins.b })
}
