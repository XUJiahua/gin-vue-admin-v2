import {sessionCookieName,secureCookiePrefix} from './identity-contract.mjs'
import {retiredContract} from '../retired-identity-contract.mjs'
import * as fs from 'node:fs/promises'
import { join,basename } from 'node:path'
import { hash,uuid,fail } from './core.mjs'
const cookieNames=[sessionCookieName(false),sessionCookieName(true),retiredContract().retiredCookieName,secureCookiePrefix+retiredContract().retiredCookieName]
const cookiePattern=new RegExp('(?:'+cookieNames.map(value=>value.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')=[^;\\s]+')
export function secretValues(environment){
 const values=[]
 for(const [key,value] of Object.entries(environment))if(/(?:^|_)(?:PASSWORD|SECRET|KEY|TOKEN|DSN)(?:_|$)/.test(key)&&typeof value==='string'&&value.length>=16){values.push(value);if(key.endsWith('DSN')){try{const password=new URL(value).password;if(password.length>=16)values.push(password)}catch{}}}
 return values
}
export async function publishServiceLogs(d,evidence,secrets){
 const result=[],dir=join(d.root,'runtime')
 let files;try{files=await fs.readdir(dir)}catch(e){if(e.code==='ENOENT')return [];throw e}
 for(const name of files){
  if(!name.endsWith('.log'))continue
  const path=join(dir,name),stat=await fs.lstat(path)
  if(!stat.isFile()||stat.isSymbolicLink()||stat.size>32*1024**2)fail('invalid or oversized service log; private bytes retained')
  const raw=await fs.readFile(path),text=raw.toString()
  if(secrets.some(value=>text.includes(value))||/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(text)||cookiePattern.test(text))fail('service log redaction failed; original retained privately')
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
