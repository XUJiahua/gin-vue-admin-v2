import {sessionCookieName,secureCookiePrefix} from './identity-contract.mjs'
import {retiredContract} from '../retired-identity-contract.mjs'
import * as fs from 'node:fs/promises'
import { join,basename } from 'node:path'
import { hash,uuid,fail } from './core.mjs'
const cookieNames=[sessionCookieName(false),sessionCookieName(true),retiredContract().retiredCookieName,secureCookiePrefix+retiredContract().retiredCookieName]
const cookiePattern=new RegExp('(?:'+cookieNames.map(value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')=[^;\\s]+')
export function secretValues(environment,{strict=false}={}){
 const values=[]
 // Strict (public summary) mode also covers credential-bearing names without the usual
 // keywords, e.g. KEYCLOAK_ADMIN / *_ADMIN_USERNAME, *_CREDENTIALS, *_PRIVATE_*, *_PASSWD.
 const pattern=strict?/(?:^|_)(?:PASSWORD|PASSWD|PASSPHRASE|SECRET|KEY|TOKEN|DSN|COOKIE|AUTHORIZATION|DATABASE_URL|ADMIN|CREDENTIALS?|PRIVATE)(?:_|$)/i:/(?:^|_)(?:PASSWORD|SECRET|KEY|TOKEN|DSN)(?:_|$)/
 const minimum=strict?1:16
 for(const [key,value] of Object.entries(environment))if(pattern.test(key)&&typeof value==='string'&&value.length>=minimum){
  values.push(value)
  if(key.endsWith('DSN')||strict){try{const password=new URL(value).password;if(password.length>=minimum)values.push(password);if(strict&&password)values.push(decodeURIComponent(password))}catch{}}
  if(strict&&/COOKIE/i.test(key))for(const cookie of value.split(';')){const equal=cookie.indexOf('=');if(equal>=0&&cookie.slice(equal+1).trim())values.push(cookie.slice(equal+1).trim())}
 }
 return values
}
// Shared publication guard. Failure summaries add a stricter, fail-closed policy
// below; service-log publication keeps its existing checks and behavior.
export function containsEvidenceSecret(text,secrets){
 return secrets.some(value=>text.includes(value))||/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(text)||cookiePattern.test(text)
}
export function publicFailureText(value,secrets,{message=false}={}){
 if(typeof value!=='string'||!value.trim()||containsEvidenceSecret(value,secrets))return '[redacted]'
 // Inspect the complete value BEFORE taking a line or truncating it. In
 // particular, never publish a harmless prefix of a credential or host path.
 if(/[\x00-\x08\x0b-\x1f\x7f-\x9f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/u.test(value)||
    /password|passwd|pwd|token|secret|cookie|authorization|bearer|dsn|private.key|api.key|credential/i.test(value)||
    /[/\\@=]|[A-Za-z0-9_-]{24,}/u.test(value))return '[redacted]'
 const line=value.trim().split(/\n/)[0]
 // Arbitrary assertion values cannot be proved safe after fixture credentials
 // have been destroyed. Only value-free reporter headers are public messages.
 const matcher='to(?:Be|Equal|StrictEqual|BeVisible|BeHidden|BeEnabled|BeDisabled|BeChecked|HaveText|ContainText|HaveValue|HaveCount|HaveTitle|HaveURL|BeTruthy|BeFalsy|BeNull|BeDefined|BeUndefined|Contain|Match|MatchObject|HaveLength|Throw)'
 if(message&&!new RegExp('^(?:(?:Error: )?expect\\((?:received|locator|page)\\)(?:\\.not)?\\.'+matcher+'\\((?:expected)?\\)(?: failed)?|(?:TimeoutError: )?(?:page|locator)\\.(?:click|fill|check|uncheck|press|goto|waitFor|waitForURL): Timeout [0-9]+ms exceeded\\.)$').test(line))return '[redacted]'
 // Titles and suite names come from committed test source, which is trusted not to
 // embed credentials; still refuse host names, IP addresses and ports so a title cannot
 // publish infrastructure locations (e.g. 203.0.113.9:8443, idp.example.test).
 if(!message&&(!/^[\p{L}\p{N} .,:;!?()_-]+$/u.test(line)||/[A-Za-z0-9-]\.[A-Za-z0-9]|:\d/.test(line)))return '[redacted]'
 return Array.from(line).slice(0,300).join('')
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
