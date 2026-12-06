#!/usr/bin/env node
import {datasetPrivate} from './runtime-env/state.mjs'
// Production shape acceptance: same shared artifact/Environment, original OIDC cases, normal TLS.
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {Environment,describe} from './runtime-env/environment.mjs'
import {loadArtifact} from './runtime-env/artifact.mjs'
import {run,write,json,uuid,hash,installCancellation,withCleanup,alive,stopProcess} from './runtime-env/core.mjs'
import {prepareBrowserSource,releaseBrowserSource} from './runtime-env/browser.mjs'
import {startTrustedBrowser} from './runtime-env/trusted-browser.mjs'
import {probeTLS,resumeTLS} from './runtime-env/tls.mjs'
import {startProcess} from './runtime-env/process.mjs'
import {sql} from './runtime-env/dataset.mjs'
import {caseResults,requireCompleteResult,requireCaseIdentity,escapeCaseTitle} from './runtime-env/results.mjs'
import {publishServiceLogs,secretValues,secureEvidence} from './runtime-env/evidence.mjs'
import {fingerprint,checkoutSource} from './runtime-env/source.mjs'
installCancellation()
const {values}=parseArgs({options:{artifact:{type:'string'},case:{type:'string'}}})
const artifact=await loadArtifact(values.artifact),manager=new Environment();await manager.init()
const runId=uuid(),root=join(manager.root,'strict-tls',runId);await fs.mkdir(root,{recursive:true,mode:0o700})
const worktrees=[join(root,'cases'),join(root,'wrong-route')],results=[]
let sourceRef,other,first,failed=false,inventory=[]
const index={format:'starter-strict-tls-index/v1',runId,scope:values.case?'explicit-case':'full-suite',sourceCommit:artifact.source.commit,sourceHash:artifact.source.sourceHash,buildId:artifact.buildId,artifactSHA256:artifact.artifactSHA256,managerSource:{commit:(await run('git',['rev-parse','HEAD'])).toString().trim(),...await fingerprint(process.cwd())},public:'not-configured',results}
async function prepare(){return manager.prepareRun(artifact,'oidc-strict',{worktree:worktrees[0],clean:true,build:artifact,runId,tls:true})}
async function caFailure(args){try{await run('curl',['--silent','--show-error','--noproxy','*',...args]);assert.fail('invalid TLS peer was accepted')}catch(e){assert.equal(e.exitCode,60,'negative must be an ordinary certificate verification failure')}}
async function wrongRoute(d,evidence){
 const ca=join(d.tls.directory,'ca.crt'),probeEnv={...process.env,NODE_EXTRA_CA_CERTS:ca}
 await caFailure([d.origins.local+'/readyz']);await caFailure(['--cacert',ca,'--resolve',`unlisted.preview.invalid:${d.tls.port}:127.0.0.1`,`https://unlisted.preview.invalid:${d.tls.port}/readyz`])
 await stopProcess(d.tls.gatewayProcess)
 const file=join(d.tls.directory,'wrong-route.json');await write(file,{key:join(d.tls.directory,'server.key'),cert:join(d.tls.directory,'server.crt'),upstream:other.slot,port:d.tls.port})
 const log=join(d.root,'runtime','wrong-route-'+uuid()+'.log')
 d.tls.gatewayProcess=await startProcess(process.execPath,[fileURLToPath(new URL('./runtime-env/tls-gateway.mjs',import.meta.url)),file],{env:process.env,log});await manager.save(d)
 try{
  let meta
  for(let n=0;n<40;n++){try{meta=JSON.parse(await run('curl',['--fail','--silent','--noproxy','*','--cacert',ca,d.origins.local+'/__starter/preview']));break}catch{await new Promise(r=>setTimeout(r,100))}}
  assert.equal(meta?.instanceId,other.instanceId,'wrong route must reach the OTHER REAL embedded instance')
  await assert.rejects(probeTLS(d,artifact))
  await write(join(evidence,'tls-negative-controls.json'),{status:'passed',untrustedCA:'rejected with certificate code60',wrongHostname:'rejected with certificate code60',wrongRoute:{expected:d.instanceId,actual:other.instanceId,tls:'normally verified'},sourceHash:artifact.source.sourceHash,buildId:artifact.buildId})
 }finally{if(await alive(d.tls.gatewayProcess))await stopProcess(d.tls.gatewayProcess);await resumeTLS(manager,d);await probeTLS(d,artifact)}
}
async function command(d,evidence,extra=[]){
 const target=join(evidence,'target.json');await write(target,describe(d))
 const personas=await json(datasetPrivate(d.dataset,'personas.json')),state=join(d.root,'private/account-state.json')
 await write(state,{format:'starter-account-test-state/v1',managerId:d.managerId,instanceId:d.instanceId,allocationId:d.allocationId,datasetId:d.dataset.datasetId})
 const browser=await startTrustedBrowser(manager,d,evidence)
 const environment={...process.env,NODE_EXTRA_CA_CERTS:join(d.tls.directory,'ca.crt'),STARTER_E2E_SUITE:'oidc-embedded',STARTER_E2E_STRICT_TLS:'1',STARTER_E2E_TARGET:target,STARTER_E2E_CDP:browser.endpoint,STARTER_E2E_CDP_ARTIFACTS:browser.artifacts,STARTER_E2E_PASSWORD:personas.password,STARTER_E2E_OIDC_PASSWORD:d.idp.password,STARTER_E2E_KEYCLOAK_ISSUER:d.idp.issuer,STARTER_E2E_KEYCLOAK_ADMIN_USERNAME:d.idp.adminUsername,STARTER_E2E_KEYCLOAK_ADMIN_PASSWORD:d.idp.adminPassword,STARTER_E2E_ACCESS_STATE:state}
 const seed=join(d.root,'private/strict-seed.json');await write(seed,{package:join(sourceRef.directory,'source/web/package.json'),endpoint:browser.endpoint,artifacts:browser.artifacts,origin:d.origins.local,password:personas.password,oidcPassword:d.idp.password,result:join(evidence,'sample-result.json')})
 return {environment,seed,browser,args:['pnpm','exec','playwright','test','--config=playwright.strict.config.js','--project=oidc-embedded',...extra],web:join(sourceRef.directory,'source/web')}
}
try{
 for(const path of worktrees)await checkoutSource(process.cwd(),path,artifact.source.commit,artifact.source)
 sourceRef=await prepareBrowserSource(manager,worktrees[0],artifact.source,runId)
 other=await manager.prepareRun(artifact,'none',{worktree:worktrees[1],clean:true,build:artifact,runId,slot:(await manager.registry()).slots[1]})
 first=await prepare()
 const listing=join(root,'inventory');await fs.mkdir(listing,{mode:0o700});const discovery=await command(first,listing)
 const raw=await run('corepack',[...discovery.args,'--list','--reporter=json'],{cwd:discovery.web,env:discovery.environment});await fs.writeFile(join(listing,'case-inventory.json'),raw,{mode:0o600})
 inventory=caseResults(JSON.parse(raw),'oidc-embedded');assert.equal(inventory.length,5,'all original OIDC cases must be discovered')
 let selected=inventory;if(values.case){selected=inventory.filter(c=>c.title===values.case||c.caseId===values.case);assert.equal(selected.length,1,'exactly one explicit case required')}
 index.discovered=inventory.map(c=>c.caseId);index.selected=selected.map(c=>c.caseId);index.uncovered=inventory.filter(c=>!selected.includes(c)).map(c=>c.caseId)
 // Discovery's browser resource belongs to the first Dataset. Reuse its CDP endpoint for the first case.
 for(const selection of selected){
  const attemptId=uuid(),evidence=join(root,attemptId);await fs.mkdir(evidence,{mode:0o700})
  let d=first;first=null;let secrets=[]
  const result={format:'starter-strict-tls/v2',runId,attemptId,layer:'embedded-strict-tls-e2e',suite:'oidc-embedded',caseId:selection.caseId,source:artifact.source,sourceHash:artifact.source.sourceHash,buildId:artifact.buildId,artifactSHA256:artifact.artifactSHA256,status:'environment-failed',cleanup:'not-run',public:'not-configured'}
  try{
   d||=await prepare();Object.assign(result,{instanceId:d.instanceId,datasetId:d.dataset.datasetId,origin:d.origins.local,realmId:d.idp.realmId,clientUUID:d.idp.clientUUID,caSHA256:d.tls.caSHA256})
   // First browser was created for discovery. Give its same shared download path to the selected worker.
   let execution
   if(results.length===0){execution=discovery;execution.seed=join(d.root,'private/strict-seed.json')}
   else execution=await command(d,evidence)
   result.browser=execution.browser.provenance
   secrets=secretValues(execution.environment)
   await wrongRoute(d,evidence)
   const appTLS=Number((await sql(d.dataset,"SELECT count(*) FROM pg_stat_ssl s JOIN pg_stat_activity a USING(pid) WHERE s.ssl AND a.usename='app' AND a.application_name='starterd';")).toString().trim());assert.ok(appTLS>0,'actual application PG connections must use TLS')
   result.pgTLSConnections=appTLS;result.tls='normal CA/hostname verification; PostgreSQL verify-full; production SecureCookies'
   await run(process.execPath,[fileURLToPath(new URL('./runtime-env/strict-seed.mjs',import.meta.url)),execution.seed],{env:execution.environment})
   result.status='failed'
   const raw=await run('corepack',[...execution.args,selection.file,'--grep',escapeCaseTitle(selection.title)+'$','--retries=0','--reporter=json','--output',join(evidence,'browser')],{cwd:execution.web,env:execution.environment})
   await fs.writeFile(join(evidence,'raw-result.json'),raw,{mode:0o600});result.rawSHA256=hash(raw);result.cases=caseResults(JSON.parse(raw),'oidc-embedded');requireCompleteResult(JSON.parse(raw),1);requireCaseIdentity(result.cases,[selection.caseId]);result.status='passed'
  }catch(e){failed=true;result.error=e.message;if(e.stdout?.length){await fs.writeFile(join(evidence,'raw-result.json'),e.stdout,{mode:0o600});result.rawSHA256=hash(e.stdout);try{result.cases=caseResults(JSON.parse(e.stdout),'oidc-embedded')}catch{}}await fs.writeFile(join(evidence,'failure.log'),String(e.cause||e.stack),{mode:0o600})}
  finally{
   try{if(d)await manager.closeRun(d.instanceId,d.allocationId);result.cleanup='success'}catch(e){failed=true;result.cleanup='failed';result.cleanupError=e.message;result.cleanupEvidence=e.cleanupEvidencePath||null}
   if(d){result.privateServiceLogs=(await manager.select(d.instanceId)).dataset?.logEvidence||[];try{result.rawLogs=await publishServiceLogs(d,evidence,secrets);result.evidenceStatus='passed'}catch(e){failed=true;result.evidenceStatus='failed';result.evidenceError=e.message}}
   await write(join(evidence,'result.json'),result);await secureEvidence(evidence);results.push(result);console.log(JSON.stringify({caseId:selection.caseId,status:result.status,cleanup:result.cleanup,evidence}))
  }
 }
}catch(e){failed=true;index.error=e.message;await fs.writeFile(join(root,'environment-failure.log'),String(e.cause||e.stack),{mode:0o600})}
finally{
 const cleanup=[]
 await withCleanup(async()=>{
 index.allocated=(await manager.status()).filter(d=>d.mode==='test'&&d.runId===runId).map(d=>({instanceId:d.instanceId,allocationId:d.allocationId,datasetId:d.dataset?.datasetId,buildId:d.build?.buildId,state:d.state}))
  for(const d of (await manager.status()).filter(d=>d.mode==='test'&&d.runId===runId)){try{await manager.closeRun(d.instanceId,d.allocationId)}catch(e){cleanup.push({instanceId:d.instanceId,error:e.message,cleanupEvidence:e.cleanupEvidencePath||null})}}
  if(sourceRef)try{await releaseBrowserSource(manager,sourceRef)}catch(e){cleanup.push({source:'browser',error:e.message})}
  for(const path of worktrees)try{if(await fs.lstat(path).then(()=>true,()=>false))await run('git',['worktree','remove','--force',path])}catch(e){cleanup.push({worktree:path,error:e.message})}
 })
 if(cleanup.length)failed=true
 index.status=failed?'failed':'passed';index.cleanup={status:cleanup.length?'failed':'success',errors:cleanup};await write(join(root,'index.json'),index);await secureEvidence(root)
 console.log(JSON.stringify({status:index.status,cleanup:index.cleanup.status,sourceCommit:artifact.source.commit,sourceHash:artifact.source.sourceHash,buildId:artifact.buildId,artifactSHA256:artifact.artifactSHA256,evidence:root}));process.exitCode=failed?1:0
}
