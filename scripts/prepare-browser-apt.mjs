#!/usr/bin/env node
// Prepare once, outside readiness. Only signed, pinned public dependencies.
import * as fs from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {fileURLToPath} from 'node:url'
import verifier from './runtime-env/browser-apt-verify.cjs'
import {Environment} from './runtime-env/environment.mjs'
import {aptDirectory,checkedBrowserAPT} from './runtime-env/browser-apt.mjs'
import {verifyFixtureImage,fixtureImageSource} from './runtime-env/tunnel-images.mjs'
import {inspectOwned,removeOwned,absentInspect} from './runtime-env/containers.mjs'
import {stateBudget} from './runtime-env/build.mjs'
import {run,write,uuid,hash,privateRoot,lock,fail,withCleanup,installCancellation} from './runtime-env/core.mjs'
installCancellation()
const {values}=parseArgs({options:{from:{type:'string'}}}),manager=new Environment();await manager.init()
const family=join(manager.root,'public-apt');await fs.mkdir(family,{recursive:true,mode:0o700});await privateRoot(family)
await lock(join(family,'prepare.lock'),async()=>{
 const directory=aptDirectory(manager.root)
 if(await fs.lstat(directory).then(()=>true,()=>false)){const existing=await checkedBrowserAPT(manager.root);verifier.verify(directory,join(directory,'ubuntu-archive-keyring.gpg'));console.log(JSON.stringify({status:'verified-existing',directory,files:existing.files}));return}
 await stateBudget(manager.root)
 const attempt=join(family,'prepare-'+uuid());await fs.mkdir(attempt,{mode:0o700})
 const record={format:'starter-public-apt-prepare/v1',status:'preparing',directory,cleanup:[],preparedSource:(await run('git',['rev-parse','HEAD'])).toString().trim()}
 let input=values.from?resolve(values.from):null,ref,created=false
 try{
  if(!input){
   const image=await verifyFixtureImage(fixtureImageSource,'browser'),registry=await manager.registry(),id=uuid()
   ref={name:'starter-public-apt-'+id,allocationId:id,managerId:registry.managerId,task:registry.task}
   record.resource={...ref,image:image.reference,creationAttempted:true};await write(join(attempt,'state.json'),record)
   ref.id=(await run('docker',['create','--name',ref.name,'--label','task='+ref.task,'--label','purpose=browser-public-apt','--label','starter.manager='+ref.managerId,'--label','starter.allocation='+ref.allocationId,'--network','none','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--memory=64m','--cpus=1','--pids-limit=32','--entrypoint','/bin/true',image.reference])).toString().trim();created=true;record.resource.id=ref.id;await write(join(attempt,'state.json'),record)
   const actual=await inspectOwned(ref);if(actual.State.Running||actual.Image!==image.imageId||actual.Config.Labels.purpose!=='browser-public-apt'||actual.Config.Labels.task!==registry.task||actual.Mounts.length||actual.HostConfig.NetworkMode!=='none'||actual.HostConfig.Privileged)fail('public keyring image resource mismatch')
   await run('docker',['cp',ref.id+':/usr/share/keyrings/ubuntu-archive-keyring.gpg',join(attempt,'ubuntu-archive-keyring.gpg')])
   if(hash(await fs.readFile(join(attempt,'ubuntu-archive-keyring.gpg')))!==verifier.pins.keyring)fail('public original image keyring changed')
   await run('python3',[fileURLToPath(new URL('./fetch-browser-apt.py',import.meta.url)),'--directory',attempt,'--task',registry.task]);input=join(attempt,'bundle')
  }
  // The operator prototype script, if present, is ignored as data and never copied.
  const verification=verifier.verify(input,join(input,'ubuntu-archive-keyring.gpg'),{allowOperatorExtras:true})
  const staging=join(attempt,'verified');await fs.mkdir(staging,{mode:0o700})
  for(const name of verifier.requiredFiles){const target=join(staging,name);await fs.mkdir(join(target,'..'),{recursive:true,mode:0o700});await fs.writeFile(target,await fs.readFile(join(input,name)),{mode:0o644,flag:'wx'})}
  const cleanVerification=verifier.verify(staging,join(staging,'ubuntu-archive-keyring.gpg'));if(JSON.stringify(cleanVerification.files)!==JSON.stringify(verification.files))fail('public package copy changed')
  await fs.rename(staging,directory)
  await write(directory+'.ready.json',{format:'starter-public-apt-cache/v1',directory,preparedSource:record.preparedSource,verification:cleanVerification})
  await checkedBrowserAPT(manager.root);record.status='prepared';record.verification=cleanVerification
 }catch(error){record.status='failed';record.errorType=error.name;const raw=String(error.cause||error.stack);await fs.writeFile(join(attempt,'private-failure.log'),raw,{mode:0o600,flag:'wx'});record.failureSHA256=hash(raw)}
 finally{await withCleanup(async()=>{
  if(ref){try{
   if(!created){try{const actual=await inspectOwned(ref);ref.id=actual.Id}catch(error){if(!absentInspect(error,ref.name))throw error}}
   if(ref.id){const actual=await inspectOwned(ref);if(actual.Config.Labels.purpose!=='browser-public-apt'||actual.Config.Labels.task!==ref.task)fail('public keyring cleanup ownership mismatch');await removeOwned(ref);record.cleanup.push({id:ref.id,status:'removed'})}else record.cleanup.push({status:'exactly-absent'})
  }catch(error){record.cleanup.push({id:ref.id||null,status:'failed',errorType:error.name})}}
 })
 await write(join(attempt,'state.json'),record)}
 console.log(JSON.stringify({status:record.status,directory,attempt,preparedSource:record.preparedSource,cleanup:record.cleanup}))
 if(record.status!=='prepared'||record.cleanup.some(x=>x.status==='failed'))process.exitCode=1
},{waitSeconds:30})
