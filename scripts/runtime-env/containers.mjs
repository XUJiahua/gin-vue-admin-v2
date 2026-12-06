import { run, fail, write } from './core.mjs'
// All container mutations re-check full ID + independent manager/allocation labels.
export async function inspectOwned(resource) {
 const c=JSON.parse(await run('docker',['inspect',resource.id]))[0]
 if(c.Id!==resource.id||c.Config.Labels['starter.allocation']!==resource.allocationId||c.Config.Labels['starter.manager']!==resource.managerId)fail('owned container identity mismatch')
 return c
}
export async function removeOwned(resource){await inspectOwned(resource);await run('docker',['rm','-f',resource.id])}
export async function startOwned({name,allocationId,managerId,args,env,record,task='starter-preview'}) {
 const resource={name,allocationId,managerId,task}
 await record(resource)
 resource.id=(await run('docker',['run','-d','--name',name,'--label','task='+task,'--label','starter.allocation='+allocationId,'--label','starter.manager='+managerId,...args],{env})).toString().trim()
 await record(resource);await inspectOwned(resource);return resource
}
