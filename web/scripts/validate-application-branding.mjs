import { readFile, stat, realpath } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateApplication } from '../src/starter/branding-contract.js'

export async function readApplication(root) {
  const application = validateApplication(JSON.parse(await readFile(resolve(root, 'application.json'), 'utf8')))
  const publicRoot = await realpath(resolve(root, 'public'))
  for (const path of [application.logo.light, application.logo.dark, application.favicon || '/application-mark.svg'].filter(Boolean)) {
    const file = await realpath(resolve(publicRoot, '.' + path))
    if (!file.startsWith(publicRoot + sep) || !(await stat(file)).isFile()) throw Error('Application asset must be a public static file: ' + path)
  }
  return application
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await readApplication(resolve(import.meta.dirname, '..'))
