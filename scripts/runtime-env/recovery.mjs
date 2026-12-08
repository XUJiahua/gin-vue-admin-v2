import {saveDataset,datasetPrivate} from './state.mjs'
import {releasePath} from './artifact.mjs'
import * as fs from 'node:fs/promises'
import { join } from 'node:path'
import { hash,run,write,fail } from './core.mjs'
import { inspectDataset,assertDatasetIdentity } from './dataset.mjs'
export async function rowSnapshot(d){
 await assertDatasetIdentity(d)
 const query=async text=>(await run('docker',['exec','-i',d.containerId,'psql','-X','-U','operator','-d','business','-At','-v','ON_ERROR_STOP=1'],{input:text})).toString()
 const names=(await query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename;")).trim().split('\n')
 if(!names.includes('starter_v2_schema_migrations')||!names.includes('starter_tenant_assignments')||!names.includes('starter_attachment_blobs'))fail('whole database inventory missing required stores')
 const rows={}
 for(const name of names){if(!/^[a-z0-9_]+$/.test(name))fail('unexpected fixture table identifier');rows[name]=hash(await query(`SELECT coalesce(json_agg(r ORDER BY row_to_json(r)::text)::text,'[]') FROM (SELECT * FROM "${name}") r;`))}
 return rows
}
export async function backupDataset(d,path){
 if(d.mode!=='test')fail('backup verification requires its own test Dataset')
 await assertDatasetIdentity(d)
 const before=await rowSnapshot(d)
 const raw=await run('docker',['exec','-e','PGPASSWORD',d.containerId,'pg_dump','-h','127.0.0.1','-U','owner','-d','business','-Fc'],{env:{...process.env,PGPASSWORD:d.passwords.owner}})
 await fs.writeFile(path,raw,{mode:0o600,flag:'wx'})
 const after=await rowSnapshot(d)
 if(JSON.stringify(before)!==JSON.stringify(after))fail('Dataset changed during backup; quiesce fixture and create a new attempt')
 return {format:'starter-preview-backup/v1',sourceDatasetId:d.datasetId,managerId:d.managerId,sha256:hash(raw),path,rows:before,fixtureVersion:d.fixtureVersion,fixtureCodeSHA256:d.fixtureCodeSHA256||null,compatibleFixtureHashes:d.compatibleFixtureHashes||[],planHashes:d.planHashes||[]}
}
export async function restoreDataset(d,build,backup){
 if(d.mode!=='test'||backup.format!=='starter-preview-backup/v1'||backup.managerId!==d.managerId)fail('restore requires an owned test backup and independent test Dataset')
 await assertDatasetIdentity(d)
 const raw=await fs.readFile(backup.path);if(hash(raw)!==backup.sha256)fail('backup hash mismatch')
 await run('docker',['exec','-i','-e','PGPASSWORD',d.containerId,'pg_restore','-h','127.0.0.1','-U','owner','-d','business','--single-transaction','--exit-on-error'],{input:raw,env:{...process.env,PGPASSWORD:d.passwords.owner}})
 await run('docker',['exec','-i','-e','PGPASSWORD',d.containerId,'psql','-X','-h','127.0.0.1','-U','owner','-d','business','-v','ON_ERROR_STOP=1','-v','app_role=app'],{input:await fs.readFile(releasePath(build,'runtime-grants.sql')),env:{...process.env,PGPASSWORD:d.passwords.owner}})
 const rows=await rowSnapshot(d)
 if(JSON.stringify(rows)!==JSON.stringify(backup.rows))fail('restored whole database row digests differ')
 d.schemaReady=true;d.restoredFrom={sourceDatasetId:backup.sourceDatasetId,backupSHA256:backup.sha256};d.fixtureVersion=backup.fixtureVersion;d.fixtureCodeSHA256=backup.fixtureCodeSHA256;d.compatibleFixtureHashes=backup.compatibleFixtureHashes||[];d.planHashes=backup.planHashes
 await saveDataset(d)
 return rows
}
