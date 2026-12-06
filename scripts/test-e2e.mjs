#!/usr/bin/env node
import { installCancellation } from './runtime-env/core.mjs'
installCancellation()
import { parseArgs } from 'node:util'
import * as fs from 'node:fs/promises'
import { join,resolve } from 'node:path'
import { selectSuites,suites } from './runtime-env/suites.mjs'
import { Environment,describe } from './runtime-env/environment.mjs'
import { home,uuid,run,write,json,hash,fail } from './runtime-env/core.mjs'
import { build as buildArtifact } from './runtime-env/build.mjs'
import { loadArtifact } from './runtime-env/artifact.mjs'
import { prepareEmbeddedSamples } from './runtime-env/embedded-fixture.mjs'
import { caseResults,requireCompleteResult } from './runtime-env/results.mjs'
import { probe } from './runtime-env/probe.mjs'
async function main(){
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
let artifact=values.artifact?await loadArtifact(values.artifact):null
const sourceCommit=values.source||artifact.source.commit
if(!/^[a-f0-9]{40}$/.test(sourceCommit))fail('source requires full immutable commit SHA')
if(values.artifact&&selected.some(s=>suites[s].kind!=='artifact'))fail('artifact cannot be mixed with dev-fixture suites')
if(selected.some(s=>['smoke','downstream'].includes(s)))fail('smoke requires target; downstream uses explicit generated-application adapter')
const runId=uuid(),root=join(home(),'runs',runId);await fs.mkdir(root,{recursive:true,mode:0o700})
const worktree=join(root,'worktree')
await run('git',['worktree','add','--detach',worktree,sourceCommit])
let failed=false
try{
 if(selected.some(s=>suites[s].kind==='artifact')&&!artifact){const dir=join(root,'artifacts');await fs.mkdir(dir,{mode:0o700});artifact=await buildArtifact(manager.root,worktree,dir,{clean:true})}
 for(const suite of selected){
  const attemptId=uuid(), evidence=join(root,attemptId);await fs.mkdir(evidence,{mode:0o700})
  let d,result={format:'starter-test-result/v1',runId,attemptId,suite,project:suite,sourceCommit,layer:suites[suite].layer,targetKind:suites[suite].kind,status:'environment-failed',cleanup:'not-run'}
  try {
   const embedded=suites[suite].kind==='artifact'
   d=await manager.prepareRun(embedded?artifact:sourceCommit,embedded?'embedded-delivery':'none',{worktree,clean:true,targetKind:embedded?'artifact':'dev-fixture',build:embedded?artifact:undefined,suite,issuer:values.issuer})
   const samples=embedded?await prepareEmbeddedSamples(d):null
   result={...result,source:d.source,instanceId:d.instanceId,datasetId:d.dataset.datasetId,origin:d.origins.local,buildId:d.build?.buildId||null,artifactSHA256:d.build?.artifactSHA256||null}
   const target=join(evidence,'target.json');await write(target,describe(d))
   const runtime=await json(d.privateEnvironmentFile)
   const env={...process.env,...(embedded?{}:runtime),STARTER_E2E_SUITE:suite,STARTER_E2E_TARGET:target,...(samples?{STARTER_E2E_PERSONAS:samples.personasFile}:{})}
   const web=embedded?join(worktree,'web'):join(d.devDirectory,'source/web')
   if(embedded)await run('corepack',['pnpm','install','--frozen-lockfile'],{cwd:web})
   const config=embedded?['--config=playwright.artifact.config.js']:[]
   const listing=await run('corepack',['pnpm','exec','playwright','test',...config,'--project',suite,'--list','--reporter=json'],{cwd:web,env})
   const inventory=JSON.parse(listing)
   const count=node=>(node.specs?.length||0)+(node.suites||[]).reduce((n,s)=>n+count(s),0)
   result.caseCount=(inventory.suites||[]).reduce((n,s)=>n+count(s),0)
   if(!result.caseCount)fail('zero matched tests')
   await fs.writeFile(join(evidence,'case-inventory.json'),listing,{mode:0o600})
   result.status='failed'
   try{const raw=await run('corepack',['pnpm','exec','playwright','test',...config,'--project',suite,'--retries=0','--reporter=json','--output',join(evidence,'browser')],{cwd:web,env});await fs.writeFile(join(evidence,'raw-result.json'),raw,{mode:0o600});result.rawSHA256=hash(raw);const report=JSON.parse(raw);result.cases=caseResults(report,suite);requireCompleteResult(report,result.caseCount);result.exitCode=0;result.status='passed'}
   catch(e){result.exitCode=e.exitCode??1;if(e.stdout){await fs.writeFile(join(evidence,'raw-result.json'),e.stdout,{mode:0o600});result.rawSHA256=hash(e.stdout);try{result.cases=caseResults(JSON.parse(e.stdout),suite)}catch{}}await fs.writeFile(join(evidence,'failure.log'),String(e.cause||e.stack),{mode:0o600});throw e}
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

}
main().catch(e=>{console.error(JSON.stringify({format:'starter-test-result/v1',status:'environment-failed',error:e.message}));process.exitCode=1})
