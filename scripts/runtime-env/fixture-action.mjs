import * as fs from 'node:fs/promises'
import { join } from 'node:path'
import { hash,fail } from './core.mjs'
import { loadArtifact } from './artifact.mjs'
export async function fixtureHash(build){return hash(Buffer.concat(await Promise.all(['e2e-fixture.py','starter_fixture.py'].map(name=>fs.readFile(join(build.directory,'release',name))))))}
export async function candidateBuild(d,id=d.pendingBuild?.buildId){
 if(!id)fail('a built candidate is required')
 if(id===d.build?.buildId)return {...d.build,...await loadArtifact(join(d.build.directory,'release/manifest.json'),{allowDirty:true})}
 if(!/^[a-f0-9-]{36}$/.test(id))fail('invalid candidate build ID')
 const candidate=await loadArtifact(join(d.pendingBuild?.buildId===id&&d.pendingBuild.directory?d.pendingBuild.directory:join(d.root,'builds',id),'release/manifest.json'),{allowDirty:true});
 if(d.pendingBuild?.buildId===id&&d.pendingBuild.artifactSHA256&&candidate.artifactSHA256!==d.pendingBuild.artifactSHA256)fail('pending artifact hash changed');if(candidate.buildId!==id)fail('candidate identity mismatch');return candidate
}
export async function fixturePlan(d){
 const candidate=await candidateBuild(d),codeSHA256=await fixtureHash(candidate)
 const plan={format:'starter-preview-fixture-compatibility/v1',instanceId:d.instanceId,allocationId:d.allocationId,datasetId:d.dataset.datasetId,fixtureVersion:d.dataset.fixtureVersion,fromCodeSHA256:d.dataset.fixtureCodeSHA256,toCodeSHA256:codeSHA256,candidateBuildId:candidate.buildId,artifactSHA256:candidate.artifactSHA256,action:'record compatibility only; no seed, grant or password replay'}
 return {plan,planSHA256:hash(JSON.stringify(plan)),candidate}
}
export async function resetPlan(d,fixture,id){
 if(d.targetKind!=='artifact'||!['roles-basic','none'].includes(fixture))fail('reset requires an artifact and explicit roles-basic|none fixture')
 if(d.cleanupJournal)fail('cleanup in progress')
 if(d.resetJournal&&['creating','starting','failed-recovery-required'].includes(d.resetJournal.stage))fail('pending reset needs exact reset-recover before a new reset')
 if((d.retiredDatasets||[]).length)fail('retired Dataset retention budget full; explicitly purge its exact identity before another reset')
 const candidate=await candidateBuild(d,id||d.build.buildId)
 const plan={format:'starter-preview-reset/v1',instanceId:d.instanceId,allocationId:d.allocationId,fromDatasetId:d.dataset.datasetId,fromBuildId:d.build.buildId,toBuildId:candidate.buildId,artifactSHA256:candidate.artifactSHA256,fixture,retainOldDataset:true,rotateRuntimeKeys:true}
 return {plan,planSHA256:hash(JSON.stringify(plan)),candidate}
}
