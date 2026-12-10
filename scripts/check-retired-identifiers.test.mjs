import { mkdtemp, mkdir, writeFile, rm, copyFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { violations, check } from './check-retired-identifiers.mjs'
import { retiredContract } from './retired-identity-contract.mjs'
const contract = retiredContract()
test('retired contract rejects direct/bracket legacy reads, commands, cookie and schema names', () => {
 for (const value of contract.identifiers) assert.deepEqual(violations('const retired = "' + value + '"'), [1])
 for (const source of ['me.' + contract.oldMeField, 'me["' + contract.oldMeField + '"]', '{' + contract.oldMeField + ': []}', '{ ' + contract.oldMeField + ' } = me', 'json:"' + contract.oldMeField + ',omitempty"']) assert.deepEqual(violations(source), [1])
 for (const key of contract.oldCapabilityFields) for (const source of ['capabilities.' + key, 'capabilities.value.' + key, 'capabilities?.' + key, 'capabilities["' + key + '"]', 'capabilities?.value.' + key]) assert.deepEqual(violations(source), [1])
 assert.deepEqual(violations('const value = capabilities.enabledModules.includes("projects");'), [])
 assert.deepEqual(violations('db.Table("starter_sessions")'), [])
})
test('repository production sources and tests contain no retired identity uses', async () => { await check() })

test('CLI fails when a retired field is deliberately reintroduced in private production fixture', async t => {
 const root = await mkdtemp(join(tmpdir(), 'starter-identity-retired-'))
 t.after(() => rm(root, { recursive: true }))
 await mkdir(join(root, 'docs/starter'), { recursive: true })
 await mkdir(join(root, 'web/src'), { recursive: true })
 await copyFile(new URL('../docs/starter/identity-design.md', import.meta.url), join(root, 'docs/starter/identity-design.md'))
 const file = join(root, 'web/src/current.js')
 await writeFile(file, 'export const value = me.account.id\n')
 const run = () => spawnSync(process.execPath, [fileURLToPath(new URL('./check-retired-identifiers.mjs', import.meta.url)), root], { encoding: 'utf8' })
 assert.equal(run().status, 0)
 await writeFile(file, 'export const value = me.' + contract.oldMeField + '\n')
 const mutant = run()
 assert.equal(mutant.status, 1)
 assert.match(mutant.stderr, /web\/src\/current.js:1/)
})
