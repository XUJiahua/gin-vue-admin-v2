import {sessionCookieName,secureCookiePrefix} from './identity-contract.mjs'
import {retiredContract} from '../retired-identity-contract.mjs'
import * as fs from 'node:fs/promises'
import { join,basename } from 'node:path'
import { hash,uuid,fail } from './core.mjs'
const cookieNames=[sessionCookieName(false),sessionCookieName(true),retiredContract().retiredCookieName,secureCookiePrefix+retiredContract().retiredCookieName]
const cookiePattern=new RegExp('(?:'+cookieNames.map(value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')=[^;\\s]+')
const strictNames=/(?:^|_)(?:PASSWORD|PASSWD|PASS|PWD|PASSPHRASE|SECRET|KEY|TOKEN|PAT|DSN|COOKIE|SESSION|AUTHORIZATION|BEARER|CREDENTIALS?|DATABASE_URL|CONNECTION_STRING|SIGNATURE|ADMIN|PRIVATE)(?:_|$)/i
const jwtPattern=/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g
// Credential shapes recognized in any strict environment value, whatever its name.
function patternSecrets(value){
 const found=[]
 for(const m of value.matchAll(/[a-z][\w+.-]*:\/\/([^\s/@]+)@/gi)){found.push(m[0]);const password=m[1].split(':').slice(1).join(':');if(password){found.push(password);try{found.push(decodeURIComponent(password))}catch{}}}
 for(const m of value.matchAll(/\bBearer\s+([^\s"',;]+)/gi))found.push(m[1])
 for(const m of value.matchAll(jwtPattern))found.push(m[0])
 for(const m of value.matchAll(/\b(?:password|passwd|pwd|secret|token|api[_-]?key|client_secret)\s*[=:]\s*([^\s"',;&]+)/gi))found.push(m[1])
 for(const m of value.matchAll(/(?:^|[\s;])(?:Set-)?Cookie:\s*([^\r\n]+)/gi))for(const pair of m[1].split(';')){const v=pair.slice(pair.indexOf('=')+1).trim();if(pair.includes('=')&&v)found.push(v)}
 return found
}
export function secretValues(environment,{strict=false}={}){
 const values=[]
 // Strict (public summary) mode also covers credential-bearing names without the usual
 // keywords, e.g. KEYCLOAK_ADMIN / *_ADMIN_USERNAME, *_CREDENTIALS, *_PRIVATE_*, *_PASSWD.
 const pattern=strict?strictNames:/(?:^|_)(?:PASSWORD|SECRET|KEY|TOKEN|DSN)(?:_|$)/
 const minimum=strict?1:16
 for(const [key,value] of Object.entries(environment)){
  if(strict&&typeof value==='string'&&value)values.push(...patternSecrets(value))
  if(!(pattern.test(key)&&typeof value==='string'&&value.length>=minimum))continue
  values.push(value)
  if(key.endsWith('DSN')||strict){try{const password=new URL(value).password;if(password.length>=minimum)values.push(password);if(strict&&password)values.push(decodeURIComponent(password))}catch{}}
  if(strict&&/COOKIE/i.test(key))for(const cookie of value.split(';')){const equal=cookie.indexOf('=');if(equal>=0&&cookie.slice(equal+1).trim())values.push(cookie.slice(equal+1).trim())}
 }
 return [...new Set(values.filter(Boolean))]
}
// Shared publication guard. Failure summaries add a stricter, fail-closed policy
// below; service-log publication keeps its existing checks and behavior.
export function containsEvidenceSecret(text,secrets){
 return secrets.some(value=>text.includes(value))||/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(text)||cookiePattern.test(text)
}
const redacted='[redacted]'
const unsafeChars=/[\x00-\x08\x0b-\x1f\x7f-\x9f\u200b-\u200f\u2028\u2029\u202a-\u202e\u2060-\u206f]/u
const keywords=/password|passwd|pwd|token|secret|cookie|authorization|bearer|dsn|private.key|api.key|credential/i
// Hosts and addresses: IPv4[:port], [IPv6][:port], localhost, name:port and
// dotted names (two dots, or one dot with a common/private suffix).
const hostPattern=/\b\d{1,3}(?:\.\d{1,3}){3}\b|\[[0-9a-f.]*:[0-9a-f:.]*\]|\blocalhost\b|\b[a-z][\w.-]*:\d{2,5}\b|\b(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.){2,}[a-z]{2,63}\b|\b[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.(?:com|net|org|io|dev|app|cloud|cn|local|localdomain|internal|lan|corp|home|svc|cluster|test|example)\b/i
// One detector for every published free-form value: titles, suite names,
// Expected/Received/Locator values and Node assertion text.
function unsafeValue(value,secrets){
 return unsafeChars.test(value)||containsEvidenceSecret(value,secrets)||keywords.test(value)||hostPattern.test(value)||
  /:\/\/|[\\@]|(?:^|[\s"'`(=,\[{])(?:\/|~\/)[\w.-]|[A-Za-z]:\\|[A-Za-z0-9_-]{24,}/u.test(value)||
  /\b[\w.-]+=[^\s]/.test(value)||/[A-Za-z0-9-]\.[A-Za-z]|:\d/.test(value)
}
// Known secret values are replaced first (strict inventory), longest first, so a
// later structural check never sees them. ANSI SGR colour codes are dropped first
// because Playwright splits highlighted strings with them.
function replaceSecrets(text,secrets){
 for(const value of [...secrets].sort((a,b)=>b.length-a.length))text=text.split(value).join(redacted)
 return text
}
const clip=(value,limit)=>{const chars=Array.from(value);return chars.length>limit?chars.slice(0,limit).join('')+'…':value}
const matcher='to[A-Z][A-Za-z]{1,40}'
const headers=[
 // Playwright/expect matcher headers, optionally followed by an equality note.
 new RegExp('^(?:Error: )?expect(?:\\.soft)?\\((?:received|locator|page)\\)(?:\\.(?:not|resolves|rejects))*\\.'+matcher+'\\((?:expected)?\\)(?: failed)?(?: // [A-Za-z. ]{1,40})?$'),
 /^(?:TimeoutError: |Error: )?(?:(?:page|locator|frame|frameLocator|browserContext|elementHandle)\.[A-Za-z]{1,40}: )?(?:Test timeout of|Timeout) [0-9]{1,9}ms exceeded\.$/,
]
const blockLine=/^(Locator|Expected|Received|Timeout|Error): *(.*)$/
const locatorShape=/^(?:getBy[A-Z][A-Za-z]{1,20}|locator|frameLocator|internal:[a-z-]{1,20})\(/
function blockValue(key,value,secrets){
 if(key==='Timeout')return /^[0-9]{1,9}ms$/.test(value)?value:redacted
 if(key==='Locator'&&!locatorShape.test(value))return redacted
 if(value===redacted)return value
 return unsafeValue(value,secrets)?redacted:clip(value,160)
}
// Structured public message: a recognized header line plus at most the first
// assertion block (Locator/Expected/Received/Timeout/Error lines). Each value is
// judged in full and replaced individually; anything unrecognized is redacted.
function publicMessage(value,secrets){
 if(typeof value!=='string')return redacted
 const text=replaceSecrets(value.replace(/\x1b\[[0-9;]*m/g,''),secrets)
 const lines=text.split(/\r?\n/),header=lines[0].trim()
 if(unsafeChars.test(header))return redacted
 const node=/^(AssertionError(?: \[ERR_ASSERTION\])?): (.*)$/.exec(header)
 if(node)return node[1]+': '+(unsafeValue(node[2],secrets)||!/^[\p{L}\p{N} .,:;!?()'"_<>=+*-]+$/u.test(node[2])?redacted:clip(node[2],300))
 if(!headers.some(h=>h.test(header)))return redacted
 const out=[header]
 let total=Array.from(header).length
 for(const raw of lines.slice(1)){
  const line=raw.trim()
  if(!line){if(out.length>1)break;continue}
  const m=blockLine.exec(line)
  if(!m||out.length>6)break
  const next=m[1]+': '+blockValue(m[1],m[2].trim(),secrets)
  total+=Array.from(next).length+1
  if(total>400)break
  out.push(next)
 }
 return out.join('\n')
}
export function publicFailureText(value,secrets,{message=false}={}){
 if(message)return publicMessage(value,secrets)
 if(typeof value!=='string'||!value.trim()||unsafeValue(value,secrets))return redacted
 const line=value.trim().split(/\n/)[0]
 // Titles and suite names come from committed test source; additionally refuse any
 // dotted name or :digit so a title cannot publish infrastructure locations.
 if(!/^[\p{L}\p{N} .,:;!?()_-]+$/u.test(line)||/[A-Za-z0-9-]\.[A-Za-z0-9]|:\d/.test(line))return redacted
 return Array.from(line).slice(0,300).join('')
}
// GitHub only parses workflow commands ("::cmd::" or "##[cmd]") at the start of a
// log line. Every summary line is JSON.stringify output, so it starts with "{"
// and JSON escapes CR/LF. As defence in depth "::" and U+2028/U+2029 inside
// strings are \u-escaped too; JSON.parse still returns the original text.
export function publicSummaryLine(row){
 return JSON.stringify(row).replace(/::/g,':\\u003a').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')
}
export async function publishServiceLogs(d,evidence,secrets){
 const result=[],dir=join(d.root,'runtime')
 let files;try{files=await fs.readdir(dir)}catch(e){if(e.code==='ENOENT')return [];throw e}
 for(const name of files){
  if(!name.endsWith('.log'))continue
  const path=join(dir,name),stat=await fs.lstat(path)
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size>32*1024**2)fail('invalid or oversized service log; private bytes retained')
  const raw=await fs.readFile(path),text=raw.toString()
  if(containsEvidenceSecret(text,secrets))fail('service log redaction failed; original retained privately')
  const file='public-service-'+uuid()+'.log'
  await fs.writeFile(join(evidence,file),raw,{mode:0o600,flag:'wx'})
  result.push({file,originalName:basename(path),sha256:hash(raw),bytes:raw.length,instanceId:d.instanceId,datasetId:d.dataset.datasetId,sourceHash:d.source.sourceHash})
 }
 return result
}

export async function secureEvidence(root){
 const stat=await fs.lstat(root)
 if(!stat.isDirectory()||stat.isSymbolicLink()||stat.uid!==process.getuid())fail('evidence root ownership mismatch')
 await fs.chmod(root,0o700)
 for(const item of await fs.readdir(root,{withFileTypes:true})){
  const path=join(root,item.name),s=await fs.lstat(path)
  if(s.isSymbolicLink()||s.uid!==process.getuid())fail('unsafe evidence entry; no symlink followed')
  if(s.isDirectory())await secureEvidence(path)
  else if(s.isFile())await fs.chmod(path,0o600)
  else fail('unsupported evidence entry')
 }
}
