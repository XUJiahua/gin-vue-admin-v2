import * as fs from 'node:fs/promises'
import { join,dirname,resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { lock, hash, uuid, run, json, fail, write, buildHome, privateRoot } from './core.mjs'
import {loadArtifact} from './artifact.mjs'
import { snapshot,verifyFrozen,fingerprint } from './source.mjs'

async function finish(directory, buildId, scratch) {
 const source=await json(join(directory,'source.json'))
 const log=await fs.open(join(directory,'build-'+uuid()+'.log'),'wx',0o600)
 try {
  const inherited={...process.env};for(const key of Object.keys(inherited))if(key.startsWith('VITE_')||key.startsWith('STARTER_'))delete inherited[key]
  const env={...inherited,STARTER_SOURCE_METADATA:join(directory,'source.json'),STARTER_RELEASE_DIR:join(directory,'release'),STARTER_BUILD_ID:buildId}
  for(const [command,args,cwd] of [['corepack',['pnpm','install','--frozen-lockfile'],join(scratch,'source/web')],['corepack',['pnpm','run','lint:starter'],join(scratch,'source/web')],['bash',['scripts/build-starter-release.sh'],join(scratch,'source')]]){
   await run(command,args,{cwd,env,log:log.fd})
   const size=Number((await run('du',['-sb',scratch])).toString().split(/\s/)[0]);if(size>8*1024**3)fail('build exceeds 8GiB budget')
  }
  const manifest=await json(join(directory,'release/manifest.json'))
  for(const [name,digest] of Object.entries(manifest.files))if(hash(await fs.readFile(join(directory,'release',name)))!==digest)fail('artifact checksum mismatch')
  const result={buildId,source,manifest,releaseDirectory:join(directory,'release'),artifactSHA256:manifest.files.starterd,directory,scratchDirectory:scratch}
  await write(join(directory,'state.json'),{...result,state:'built'});return result
 }catch(e){await write(join(directory,'failure-'+uuid()+'.json'),{state:'failed',message:e.message});throw e}
 finally{
  await log.close()
  if(dirname(scratch)!==buildHome()||!/^[-a-f0-9]{36}$/.test(scratch.split('/').at(-1)))fail('scratch cleanup identity mismatch')
  await privateRoot(scratch);await fs.rm(scratch,{recursive:true})
 }
}
export async function stateBudget(root){const s=await fs.statfs(root);if(s.type===0x1021994)fail('persistent state must be outside tmpfs; configure STARTER_PREVIEW_HOME separately from build scratch');if(s.bavail*s.bsize<5*1024**3)fail('low persistent state disk: allocation/build refused; old service preserved')}
export function checkBuildBudget(stats,{mode='tmpfs',used=0}={}){
 if(!['tmpfs','disk'].includes(mode))fail('unknown STARTER_PREVIEW_BUILD_MODE; expected tmpfs or disk')
 if(mode==='tmpfs'&&(stats.type!==0x1021994||stats.blocks*stats.bsize>8*1024**3))fail('private build directory requires a bounded tmpfs of at most 8GiB; provision externally, never use shared unbounded scratch')
 if(mode==='disk'&&(stats.type===0x1021994||stats.type===0x858458f6))fail('explicit disk build mode refuses memory filesystems')
 if(mode==='disk'&&(!Number.isFinite(used)||used>8*1024**3))fail('disk scratch exceeds 8GiB software budget')
 if(stats.bavail*stats.bsize<5*1024**3)fail('low disk: build refused; active service preserved')
}
export async function budget(directory){
 const mode=process.env.STARTER_PREVIEW_BUILD_MODE||'tmpfs'
 if(mode==='disk'){
  const stat=await fs.lstat(directory)
  if(!stat.isDirectory()||stat.isSymbolicLink()||stat.uid!==process.getuid()||(stat.mode&0o777)!==0o700||resolve(directory)!==await fs.realpath(directory))fail('disk scratch requires private owned0700 real directory')
  const state=resolve(process.env.STARTER_PREVIEW_HOME||join((await import('node:os')).homedir(),'.local/state/starter-preview')),scratch=resolve(directory)
  if(state===scratch||state.startsWith(scratch+'/')||scratch.startsWith(state+'/'))fail('state and scratch must be separate directories')
 }
 const stats=await fs.statfs(directory)
 const used=mode==='disk'?Number((await run('du',['-sb','--',directory])).toString().split(/\s/)[0]):0
 checkBuildBudget(stats,{mode,used})
}

export async function build(root,worktree,directory,{clean=false}={}){
 return lock(join(buildHome(),'build.lock'),async()=>{
  await stateBudget(root)
  const scratchRoot=buildHome();await budget(scratchRoot);await privateRoot(scratchRoot)
  const buildId=uuid(),dir=join(directory,buildId),scratch=join(scratchRoot,buildId);await fs.mkdir(dir,{mode:0o700});await fs.mkdir(scratch,{mode:0o700})
  let phase='snapshot'
  await write(join(dir,'state.json'),{buildId,state:'building',phase,scratchDirectory:scratch,createdAt:new Date().toISOString()})
  try{
   const attempt={commit:(await run('git',['rev-parse','HEAD'],{cwd:worktree})).toString().trim(),sourceHash:null,scope:'inventory pending'};await write(join(dir,'source-attempt.json'),attempt)
   await write(join(dir,'source-attempt.json'),{...attempt,...await fingerprint(worktree),scope:'inventory read; snapshot not yet accepted'})
   const source=await snapshot(worktree,join(scratch,'source'),{clean})
   // Preserve exact source bytes and final artifacts outside volatile build scratch.
   await fs.cp(join(scratch,'source'),join(dir,'source'),{recursive:true,errorOnExist:true,force:false})
   await write(join(dir,'source.json'),source)
   phase='commands';await write(join(dir,'state.json'),{buildId,state:'building',phase,source,scratchDirectory:scratch})
   return await finish(dir,buildId,scratch)
  }catch(error){
   const failure=uuid(),raw=String(error.cause||error.stack);await fs.writeFile(join(dir,'failure-'+failure+'.log'),raw,{mode:0o600,flag:'wx'});await write(join(dir,'failure-'+failure+'.json'),{state:'failed',phase,error:error.message,rawSHA256:hash(raw)})
   if(phase==='snapshot'&&await fs.lstat(join(scratch,'source')).then(()=>true,()=>false))await fs.cp(join(scratch,'source'),join(dir,'partial-source'),{recursive:true,errorOnExist:true,force:false})
   throw error
  }finally{if(await fs.lstat(scratch).then(()=>true,()=>false)){await privateRoot(scratch);await fs.rm(scratch,{recursive:true})}}
 })
}
export async function resumeBuild(root,directory,buildId){
 if(!/^[a-f0-9-]{36}$/.test(buildId))fail('invalid build ID')
 return lock(join(buildHome(),'build.lock'),async()=>{const state=await json(join(directory,'state.json'));const scratch=state.scratchDirectory;if(state.state==='built'){if(state.buildId!==buildId)fail('build identity mismatch');return {...state,...await loadArtifact(join(directory,'release/manifest.json'),{allowDirty:true})}}if(state.buildId!==buildId||scratch!==join(buildHome(),buildId))fail('resume build identity mismatch');await budget(buildHome());if(!await fs.stat(scratch).then(()=>true,()=>false)){await fs.mkdir(scratch,{mode:0o700});await fs.cp(join(directory,'source'),join(scratch,'source'),{recursive:true,errorOnExist:true,force:false})}if(await fs.stat(join(directory,'release')).then(()=>true,()=>false))await fs.rename(join(directory,'release'),join(directory,'release-failed-'+uuid()));return finish(directory,buildId,scratch)})
}

export async function replayBuild(root,original,directory){
 return lock(join(buildHome(),'build.lock'),async()=>{
  await stateBudget(root);await budget(buildHome());const checked=await loadArtifact(join(original.directory,'release/manifest.json'))
  await verifyFrozen(join(original.directory,'source'),checked.source)
  const scratch=join(buildHome(),uuid());await fs.mkdir(scratch,{mode:0o700});await fs.mkdir(directory,{mode:0o700})
  await fs.cp(join(original.directory,'source'),join(scratch,'source'),{recursive:true,errorOnExist:true,force:false})
  await fs.cp(join(original.directory,'source'),join(directory,'source'),{recursive:true,errorOnExist:true,force:false});await write(join(directory,'source.json'),checked.source)
  const replay=await finish(directory,checked.buildId,scratch)
  if(!Buffer.from(await fs.readFile(join(original.directory,'release/SHA256SUMS'))).equals(await fs.readFile(join(directory,'release/SHA256SUMS'))))fail('replayed frozen source/build metadata produced different release hashes')
  return replay
 })
}
