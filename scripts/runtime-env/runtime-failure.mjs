// Immutable control evidence survives pendingBuild replacement and credential cleanup.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {write,uuid,hash} from './core.mjs'

export async function recordRuntimeFailure(manager,d,b,{phase,error,failedAt=new Date().toISOString(),containerId=d.artifactContainer?.id}={}){
 const directory=join(d.root,'runtime'),id=uuid(),raw=String(error?.cause||error?.stack||error)
 await fs.mkdir(directory,{recursive:true,mode:0o700})
 const rawLog=join(directory,'runtime-failure-'+id+'.log')
 await fs.writeFile(rawLog,raw,{mode:0o600,flag:'wx'})
 const event={format:'starter-runtime-failure/v1',managerId:d.managerId,instanceId:d.instanceId,allocationId:d.allocationId,buildId:b.buildId,sourceHash:b.source.sourceHash,sourceCommit:b.source.commit,artifactSHA256:b.artifactSHA256,containerId,phase,failedAt,rawLog,rawSHA256:hash(raw)}
 const file=join(directory,'runtime-failure-'+id+'.json');await write(file,event)
 ;(d.runtimeFailures||=[]).push({file,sha256:hash(await fs.readFile(file)),buildId:b.buildId,failedAt})
 await manager.save(d)
 return event
}
