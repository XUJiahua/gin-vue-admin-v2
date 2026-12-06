import * as fs from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { run, hash, fail, write } from './core.mjs'

export const exclusions = ['.git', 'ignored files', '.env*', '*.pem', '*.key', '*.p12', '*.local.*', 'runtime secrets']
const excluded = name => name.split('/').some(p => /^\.env(?:\.|$)/.test(p) || /\.(?:pem|key|p12)$/.test(p) || /\.local\./.test(p))
export async function fingerprint(root) {
  const names = [...new Set((await run('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root })).toString().split('\0').filter(Boolean))].sort()
  const files = []
  for (const name of names) {
    if (excluded(name)) continue
    if (name.split('/').includes('..')) fail('unsafe source path')
    const path = join(root, name)
    let stat; try { stat = await fs.lstat(path) } catch (e) { if (e.code === 'ENOENT') continue; throw e }
    if (!stat.isFile() && !stat.isSymbolicLink()) fail('unsupported source type')
    if (stat.isSymbolicLink()) fail('source symlinks refused; materialize reviewed files explicitly')
    const data = await fs.readFile(path)
    files.push({ path: name, mode: stat.mode & 0o777, size: data.length, sha256: hash(data) })
  }
  return { files, sourceHash: hash(JSON.stringify(files)), exclusions }
}
export async function snapshot(root, destination, { clean = false } = {}) {
  root = await fs.realpath(root)
  const commit = (await run('git', ['rev-parse', 'HEAD'], { cwd: root })).toString().trim()
  const dirty = Boolean((await run('git', ['status', '--porcelain', '--untracked-files=normal'], { cwd: root })).length)
  if (clean && dirty) fail('gate source must be clean')
  const before = await fingerprint(root)
  await fs.mkdir(destination, { recursive: false, mode: 0o700 })
  for (const f of before.files) {
    const data = await fs.readFile(join(root, f.path))
    if (hash(data) !== f.sha256) fail('source changed during snapshot')
    await fs.mkdir(dirname(join(destination, f.path)), { recursive: true, mode: 0o700 })
    await fs.writeFile(join(destination, f.path), data, { mode: f.mode, flag: 'wx' })
  }
  if ((await fingerprint(root)).sourceHash !== before.sourceHash || (await run('git', ['rev-parse', 'HEAD'], { cwd: root })).toString().trim() !== commit) fail('source changed during snapshot')
  const sourceDateEpoch = Number((await run('git', ['show', '-s', '--format=%ct', commit], { cwd: root })).toString())
  const metadata = { format: 'starter-source/v1', commit, dirty, sourceDateEpoch, ...before }
  await write(resolve(destination, '../source.json'), metadata)
  return metadata
}
