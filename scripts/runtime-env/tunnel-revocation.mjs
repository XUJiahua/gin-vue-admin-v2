// Acceptance only: real live authority changes on one fresh owned Dataset.
import assert from 'node:assert/strict'
import {TunnelBrowser} from './tunnel-browser.mjs'
import {configureTunnelPresentation} from './tunnel-login.mjs'
import {operatorIdPRequest} from './tunnel-idp-operator.mjs'
import {run} from './core.mjs'

const modes=Object.freeze({role:403,membership:403,account:401,logout:401,expiry:401,database:503,provider:503})
const status=page=>page.evaluate(async()=>{try{const r=await fetch('/?revocation-proof',{cache:'no-store'});await r.body.cancel();return r.status}catch{return null}})

export async function administrator(h){
 const context=await h.browser.newContext({locale:'zh-CN'})
 let transferred=false
 try{
  context.setDefaultTimeout(10000);await configureTunnelPresentation(context,h.c.origins)
  const admin=Object.assign(new TunnelBrowser(),h,{context,page:await context.newPage(),owned:[]})
  await admin.login('operator');transferred=true;return admin
 }finally{if(!transferred)await context.close()}
}
async function role(admin,remove){
 return admin.page.evaluate(async remove=>{
  const root='/api/starter/tenants/alpha/access',request=async(path,method='GET',body)=>{const r=await fetch(root+path,{method,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()}}
  const listed=await request('/roles');if(listed.status!==200)return {stage:'list',status:listed.status}
  const row=listed.body.data.roles.find(r=>r.name==='Business alice');if(!row)return {stage:'role missing',status:0}
  const input={kind:'role',expectedRevision:listed.body.data.namespace.revision,role:Object.fromEntries(['id','name','description','enabled','deleted','version','permissions','administrative'].map(k=>[k,row[k]]))}
  input.role.permissions={...row.permissions};if(remove)delete input.role.permissions['tunnel.applications.connect'];else input.role.permissions['tunnel.applications.connect']='own'
  const preview=await request('/roles/preview','POST',input);if(preview.status!==200)return {stage:'preview',status:preview.status}
  input.previewHash=preview.body.data.previewHash;const applied=await request('/roles/'+row.id,'PATCH',input);return {stage:'apply',status:applied.status}
 },remove)
}
async function membership(admin,subject){
 return admin.page.evaluate(async subject=>{
  const root='/api/starter/tenants/alpha/members',listed=await fetch(root+'?limit=100&offset=0');if(listed.status!==200)return {stage:'list',status:listed.status}
  const body=await listed.json(),row=body.data.find(r=>r.subject===subject);if(!row)return {stage:'member missing',status:0}
  const changed=await fetch(root+'/'+encodeURIComponent(subject),{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:row.version,ackSharedPolicy:true})});return {stage:'apply',status:changed.status}
 },subject)
}
async function expire(h){
 const subject=h.c.subjects.control.alice;assert.match(subject,/^gva:[a-f0-9-]{36}$/)
 const pg=h.d.tunnel.containers.find(r=>r.key==='pg-control')
 const n=Number((await h.resources.exec(pg,['psql','-X','-U','operator','-d','business','-At','-v','ON_ERROR_STOP=1'],{input:`WITH changed AS (UPDATE starter_tunnel_sessions SET expires_at=clock_timestamp()-interval '1 second' WHERE owner_id='${subject}' RETURNING 1) SELECT count(*) FROM changed;`})).toString().trim())
 assert.equal(n,2)
}
async function disableAccount(h){
 const auth=await operatorIdPRequest(h.resources,h.c.issuer,'/realms/master/protocol/openid-connect/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'password',client_id:'admin-cli',username:h.c.idpAdmin.username,password:h.c.idpAdmin.password}).toString()})
 assert.equal(auth.status,200)
 const target='/admin/realms/'+h.c.realm+'/users/'+h.c.people.alice.sub,headers={Authorization:'Bearer '+auth.body.access_token,'Content-Type':'application/json'}
 const current=await operatorIdPRequest(h.resources,h.c.issuer,target,{headers});assert.equal(current.status,200);assert.equal(current.body.id,h.c.people.alice.sub)
 const changed=await operatorIdPRequest(h.resources,h.c.issuer,target,{method:'PUT',headers,body:JSON.stringify({...current.body,enabled:false})});assert.equal(changed.status,204)
}

export async function liveRevocation(h,mode){
 assert.ok(Object.hasOwn(modes,mode))
 let admin,restore
 try{
  if(['role','membership'].includes(mode))admin=await administrator(h)
  await h.startStreams()
  for(const {page}of h.streams){
   await page.evaluate(()=>{const s=window.tunnelStreams;s.ws.addEventListener('close',()=>{s.wsClosedAt=Date.now()},{once:true});const previous=s.sse.onerror;s.sse.onerror=()=>{previous();if(!s.sseClosedAt){s.sseClosedAt=Date.now();s.sse.close()}}})
   assert.equal(await status(page),200)
  }
  const elapsed=Math.min(...await Promise.all(h.streams.map(({page})=>page.evaluate(()=>performance.now()-window.tunnelStreams.start))))
  if(elapsed<35500)await h.page.waitForTimeout(35500-elapsed)
  for(const {key,page}of h.streams){const proof=await page.evaluate(()=>{const s=window.tunnelStreams;return {milliseconds:performance.now()-s.start,wsCount:s.wsCount,sseCount:s.sseCount,wsClosed:s.wsClosed,sseErrors:s.sseErrors}});assert.ok(proof.milliseconds>=35000&&!proof.wsClosed&&!proof.sseErrors&&proof.wsCount>50&&proof.sseCount>50);h.steps.push({step:'both original streams live35s before '+mode+' '+key,passed:true,metrics:proof})}
  await h.checkpoint('before live revocation '+mode)
  const started=Date.now()
  switch(mode){
   case 'role':assert.deepEqual(await role(admin,true),{stage:'apply',status:200});restore=async()=>assert.deepEqual(await role(admin,false),{stage:'apply',status:200});break
   case 'membership':assert.deepEqual(await membership(admin,h.c.subjects.control.alice),{stage:'apply',status:200});break
   case 'account':await disableAccount(h);break
   case 'logout':assert.equal(await h.page.evaluate(async()=>{const r=await fetch('/api/starter/auth/logout',{method:'POST'});return r.status}),200);break
   case 'expiry':await expire(h);break
   case 'database':{
    const pg=h.d.tunnel.containers.find(r=>r.key==='pg-control'),sql=statement=>h.resources.exec(pg,['psql','-X','-U','operator','-d','business','-At','-v','ON_ERROR_STOP=1'],{input:statement})
    restore=()=>sql('GRANT SELECT ON starter_tunnel_sessions TO app;')
    await sql('REVOKE SELECT ON starter_tunnel_sessions FROM app;');break
   }
   case 'provider':{
    const ref=h.d.tunnel.containers.find(r=>r.key==='idp'),before=await h.resources.inspectContainer(ref);assert.equal(before.State.Running,true);assert.equal(before.State.Paused,false)
    restore=async()=>{const paused=await h.resources.inspectContainer(ref);if(paused.State.Paused)await run('docker',['unpause',ref.id]);const after=await h.resources.inspectContainer(ref);assert.equal(after.State.Paused,false);assert.equal(after.State.StartedAt,before.State.StartedAt)}
    await run('docker',['pause',ref.id]);assert.equal((await h.resources.inspectContainer(ref)).State.Paused,true);break
   }
  }
  // One absolute intervention deadline; waiting for one edge cannot extend another.
  const deadline=started+10000
  await Promise.all(h.streams.map(async({page})=>page.waitForFunction(()=>{const s=window.tunnelStreams;return !!s.wsClosedAt&&!!s.sseClosedAt},null,{timeout:Math.max(1,deadline-Date.now())})))
  const stopped=[]
  for(const {key,page}of h.streams){const times=await page.evaluate(()=>{const s=window.tunnelStreams;return {wsClosedAt:s.wsClosedAt,sseClosedAt:s.sseClosedAt,wsCount:s.wsCount,sseCount:s.sseCount}});assert.ok(times.wsClosedAt>=started&&times.wsClosedAt<=deadline&&times.sseClosedAt>=started&&times.sseClosedAt<=deadline);stopped.push({key,...times,wsMilliseconds:times.wsClosedAt-started,sseMilliseconds:times.sseClosedAt-started});assert.equal(await status(page),modes[mode])}
  h.steps.push({step:'real '+mode+' denies new requests and stops both original edge WS/SSE within10s',passed:true,started,stopped,newRequestStatus:modes[mode]})
  if(restore){await restore();restore=null
   // Wait beyond a renewal period: original connections and their counters stay ended.
   await h.page.waitForTimeout(2100)
   for(const {key,page}of h.streams){const prior=stopped.find(r=>r.key===key),after=await page.evaluate(()=>{const s=window.tunnelStreams;return {wsClosedAt:s.wsClosedAt,sseClosedAt:s.sseClosedAt,wsCount:s.wsCount,sseCount:s.sseCount,readyState:s.sse.readyState}});assert.deepEqual(after,{wsClosedAt:prior.wsClosedAt,sseClosedAt:prior.sseClosedAt,wsCount:prior.wsCount,sseCount:prior.sseCount,readyState:2});assert.equal(await status(page),200)}
   h.steps.push({step:'restored '+mode+' permits new live request without reviving terminated leases',passed:true})
  }
 }finally{
  try{if(restore)await restore()}finally{if(admin)await admin.context.close()}
 }
}
