// Finite public DATA cache. No script is executed from this cache.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import verifier from './browser-apt-verify.cjs'
import {json,hash,fail,privateRoot} from './core.mjs'
export const aptVerifierSource=fileURLToPath(new URL('./browser-apt-verify.cjs',import.meta.url))
export const aptDirectory=root=>join(root,'public-apt','browser-noble-v1-'+verifier.pins.packages['libnss3-tools'].sha256.slice(0,12))
export async function checkedBrowserAPT(root){
 const directory=aptDirectory(root);await privateRoot(root);await privateRoot(join(root,'public-apt'));await privateRoot(directory)
 let receipt;try{receipt=await json(directory+'.ready.json')}catch{fail('prepare signed public browser packages before allocating TLS/tunnel fixtures')}
 if(receipt.format!=='starter-public-apt-cache/v1'||receipt.directory!==directory||receipt.verification.baseImage!==verifier.pins.image)fail('public browser package cache identity mismatch')
 const files=verifier.inventory(directory)
 if(JSON.stringify(files)!==JSON.stringify(receipt.verification.files)){
  // Inventory iteration order is a filesystem detail, not a trust boundary.
  if(Object.keys(files).sort().join('\0')!==Object.keys(receipt.verification.files).sort().join('\0')||Object.entries(files).some(([name,value])=>value.sha256!==receipt.verification.files[name].sha256||value.size!==receipt.verification.files[name].size))fail('public browser package cache bytes changed')
 }
 for(const name of verifier.requiredFiles){const p=join(directory,name),s=await fs.lstat(p);if(!s.isFile()||s.isSymbolicLink()||s.uid!==process.getuid()||hash(await fs.readFile(p))!==files[name].sha256)fail('public package file ownership/hash mismatch')}
 return {directory,files,verification:receipt.verification,preparedSource:receipt.preparedSource}
}
