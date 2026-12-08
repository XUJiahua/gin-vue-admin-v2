#!/usr/bin/env node
// Real exact-daemon absence + private Dataset intent proof; creates no container.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {Environment} from './runtime-env/environment.mjs'
import {saveDataset} from './runtime-env/state.mjs'
import {destroyDataset} from './runtime-env/dataset.mjs'
import {absentInspect} from './runtime-env/containers.mjs'
import {run,write,uuid,fail} from './runtime-env/core.mjs'
process.umask(0o077)
const manager=new Environment();await manager.init();const registry=await manager.registry(),directory=join(manager.root,'dataset-intent-proofs',uuid());await fs.mkdir(directory,{recursive:true,mode:0o700})
const summary={format:'starter-dataset-intent-proof/v1',source:(await run('git',['rev-parse','HEAD'])).toString().trim(),classification:'exact uncreated Dataset intents; no image/container/network/service mutation',status:'failed',cases:[],resourceCreationRequests:0}
try{
 for(const mode of ['intent-private','create-requested-public','wrong-name','wrong-manager','wrong-allocation','wrong-task','created-without-id','initialized-store','nonempty-data','symlink-data','unsafe-data','missing-record']){
  const root=join(directory,uuid()),id=uuid(),path=join(root,'datasets',id);await fs.mkdir(path,{recursive:true,mode:0o700})
  const d={format:'starter-dataset/v1',mode:'test',datasetId:id,path,managerId:registry.managerId,allocationId:uuid(),task:registry.task,containerName:'starter-dataset-'+id,creationPhase:mode==='create-requested-public'?'create-requested':'intent',dataDirectory:join(path,'pgdata')}
  if(mode!=='create-requested-public'){d.privatePath=join(path,'private');await fs.mkdir(d.privatePath,{mode:0o700})}
  await fs.mkdir(d.dataDirectory,{mode:0o700});await saveDataset(d)
  // Prove that the exact fresh name is absent before attempting cleanup. No
  // image miss, permission or daemon failure is relabeled as an absent resource.
  try{await run('docker',['inspect',d.containerName]);fail('unexpected container at fresh intent name')}catch(error){if(!absentInspect(error,d.containerName))throw error}
  const expectedPass=mode==='intent-private'||mode==='create-requested-public'
  switch(mode){
   case 'wrong-name':d.containerName='starter-dataset-'+uuid();break
   case 'wrong-manager':d.managerId=uuid();break
   case 'wrong-allocation':d.allocationId=uuid();break
   case 'wrong-task':d.task='other-task';break
   case 'created-without-id':d.creationPhase='created';await saveDataset(d);break
   case 'initialized-store':d.clusterSystemIdentifier='123';await saveDataset(d);break
   case 'nonempty-data':await fs.writeFile(join(d.dataDirectory,'PG_VERSION'),'17',{mode:0o600});break
   case 'symlink-data':await fs.rmdir(d.dataDirectory);await fs.symlink(join(path,'private'),d.dataDirectory);break
   case 'unsafe-data':await fs.chmod(d.dataDirectory,0o755);break
   case 'missing-record':await fs.unlink(join(d.privatePath,'control.json'));break
  }
  let rejected=false;try{await destroyDataset(d)}catch{rejected=true}
  assert.equal(!rejected,expectedPass,mode)
  if(expectedPass){assert.equal(d.cleanupProof.kind,'exact-uncreated-intent');assert.equal(await fs.lstat(d.dataDirectory).then(()=>true,()=>false),false)}
  else if(mode==='nonempty-data')assert.equal((await fs.readFile(join(d.dataDirectory,'PG_VERSION'),'utf8')),'17')
  summary.cases.push({mode,status:'passed',observed:rejected?'rejected':'exactly-absent-and-empty-data-removed',containerCreationRequested:false})
  // Only this proof's fresh private files; there were zero Docker mutations.
  await fs.rm(root,{recursive:true});await write(join(directory,'summary.json'),summary)
 }
 const selector='starter-dataset-'+uuid(),error=cause=>({exitCode:1,stdout:Buffer.from('[]\n'),cause})
 for(const cause of ['permission denied','daemon disconnected','network failed','error: no such object: starter-dataset-'+uuid(),'error: no such object: '+selector+'\ndaemon disconnected'])assert.equal(absentInspect(error(cause),selector),false)
 for(const stdout of ['null','network response'])assert.equal(absentInspect({...error('error: no such object: '+selector),stdout:Buffer.from(stdout)},selector),false)
 summary.exactAbsenceNegatives=7;summary.status='passed'
}finally{await write(join(directory,'summary.json'),summary)}
console.log(JSON.stringify({source:summary.source,status:summary.status,cases:summary.cases,exactAbsenceNegatives:summary.exactAbsenceNegatives,resourceCreationRequests:0,evidence:directory}))
