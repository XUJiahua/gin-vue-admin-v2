#!/usr/bin/env node
// Dedicated recovery gate; same Environment lifecycle, two independent PG stores.
import * as fs from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {Environment} from './runtime-env/environment.mjs'
import {loadArtifact,releasePath} from './runtime-env/artifact.mjs'
import {assertDatasetIdentity,sql} from './runtime-env/dataset.mjs'
import {checkoutSource,verifyFrozen} from './runtime-env/source.mjs'
import {home,privateRoot,write,run,uuid,hash,fail,withCleanup,installCancellation} from './runtime-env/core.mjs'

installCancellation()
const {values}=parseArgs({options:{artifact:{type:'string'}}})
if(!values.artifact)fail('explicit immutable release --artifact required')
const artifact=await loadArtifact(resolve(values.artifact)),manager=new Environment();await manager.init()
const runId=uuid(),family=join(home(),'oracles');await fs.mkdir(family,{recursive:true,mode:0o700});await privateRoot(family)
const directory=join(family,'tunnel-restore-'+runId);await fs.mkdir(directory,{mode:0o700})
const worktree=join(directory,'source'),targets=[]
const summary={format:'starter-tunnel-restore-gate/v1',runId,artifactSource:artifact.source,sourceCommit:artifact.source.commit,sourceHash:artifact.source.sourceHash,buildId:artifact.buildId,artifactSHA256:artifact.artifactSHA256,status:'environment-failed',testExit:null,cleanup:[],classification:'dedicated two-PG recovery gate, not race/minimum or real Keycloak/edge isolation'}
try{
 await checkoutSource(process.cwd(),worktree,artifact.source.commit,artifact.source)
 for(const role of ['source','target']){
  let d
  try{d=await manager.prepareRun(artifact,'tunnel-restore',{worktree,clean:true,build:artifact,runId,prepareOnly:true})}
  catch(e){if(e.instanceId)targets.push(await manager.select(e.instanceId));throw e}
  targets.push(d)
  if(d.state!=='stopped'||d.artifactContainer||d.idp)fail('recovery must start without HTTP/worker/IdP')
  await assertDatasetIdentity(d.dataset)
  const serverVersionNum=Number((await sql(d.dataset,'SHOW server_version_num;')).toString().trim())
  if(d.dataset.fixtureVersion!=='tunnel-restore/v1'||!Number.isSafeInteger(serverVersionNum)||serverVersionNum<170000||serverVersionNum>=180000)fail('dedicated recovery requires actual PG17 source and target')
  if(d.dataset.task!==d.task||d.dataset.imageProof?.imageId===undefined)fail('dedicated recovery provenance missing')
  summary[role+'Dataset']={instanceId:d.instanceId,allocationId:d.allocationId,datasetId:d.dataset.datasetId,containerId:d.dataset.containerId,image:d.dataset.imageProof.reference,serverVersionNum,fixtureVersion:d.dataset.fixtureVersion}
 }
 const [source,target]=targets
 if(source.dataset.containerId===target.dataset.containerId||source.dataset.datasetId===target.dataset.datasetId)fail('independent restore targets required')
 const context=join(directory,'private-context.json')
 await write(context,{source:{...source.dataset,instanceId:source.instanceId},target:{...target.dataset,instanceId:target.instanceId},directory,starterctl:releasePath(artifact,'starterctl'),sourceCommit:artifact.source.commit,buildId:artifact.buildId,sourceHash:artifact.source.sourceHash,starterdSHA256:artifact.manifest.files.starterd})
 await verifyFrozen(worktree,artifact.source)
 try{
  const result=await run('go',['test','-json','-race','-count=1','./internal/starter/externalauth','-run','^TestDedicatedPostgresWholeRestoreQuarantinesTrust$'],{cwd:join(worktree,'server'),env:{...process.env,STARTER_TEST_POSTGRES_DSN:'',STARTER_TEST_TUNNEL_RESTORE_CONTEXT:context}})
  await fs.writeFile(join(directory,'go-raw.jsonl'),result,{mode:0o600,flag:'wx'});summary.testExit=0;summary.rawSHA256=hash(result)
 }catch(e){const raw=Buffer.concat([e.stdout||Buffer.alloc(0),Buffer.from(String(e.cause||''))]);await fs.writeFile(join(directory,'go-raw.jsonl'),raw,{mode:0o600,flag:'wx'});summary.testExit=e.exitCode??null;summary.rawSHA256=hash(raw);throw e}
 const events=(await fs.readFile(join(directory,'go-raw.jsonl'),'utf8')).trim().split('\n').flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}})
 const result=events.filter(e=>e.Test==='TestDedicatedPostgresWholeRestoreQuarantinesTrust'&&['pass','fail','skip'].includes(e.Action))
 if(result.length!==1||result[0].Action!=='pass')fail('required real recovery case incomplete or skipped')
 await verifyFrozen(worktree,artifact.source)
 await assertDatasetIdentity(source.dataset);await assertDatasetIdentity(target.dataset)
 summary.status='passed'
}catch(error){summary.status=summary.testExit===null?'environment-failed':'failed';summary.errorType=error.name;summary.errorCode=Number.isInteger(error.exitCode)?error.exitCode:null;const raw=String(error.cause||error.stack);await fs.writeFile(join(directory,'private-failure.log'),raw,{mode:0o600,flag:'wx'});summary.failureSHA256=hash(raw)}
finally{
 await withCleanup(async()=>{
  for(const d of targets.toReversed())try{await manager.closeRun(d.instanceId,d.allocationId);summary.cleanup.push({instanceId:d.instanceId,allocationId:d.allocationId,status:'success'})}catch(error){summary.cleanup.push({instanceId:d.instanceId,allocationId:d.allocationId,status:'failed',errorType:error.name})}
  if(await fs.stat(worktree).then(()=>true,()=>false))try{await run('git',['worktree','remove','--force',worktree]);summary.sourceCleanup='success'}catch{summary.sourceCleanup='failed'}
 })
 await write(join(directory,'summary.json'),summary)
 console.log(JSON.stringify({...summary,evidence:directory}))
}
process.exitCode=summary.status==='passed'&&summary.cleanup.length===2&&summary.cleanup.every(c=>c.status==='success')&&summary.sourceCleanup==='success'?0:1
