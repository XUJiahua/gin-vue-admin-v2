#!/usr/bin/env node
// Finite adapter for the existing Python acceptance oracles. Request/result files stay private.
import * as fs from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {Environment,describe} from './runtime-env/environment.mjs'
import {json,write,uuid,fail,home,installCancellation,run} from './runtime-env/core.mjs'
import {loadArtifact} from './runtime-env/artifact.mjs'
import {build} from './runtime-env/build.mjs'
import {checkoutSource} from './runtime-env/source.mjs'
import {runOracleBrowser} from './runtime-env/browser.mjs'
import {backupDataset} from './runtime-env/recovery.mjs'
installCancellation()
const [requestPath,resultPath]=process.argv.slice(2)
if(!requestPath||!resultPath||process.argv.length!==4)fail('private request and result files required')
const request=await json(resolve(requestPath)),manager=new Environment();await manager.init()
let result
try{
 if(request.action==='readme'){
  result=describe(await manager.prepareRun(request.commit,'readme',{worktree:resolve(request.worktree),clean:true,runId:request.runId,targetKind:'readme-dev'}))
 }else if(request.action==='checkout'){
  await checkoutSource(resolve(request.repository),resolve(request.worktree),request.commit,request.artifact?(await loadArtifact(request.artifact)).source:undefined);result={worktree:resolve(request.worktree)}
 }else if(request.action==='cleanup-run'){
  if(!/^[a-f0-9-]{36}$/.test(request.runId))fail('exact test run identity required')
  const candidates=(await manager.status()).filter(d=>d.mode==='test'&&d.runId===request.runId).sort((a,b)=>Number(Boolean(b.datasetOwner))-Number(Boolean(a.datasetOwner))),errors=[]
  for(const d of candidates){try{await manager.closeRun(d.instanceId,d.allocationId)}catch(e){errors.push({instanceId:d.instanceId,error:e.message})}}
  result={cleanup:errors.length?'failed':'success',errors};if(errors.length)fail('test run cleanup has retained failures')
 }else if(request.action==='build'){
  const directory=join(manager.root,'artifacts');await fs.mkdir(directory,{recursive:true,mode:0o700})
  const artifact=await build(manager.root,resolve(request.worktree),directory,{clean:true})
  result={manifestPath:join(artifact.directory,'release/manifest.json'),source:artifact.source,buildId:artifact.buildId,artifactSHA256:artifact.artifactSHA256}
 }else if(request.action==='allocate'){
  const artifact=await loadArtifact(request.artifact)
  const d=await manager.prepareRun(artifact,request.fixture||'none',{worktree:resolve(request.worktree),clean:true,build:artifact,runId:request.runId,prepareOnly:true})
  result=describe(d)
 }else if(request.action==='restore'){
  const owner=await manager.select(request.instanceId)
  if(owner.mode!=='test'||!owner.runId||request.allocationId!==owner.allocationId)fail('restore requires exact owned test allocation')
  const backup=await json(request.backup)
  result=describe(await manager.prepareRun(owner.build,'none',{worktree:resolve(request.worktree),clean:true,build:owner.build,runId:owner.runId,restoreBackup:backup}))
 }else {
  const d=await manager.select(request.instanceId)
  if(d.mode!=='test'||request.allocationId!==d.allocationId)fail('acceptance bridge requires exact test allocation')
  if(request.action==='switch'){
   const candidate=await loadArtifact(request.artifact)
   result=describe(await manager.refresh(d.instanceId,{build:candidate}))
  }else if(request.action==='reject-startup'){
   const candidate=await loadArtifact(request.artifact);let failed=false
   try{await manager.refresh(d.instanceId,{build:candidate})}catch{failed=true}
   const current=await manager.select(d.instanceId),failure=(current.runtimeLogEvidence||[]).find(log=>log.buildId===candidate.buildId&&Number.isInteger(log.exitCode)&&log.exitCode!==0)
   if(!failed||!failure||current.state!=='ready'||current.activeBuildId!==d.build.buildId)fail('startup-rejection control requires compiled candidate nonzero exit and verified old-build recovery')
   result={status:'passed',scope:'negative-startup-control',candidate:{buildId:candidate.buildId,source:candidate.source,artifactSHA256:candidate.artifactSHA256},failure,oldBuildId:current.activeBuildId}
  }else if(request.action==='browser')result=await runOracleBrowser(manager,d,request)
  else if(request.action==='start')result=describe(await manager.recover(d.instanceId))
  else if(request.action==='stop')result=describe(await manager.stop(d.instanceId))
  else if(request.action==='destroy')result=await manager.closeRun(d.instanceId,d.allocationId)
  else if(request.action==='replica')result=describe(await manager.prepareReplica(d.instanceId,resolve(request.worktree)))
  else if(request.action==='backup')result=await manager.operation(d.instanceId,async current=>{
   const path=join(current.root,'evidence','backup-'+uuid()+'.dump');await fs.mkdir(join(current.root,'evidence'),{recursive:true,mode:0o700})
   const backup=await backupDataset(current.dataset,path),manifestPath=path+'.json';await write(manifestPath,backup);return {manifestPath,sha256:backup.sha256,rows:backup.rows}
  })
  else fail('unknown acceptance bridge action')
 }
 await write(resolve(resultPath),{format:'starter-environment-bridge/v1',status:'success',result})
}catch(error){await write(resolve(resultPath),{format:'starter-environment-bridge/v1',status:'environment-failed',error:error.message});throw error}
