import test from 'node:test'
import assert from 'node:assert/strict'
import { readListQuery } from '../../src/starter/list-query.js'
test('list URL restores bounded query without forwarding tenant as identity', () => {
  assert.deepEqual(readListQuery({ tenant: 'alpha', q: 'literal %_', sort: 'name', offset: '20' }, ['id', 'name']), { query: { q: 'literal %_', sort: 'name', direction: 'asc' }, offset: 20 })
})
test('invalid URL state never silently resets query or accepts hidden identity hints', () => {
  for (const query of [{ q: ['x', 'y'] }, { offset: '-1' }, { offset: '100001' }, { offset: '2.5' }, { offset: ' ' }, { sort: 'ownerId' }, { direction: 'DESC' }, { owner: 'gva:forged' }, { q: ' padded' }, { q: 'x\n' }]) assert.throws(() => readListQuery(query, ['id', 'name']), { queryInvalid: true })
})
