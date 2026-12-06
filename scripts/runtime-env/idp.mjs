import * as fs from 'node:fs/promises'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { json,write,uuid,run,fail,withCleanup } from './core.mjs'
import { startOwned,inspectOwned,removeOwned } from './containers.mjs'
const random=()=>randomBytes(32).toString('hex')
const freePort=()=>new Promise((yes,no)=>{const s=createServer();s.once('error',no);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>yes(p))})})
export async function createDevIdP(instance,templates){
 const path=join(instance.root,'private','idp');await fs.mkdir(path,{recursive:true,mode:0o700})
 const port=await freePort(),realm=await json(join(templates,'realm.json'));realm.realm='starter-'+instance.dataset.datasetId;realm.id=uuid();realm.sslRequired='none'
 realm.clients=await json(join(templates,'clients.json'));realm.users=await json(join(templates,'users.json'))
 const d={format:'starter-idp/v1',path,logPath:join(instance.root,'runtime','keycloak-'+instance.dataset.datasetId),realm:realm.realm,realmId:realm.id,issuer:`http://127.0.0.1:${port}/realms/${realm.realm}`,origin:`http://127.0.0.1:${port}`,clientId:'starter-web',clientUUID:uuid(),clientSecret:random(),password:random(),adminUsername:'starter-test-admin',adminPassword:random()}
 for(const client of realm.clients){client.id=d.clientUUID;client.secret=d.clientSecret;client.redirectUris=[instance.origins.local+'/api/starter/auth/oidc/keycloak/callback'];client.webOrigins=[instance.origins.local]}
 for(const user of realm.users)for(const credential of user.credentials||[])if(credential.type==='password')credential.value=d.password
 const imports=join(path,'import');await fs.mkdir(imports,{mode:0o700});await write(join(imports,'realm.json'),realm)
 const record=async resource=>{d.resource=resource;instance.idp=d;await write(join(path,'idp.json'),d);await write(join(instance.root,'environment.json'),instance)}
 const env={...process.env,KC_BOOTSTRAP_ADMIN_USERNAME:d.adminUsername,KC_BOOTSTRAP_ADMIN_PASSWORD:d.adminPassword}
 await startOwned({name:'starter-idp-'+instance.dataset.datasetId,allocationId:instance.allocationId,managerId:instance.managerId,task:instance.task,args:['--user','0:0','--cap-drop=ALL','--cap-add=DAC_OVERRIDE','--security-opt=no-new-privileges','--memory=1g','--cpus=2','--pids-limit=512','-p',`127.0.0.1:${port}:8080`,'-e','KC_BOOTSTRAP_ADMIN_USERNAME','-e','KC_BOOTSTRAP_ADMIN_PASSWORD','-v',imports+':/opt/keycloak/data/import:ro','quay.io/keycloak/keycloak:26.8.2','start-dev','--import-realm','--hostname='+d.origin],env,record})
 for(let n=0;n<180;n++){
  const c=await inspectOwned(d.resource);if(!c.State.Running)fail('owned Keycloak exited before discovery')
  try{const response=await fetch(d.issuer+'/.well-known/openid-configuration',{redirect:'error',signal:AbortSignal.timeout(2000)});if(response.status===200&&(await response.json()).issuer===d.issuer)break;if(n===179)fail('IdP discovery mismatch')}catch(e){if(n===179)throw e}
  await new Promise(r=>setTimeout(r,500))
 }
 await verifyDevRealm(d);d.ready=true;await write(join(path,'idp.json'),d);await write(join(instance.root,'environment.json'),instance)
 return d
}
export async function verifyDevRealm(d){
 await inspectOwned(d.resource)
 const auth=await fetch(d.origin+'/realms/master/protocol/openid-connect/token',{method:'POST',redirect:'error',signal:AbortSignal.timeout(5000),body:new URLSearchParams({grant_type:'password',client_id:'admin-cli',username:d.adminUsername,password:d.adminPassword})})
 if(auth.status!==200)fail('owned IdP administrative identity unavailable')
 const token=(await auth.json()).access_token
 const response=await fetch(d.origin+'/admin/realms/'+d.realm,{redirect:'error',signal:AbortSignal.timeout(5000),headers:{Authorization:'Bearer '+token}})
 if(response.status!==200||(await response.json()).id!==d.realmId)fail('realm identity mismatch; cleanup refused')
 const clients=await fetch(d.origin+'/admin/realms/'+d.realm+'/clients?clientId='+d.clientId,{redirect:'error',signal:AbortSignal.timeout(5000),headers:{Authorization:'Bearer '+token}})
 const list=await clients.json();if(clients.status!==200||list.length!==1||list[0].id!==d.clientUUID)fail('client identity mismatch; cleanup refused')
}
export async function destroyDevIdP(d){return withCleanup(async()=>{
 const c=await inspectOwned(d.resource,{allowAbsent:true});if(!c)return
 if(d.ready){if(!c.State.Running)await run('docker',['start',d.resource.id]);await verifyDevRealm(d)}
 // Before discovery ever succeeded, the exact allocated exclusive container is the resource to retire.
 const log=await run('docker',['logs',d.resource.id],{combined:true});const file=d.logPath+'-'+uuid()+'.log';await fs.writeFile(file,log,{mode:0o600,flag:'wx'});(d.logEvidence||=[]).push({path:file,sha256:(await import('./core.mjs')).hash(log)})
 await removeOwned(d.resource)
})}
