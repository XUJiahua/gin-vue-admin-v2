// Finite encrypted CI transport for private diagnostics, never a credential/config export.
import * as fs from 'node:fs/promises'
import {createReadStream,createWriteStream} from 'node:fs'
import {join,relative} from 'node:path'
import {createPublicKey,randomBytes,publicEncrypt,createCipheriv,createHash} from 'node:crypto'
import {pipeline} from 'node:stream/promises'
import {Transform} from 'node:stream'
import {privateRoot,write,run,uuid,hash,fail} from './core.mjs'
export const diagnosticFamilies=Object.freeze(['runs','strict-tls','integration','chaos','migration-controls','tls-lifecycle','retention-controls','oracles','case-maps','cleanup-failures','instances','artifacts','replays','browser-sources'])
const skip=name=>['private','pgdata','source','application','candidate','node_modules','release'].includes(name)||/^(?:worktree|variant|release-failed)(?:-|$)/.test(name)
const credentials=/^(?:personas|runtime-env|test-env|idp|readme-env|seed-session|strict-seed|oidc)\.json$/
export function evidenceRecipient(publicPEM){
 if(typeof publicPEM!=='string'||!publicPEM.startsWith('-----BEGIN PUBLIC KEY-----')||publicPEM.includes('PRIVATE KEY'))fail('an explicit operator public key is required; private diagnostics are never uploaded in plaintext')
 const key=createPublicKey(publicPEM);if(key.asymmetricKeyType!=='rsa'||key.asymmetricKeyDetails.modulusLength<3072)fail('private evidence requires an operator RSA public key of at least3072 bits')
 return {key,recipientSHA256:hash(key.export({type:'spki',format:'der'}))}
}
export async function exportPrivateEvidence(root,publicPEM,context={}){
 const {key,recipientSHA256}=evidenceRecipient(publicPEM)
 await privateRoot(root)
 const parent=join(root,'encrypted-evidence');await privateRoot(parent)
 const output=join(parent,uuid()),staging=join(output,'staging'),files=join(staging,'files'),entries=[];await fs.mkdir(files,{recursive:true,mode:0o700})
 let total=0
 async function visit(path){
  for(const item of await fs.readdir(path,{withFileTypes:true})){
   const full=join(path,item.name),stat=await fs.lstat(full)
   if(stat.isSymbolicLink())fail('diagnostic symlink refused')
   if(stat.isDirectory()){if(!skip(item.name)&&!await fs.lstat(join(full,'.git')).then(()=>true,error=>{if(error.code==='ENOENT')return false;throw error})){if(stat.uid!==process.getuid()||await fs.realpath(full)!==full)fail('diagnostic directory ownership mismatch');await fs.chmod(full,0o700);await visit(full)}continue}
   if(!stat.isFile()||credentials.test(item.name)||!/(?:\.(?:json|jsonl|log|zip|png|webm|txt|md|dump|patch)|runner\.stdout)$/.test(item.name))continue
   if(stat.uid!==process.getuid()||await fs.realpath(full)!==full||stat.size>128*1024**2)fail('diagnostic file ownership/size mismatch')
   const bytes=await fs.readFile(full),pathName=relative(root,full),entry='files/'+hash(pathName)+'.bin';total+=bytes.length;if(total>1024**3)fail('private diagnostics exceed1GiB export budget; original bytes retained')
   if(entries.some(row=>row.entry===entry))fail('diagnostic entry collision')
   await fs.writeFile(join(staging,entry),bytes,{mode:0o600,flag:'wx'});await fs.chmod(full,0o600)
   entries.push({path:pathName,entry,bytes:bytes.length,sha256:hash(bytes),mode:0o600})
  }
 }
 try{
  for(const family of diagnosticFamilies){
   const path=join(root,family);let stat;try{stat=await fs.lstat(path)}catch(error){if(error.code==='ENOENT')continue;throw error}
   try{await privateRoot(path);await visit(path)}catch(error){
    // A bounded relative family is safe to identify. Never disclose contents or repair
    // unknown directories; preserve the rejection independently of partial staging.
    const diagnosticName='evidence-export-failure-'+uuid()+'.json',diagnostic=join(root,diagnosticName),raw=String(error.stack)
    await fs.writeFile(diagnostic+'.log',raw,{mode:0o600,flag:'wx'})
    await write(diagnostic,{format:'starter-evidence-export-failure/v1',status:'failed',...context,family,owned:stat.uid===process.getuid(),mode:(stat.mode&0o777).toString(8),symlink:stat.isSymbolicLink(),reason:error.message==='private root ownership/mode mismatch'?'private-root-policy':'diagnostic-validation-failed',privateRawLog:diagnosticName+'.log',rawSHA256:hash(raw)})
    throw Object.assign(new Error('private diagnostic family '+family+' refused; see private evidence-export-failure record',{cause:error}),{family})
   }
  }
  const manifest={format:'starter-private-diagnostics/v1',...context,recipientSHA256,entries};await write(join(staging,'manifest.json'),manifest)
  const archive=join(output,'private.tar.gz');await run('tar',['-czf',archive,'-C',staging,'manifest.json','files']);await fs.chmod(archive,0o600)
  const secret=randomBytes(32),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',secret,iv),aad=Buffer.from(JSON.stringify({format:'starter-encrypted-diagnostics/v1',recipientSHA256,...context}));cipher.setAAD(aad)
  const wrappedKey=publicEncrypt({key,oaepHash:'sha256'},secret).toString('base64')
  const ciphertext=join(output,'private-evidence.aesgcm'),digest=createHash('sha256'),measure=new Transform({transform(chunk,encoding,callback){digest.update(chunk);callback(null,chunk)}})
  try{await pipeline(createReadStream(archive),cipher,measure,createWriteStream(ciphertext,{mode:0o600,flags:'wx'}))}finally{secret.fill(0)}
  const header={...JSON.parse(aad),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),wrappedKey,ciphertextSHA256:digest.digest('hex'),files:entries.length,plaintextManifestSHA256:hash(await fs.readFile(join(staging,'manifest.json')))}
  await write(join(output,'envelope.json'),header);return {status:'encrypted',output,recipientSHA256,files:entries.length,ciphertextSHA256:header.ciphertextSHA256}
 }finally{await fs.rm(staging,{recursive:true,force:true});await fs.rm(join(output,'private.tar.gz'),{force:true})}
}
