import {ensureImage,launchArtifact,artifactAlive,retireArtifact} from './artifact-process.mjs'
import {saveState,publicState,datasetBrief} from './state.mjs'
import * as fs from 'node:fs/promises'
import { join, resolve, isAbsolute } from 'node:path'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { randomBytes } from 'node:crypto'
import { home, privateRoot, lock, run, json, write, uuid, exists, fail, identity, alive, stopProcess, buildHome, withCleanup, throwIfCancelled, hash } from './core.mjs'
import { restoreDataset,rowSnapshot } from './recovery.mjs'
import { loadArtifact } from './artifact.mjs'
import { migrationPlan, migrateDataset } from './migration.mjs'
import { build, resumeBuild, budget, stateBudget } from './build.mjs'
import { fingerprint } from './source.mjs'
import { createDataset, checkDataset, destroyDataset, reconcileDataset } from './dataset.mjs'
import { destroyDevIdP } from './idp.mjs'
import { startDev, probeDev } from './dev-fixture.mjs'
import { probe } from './probe.mjs'

async function portFree(port) {
 await new Promise((yes,no)=> {const s=createServer();s.once('error',()=>no(new Error('occupied port; no service reused')));s.listen(port,'127.0.0.1',()=>s.close(yes))})
}
export class Environment {
 constructor(root=home()){if(!isAbsolute(root))fail('preview home must be absolute');this.root=resolve(root)}
 async cleanupOperation(id,fn){return withCleanup(()=>this.operation(id,fn))}
 async registryLock(fn){return lock(join(this.root,'registry.lock'),fn,{waitSeconds:30})}
 async init(){
  if(!await exists(this.root))fail('private capped mount not configured; run preview-setup.mjs and follow docs/starter/preview.md (manager never mounts)')
  await privateRoot(this.root)
  await this.registryLock(async()=>{
   const file=join(this.root,'registry.json')
   if(!await exists(file))await write(file,{format:'starter-registry/v1',managerId:uuid(),task:process.env.STARTER_PREVIEW_TASK||'starter-preview',slots:[31601,31602],instances:[]})
  })
 }
 async registry(){const r=await json(join(this.root,'registry.json')),id=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;if(r.format!=='starter-registry/v1'||!id.test(r.managerId)||!Array.isArray(r.slots)||r.slots.length<1||r.slots.length>4||new Set(r.slots).size!==r.slots.length||r.slots.some(p=>!Number.isInteger(p)||p<1025||p>65535)||!Array.isArray(r.instances)||r.instances.some(d=>!id.test(d.instanceId)||!id.test(d.allocationId)||typeof d.worktree!=='string')||new Set(r.instances.map(d=>d.instanceId)).size!==r.instances.length)fail('invalid registry format or ownership inventory');return r}
 async save(d){await saveState(d)}
 async select(instance,worktree=process.cwd()) {
  const r=await this.registry(), matches=r.instances.filter(d=>instance?d.instanceId===instance:d.worktree===resolve(worktree)&&!d.destroyed)
  if(matches.length!==1)fail('instance selector must resolve exactly one allocation')
  const instanceRoot=join(this.root,'instances',matches[0].instanceId),control=join(instanceRoot,'private/control.json');let d;if(await exists(control)){if(await fs.realpath(join(instanceRoot,'private'))!==join(instanceRoot,'private'))fail('private state symlink refused');d=await json(control)}else d=await json(join(instanceRoot,'environment.json'));if(d.instanceId!==matches[0].instanceId||d.root!==join(this.root,'instances',d.instanceId)||d.managerId!==r.managerId||d.allocationId!==matches[0].allocationId)fail('descriptor ownership mismatch');await privateRoot(d.root);return d
 }
 async operation(id,fn){if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id))fail('invalid instance UUID');return lock(join(this.root,'locks',id+'.lock'),async()=>fn(await this.select(id)))}
 async up(request){
  if(request.build){const checked=await loadArtifact(join(request.build.directory,'release/manifest.json'),{allowDirty:request.mode!=='test'});if(checked.buildId!==request.build.buildId||checked.artifactSHA256!==request.build.artifactSHA256)fail('supplied build identity mismatch');request={...request,build:{...request.build,...checked}}}
  if(request.restoreBackup&&request.mode!=='test')fail('restore requires explicit isolated test allocation')
  await this.init()
  const worktree=await fs.realpath(request.worktree||process.cwd())
  const common=await fs.realpath(resolve(worktree,(await run('git',['rev-parse','--git-common-dir'],{cwd:worktree})).toString().trim()))
  const git=await fs.realpath(resolve(worktree,(await run('git',['rev-parse','--git-dir'],{cwd:worktree})).toString().trim()))
  if(common===git)fail('main checkout refused; use isolated linked worktree')
  let descriptor=await this.registryLock(async()=>{
   const r=await this.registry(), prior=request.mode==='test'?null:r.instances.find(d=>d.worktree===worktree&&!d.destroyed&&d.mode!=='test')
   if(prior)return json(join(this.root,'instances',prior.instanceId,'environment.json'))
   if(!(request.mode==='test'?['roles-basic','none','embedded-delivery']:['roles-basic','none']).includes(request.fixture))fail('new up requires explicit --fixture roles-basic|none')
   const used=r.instances.filter(d=>!d.destroyed).map(d=>d.slot)
   const port=request.slot?Number(request.slot):r.slots.find(p=>!used.includes(p))
   if(!r.slots.includes(port)||used.includes(port))fail('unknown or full slot')
   await portFree(port)
   await budget(buildHome());await privateRoot(buildHome());await stateBudget(this.root)
   const instanceId=uuid(),root=join(this.root,'instances',instanceId)
   await fs.mkdir(root,{recursive:true,mode:0o700})
   const d={format:'starter-environment/v1',instanceId,allocationId:uuid(),managerId:r.managerId,task:r.task||'starter-preview',root,worktree,slot:port,mode:request.mode||'preview',targetKind:'artifact',state:'allocated',fixture:request.fixture,origins:{local:`http://127.0.0.1:${port}`,public:null},readiness:{local:'not-ready',public:'not-configured'},activeBuildId:null}
   await this.save(d);r.instances.push({instanceId,allocationId:d.allocationId,worktree,slot:port,mode:d.mode});await write(join(this.root,'registry.json'),r)
   return d
  })
  return this.operation(descriptor.instanceId,async d=>{
   if(d.cleanupJournal)fail('allocation cleanup is pending; finish exact destroy before any up')
   if(request.fixture&&request.fixture!==d.fixture)fail('needs-fixture-action: existing Dataset is never implicitly reset')
   if(d.state==='ready'){if(d.targetKind==='dev-fixture'){await probeDev(d);return d}if(!await artifactAlive(d))fail('registered artifact process is gone; recover explicitly');await probe(d.origins.local,d,d.build);return d}
   if(d.state!=='allocated'&&d.state!=='stopped')fail('failed/interrupted allocation requires explicit diagnosis; no implicit reset')
   try {
    if(request.targetKind==='dev-fixture')return await startDev(this,d,request)
    if(request.build&&!d.build){d.build=request.build;await this.save(d)}
    if(!d.build){d.state='building';await this.save(d);await fs.mkdir(join(d.root,'builds'),{recursive:true,mode:0o700});d.build=await build(this.root,worktree,join(d.root,'builds'),request)}
    if(!d.dataset){d.state='preparing';await this.save(d);d.dataset=await createDataset(d,d.build,d.fixture,{empty:Boolean(request.restoreBackup)});if(request.restoreBackup)await restoreDataset(d.dataset,d.build,request.restoreBackup);await this.save(d)}
    await checkDataset(d.dataset,d.build)
    await this.start(d,d.build)
    return d
   }catch(e){d.state='failed';d.error=e.message;await fs.writeFile(join(d.root,'failure-'+uuid()+'.log'),String(e.cause||e.stack),{mode:0o600});await this.save(d);throw e}
  })
 }
 async start(d,b){
  throwIfCancelled();await portFree(d.slot)
  const privateDir=join(d.root,'private');await fs.mkdir(privateDir,{recursive:true,mode:0o700})
  const file=join(privateDir,'runtime-env.json')
  let env
  if(await exists(file))env=await json(file)
  else {
   env={STARTER_LISTEN:`127.0.0.1:${d.slot}`,STARTER_PUBLIC_URL:d.origins.local,STARTER_LOOPBACK_TEST:'1',STARTER_DATABASE_DSN:d.dataset.appDSN,STARTER_JWT_KEY:randomBytes(32).toString('hex'),STARTER_OBSERVE_TOKEN:randomBytes(32).toString('hex'),STARTER_PREVIEW_INSTANCE:d.instanceId}
   await write(file,env)
  }
  const image=await ensureImage(this,d,b)
  d.state='starting';d.privateEnvironmentFile=file;await this.save(d)
  try {
   await launchArtifact(this,d,b,env,image)
   for(let n=0;n<120;n++){
    throwIfCancelled()
    if(!await artifactAlive(d))fail('owned starterd container exited; private runtime log retained')
    try{await probe(d.origins.local,d,b);d.activeBuildId=b.buildId;d.state='ready';d.readiness.local='ready';d.source={commit:b.source.commit,sourceHash:b.source.sourceHash,dirty:b.source.dirty};await this.save(d);return}catch(e){if(n===119)throw e}
    await new Promise(r=>setTimeout(r,250))
   }
  }catch(e){await withCleanup(()=>retireArtifact(this,d));throw e}
 }
 async recover(id,buildId){return this.operation(id,async d=>{
  if(d.cleanupJournal)fail('cleanup is pending; finish exact destroy, never rebootstrap')
  if(d.targetKind!=='artifact'||d.state==='destroyed')fail('recover requires an owned artifact allocation')
  if(await artifactAlive(d))fail('live owned artifact requires explicit stop before recovery')
  if(d.artifactContainer)await retireArtifact(this,d)
  d.process=null
  try {
   if(d.build&&(!buildId||buildId===d.build.buildId))d.build={...d.build,...await loadArtifact(join(d.build.directory,'release/manifest.json'),{allowDirty:true})}
   else {if(!buildId)fail('interrupted build requires explicit build UUID');d.build=await resumeBuild(this.root,join(d.root,'builds',buildId),buildId)}
   if(d.dataset){await reconcileDataset(d.dataset);const file=join(d.root,'private/runtime-env.json');if(await exists(file)){const runtime=await json(file);runtime.STARTER_DATABASE_DSN=d.dataset.appDSN;await write(file,runtime)}}
   else d.dataset=await createDataset(d,d.build,d.fixture)
   await checkDataset(d.dataset,d.build);await this.start(d,d.build);return d
  }catch(e){d.state='recovery-required';d.error=e.message;await this.save(d);throw e}
 })}
 async migrationPlan(id){return this.operation(id,async d=>{const {plan,planSHA256}=await migrationPlan(d);return {plan,planSHA256}})}
 async migrate(id,expectedPlan){return this.operation(id,async d=>{
  const {plan,planSHA256,candidate}=await migrationPlan(d)
  if(expectedPlan!==planSHA256)fail('offline migration requires exact reviewed plan SHA256')
  if(d.artifactContainer)await retireArtifact(this,d)
  if(d.process&&await alive(d.process))await stopProcess(d.process)
  d.process=null;d.state='recovery-required';d.readiness.local='not-ready';d.migrationJournal={planSHA256,plan,state:'applying'};await this.save(d)
  try{await migrateDataset(d,candidate,planSHA256);d.migrationJournal.state='applied';await this.save(d);await this.start(d,candidate);d.previousBuild=d.build;d.build=candidate;d.pendingBuild=null;await this.save(d);return d}
  catch(e){d.state='recovery-required';d.error=e.message;d.migrationJournal.state='failed';await this.save(d);throw e}
 })}
 async refresh(id,request={}){
  return this.operation(id,async d=>{
   if(!['ready','stopped'].includes(d.state))fail('refresh requires ready or stopped owned environment')
   const old=d.build
   d.pendingBuild={state:'building'};await this.save(d)
   try{
    await fs.mkdir(join(d.root,'builds'),{recursive:true,mode:0o700})
    const candidate=await build(this.root,d.worktree,join(d.root,'builds'),request)
    d.pendingBuild={buildId:candidate.buildId,state:'checking'};await this.save(d)
    await checkDataset(d.dataset,candidate)
    await ensureImage(this,d,candidate)
    if(d.artifactContainer)await retireArtifact(this,d)
    if(await alive(d.process))await stopProcess(d.process)
    d.process=null
    try{await this.start(d,candidate);d.previousBuild=old;d.build=candidate;d.pendingBuild=null;await this.save(d)}
    catch(e){try{await checkDataset(d.dataset,old);await this.start(d,old)}catch(rollback){d.state='recovery-required';d.readiness.local='failed';d.error='old build cannot safely resume against current ledger';await this.save(d);throw rollback}throw e}
    return d
   }catch(e){d.pendingBuild={...d.pendingBuild,state:'failed',error:e.message};await this.save(d);throw e}
  })
 }
 async status(id){
  await this.init();const r=await this.registry(),out=[]
  for(const entry of r.instances.filter(e=>id?e.instanceId===id:!e.destroyed)){
   const d=await this.select(entry.instanceId)
   if(d.state==='ready'){
    try{if(d.targetKind==='dev-fixture')await probeDev(d);else {if(!await artifactAlive(d))fail('artifact container identity lost');await probe(d.origins.local,d,d.build)}}catch(e){d.observedState='orphaned-or-unready';d.readiness.local='failed';d.observedError=e.message}
   }
   if(await exists(d.worktree)&&d.source)d.sourceChanged=(await fingerprint(d.worktree)).sourceHash!==d.source.sourceHash
   out.push(d)
  }
  return out
 }
 async stop(id){return this.cleanupOperation(id,async d=>{if(d.state==='destroyed'||d.cleanupJournal)return d;if(d.artifactContainer)await retireArtifact(this,d);for(const p of (d.processes||[]).toReversed())if(await alive(p))await stopProcess(p);if(d.process&&await alive(d.process))await stopProcess(d.process);d.process=null;d.state='stopped';d.readiness.local='not-ready';await this.save(d);return d})}
 async destroy(id,allocation,stoppedBefore){return this.cleanupOperation(id,async d=>{
  if(!allocation||d.allocationId!==allocation)fail('destroy requires exact expected allocation')
  if(stoppedBefore&&(d.state!=='stopped'||Date.parse(d.updatedAt)>stoppedBefore))fail('GC candidate changed; cleanup refused')
  if(d.state!=='destroyed'&&d.cleanupJournal?.stage!=='resources-removed'){
   d.cleanupJournal={stage:'stopping',allocationId:allocation};d.readiness.local='not-ready';await this.save(d)
   if(d.artifactContainer)await retireArtifact(this,d)
   if(d.process&&await alive(d.process))await stopProcess(d.process)
   for(const p of (d.processes||[]).toReversed())if(await alive(p))await stopProcess(p)
   if(d.targetKind==='dev-fixture'&&d.dataset){
    for(const name of ['access.json','provisioning.json']){
     const file=join(d.dataset.path,name);if(!await exists(file))continue
     const fixture=await json(file)
     if(typeof fixture.dsn!=='string'||!fixture.dsn.startsWith(d.dataset.path+'/')||await fs.realpath(fixture.dsn)!==fixture.dsn)fail('dev Dataset path ownership mismatch')
     d.dataset.dataSHA256=hash(await fs.readFile(fixture.dsn));break
    }
   }
   if(d.idp)await destroyDevIdP(d.idp)
   if(d.dataset&&d.targetKind==='artifact'){
    if(d.mode==='test'&&d.dataset.schemaReady){d.dataset.rowHashes=await rowSnapshot(d.dataset);d.dataset.dataSHA256=hash(JSON.stringify(d.dataset.rowHashes))}
    await destroyDataset(d.dataset)
    // Keep diagnostics/plan hashes, remove operator/app DSNs and passwords.
    await write(join(d.dataset.path,'dataset.json'),datasetBrief(d.dataset))
    await fs.rm(join(d.dataset.path,'personas.json'),{force:true})
   }
   if(d.devDirectory&&!d.devSourceReusable){
    if(d.devDirectory!==join(d.devScratchRoot,d.devSourceId)||await fs.realpath(d.devScratchRoot)!==d.devScratchRoot)fail('dev scratch ownership mismatch')
    const stat=await fs.lstat(d.devDirectory);if(!stat.isDirectory()||stat.isSymbolicLink()||stat.uid!==process.getuid())fail('dev scratch identity mismatch')
    await fs.rm(d.devDirectory,{recursive:true})
   }
   d.cleanupJournal.stage='resources-removed';d.state='recovery-required';d.process=null;await this.save(d)
  }
  // The public retirement journal allows a crash after secret deletion to finish safely.
  await fs.rm(join(d.root,'private'),{recursive:true,force:true})
  d.state='destroyed';d.destroyed||=new Date().toISOString();await this.save(d)
  await this.registryLock(async()=>{const r=await this.registry();r.instances.find(e=>e.instanceId===id).destroyed=d.destroyed;await write(join(this.root,'registry.json'),r)})
  return {instanceId:id,cleanup:'success',retainedEvidenceRoot:d.root}
 })}
 async gc({dryRun=true}={}){const cutoff=Date.now()-7*86400000;const candidates=(await this.status()).filter(d=>d.state==='stopped'&&Date.parse(d.updatedAt)<cutoff);return dryRun?candidates.map(d=>({instanceId:d.instanceId,allocationId:d.allocationId,updatedAt:d.updatedAt})):Promise.all(candidates.map(d=>this.destroy(d.instanceId,d.allocationId,cutoff)))}
 async releaseDevSource(ref,runId){return withCleanup(async()=>{
  if(ref.managerId!==(await this.registry()).managerId||ref.runId!==runId||ref.directory!==join(buildHome(),ref.id))fail('dev source release identity mismatch')
  for(const entry of (await this.registry()).instances.filter(d=>!d.destroyed)){const active=await this.select(entry.instanceId);if(active.devSourceRef?.id===ref.id)fail('dev source still referenced by a live allocation')}
  const stored=await json(join(ref.directory,'dev-source.json'));if(JSON.stringify(stored)!==JSON.stringify(ref))fail('dev source registration changed')
  await privateRoot(ref.directory);await fs.rm(ref.directory,{recursive:true})
 })}
 async prepareRun(target,fixture,options={}){if(!options.clean)fail('test runs require clean pinned source');const expected=typeof target==='string'?target:target.source.commit;if(!/^[a-f0-9]{40}$/.test(expected)||(await run('git',['rev-parse','HEAD'],{cwd:options.worktree})).toString().trim()!==expected)fail('test source pin mismatch');if(options.devSourceRef&&options.devSourceRef.source.commit!==expected)fail('dev source pin mismatch');return this.up({...options,fixture,mode:'test'})}
 async closeRun(id,allocation){const d=await this.select(id);if(d.mode!=='test')fail('human preview cannot be closed as test run');return this.destroy(id,allocation)}
}
// Public descriptors never serialize Dataset owner credentials or host-private plans.
export function describe(d){const {dataset,build,previousBuild,root,idp,devSourceRef,...safe}=d;return {...publicState(safe),idp:idp?{issuer:idp.issuer,realmId:idp.realmId,clientId:idp.clientId,clientUUID:idp.clientUUID}:null,dataset:dataset?{datasetId:dataset.datasetId,fixtureVersion:dataset.fixtureVersion}:null,build:build?{buildId:build.buildId,artifactSHA256:build.artifactSHA256,manifestPath:join(build.directory,'release/manifest.json')}:null}}
