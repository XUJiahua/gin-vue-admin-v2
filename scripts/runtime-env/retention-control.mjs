// Real owned-artifact negative control; the deliberately stale binary is never a valid Build.
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {uuid,write,json,exists,run,hash} from './core.mjs'
import {loadArtifact,releasePath} from './artifact.mjs'
import {collectBuilds} from './retention.mjs'

export async function failureRetentionControl(manager,d){
 const good=d.build,id=uuid(),directory=join(d.root,'builds',id)
 await fs.mkdir(directory,{recursive:true,mode:0o700})
 await fs.cp(releasePath(good),join(directory,'release'),{recursive:true})
 const manifest=await json(join(directory,'release/manifest.json'));manifest.buildId=id
 await write(join(directory,'release/manifest.json'),manifest)
 // loadArtifact accepts intact bytes; the actual embedded binary still reports the old UUID.
 const candidate=await loadArtifact(join(directory,'release/manifest.json'))
 await write(join(directory,'state.json'),{...candidate,state:'built',control:'deliberately stale embedded identity'})
 await fs.mkdir(join(directory,'source'),{mode:0o700});await write(join(directory,'source/control.json'),{source:good.source,negativeControl:true})
 const old=(Date.now()-30*86400000)/1000;await fs.utimes(join(directory,'state.json'),old,old)
 await assert.rejects(manager.refresh(d.instanceId,{build:candidate}))
 d=await manager.select(d.instanceId)
 assert.equal(d.build.buildId,good.buildId);assert.equal(d.state,'ready')
 const eventRef=d.runtimeFailures.find(event=>event.buildId===id);assert.ok(eventRef,'production adapter must journal probe rejection')
 const event=await json(eventRef.file)
 assert.equal(event.phase,'probe');assert.ok(event.containerId);assert.ok(Date.now()-Date.parse(event.failedAt)<60000)
 assert.equal(hash(await fs.readFile(event.rawLog)),event.rawSHA256)
 const log=d.runtimeLogEvidence.find(log=>log.buildId===id)
 assert.equal(log.exitCode,null,'candidate was still running before exact stop')
 await manager.refresh(d.instanceId,{build:good})
 d=await manager.select(d.instanceId);assert.equal(d.pendingBuild,null)
 const under=await collectBuilds(manager,d,[d],{dryRun:false})
 assert.ok(!under.some(entry=>entry.buildId===id))
 for(const name of ['source','release'])assert.equal(await exists(join(directory,name)),true)
 // A forward clock seam tests policy expiry without editing the immutable event or sleeping seven days.
 const after=await collectBuilds(manager,d,[d],{dryRun:false,now:Date.parse(event.failedAt)+8*86400000})
 assert.ok(after.some(entry=>entry.buildId===id&&entry.status==='collected'))
 for(const name of ['source','release'])assert.equal(await exists(join(directory,name)),false)
 assert.equal(hash(await fs.readFile(event.rawLog)),event.rawSHA256)
 assert.equal(hash(await fs.readFile(log.file)),log.sha256)
 // An old Build's real unexpected exit must be dated by Docker FinishedAt, not its build mtime.
 const container=d.artifactContainer.id;await run('docker',['kill','--signal=KILL',container])
 const exited=JSON.parse(await run('docker',['inspect',container]))[0]
 await manager.recover(d.instanceId)
 d=await manager.select(d.instanceId)
 const late=d.runtimeFailures.filter(event=>event.buildId===good.buildId).at(-1),lateEvent=await json(late.file)
 assert.equal(lateEvent.phase,'runtime-exit');assert.equal(lateEvent.failedAt,exited.State.FinishedAt)
 return {id:'P2-S1',status:'passed',negativeCandidate:{buildId:id,sourceHash:candidate.source.sourceHash,artifactSHA256:candidate.artifactSHA256},probeFailure:event,lateRuntimeFailure:lateEvent,rollback:good.buildId,referencesReleased:true,underSevenDays:'retained',expiredUnreferenced:'collected',rawLogs:'retained'}
}
