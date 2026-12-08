import { expect } from '@playwright/test'
export async function computedContrast(button) {
  return button.evaluate(element => {
    const css = getComputedStyle(element)
    const rgb = value => value.match(/[\d.]+/g).slice(0, 3).map(Number)
    const luminance = value => rgb(value).map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4 }).reduce((sum, x, i) => sum + x * [.2126, .7152, .0722][i], 0)
    const foreground = luminance(css.color), background = luminance(css.backgroundColor)
    return { color: css.color, background: css.backgroundColor, opacity: css.opacity, fontSize: css.fontSize, fontWeight: css.fontWeight, disabled: element.disabled, hover: element.matches(':hover'), focus: element.matches(':focus'), active: element.matches(':active'), forcedColorAdjust: css.forcedColorAdjust, contrast: (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05) }
  })
}
export async function dangerStates(page, button, info) {
  const records = []
  await expect(button).toBeEnabled()
  const sample = async state => {
    await expect.poll(async () => (await computedContrast(button)).contrast).toBeGreaterThanOrEqual(4.5)
    const value = await computedContrast(button)
    expect(value.disabled).toBe(false); expect(value.opacity).toBe('1')
    records.push({ state, ...value })
  }
  // Clear hover and focus without clicking elsewhere: the button may sit in a modal confirmation.
  await page.mouse.move(0, 0); await button.evaluate((element) => element.blur()); await sample('normal')
  await button.hover(); await sample('hover')
  await page.mouse.move(0, 0); await button.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab')
  await expect(button).toBeFocused(); await sample('keyboard-focus')
  await button.hover(); await page.mouse.down()
  try { expect((await computedContrast(button)).active).toBe(true); await sample('active') }
  finally { await page.mouse.move(0, 0); await page.mouse.up() }
  await page.screenshot({ path: info.outputPath('dark-danger.png'), fullPage: true, animations: 'disabled' })
  await page.emulateMedia({ forcedColors: 'active' })
  expect((await computedContrast(button)).forcedColorAdjust).toBe('auto')
  await sample('forced-colors')
  await info.attach('computed-danger-contrast', { body: JSON.stringify(records), contentType: 'application/json' })
}
