#!/usr/bin/env node
// Real source-owned offline install/rejection proof. No CA/private component data.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {Environment} from './runtime-env/environment.mjs'
import {checkedBrowserAPT,aptVerifierSource} from './runtime-env/browser-apt.mjs'
import {verifyFixtureImage,fixtureImageSource} from './runtime-env/tunnel-images.mjs'
import {inspectOwned,removeOwned} from './runtime-env/containers.mjs'
import verifier from './runtime-env/browser-apt-verify.cjs'
import {run,write,uuid,hash,fail,withCleanup,installCancellation} from './runtime-env/core.mjs'
installCancellation()
const manager=new Environment();await manager.init();const registry=await manager.registry(),bundle=await checkedBrowserAPT(manager.root),image=await verifyFixtureImage(fixtureImageSource,'browser'),id=uuid(),directory=join(manager.root,'public-apt','install-proof-'+id);await fs.mkdir(directory,{mode:0o700})
const report={format:'starter-browser-apt-install-proof/v1',source:(await run('git',['rev-parse','HEAD'])).toString().trim(),sourceVerifierSHA256:hash(await fs.readFile(aptVerifierSource)),status:'failed',image,cases:[],cleanup:[]}
for(const negative of [false,true]){
 const ref={name:'starter-apt-proof-'+uuid(),allocationId:id,managerId:registry.managerId,task:registry.task},mounted=negative?join(directory,'tampered'):bundle.directory
 if(negative){await fs.mkdir(mounted,{mode:0o700});for(const name of verifier.requiredFiles){await fs.mkdir(join(mounted,name,'..'),{recursive:true,mode:0o700});await fs.copyFile(join(bundle.directory,name),join(mounted,name))}const file=join(mounted,'packages',verifier.pins.packages['libnss3-tools'].file),b=await fs.readFile(file);b[0]^=1;await fs.writeFile(file,b)}
 const row={classification:negative?'tampered deb rejection; no install':'normal offline local APT + private NSS',exit:null},start=Date.now();report.cases.push(row)
 try{
  const script=negative?`set -eu
before=$(sha256sum /var/lib/dpkg/status)
verifier_exit=0
node /tools/verify.cjs /public-apt --install || verifier_exit=$?
test "$verifier_exit" -eq 1
after=$(sha256sum /var/lib/dpkg/status)
test "$before" = "$after"
printf '{"negativeRejected":true,"verifierExit":1,"packageDatabaseUnchanged":true}\\n'`:`set -eu
node /tools/verify.cjs /public-apt --install
mkdir -p /tmp/proof-nss
certutil -N -d sql:/tmp/proof-nss --empty-password
setpriv --version
printf '{"offlineInstall":true,"normalNSSDatabase":true}\\n'`
  row.intent={...ref,image:image.reference};await write(join(directory,'summary.json'),report)
  ref.id=(await run('docker',['create','--name',ref.name,'--label','task='+ref.task,'--label','purpose=browser-public-apt-proof','--label','starter.manager='+ref.managerId,'--label','starter.allocation='+ref.allocationId,'--network','none','--user','0:0','--cap-drop=ALL',...['CHOWN','FOWNER','DAC_OVERRIDE','SETUID','SETGID','SETPCAP'].flatMap(c=>['--cap-add',c]),'--security-opt=no-new-privileges','--memory=1g','--cpus=1','--pids-limit=512','--tmpfs','/tmp:rw,size=256m,mode=1777',...['HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy'].flatMap(k=>['-e',k+'=']),'-v',mounted+':/public-apt:ro','-v',aptVerifierSource+':/tools/verify.cjs:ro','--entrypoint','sh',image.reference,'-c',script])).toString().trim();row.containerId=ref.id;await write(join(directory,'summary.json'),report)
  const actual=await inspectOwned(ref);if(actual.Image!==image.imageId||actual.State.Running||actual.Config.Labels.task!==ref.task||actual.Config.Labels.purpose!=='browser-public-apt-proof'||actual.HostConfig.NetworkMode!=='none'||actual.HostConfig.Privileged||actual.Mounts.length!==2||actual.Mounts.some(m=>m.Type!=='bind'||m.RW)||!actual.Mounts.some(m=>m.Source===mounted&&m.Destination==='/public-apt')||!actual.Mounts.some(m=>m.Source===aptVerifierSource&&m.Destination==='/tools/verify.cjs'))fail('offline proof actual mount/image/network mismatch')
  let raw;try{raw=await run('docker',['start','--attach',ref.id])}catch(error){raw=Buffer.concat([error.stdout||Buffer.alloc(0),Buffer.from(String(error.cause||''))])}
  const stopped=await inspectOwned(ref);row.exit=stopped.State.ExitCode;row.oomKilled=stopped.State.OOMKilled;row.milliseconds=Date.now()-start;row.rawSHA256=hash(raw);await fs.writeFile(join(directory,negative?'negative.log':'positive.log'),raw,{mode:0o600,flag:'wx'})
  if(stopped.State.Running||row.exit!==0||row.oomKilled||!raw.toString().includes(negative?'"packageDatabaseUnchanged":true':'"normalNSSDatabase":true'))fail('offline package proof failed')
  row.status='passed'
 }catch(error){row.status='failed';row.errorType=error.name}
 finally{await withCleanup(async()=>{try{if(!ref.id){const actual=await inspectOwned(ref);ref.id=actual.Id}const actual=await inspectOwned(ref);if(actual.Config.Labels.purpose!=='browser-public-apt-proof'||actual.Config.Labels.task!==ref.task)fail('offline proof cleanup ownership mismatch');await removeOwned(ref);report.cleanup.push({id:ref.id,status:'removed'})}catch(error){report.cleanup.push({id:ref.id||null,status:'failed',errorType:error.name})}});await write(join(directory,'summary.json'),report)}
}
if(report.cases.length===2&&report.cases.every(c=>c.status==='passed')&&report.cleanup.every(c=>c.status==='removed'))report.status='passed'
await write(join(directory,'summary.json'),report);console.log(JSON.stringify({source:report.source,status:report.status,evidence:directory,cases:report.cases.map(({classification,status,exit,milliseconds,rawSHA256})=>({classification,status,exit,milliseconds,rawSHA256})),cleanup:report.cleanup}));process.exitCode=report.status==='passed'?0:1
