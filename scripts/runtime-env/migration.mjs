import * as fs from 'node:fs/promises'
import { join } from 'node:path'
import { hash,json,run,write,fail } from './core.mjs'
import { inspectDataset,sql } from './dataset.mjs'
import { fixtureHash } from './fixture-action.mjs'
import { loadArtifact } from './artifact.mjs'

export async function migrationPlan(d){
 if(d.cleanupJournal)fail('cleanup in progress')
 if(d.targetKind!=='artifact'||!d.pendingBuild?.buildId)fail('a built candidate is required')
 const id=d.pendingBuild.buildId;if(!/^[a-f0-9-]{36}$/.test(id))fail('invalid candidate build ID')
 const candidate=await loadArtifact(join(d.root,'builds',id,'release/manifest.json'),{allowDirty:true})
 if(candidate.buildId!==id)fail('candidate artifact identity mismatch')
 const codeHash=await fixtureHash(candidate);if(d.dataset.fixtureVersion!=='none/v1'&&d.dataset.fixtureCodeSHA256!==codeHash&&!(d.dataset.compatibleFixtureHashes||[]).includes(codeHash))fail('fixture compatibility requires separate explicit fixture-plan/fixture-accept')
 for(const [name,checksum] of Object.entries(d.dataset.migrations))if(candidate.manifest.migrations[name]!==checksum)fail('historical migration modification refused')
 const plan={format:'starter-preview-migration/v1',instanceId:d.instanceId,allocationId:d.allocationId,datasetId:d.dataset.datasetId,objectIdentity:d.dataset.objectIdentity,fromMigrations:d.dataset.migrations,toMigrations:candidate.manifest.migrations,fromGrants:d.dataset.grantsHash,toGrants:candidate.manifest.files['runtime-grants.sql'],candidateBuildId:id,artifactSHA256:candidate.artifactSHA256}
 return {plan,planSHA256:hash(JSON.stringify(plan)),candidate}
}
export async function migrateDataset(d,candidate,planSHA256){
 await inspectDataset(d.dataset)
 const actual=(await sql(d.dataset,"SELECT 'db:'||oid FROM pg_database WHERE datname='business' UNION ALL SELECT rolname||':'||oid FROM pg_roles WHERE rolname IN ('owner','app') ORDER BY 1;")).toString()
 if(actual!==d.dataset.objectIdentity)fail('offline migration Dataset OID mismatch')
 const env={...process.env,STARTER_DATABASE_DSN:d.dataset.ownerDSN}
 await run(join(candidate.directory,'release/starterctl'),['migrate'],{env})
 await run('docker',['exec','-i','-e','PGPASSWORD='+d.dataset.passwords.owner,d.dataset.containerId,'psql','-X','-h','127.0.0.1','-U','owner','-d','business','-v','ON_ERROR_STOP=1','-v','app_role=app'],{input:await fs.readFile(join(candidate.directory,'release/runtime-grants.sql'))})
 await run(join(candidate.directory,'release/starterctl'),['check'],{env})
 d.dataset.migrations=candidate.manifest.migrations;d.dataset.grantsHash=candidate.manifest.files['runtime-grants.sql'];d.dataset.migrationPlanSHA256=planSHA256
 await write(join(d.dataset.path,'dataset.json'),d.dataset)
}
