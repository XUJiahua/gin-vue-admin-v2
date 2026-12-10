#!/usr/bin/env node
// Sustainable local TLS uses the identical Environment, not a second supervisor.
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {Environment} from './runtime-env/environment.mjs'
import {loadArtifact} from './runtime-env/artifact.mjs'
import {checkoutSource,fingerprint} from './runtime-env/source.mjs'
import {rowSnapshot} from './runtime-env/recovery.mjs'
import {sql} from './runtime-env/dataset.mjs'
import {datasetPrivate} from './runtime-env/state.mjs'
import {inspectOwned} from './runtime-env/containers.mjs'
import {json,write,run,uuid,withCleanup,installCancellation} from './runtime-env/core.mjs'
installCancellation()
const {values}=parseArgs({options:{artifact:{type:'string'}}}),build=await loadArtifact(values.artifact),manager=new Environment();await manager.init()
const runId=uuid(),root=join(manager.root,'tls-lifecycle',runId),worktree=join(root,'source'),checks=[];await fs.mkdir(root,{recursive:true,mode:0o700})
const result={format:'starter-preview-tls-lifecycle/v1',runId,source:build.source,buildId:build.buildId,artifactSHA256:build.artifactSHA256,managerSource:{commit:(await run('git',['rev-parse','HEAD'])).toString().trim(),...await fingerprint(process.cwd())},status:'failed',public:'not-configured',checks}
let d,linked=false
async function request(path,{method='GET',token,data,status=200}={}){
 const response=JSON.parse(await run(process.execPath,[fileURLToPath(new URL('./runtime-env/fetch-trusted.mjs',import.meta.url))],{env:{...process.env,NODE_EXTRA_CA_CERTS:join(d.tls.directory,'ca.crt')},input:JSON.stringify({url:d.origins.local+path,expectedStatus:status,options:{method,headers:{...(token?{'x-token':token}:{}),...(data?{'content-type':'application/json'}:{})},...(data?{body:JSON.stringify(data)}:{})}})}));assert.equal(response.status,status,path);return response.body
}
async function login(name){const p=await json(datasetPrivate(d.dataset,'personas.json'));return (await request('/api/base/login',{method:'POST',data:{username:p.usernames[name],password:p.password}})).data.token}
try{
 await checkoutSource(process.cwd(),worktree,build.source.commit,build.source);linked=true
 d=await manager.prepareRun(build,'roles-basic',{worktree,clean:true,build,runId,tls:true})
 const old={origin:d.origins.local,ca:d.tls.caSHA256,dataset:d.dataset,realm:d.idp.realmId,client:d.idp.clientUUID},token=await login('alice'),reader=await login('reader'),operator=await login('operator')
 const project=(await request('/api/starter/tenants/alpha/projects',{method:'POST',token,data:{title:'TLS continuity'}})).data
 const p=await json(datasetPrivate(d.dataset,'personas.json')),path='/api/starter/tenants/alpha'
 await request(path+'/members',{token:operator,status:403})
 const me=(await request('/api/starter/me',{token:operator})).data,tenant=(await request('/api/starter/platform/tenants/alpha',{token:operator})).data
 await request('/api/starter/platform/tenants/alpha/owners',{method:'POST',token:operator,data:{accountId:me.account.id,tenantVersion:tenant.version,reason:'explicit TLS revocation operator entry'}})
 const member=(await request(path+'/members',{token:operator})).data.find(row=>row.accountId===p.subjects.reader.slice(4));assert.ok(member)
 await request(path+'/members/'+member.id+'/assignments',{method:'PUT',token:operator,data:{roleIds:[],memberVersion:member.version,assignmentVersion:member.assignmentVersion,reason:'explicit reader revocation continuity control'}})
 await request(path+'/projects',{token:reader,status:403})
 const before=await rowSnapshot(d.dataset)
 d=await manager.stop(d.instanceId);assert.equal((await inspectOwned(d.idp.resource)).State.Running,false);assert.equal(d.activeBuildId,null)
 d=await manager.recover(d.instanceId);assert.equal(d.idp.realmId,old.realm);assert.equal(d.idp.clientUUID,old.client);assert.equal(d.tls.caSHA256,old.ca);assert.deepEqual(await rowSnapshot(d.dataset),before)
 d=await manager.refresh(d.instanceId,{build});assert.equal(d.origins.local,old.origin);assert.equal(d.dataset.datasetId,old.dataset.datasetId);assert.deepEqual(await rowSnapshot(d.dataset),before);await request('/api/starter/tenants/alpha/projects/'+project.id,{token});await request('/api/starter/tenants/alpha/projects',{token:reader,status:403})
 checks.push({id:'PV06/TLS-stop-recover-refresh',status:'passed',datasetId:d.dataset.datasetId,realmId:old.realm,clientUUID:old.client,caSHA256:old.ca,origin:old.origin,rowHashes:before,revocation:'preserved'})
 const plan=await manager.resetPlan(d.instanceId,'roles-basic');await assert.rejects(manager.reset(d.instanceId,'roles-basic','wrong'),/exact reviewed plan/)
 d=await manager.reset(d.instanceId,'roles-basic',plan.planSHA256);assert.notEqual(d.dataset.datasetId,old.dataset.datasetId);assert.notEqual(d.idp.realmId,old.realm);assert.notEqual(d.idp.clientUUID,old.client);assert.equal(d.tls.caSHA256,old.ca);assert.equal(d.origins.local,old.origin);assert.notEqual(d.dataset.passwords.app,old.dataset.passwords.app);await request('/api/starter/me',{token,status:401});await request('/api/starter/me',{token:await login('alice')})
 const retired=d.retiredDatasets[0];assert.equal(retired.idp.realmId,old.realm);assert.equal((await inspectOwned(retired.idp.resource)).State.Running,false);assert.deepEqual(await rowSnapshot(old.dataset),before)
 await assert.rejects(manager.purgeDataset(d.instanceId,retired.datasetId,'wrong'),/exact allocation/);await manager.purgeDataset(d.instanceId,retired.datasetId,d.allocationId)
 checks.push({id:'PV09/TLS-reset',status:'passed',planSHA256:plan.planSHA256,oldDatasetId:old.dataset.datasetId,newDatasetId:d.dataset.datasetId,oldRealmId:old.realm,newRealmId:d.idp.realmId,oldIdentity:'stopped/retained then exact purged',oldRows:'identical'})
 d=await manager.select(d.instanceId);const none=await manager.resetPlan(d.instanceId,'none');d=await manager.reset(d.instanceId,'none',none.planSHA256);assert.equal(d.idp,null);assert.equal(d.fixture,'none');assert.equal(Number((await run('docker',['exec','-i',d.dataset.containerId,'psql','-X','-U','operator','-d','business','-At','-v','ON_ERROR_STOP=1'],{input:'SELECT count(*) FROM starter_accounts;'})).toString().trim()),0)
 const empty=await rowSnapshot(d.dataset);d=await manager.stop(d.instanceId);d=await manager.recover(d.instanceId);assert.equal(d.idp,null);assert.equal(d.origins.local,old.origin);assert.deepEqual(await rowSnapshot(d.dataset),empty)
 checks.push({id:'PV09/TLS-none',status:'passed',planSHA256:none.planSHA256,datasetId:d.dataset.datasetId,accounts:0,idp:'absent',stopRecover:'no seed/rebootstrap'})
 result.status='passed'
}catch(error){result.error=error.message;await fs.writeFile(join(root,'failure.log'),String(error.cause||error.stack),{mode:0o600})}
finally{
 const errors=[];await withCleanup(async()=>{for(const item of (await manager.status()).filter(d=>d.mode==='test'&&d.runId===runId))try{await manager.closeRun(item.instanceId,item.allocationId)}catch(error){errors.push({instanceId:item.instanceId,error:error.message,evidence:error.cleanupEvidencePath||null})}if(linked)try{await run('git',['worktree','remove','--force',worktree])}catch(error){errors.push({worktree,error:error.message})}})
 result.cleanup={status:errors.length?'failed':'success',errors};await write(join(root,'result.json'),result);console.log(JSON.stringify({status:result.status,cleanup:result.cleanup.status,evidence:root}));process.exitCode=result.status==='passed'&&!errors.length?0:1
}
