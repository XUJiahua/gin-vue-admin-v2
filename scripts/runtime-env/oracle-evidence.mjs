// Finite producer location, never an external-path diagnostic collector.
import * as fs from 'node:fs/promises'
import {join,dirname,basename,resolve,isAbsolute} from 'node:path'
import {json,fail} from './core.mjs'
export async function validatePrivateEvidence(path){
 const stat=await fs.lstat(path)
 if(stat.isSymbolicLink()||stat.uid!==process.getuid()||await fs.realpath(path)!==path)fail('oracle evidence identity mismatch')
 if(stat.isDirectory()){
  if((stat.mode&0o777)!==0o700)fail('unsafe oracle evidence directory; no repair')
  for(const name of await fs.readdir(path))await validatePrivateEvidence(join(path,name))
 }else if(!stat.isFile()||(stat.mode&0o777)!==0o600)fail('unsafe oracle evidence file; no repair')
}
export async function ownedOracleEvidence(manager,d,evidence,personas){
 const directory=typeof evidence==='string'?dirname(evidence):''
 if(!isAbsolute(evidence||'')||resolve(evidence)!==evidence||dirname(directory)!==join(manager.root,'oracles')||!/^(?:delivery|fresh-runtime)-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(basename(directory))||!['browser','browser-source','browser-restored'].includes(basename(evidence)))fail('exact owned oracle evidence path required; external paths refused')
 for(const path of [manager.root,join(manager.root,'oracles'),directory]){
  const stat=await fs.lstat(path)
  if(!stat.isDirectory()||stat.isSymbolicLink()||stat.uid!==process.getuid()||(stat.mode&0o777)!==0o700||await fs.realpath(path)!==path)fail('unsafe oracle parent; no creation or repair')
 }
 const marker=join(directory,'oracle.json');await validatePrivateEvidence(marker)
 const owner=await json(marker)
 if(owner.format!=='starter-oracle/v1'||owner.directory!==directory||owner.runId!==d.runId)fail('oracle run identity mismatch')
 if(personas!==join(directory,'personas.json'))fail('exact owned oracle personas required')
 await validatePrivateEvidence(personas)
 // New attempt only. Existing outputs are never merged, chmodded or overwritten.
 await fs.mkdir(evidence,{mode:0o700})
 return evidence
}
