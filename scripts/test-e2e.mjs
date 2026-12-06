#!/usr/bin/env node
import { installCancellation } from './runtime-env/core.mjs'
installCancellation()
import { parseArgs } from 'node:util'
import * as fs from 'node:fs/promises'
import { join,resolve } from 'node:path'
import { selectSuites,suites } from './runtime-env/suites.mjs'
import { Environment,describe } from './runtime-env/environment.mjs'
import { home,uuid,run,write,json,hash,fail } from './runtime-env/core.mjs'
import { probe } from './runtime-env/probe.mjs'
const {values}=parseArgs({options:{suite:{type:'string'},source:{type:'string'},artifact:{type:'string'},target:{type:'string'},issuer:{type:'string'}}})
const selected=selectSuites(values.suite)
if([values.source,values.artifact,values.target].filter(Boolean).length!==1)fail('exactly one source/artifact/target required')
const manager=new Environment();await manager.init()
if(values.target){
 if(selected.length!==1||selected[0]!=='smoke')fail('existing human preview permits only non-mutating smoke')
 const target=await json(resolve(values.target));if(target.format!=='starter-environment/v1'||target.targetKind!=='artifact')fail('invalid target descriptor')
 const actual=await manager.select(target.instanceId)
 if(actual.allocationId!==target.allocationId)fail('allocation mismatch')
 await probe(actual.origins.local,actual,actual.build);console.log(JSON.stringify({status:'passed',layer:'probe',instanceId:actual.instanceId}));process.exit(0)
}
if(!values.source)fail('artifact suite adapters require allocated Dataset; direct artifact CLI not implemented yet')
if(!/^[a-f0-9]{40}$/.test(values.source))fail('source requires full immutable commit SHA')
for(const suite of selected)if(suites[suite].kind!=='dev-fixture')fail('use explicit delivery/downstream lifecycle adapter for artifact suite')
const runId=uuid(),root=join(home(),'runs',runId);await fs.mkdir(root,{recursive:true,mode:0o700})
const worktree=join(root,'worktree')
await run('git',['worktree','add','--detach',worktree,values.source])
let failed=false
try{
 for(const suite of selected){
  const attemptId=uuid(), evidence=join(root,attemptId);await fs.mkdir(evidence,{mode:0o700})
  let d,result={format:'starter-test-result/v1',runId,attemptId,suite,project:suite,sourceCommit:values.source,layer:suites[suite].layer,targetKind:suites[suite].kind,status:'environment-failed',cleanup:'not-run'}
  try {
   d=await manager.prepareRun(values.source,'none',{worktree,clean:true,targetKind:'dev-fixture',suite,issuer:values.issuer})
   result={...result,source:d.source,instanceId:d.instanceId,datasetId:d.dataset.datasetId,origin:d.origins.local}
   const target=join(evidence,'target.json');await write(target,describe(d))
   const runtime=await json(d.privateEnvironmentFile)
   const env={...process.env,...runtime,STARTER_E2E_SUITE:suite,STARTER_E2E_TARGET:target}
   const web=join(d.root,'dev/source/web')
   const listing=await run('corepack',['pnpm','exec','playwright','test','--project',suite,'--list','--reporter=json'],{cwd:web,env})
   const inventory=JSON.parse(listing)
   const count=node=>(node.specs?.length||0)+(node.suites||[]).reduce((n,s)=>n+count(s),0)
   result.caseCount=(inventory.suites||[]).reduce((n,s)=>n+count(s),0)
   if(!result.caseCount)fail('zero matched tests')
   await fs.writeFile(join(evidence,'case-inventory.json'),listing,{mode:0o600})
   result.status='failed'
   try{const raw=await run('corepack',['pnpm','exec','playwright','test','--project',suite,'--retries=0','--reporter=json','--output',join(evidence,'browser')],{cwd:web,env});await fs.writeFile(join(evidence,'raw-result.json'),raw,{mode:0o600});result.rawSHA256=hash(raw);result.status='passed'}
   catch(e){if(e.stdout){await fs.writeFile(join(evidence,'raw-result.json'),e.stdout,{mode:0o600});result.rawSHA256=hash(e.stdout)}await fs.writeFile(join(evidence,'failure.log'),String(e.cause||e.stack),{mode:0o600});throw e}
  }catch(e){result.error=e.message;failed=true}
  finally{
   if(!d){const allocated=(await manager.status()).filter(x=>x.worktree===worktree&&x.mode==='test'&&x.state!=='destroyed');if(allocated.length===1)d=allocated[0]}
   if(d){try{await manager.closeRun(d.instanceId,d.allocationId);result.cleanup='success'}catch(e){result.cleanup='failed';result.cleanupError=e.message;failed=true}}
   await write(join(evidence,'result.json'),result)
   console.log(JSON.stringify({suite,status:result.status,cleanup:result.cleanup,evidence}))
  }
 }
}finally{await run('git',['worktree','remove','--force',worktree])}
process.exitCode=failed?1:0
