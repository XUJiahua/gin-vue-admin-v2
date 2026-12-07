import test from 'node:test'
import assert from 'node:assert/strict'
import { messages, initialLocale, translate } from '../../src/starter/locales/messages.js'
import { formatTimestamp, formatFileSize, formatNumber } from '../../src/starter/format.js'
test('complete resources have matching keys and interpolation names in both languages', () => {
  const keys = Object.keys(messages['zh-CN']).sort()
  assert.deepEqual(keys, Object.keys(messages['en-US']).sort())
  for (const key of keys) {
    const parameters = language => [...messages[language][key].matchAll(/\{([a-zA-Z]+)\}/g)].map(match => match[1]).sort()
    assert.deepEqual(parameters('zh-CN'), parameters('en-US'), key)
    assert.ok(!/[<>]/.test(messages['en-US'][key]), key)
  }
})
test('explicit language preference wins, invalid preference defaults, browser is advisory', () => {
  assert.equal(initialLocale('zh-CN', ['en-US']), 'zh-CN')
  assert.equal(initialLocale('forged', ['en-US']), 'zh-CN')
  assert.equal(initialLocale(null, ['fr-FR', 'en-GB']), 'en-US')
  assert.equal(initialLocale(null, []), 'zh-CN')
  assert.equal(translate('en-US', 'customers.currentName', { name: '<script>' }), 'Current name: <script>')
})
test('formatting keeps instants and explicit timezones while rejecting ambiguous timestamps', () => {
  assert.equal(formatTimestamp('2026-12-07', 'en-US', 'UTC'), null)
  assert.match(formatTimestamp('2026-12-07T08:00:00Z', 'en-US', 'UTC'), /8:00:00.*UTC/)
  assert.match(formatTimestamp('2026-12-07T08:00:00Z', 'en-US', 'Asia/Shanghai'), /4:00:00/)
  assert.equal(formatFileSize(1024, 'en-US'), '1 KiB')
  assert.equal(formatFileSize(-1, 'en-US'), null)
  assert.equal(formatNumber(10000, 'en-US'), '10,000')
})

test('every literal translation key in application source exists in both resources', async () => {
  const { readdir, readFile } = await import('node:fs/promises')
  const { join } = await import('node:path')
  const root = new URL('../../src/', import.meta.url)
  async function visit(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) await visit(path)
      else if (/\.(?:js|vue)$/.test(entry.name) && entry.name !== 'messages.js') {
        for (const match of (await readFile(path, 'utf8')).matchAll(/\bt\('([^']+)'/g)) {
          for (const language of Object.keys(messages)) assert.ok(Object.hasOwn(messages[language], match[1]), `${path}: ${language}/${match[1]}`)
        }
      }
    }
  }
  await visit(root.pathname)
})

test('safe localized errors never expose a server SQL message and preserve request correlation', async () => {
  const { errorMessage } = await import('../../src/starter/errors.js')
  const error = { response: { status: 500, data: { msg: 'SELECT secret FROM credentials', error: { key: 'constructor' } }, headers: { 'x-request-id': 'request-123' } } }
  const en = errorMessage(error, 'en-US')
  assert.ok(en.includes('Request reference: request-123'))
  assert.ok(!en.includes('SELECT'))
  assert.equal(errorMessage({ stale: true }, 'en-US'), '')
  for (const key of ['invalid_request', 'invalid_field', 'unauthenticated', 'forbidden', 'not_found', 'conflict', 'unavailable', 'internal']) {
    for (const language of ['zh-CN', 'en-US']) {
      const text = errorMessage({ response: { status: 400, data: { error: { key } } } }, language)
      assert.ok(text && !text.startsWith('['), key)
    }
  }
})

test('5xx write outcomes remain unknown even with application error keys', async () => {
  const { isUnknownMutation } = await import('../../src/starter/errors.js')
  assert.equal(isUnknownMutation({}), true)
  assert.equal(isUnknownMutation({ response: { status: 502, data: 'Bad gateway' } }), true)
  assert.equal(isUnknownMutation({ response: { status: 503, data: {} } }), true)
  assert.equal(isUnknownMutation({ response: { status: 500, data: { error: { key: 'internal' } } } }), true)
  assert.equal(isUnknownMutation({ response: { status: 503, data: { error: { key: 'unavailable' } } } }), true)
  for (const status of [400, 401, 403, 404, 409]) assert.equal(isUnknownMutation({ response: { status } }), false)
  assert.equal(isUnknownMutation({ stale: true }), false)
})
