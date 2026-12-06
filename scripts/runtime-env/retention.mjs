// Collect only per-instance build payloads; original attempts/logs/metadata remain immutable evidence.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {json,write,exists,privateRoot,fail,uuid,hash,run} from './core.mjs'
import {absentInspect} from './containers.mjs'
const idPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
export function referencedBuilds(descriptors){
 const ids=new Set()
 for(const d of descriptors)for(const id of [d.build?.buildId,d.previousBuild?.buildId,d.pendingBuild?.buildId,d.activeBuildId,d.artifactContainer?.buildId,d.resetJournal?.oldBuild?.buildId])if(id)ids.add(id)
 return ids
}
export async function collectBuilds(manager,d,descriptors,{dryRun=true,now=Date.now()}={}){
 const directory=join(d.root,'builds'),references=referencedBuilds(descriptors),results=[]
 if(!await exists(directory))return results
 await privateRoot(directory)
 for(const id of await fs.readdir(directory)){
  if(!idPattern.test(id)||references.has(id))continue
  const path=join(directory,id);await privateRoot(path)
  if(!await exists(join(path,'state.json')))continue // Incomplete/unknown intent is retained for explicit diagnosis.
  const state=await json(join(path,'state.json'))
  if(state.buildId!==id)fail('build retention ownership mismatch')
  if(state.retention?.status==='collected')continue
  const failed=(await fs.readdir(path)).filter(name=>/^failure-[a-f0-9-]+\.json$/.test(name))
  const latest=Math.max((await fs.stat(join(path,'state.json'))).mtimeMs,...await Promise.all(failed.map(async name=>(await fs.stat(join(path,name))).mtimeMs)))
  if(state.state!=='built'&&(!failed.length||latest>now-7*86400000))continue
  // A successful but rejected candidate is also a failed attempt: retain its payload for seven days.
  const runtimeRejected=(d.runtimeLogEvidence||[]).some(log=>log.buildId===id&&log.exitCode!==null&&log.exitCode!==0)
  if((failed.length||runtimeRejected)&&latest>now-7*86400000)continue
  const entry={kind:'build-payload',instanceId:d.instanceId,allocationId:d.allocationId,buildId:id,path,sourceHash:state.source?.sourceHash,policy:failed.length||runtimeRejected?'failed>=7days':'outside current/previous/referenced builds',status:dryRun?'candidate':'collecting'}
  if(!dryRun){
   // Re-check the exact image and its complete container-use inventory; never force image removal.
   const imageFile=join(manager.root,'images',id+'.json')
   if(await exists(imageFile)){
    const ref=await json(imageFile);if(ref.managerId!==d.managerId||ref.buildId!==id)fail('build image retention identity mismatch')
    let image;try{image=JSON.parse(await run('docker',['image','inspect',ref.id||ref.tag]))[0]}catch(error){if(!absentInspect(error,ref.id||ref.tag,'image'))throw error}
    if(image){if(image.Id!==ref.id||image.Config.Labels?.['starter.manager']!==d.managerId||image.Config.Labels?.['starter.build']!==id||image.Config.Labels?.['starter.artifact']!==ref.artifactSHA256)fail('build image retention labels mismatch');if((await run('docker',['ps','-aq','--filter','ancestor='+ref.id])).length)continue;await run('docker',['image','rm',ref.id]);entry.imageId=ref.id}
   }
   const evidence=join(d.root,'runtime','build-retention-'+uuid()+'.json');await write(evidence,{...entry,source:state.source,at:new Date(now).toISOString()})
   // Only finite payload names. Keep source inventory, state, raw logs and every failure forever by default.
   for(const name of await fs.readdir(path))if(['source','release'].includes(name)||/^release-failed-[a-f0-9-]{36}$/.test(name)){const target=join(path,name),stat=await fs.lstat(target);if(!stat.isDirectory()||stat.isSymbolicLink()||await fs.realpath(target)!==target)fail('build payload identity mismatch');await fs.rm(target,{recursive:true})}
   state.retention={status:'collected',at:new Date(now).toISOString(),evidence,sha256:hash(await fs.readFile(evidence))};await write(join(path,'state.json'),state);entry.status='collected'
  }
  results.push(entry)
 }
 return results
}
