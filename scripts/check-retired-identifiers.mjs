// Conservative lexical guard; no source-file/line exemptions or inline suppression.
import { readdir, readFile } from 'node:fs/promises'
import { resolve, relative, extname } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { retiredContract } from './retired-identity-contract.mjs'
const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export function violations(text, contract = retiredContract()) {
 const literal = contract.identifiers.map(escape).join('|')
 const fields = contract.oldCapabilityFields.map(escape).join('|')
 // Track aliases across the whole file, conservatively across lexical scopes.
 // This is a regression guard, not a JavaScript security parser.
 const source = text.split(/\r?\n/).map(line => line.trimStart().startsWith('//') || line.trimStart().startsWith('#') ? '' : line).join('\n')
 const aliases = new Set(['capabilities'])
 let changed = true
 while (changed) {
  changed = false
  const roots = [...aliases].map(escape).join('|')
  const reference = String.raw`(?:[A-Za-z_$][\w$]*(?:\?\.|\.)|[A-Za-z_$][\w$]*\[\s*['"])*(?:${roots})\b`
  const assignments = new RegExp(String.raw`\b([A-Za-z_$][\w$]*)\s*=\s*${reference}|\bcapabilities\s*:\s*([A-Za-z_$][\w$]*)`, 'g')
  for (const match of source.matchAll(assignments)) {
   const name = match[1] || match[2]
   if (!aliases.has(name)) { aliases.add(name); changed = true }
  }
 }
 const roots = [...aliases].map(escape).join('|')
 const reference = String.raw`(?:[A-Za-z_$][\w$]*(?:\?\.|\.)|[A-Za-z_$][\w$]*\[\s*['"])*(?:${roots})\b`
 const rules = [
  new RegExp(String.raw`\b(?:${literal})\b`),
  new RegExp(String.raw`(?:\.|\[\s*["'])\s*${escape(contract.oldMeField)}\b|\b${escape(contract.oldMeField)}\b["']?\s*:|\{[^}\r\n]*\b${escape(contract.oldMeField)}\b\s*[,}:=]|\bjson:\s*["']${escape(contract.oldMeField)}\b`),
  new RegExp(String.raw`\b(?:${roots})(?:(?:\?\.|\.)value)?(?:\?\.|\.)\s*(?:${fields})\b|\b(?:${roots})(?:(?:\?\.|\.)value)?(?:\?\.)?\[\s*["'](?:${fields})["']\s*\]`),
  new RegExp(String.raw`\{[^}]*\b(?:${fields})\b[^}]*\}\s*=\s*${reference}`)
 ]
 // Destructuring may span lines; mark its beginning as well as ordinary reads.
 const multiline = rules[3].exec(source)
 const extra = multiline ? [source.slice(0, multiline.index).split('\n').length] : []
 return [...new Set([...extra, ...text.split(/\r?\n/).flatMap((line, index) => line.trimStart().startsWith('//') || line.trimStart().startsWith('#') ? [] : rules.some(rule => rule.test(line)) ? [index + 1] : [])])].sort((a, b) => a - b)
}
export async function check(root = fileURLToPath(new URL('../', import.meta.url))) {
 root = resolve(root)
 const contract = retiredContract(pathToFileURL(root + '/')), found = []
 async function walk(directory) {
  let entries
  try { entries = await readdir(directory, { withFileTypes: true }) } catch (error) { if (error.code === 'ENOENT') return; throw error }
  for (const entry of entries) {
   if (['node_modules', 'dist', '.git', '__pycache__'].includes(entry.name)) continue
   const path = resolve(directory, entry.name)
   if (entry.isDirectory()) {
    if (relative(root, path).replaceAll('\\', '/') !== 'server/internal/starter/webui/assets') await walk(path)
   }
   else if (entry.isFile() && ['.go', '.js', '.mjs', '.vue', '.py', '.ts', '.sh', '.sql'].includes(extname(path))) {
    const name = relative(root, path).replaceAll('\\', '/')
    if (['server/internal/starter/migrate/sql/', 'server/internal/starter/legacyschema/sql/'].some(prefix => name.startsWith(prefix)) && name.endsWith('.sql')) continue
    for (const line of violations(await readFile(path, 'utf8'), contract)) found.push({ path: name, line })
   }
  }
 }
 for (const path of ['server/cmd', 'server/config', 'server/internal/starter', 'web/src', 'web/tests', 'web/scripts', 'scripts']) await walk(resolve(root, path))
 if (found.length) throw Error('retired identity contract found: ' + found.map(item => item.path + ':' + item.line).join(', '))
 return { status: 'passed' }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 try { console.log(JSON.stringify(await check(process.argv[2]))) } catch (error) { console.error(error.message); process.exitCode = 1 }
}
