// Resources for one finite isolated topology. Every intent precedes mutation;
// full IDs plus task/purpose/manager/allocation labels precede use or removal.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {run,write,hash,fail,uuid,withCleanup,lock} from './core.mjs'
import {startOwned,inspectOwned,removeOwned} from './containers.mjs'
export const tunnelPurpose='tunnel-acceptance'
const idPattern=/^[a-f0-9]{64}$/
export function networkAbsent(error,selector){
 if(error.exitCode!==1||error.stdout?.toString().trim()!=='[]')return false
 const message=String(error.cause).trim()
 return message===`Error response from daemon: network ${selector} not found`||message===`Error: No such network: ${selector}`
}
function ownership(labels,d){return labels?.task===d.task&&labels?.purpose===tunnelPurpose&&labels?.['starter.manager']===d.managerId&&labels?.['starter.allocation']===d.allocationId&&labels?.['starter.instance']===d.instanceId}
export class TunnelResources {
 constructor(manager,d){this.manager=manager;this.d=d}
 async save(){await this.manager.save(this.d)}
 async network(key,{internal=true}={}){
  if(!['public','control','edge-a','edge-b','egress-a','egress-b','browser-setup'].includes(key)||internal!==!['public','browser-setup'].includes(key))fail('unreviewed tunnel network')
  const d=this.d,ref={key,name:'starter-tn-'+d.allocationId.slice(0,8)+'-'+key,internal,creationAttempted:true}
  d.tunnel.networks.push(ref);await this.save()
  const raw=await run('docker',['network','create','--driver','bridge','--internal='+internal,'--ipv6=false','--label','task='+d.task,'--label','purpose='+tunnelPurpose,'--label','starter.manager='+d.managerId,'--label','starter.allocation='+d.allocationId,'--label','starter.instance='+d.instanceId,ref.name])
  ref.id=raw.toString().trim();if(!idPattern.test(ref.id))fail('invalid created network ID');await this.save()
  const actual=await this.inspectNetwork(ref)
  if(actual.Driver!=='bridge'||actual.Internal!==internal||actual.EnableIPv6!==false)fail('network isolation shape mismatch')
  const ranges=actual.IPAM?.Config?.filter(item=>/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(item.Subnet))
  if(ranges?.length!==1)fail('one explicit IPv4 subnet required')
  ref.subnet=ranges[0].Subnet;await this.save();return ref
 }
 async inspectNetwork(ref,{allowAbsent=false}={}){
  const selector=ref.id||ref.name
  let actual
  try{actual=JSON.parse(await run('docker',['network','inspect',selector]))[0]}catch(e){if(allowAbsent&&networkAbsent(e,selector))return null;throw e}
  if(!idPattern.test(actual.Id)||ref.id&&actual.Id!==ref.id||actual.Name!==ref.name||!ownership(actual.Labels,this.d))fail('network ownership mismatch')
  if(!ref.id){ref.id=actual.Id;await this.save()}
  return actual
 }
 ip(network,offset){
  const [base,prefix]=network.subnet.split('/'),parts=base.split('.').map(Number),n=Number(prefix)
  if(n<16||n>28||offset<2||offset>10||parts.length!==4)fail('unsupported finite fixture IPv4 allocation')
  const value=parts.reduce((sum,part)=>sum*256+part,0)+offset
  return [24,16,8,0].map(bits=>Math.floor(value/2**bits)%256).join('.')
 }
 async container(key,{image,args=[],command=[],environment={},network,offset=2,aliases=[]}){
  if(!/^[a-z][a-z0-9-]{0,40}$/.test(key)||this.d.tunnel.containers.some(item=>item.key===key)||aliases.some(name=>!/^[a-z0-9.-]+$/.test(name)))fail('invalid finite container identity')
  await this.inspectNetwork(network)
  const d=this.d,name='starter-tn-'+d.allocationId.slice(0,8)+'-'+key
  // Docker client proxy defaults must not redirect a supposedly isolated edge or
  // OIDC request through an unrelated host service. Host tool downloads are separate.
  environment={HTTP_PROXY:'',HTTPS_PROXY:'',ALL_PROXY:'',http_proxy:'',https_proxy:'',all_proxy:'',NO_PROXY:'*',no_proxy:'*',...environment}
  const ref=await startOwned({name,allocationId:d.allocationId,managerId:d.managerId,task:d.task,args:['--label','purpose='+tunnelPurpose,'--label','starter.instance='+d.instanceId,'--network',network.name,'--ip',this.ip(network,offset),...aliases.flatMap(alias=>['--network-alias',alias]),...Object.keys(environment).flatMap(key=>['-e',key]),...args,image,...command],env:{...process.env,...environment},record:async resource=>{const previous=d.tunnel.containers.find(item=>item.key===key);if(previous)Object.assign(previous,resource);else d.tunnel.containers.push({key,...resource});await this.save()}})
  const recorded=d.tunnel.containers.find(item=>item.key===key);recorded.imageReference=image;recorded.expectedNetworks=[network.id];await this.save();await this.inspectContainer(recorded);return recorded
 }
 async inspectContainer(ref,{allowAbsent=false}={}){
  const actual=await inspectOwned(ref,{allowAbsent});if(!actual)return null
  if(!idPattern.test(actual.Id)||!ownership(actual.Config.Labels,this.d)||actual.HostConfig.NetworkMode==='host'||actual.HostConfig.Privileged||actual.HostConfig.CapAdd?.includes('NET_ADMIN'))fail('container isolation/ownership mismatch')
  const image=this.d.tunnel.images&&Object.values(this.d.tunnel.images).find(item=>item.reference===ref.imageReference)
  if(ref.imageReference&&(!image||actual.Image!==image.imageId||actual.Config.Image!==image.reference))fail('container immutable image identity mismatch')
  return actual
 }
 async connect(ref,network,offset,aliases=[]){
  await this.inspectContainer(ref);await this.inspectNetwork(network)
  await run('docker',['network','connect','--ip',this.ip(network,offset),...aliases.flatMap(alias=>['--alias',alias]),network.id,ref.id])
  ref.expectedNetworks.push(network.id);await this.save();await this.endpoints(ref)
 }
 async disconnect(ref,network){
  await this.inspectContainer(ref);await this.inspectNetwork(network)
  await run('docker',['network','disconnect',network.id,ref.id]);ref.expectedNetworks=ref.expectedNetworks.filter(id=>id!==network.id);await this.save();await this.endpoints(ref)
 }
 async endpoints(ref){
  const actual=await this.inspectContainer(ref),endpoints=Object.values(actual.NetworkSettings.Networks)
  if(endpoints.length!==ref.expectedNetworks.length||endpoints.some(item=>!ref.expectedNetworks.includes(item.NetworkID)||!/^\d+\.\d+\.\d+\.\d+$/.test(item.IPAddress)||item.GlobalIPv6Address||item.IPv6Gateway))fail('unexpected interface/network/IPv6 mapping')
  return endpoints.map(item=>({networkId:item.NetworkID,ipv4:item.IPAddress,ipv6:item.GlobalIPv6Address||null}))
 }
 async published(ref,target,host){
  const actual=await this.inspectContainer(ref),ports=actual.NetworkSettings.Ports
  if(!ports||Object.keys(ports).filter(key=>ports[key]!==null).length!==1||!Array.isArray(ports[target])||ports[target].length!==1||ports[target][0].HostIp!=='127.0.0.1'||ports[target][0].HostPort!==String(host))fail('exact loopback publication mismatch')
 }
 async exec(ref,args,{environment={},input}={}){
  await this.inspectContainer(ref)
  const started=Date.now(),entry={id:uuid(),component:ref.key,containerId:ref.id,command:args,environmentKeys:Object.keys(environment),inputSHA256:input===undefined?null:hash(input),exit:null}
  const path=join(this.d.root,'private/tunnel/commands.json')
  await lock(path+'.lock',async()=>{let entries=[];try{entries=JSON.parse(await fs.readFile(path,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e};entries.push(entry);await write(path,entries)},{waitSeconds:30})
  try{const result=await run('docker',['exec','--user','1000:1000',...(input===undefined?[]:['-i']),...Object.keys(environment).flatMap(key=>['-e',key]),ref.id,...args],{env:{...process.env,...environment},input});entry.exit=0;entry.outputSHA256=hash(result);return result}catch(error){entry.exit=error.exitCode??null;throw error}finally{entry.milliseconds=Date.now()-started;await lock(path+'.lock',async()=>{const entries=JSON.parse(await fs.readFile(path,'utf8')),index=entries.findIndex(item=>item.id===entry.id);if(index<0)fail('command admission receipt missing');entries[index]=entry;await write(path,entries)},{waitSeconds:30})}
 }
 async cleanup(){return withCleanup(async()=>{
  const d=this.d;d.tunnel.cleanup||=[]
  for(const ref of d.tunnel.containers.toReversed()){
   if(d.tunnel.cleanup.some(item=>item.kind==='container'&&item.id===ref.id&&item.status==='removed'))continue
   const actual=await this.inspectContainer(ref,{allowAbsent:true})
   if(actual){
    if(actual.State.Running)await run('docker',['stop','--time','10',ref.id])
    const raw=await run('docker',['logs',ref.id],{combined:true}),file=join(d.root,'runtime','tunnel-'+ref.key+'-'+uuid()+'.log')
    await fs.mkdir(join(d.root,'runtime'),{recursive:true,mode:0o700});await fs.writeFile(file,raw,{mode:0o600,flag:'wx'})
    d.tunnel.logEvidence||=[];d.tunnel.logEvidence.push({key:ref.key,path:file,sha256:hash(raw),bytes:raw.length})
    await removeOwned(ref)
   }
   if(await this.inspectContainer(ref,{allowAbsent:true}))fail('container survived exact removal')
   d.tunnel.cleanup.push({kind:'container',id:ref.id||null,name:ref.name,status:actual?'removed':'exactly-absent'});await this.save()
  }
  for(const ref of d.tunnel.networks.toReversed()){
   const actual=await this.inspectNetwork(ref,{allowAbsent:true})
   if(actual){if(Object.keys(actual.Containers||{}).length)fail('owned network still has endpoints');await run('docker',['network','rm',ref.id])}
   if(await this.inspectNetwork(ref,{allowAbsent:true}))fail('network survived exact removal')
   d.tunnel.cleanup.push({kind:'network',id:ref.id||null,name:ref.name,status:actual?'removed':'exactly-absent'});await this.save()
  }
 })}
}
