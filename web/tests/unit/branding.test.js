import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, mkdir, writeFile, symlink, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { validateApplication } from '../../src/starter/branding-contract.js'
import { readApplication } from '../../scripts/validate-application-branding.mjs'
import { applicationHead } from '../../vitePlugin/application/index.mjs'
import { svgSprite, svgSymbol } from '../../vitePlugin/staticSvg/index.mjs'
const declaration = JSON.parse(await readFile(new URL('../../application.json', import.meta.url), 'utf8'))
test('application declaration supports neutral defaults and bounded custom text and assets', () => {
  assert.equal(validateApplication(declaration), declaration)
  const custom = structuredClone(declaration)
  custom.name = { 'zh-CN': '星辰业务 <应用>', 'en-US': 'Orion & Operations' }
  custom.logo = { light: '/brand/light.svg', dark: '/brand/dark.png' }
  custom.links = [{ label: { 'zh-CN': '帮助', 'en-US': 'Help' }, href: 'https://docs.example.test/app' }]
  assert.equal(validateApplication(custom), custom)
})
test('invalid brand declarations cannot add expressions, languages, path escapes or active URLs', () => {
  const changes = [
    app => { app.html = '<script>' },
    app => { delete app.name['en-US'] },
    app => { app.name['zh-CN'] = '' },
    app => { app.name['en-US'] = 'x'.repeat(121) },
    app => { app.subtitle['en-US'] = 'line\nbreak' },
    app => { app.logo.light = '//foreign.test/logo.svg' },
    app => { app.logo.dark = '/../secret.svg' },
    app => { app.favicon = '/%2e%2e/secret.svg' },
    app => { app.logo.light = 'data:image/svg+xml,<svg/>' },
    app => { app.links = [{ label: app.name, href: 'javascript:alert(1)' }] },
    app => { app.links = [{ label: app.name, href: 'https://user:password@example.test/' }] },
    app => { app.links = [{ label: app.name, href: '//foreign.test/path' }] },
    app => { app.links = [{ label: app.name, href: '/has space' }] }
  ]
  for (const change of changes) {
    const value = structuredClone(declaration); change(value)
    assert.throws(() => validateApplication(value), /Invalid application branding/)
  }
})
test('initial HTML shares the static application declaration and escapes literal brand text', async () => {
  const root = await mkdtemp(join(tmpdir(), 'starter-brand-contract-'))
  try {
    await mkdir(join(root, 'public'))
    await writeFile(join(root, 'public/application-mark.svg'), '<svg/>')
    const value = structuredClone(declaration); value.name['zh-CN'] = '</title><script>alert(1)</script>'
    await writeFile(join(root, 'application.json'), JSON.stringify(value))
    const plugin = applicationHead(); plugin.configResolved({ root })
    const html = await plugin.transformIndexHtml.handler('<title>__APPLICATION_NAME__</title><link rel="icon" href="__APPLICATION_FAVICON__"><meta name="description" content="__APPLICATION_SUBTITLE__">', { filename: join(root, 'index.html') })
    assert.ok(html.includes('&lt;/title&gt;&lt;script&gt;'))
    assert.ok(!html.includes('<script>'))
    assert.ok(html.includes('/application-mark.svg'))
    await symlink(join(root, 'application.json'), join(root, 'public/escaped.svg'))
    value.logo.light = '/escaped.svg'; await writeFile(join(root, 'application.json'), JSON.stringify(value))
    await assert.rejects(readApplication(root), /public static file/)
  } finally { await rm(root, { recursive: true }) }
})
test('initial HTML keeps replacement metacharacters and application token text literal', async () => {
  const root = await mkdtemp(join(tmpdir(), 'starter-brand-literal-'))
  try {
    await mkdir(join(root, 'public'))
    await writeFile(join(root, 'public/application-mark.svg'), '<svg/>')
    const plugin = applicationHead(); plugin.configResolved({ root })
    const source = '<title>__APPLICATION_NAME__</title><link rel="icon" href="__APPLICATION_FAVICON__"><meta name="description" content="__APPLICATION_SUBTITLE__">'
    const examples = [
      ['Orion $& Operations', 'Orion $&amp; Operations'],
      ["Orion $$ $` $' $1 $<name> Operations", 'Orion $$ $` $&#39; $1 $&lt;name&gt; Operations'],
      ['Orion __APPLICATION_FAVICON__ Operations', 'Orion __APPLICATION_FAVICON__ Operations'],
      ['Orion __APPLICATION_SUBTITLE__ Operations', 'Orion __APPLICATION_SUBTITLE__ Operations'],
      ['Orion __APPLICATION_NAME__ Operations', 'Orion __APPLICATION_NAME__ Operations']
    ]
    const actual = []
    for (const [name] of examples) {
      const value = structuredClone(declaration)
      value.name['zh-CN'] = name
      value.subtitle['zh-CN'] = 'Literal "__APPLICATION_NAME__" $& <team> & \'safe\''
      await writeFile(join(root, 'application.json'), JSON.stringify(value))
      actual.push(await plugin.transformIndexHtml.handler(source, { filename: join(root, 'index.html') }))
    }
    assert.deepEqual(actual, examples.map(([, title]) => '<title>' + title + '</title><link rel="icon" href="/application-mark.svg"><meta name="description" content="Literal &quot;__APPLICATION_NAME__&quot; $&amp; &lt;team&gt; &amp; &#39;safe&#39;">'))
  } finally { await rm(root, { recursive: true }) }
})
test('main HTML requires original tokens even when brand text contains a missing token', async () => {
  const root = await mkdtemp(join(tmpdir(), 'starter-brand-required-'))
  try {
    await mkdir(join(root, 'public'))
    await writeFile(join(root, 'public/application-mark.svg'), '<svg/>')
    const value = structuredClone(declaration)
    value.name['zh-CN'] = 'Orion __APPLICATION_SUBTITLE__ Operations'
    await writeFile(join(root, 'application.json'), JSON.stringify(value))
    const plugin = applicationHead(); plugin.configResolved({ root })
    const source = '<title>__APPLICATION_NAME__</title><link rel="icon" href="__APPLICATION_FAVICON__">'
    await assert.rejects(plugin.transformIndexHtml.handler(source, { filename: join(root, 'index.html') }), /Missing application HTML token: __APPLICATION_SUBTITLE__/)
  } finally { await rm(root, { recursive: true }) }
})
test('application head leaves the real auxiliary Vue entry untouched while requiring main entry tokens', async () => {
  const root = await mkdtemp(join(tmpdir(), 'starter-brand-entry-'))
  try {
    await mkdir(join(root, 'public'))
    await writeFile(join(root, 'public/application-mark.svg'), '<svg/>')
    await writeFile(join(root, 'application.json'), JSON.stringify(declaration))
    const plugin = applicationHead(); plugin.configResolved({ root })
    const auxiliary = await readFile(new URL('../fixtures/generated-instances.html', import.meta.url), 'utf8')
    assert.equal(await plugin.transformIndexHtml.handler(auxiliary, { filename: join(root, 'tests/fixtures/generated-instances.html') }), auxiliary)
    await assert.rejects(plugin.transformIndexHtml.handler(auxiliary, { filename: join(root, 'index.html') }), /Missing application HTML token/)
  } finally { await rm(root, { recursive: true }) }
})
test('local sprite deterministically preserves all seven actual icon identifiers without active content', async () => {
  const directory = new URL('../../src/assets/icons/', import.meta.url)
  const first = await svgSprite(directory.pathname)
  assert.equal(first, await svgSprite(directory.pathname))
  const ids = [...first.matchAll(/<symbol id="([^"]+)"/gu)].map(match => match[1])
  assert.equal(ids.length, 7); assert.equal(new Set(ids).size, 7)
  assert.ok(ids.includes('idea') && ids.includes('server') && ids.includes('close'))
  for (const source of ['<svg viewBox="0 0 1 1"><script>alert(1)</script></svg>', '<svg viewBox="0 0 1 1"><use href="https://foreign.test/icon"/></svg>']) assert.throws(() => svgSymbol(source, 'test'), /Unsupported active or external/)
  const scoped = svgSymbol('<svg viewBox="0 0 1 1"><defs><linearGradient id="paint"/></defs><path fill="url(#paint)"/></svg>', 'test')
  assert.ok(scoped.includes('id="test--paint"') && scoped.includes('url(#test--paint)'))
})
