import { readFileSync } from 'node:fs'
export function retiredContract(root = new URL('../', import.meta.url)) {
 const source = readFileSync(new URL('docs/starter/identity-design.md', root), 'utf8')
 const match = source.match(/<!-- starter-retired-identifiers -->\s*```json\s*([\s\S]*?)```\s*<!-- end-starter-retired-identifiers -->/)
 if (!match) throw Error('missing reviewed retirement contract')
 const value = JSON.parse(match[1])
 if (!value.oldMeField || !value.retiredCookieName || !value.identifiers?.length || !value.retiredCommands?.length || !value.oldCapabilityFields?.length) throw Error('incomplete retirement contract')
 return value
}
