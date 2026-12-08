// Test and runtime tooling read the product's constants, never duplicate wire values.
import { readFileSync } from 'node:fs'
const source = readFileSync(new URL('../../server/internal/starter/identitystore/contract.go', import.meta.url), 'utf8')
const value = name => {
 const match = source.match(new RegExp('^\\s*' + name + '\\s*=\\s*("[^"\\r\\n]+"|[0-9]+)\\s*$', 'm'))
 if (!match) throw Error('missing product identity constant: ' + name)
 return JSON.parse(match[1])
}
export const oidcCookieName = value('OIDCCookieName')
export const oidcFlowCookieName = value('OIDCFlowCookieName')
export const secureCookiePrefix = value('SecureCookiePrefix')
export const encryptionKeyBytes = value('EncryptionKeyBytes')
export const sessionCookieName = secure => (secure ? secureCookiePrefix : '') + oidcCookieName
