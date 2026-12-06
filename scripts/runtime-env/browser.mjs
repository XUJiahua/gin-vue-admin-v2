// Browser dependencies use the same bounded scratch/build lock; cases remain pinned to source.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {budget,stateBudget} from './build.mjs'
import {snapshot,verifyFrozen} from './source.mjs'
import {run,lock,buildHome,privateRoot,uuid,write,hash,fail,withCleanup,json} from './core.mjs'
import {publicState} from './state.mjs'
import {probe} from './probe.mjs'
import {caseResults,requireCompleteResult,requireCaseIdentity} from './results.mjs'
import {ownedOracleEvidence,validatePrivateEvidence} from './oracle-evidence.mjs'
export async function prepareBrowserSource(manager,worktree,source,runId){
 return lock(join(buildHome(),'build.lock'),async()=>{
  await budget(buildHome());await stateBudget(manager.root);await privateRoot(buildHome())
  const id=uuid(),directory=join(buildHome(),id),saved=join(manager.root,'browser-sources',id);await fs.mkdir(directory,{mode:0o700});await fs.mkdir(saved,{recursive:true,mode:0o700})
  let frozen
  try{
   frozen=await snapshot(worktree,join(saved,'source'),{clean:true})
   if(frozen.sourceHash!==source.sourceHash||frozen.commit!==source.commit)fail('browser source differs from artifact/case pin')
   await fs.cp(join(saved,'source'),join(directory,'source'),{recursive:true,errorOnExist:true,force:false})
   const ref={format:'starter-browser-source/v1',id,directory,snapshotDirectory:saved,managerId:(await manager.registry()).managerId,runId,source:frozen}
   await write(join(saved,'browser-source.json'),ref);await write(join(directory,'browser-source.json'),ref)
   await run('corepack',['pnpm','install','--frozen-lockfile'],{cwd:join(directory,'source/web')});await verifyFrozen(join(directory,'source'),frozen);return ref
  }catch(e){await write(join(saved,'failure-'+uuid()+'.json'),{status:'environment-failed',error:e.message,source:frozen||null,expectedSourceHash:source.sourceHash,runId});await withCleanup(()=>fs.rm(directory,{recursive:true}));throw e}

 })
}
export async function releaseBrowserSource(manager,ref){
 if(ref.managerId!==(await manager.registry()).managerId||ref.directory!==join(buildHome(),ref.id))fail('browser source ownership mismatch')
 await privateRoot(ref.directory);const stored=await json(join(ref.directory,'browser-source.json'));if(JSON.stringify(stored)!==JSON.stringify(ref))fail('browser source registration mismatch')
 await fs.rm(ref.directory,{recursive:true})
}
export async function runOracleBrowser(manager,d,{worktree,suite,personas,evidence,expected}){
 if(d.mode!=='test'||d.state!=='ready'||!['embedded','downstream'].includes(suite)||![3,4].includes(expected))fail('explicit finite oracle browser suite and denominator required')
 await probe(d.origins.local,d,d.build)
 await ownedOracleEvidence(manager,d,evidence,personas);const target=join(evidence,'target.json');await write(target,publicState(d))
 let ref,result={format:'starter-test-result/v1',layer:suite==='embedded'?'embedded-e2e':'downstream-e2e',suite,runId:d.runId,attemptId:uuid(),ownedEvidence:evidence,source:d.build.source,buildId:d.build.buildId,artifactSHA256:d.build.artifactSHA256,instanceId:d.instanceId,datasetId:d.dataset.datasetId,status:'environment-failed',cleanup:'not-run'}
 try{
  ref=await prepareBrowserSource(manager,worktree,d.build.source,d.runId)
  const args=['pnpm','exec','playwright','test','--config='+ (suite==='embedded'?'playwright.delivery.config.js':'playwright.application.config.js'),'--retries=0','--reporter=json','--output',join(evidence,'browser')]
  const env={...process.env,STARTER_E2E_SUITE:suite,STARTER_E2E_TARGET:target,STARTER_E2E_PERSONAS:personas,STARTER_DELIVERY_URL:d.origins.local,STARTER_FRESH_URL:d.origins.local}
  const web=join(ref.directory,'source/web'),inventory=await run('corepack',[...args,'--list'],{cwd:web,env,privateFiles:true}),cases=caseResults(JSON.parse(inventory),suite)
  if(cases.length!==expected)fail('oracle case inventory denominator changed')
  await fs.writeFile(join(evidence,'case-inventory.json'),inventory,{mode:0o600});result.status='failed'
  const raw=await run('corepack',args,{cwd:web,env,privateFiles:true});await fs.writeFile(join(evidence,'raw-result.json'),raw,{mode:0o600});result.rawSHA256=hash(raw)
  result.cases=caseResults(JSON.parse(raw),suite);requireCompleteResult(JSON.parse(raw),expected);requireCaseIdentity(result.cases,cases.map(c=>c.caseId));result.status='passed'
 }catch(e){result.error=e.message;result.exitCode=e.exitCode;if(e.stdout?.length){await fs.writeFile(join(evidence,'raw-result.json'),e.stdout,{mode:0o600});result.rawSHA256=hash(e.stdout);try{result.cases=caseResults(JSON.parse(e.stdout),suite)}catch{/* Original non-JSON output remains a failed raw attempt. */}}await fs.writeFile(join(evidence,'failure.log'),String(e.cause||e.stack),{mode:0o600});throw e}
 finally{
  try{if(ref)await withCleanup(()=>releaseBrowserSource(manager,ref));result.cleanup='success'}catch(e){result.cleanup='failed';result.cleanupError=e.message;result.status='failed'}
  await write(join(evidence,'result.json'),result);await validatePrivateEvidence(evidence)
 }
 if(result.status!=='passed'||result.cleanup!=='success')fail('browser execution/cleanup failed')
 return result
}
