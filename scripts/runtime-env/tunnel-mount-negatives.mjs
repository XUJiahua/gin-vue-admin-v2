import {fixtureContainerUser} from './tunnel-identity.mjs'
// Actual Docker-created counterexamples. None may ever start a process. The
// same material/actual-Mounts validator used by startup must reject each one.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {run,hash,fail} from './core.mjs'
import {removeOwned} from './containers.mjs'

export async function verifyMountNegatives(resources,materials,network,postgresEnvironments){
 const d=resources.d,clear={HTTP_PROXY:'',HTTPS_PROXY:'',ALL_PROXY:'',http_proxy:'',https_proxy:'',all_proxy:'',NO_PROXY:'*',no_proxy:'*'}
 const browserEnvironment=materials.environment('browser',clear,{})
 await materials.plan('browser',browserEnvironment)
 for(const key of ['control','a','b']){const v=postgresEnvironments[key];await materials.plan('pg-'+key,materials.environment('pg-'+key,{...clear,...v.values},v.ids))}
 const cases=[
  {name:'whole-private-root',component:'browser',error:'actual Docker mount differs from plan',change:bindings=>{bindings.find(b=>b.target==='/fixture').source=join(d.root,'private/tunnel')}},
  {name:'copied-foreign-key',component:'browser',error:'foreign private material fingerprint',material:'leaf-key:edge-a'},
  {name:'copied-ca-signer',component:'browser',error:'foreign private material fingerprint',material:'operator:signer-front'},
  {name:'foreign-owner-dsn',component:'browser',error:'actual environment contains foreign resource',foreignEnvironment:true},
  {name:'foreign-pg-data',component:'pg-a',error:'actual Docker mount differs from plan',change:bindings=>{bindings.find(b=>b.target==='/var/lib/postgresql/data').source=join(d.root,'private/tunnel-data/pg-control')}}
 ]
 d.tunnel.negativeContainers||=[];d.tunnel.preflightNegatives||=[]
 for(const selection of cases){
  const plan=materials.boundary.plans.get(selection.component),bindings=plan.bindings.map(b=>({...b}));selection.change?.(bindings)
  const environment={...plan.environment.values}
  if(selection.foreignEnvironment)environment.STARTER_DATABASE_DSN=materials.boundary.secrets.get('db-owner:control').value
  const target=join(materials.directory('browser'),'tls/ca.crt'),original=selection.material?await fs.readFile(target):null
  const ref={key:'negative-'+selection.name,name:'starter-tn-'+d.allocationId.slice(0,8)+'-negative-'+selection.name,allocationId:d.allocationId,managerId:d.managerId,task:d.task,imageReference:d.tunnel.images.browser.reference,creationAttempted:true,expectedNetworks:[network.id]}
  d.tunnel.negativeContainers.push(ref);await resources.save()
  try{
   if(selection.material){await fs.writeFile(target,await fs.readFile(materials.boundary.materials.get(selection.material).path));await fs.chmod(target,0o600)}
   ref.id=(await run('docker',['create','--name',ref.name,'--label','task='+d.task,'--label','purpose=tunnel-acceptance','--label','starter.manager='+d.managerId,'--label','starter.allocation='+d.allocationId,'--label','starter.instance='+d.instanceId,'--network',network.id,'--user',fixtureContainerUser(selection.component,d.tunnel.runtimeOwner),'--cap-drop=ALL','--security-opt=no-new-privileges','--memory=64m','--cpus=.5','--pids-limit=64',...Object.keys(environment).flatMap(key=>['-e',key]),...bindings.flatMap(b=>['-v',b.source+':'+b.target+(b.rw?'':':ro')]),'--entrypoint','node',ref.imageReference,'-e','process.exit(99)'],{env:{...process.env,...environment}})).toString().trim();await resources.save()
   const actual=await resources.inspectContainer(ref);if(actual.State.Running||actual.State.Pid!==0)fail('negative container unexpectedly started')
   let rejection
   try{await materials.boundary.assert(selection.component,actual)}catch(e){rejection=e.message}
   if(rejection!==selection.error)fail('actual mount counterexample did not hit its required guard')
   d.tunnel.preflightNegatives.push({name:selection.name,component:selection.component,containerId:ref.id,source:d.source,status:'rejected-before-start',reason:rejection,processStarted:false,actualMounts:actual.Mounts.map(m=>({type:m.Type,source:m.Source,target:m.Destination,rw:m.RW})),actualEnvironmentSHA256:hash(JSON.stringify(actual.Config.Env))});await resources.save()
  }finally{
   if(original){await fs.writeFile(target,original);await fs.chmod(target,0o644)}
   const actual=await resources.inspectContainer(ref,{allowAbsent:true})
   if(actual){if(actual.State.Running)fail('negative cleanup refuses an unexpectedly running process');await removeOwned(ref)}
   if(await resources.inspectContainer(ref,{allowAbsent:true}))fail('negative container survived exact cleanup')
   d.tunnel.cleanup.push({kind:'negative-container',id:ref.id,name:ref.name,status:'removed-never-started'});await resources.save()
  }
 }
 await materials.receipt()
}
