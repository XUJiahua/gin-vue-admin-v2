#!/usr/bin/env node
// Explicit finite preview; source/build identity and existing registry owner locks.
import {parseArgs} from 'node:util'
import {Environment} from './runtime-env/environment.mjs'
import {loadArtifact} from './runtime-env/artifact.mjs'
import {tunnelProfile} from './runtime-env/tunnel-profile.mjs'
import {run,uuid,installCancellation,withCleanup} from './runtime-env/core.mjs'
installCancellation()
const {values,positionals}=parseArgs({allowPositionals:true,options:{artifact:{type:'string'},source:{type:'string'},suite:{type:'string',default:'tunnel'},instance:{type:'string'},allocation:{type:'string'}}})
const manager=new Environment();await manager.init()
try{
 if(positionals.length!==1)throw Error('one explicit up|destroy action required')
 if(positionals[0]==='destroy'){
  if(!values.instance||!values.allocation)throw Error('destroy requires exact instance and allocation')
  console.log(JSON.stringify(await manager.destroy(values.instance,values.allocation)))
 }else if(positionals[0]==='up'){
  if(!/^[a-f0-9]{40}$/.test(values.source)||!values.artifact)throw Error('up requires immutable --source and --artifact')
  if((await run('git',['rev-parse','HEAD'])).toString().trim()!==values.source||(await run('git',['status','--porcelain'])).length)throw Error('exact clean source required')
  const artifact=await loadArtifact(values.artifact,{sourceCommit:values.source})
  const d=await manager.up({mode:'preview',suite:values.suite,fixture:tunnelProfile(values.suite).fixture,targetKind:'tunnel-topology',build:artifact,worktree:process.cwd(),runId:uuid(),clean:true})
  console.log(JSON.stringify({status:'processes-ready',classification:'owned preview; login/edge registration/acceptance pending',owner:d.task,instanceId:d.instanceId,allocationId:d.allocationId,source:d.source,buildId:d.build.buildId,artifactSHA256:d.build.artifactSHA256,...d.tunnel.preview}))
 }else throw Error('unknown finite preview action')
}catch(error){
 let cleanup={status:'not-created'}
 if(error.instanceId&&error.allocationId){try{cleanup=await withCleanup(()=>manager.destroy(error.instanceId,error.allocationId))}catch{cleanup={status:'cleanup-failed',instanceId:error.instanceId,allocationId:error.allocationId}}}
 console.error(JSON.stringify({status:'environment-failed',phase:'tunnel-preview',error:error.message,cleanup}));process.exitCode=1
}
