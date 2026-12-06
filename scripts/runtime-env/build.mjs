import * as fs from 'node:fs/promises'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { lock, hash, uuid, run, json, fail, write } from './core.mjs'
import { snapshot } from './source.mjs'

async function finish(directory, buildId) {
 const source=await json(join(directory,'source.json'))
 const log=await fs.open(join(directory,'build-'+uuid()+'.log'),'wx',0o600)
 try {
  const env={...process.env,STARTER_SOURCE_METADATA:join(directory,'source.json'),STARTER_RELEASE_DIR:join(directory,'release'),STARTER_BUILD_ID:buildId}
  for(const [command,args,cwd] of [['corepack',['pnpm','install','--frozen-lockfile'],join(directory,'source/web')],['bash',['scripts/build-starter-release.sh'],join(directory,'source')]]){
   await run(command,args,{cwd,env,log:log.fd})
   const size=Number((await run('du',['-sb',directory])).toString().split(/\s/)[0]);if(size>8*1024**3)fail('build exceeds 8GiB budget')
  }
  const manifest=await json(join(directory,'release/manifest.json'))
  for(const [name,digest] of Object.entries(manifest.files))if(hash(await fs.readFile(join(directory,'release',name)))!==digest)fail('artifact checksum mismatch')
  const result={buildId,source,manifest,artifactSHA256:manifest.files.starterd,directory}
  await write(join(directory,'state.json'),{...result,state:'built'});return result
 }catch(e){await write(join(directory,'failure-'+uuid()+'.json'),{state:'failed',message:e.message});throw e}
 finally{await log.close()}
}
export async function budget(directory){const s=await fs.statfs(directory);if(s.type!==0x1021994||s.blocks*s.bsize>8*1024**3)fail('private build directory requires a bounded tmpfs of at most 8GiB; provision externally, never use shared unbounded scratch');if(s.bavail*s.bsize<5*1024**3)fail('low disk: build refused; active service preserved')}
export async function build(root,worktree,directory,{clean=false}={}){
 return lock(join(root,'build.lock'),async()=>{
  await budget(directory)
  const buildId=uuid(),dir=join(directory,buildId);await fs.mkdir(dir,{mode:0o700})
  const source=await snapshot(worktree,join(dir,'source'),{clean})
  await write(join(dir,'state.json'),{buildId,state:'building',source})
  return finish(dir,buildId)
 })
}
export async function resumeBuild(root,directory,buildId){
 if(!/^[a-f0-9-]{36}$/.test(buildId))fail('invalid build ID')
 return lock(join(root,'build.lock'),async()=>{await budget(directory);const state=await json(join(directory,'state.json'));if(state.buildId!==buildId)fail('resume build identity mismatch');return finish(directory,buildId)})
}
