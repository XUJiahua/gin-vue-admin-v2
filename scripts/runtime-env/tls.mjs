import {saveDataset,datasetPrivate} from './state.mjs'
import {releasePath} from './artifact.mjs'
// Local TLS belongs to the same Environment. Trust is process/container-local, never host-global.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:net'
import {json,write,run,uuid,fail,alive,stopProcess,hash} from './core.mjs'
import {sql} from './dataset.mjs'
import {createDevIdP,resumeIdP,stopIdP,verifyDevRealm} from './idp.mjs'
import {startProcess} from './process.mjs'
const modulePath=name=>fileURLToPath(new URL(name,import.meta.url))
async function free(port){await new Promise((yes,no)=>{const listener=createServer();listener.once('error',()=>no(new Error('owned TLS port occupied; no service reused')));listener.listen(port,'127.0.0.1',()=>listener.close(yes))})}
export async function prepareTLS(manager,d){
 if(d.tls)fail('partial TLS preparation needs diagnosis; no automatic CA/realm replacement')
 const slot=(await manager.registry()).slots.indexOf(d.slot);if(slot<0)fail('TLS slot not registered')
 const port=31680+slot,idpPort=31690+slot*2,directory=join(d.root,'private','tls')
 await free(port);await free(idpPort);await fs.mkdir(directory,{mode:0o700})
 d.tls={format:'starter-local-tls/v1',state:'preparing',directory,port,idpPort,cdpPort:idpPort+1,caSHA256:null}
 d.origins.upstream=d.origins.local;d.origins.local=`https://localhost:${port}`;await manager.save(d)
 for(const args of [
 ['req','-x509','-newkey','rsa:2048','-nodes','-days','7','-subj','/CN=Starter private Environment CA','-keyout',join(directory,'ca.key'),'-out',join(directory,'ca.crt')],
 ['req','-newkey','rsa:2048','-nodes','-subj','/CN=localhost','-keyout',join(directory,'server.key'),'-out',join(directory,'server.csr')]
 ])await run('openssl',args)
 await fs.writeFile(join(directory,'extensions'),'subjectAltName=DNS:localhost,IP:127.0.0.1\nextendedKeyUsage=serverAuth\n',{mode:0o600})
 await run('openssl',['x509','-req','-in',join(directory,'server.csr'),'-CA',join(directory,'ca.crt'),'-CAkey',join(directory,'ca.key'),'-CAcreateserial','-days','7','-extfile',join(directory,'extensions'),'-out',join(directory,'server.crt')])
 for(const name of ['ca.key','server.key','server.csr','ca.srl'])await fs.chmod(join(directory,name),0o600)
 for(const name of ['ca.crt','server.crt'])await fs.chmod(join(directory,name),0o644)
 d.tls.caSHA256=hash(await fs.readFile(join(directory,'ca.crt')))
 await configureDatasetTLS(manager,d)
 await provisionTLSIdentity(manager,d)
 d.tls.state='prepared';await manager.save(d)
}
export async function configureDatasetTLS(manager,d){
 const directory=d.tls.directory
 if(hash(await fs.readFile(join(directory,'ca.crt')))!==d.tls.caSHA256)fail('owned CA changed')
 const pgTLS=join(d.dataset.dataDirectory,'preview-tls');await fs.mkdir(pgTLS,{mode:0o700})
 for(const name of ['server.crt','server.key']){await fs.copyFile(join(directory,name),join(pgTLS,name));await fs.chmod(join(pgTLS,name),0o600)}
 for(const setting of ["ssl='on'","ssl_cert_file='/var/lib/postgresql/data/preview-tls/server.crt'","ssl_key_file='/var/lib/postgresql/data/preview-tls/server.key'"])await sql(d.dataset,'ALTER SYSTEM SET '+setting+';')
 await sql(d.dataset,'SELECT pg_reload_conf();')
 for(const key of ['ownerDSN','appDSN']){const url=new URL(d.dataset[key]);url.searchParams.set('sslmode','verify-full');url.searchParams.set('sslrootcert',key==='ownerDSN'?join(directory,'ca.crt'):'/tls/ca.crt');d.dataset[key]=url.href}
 await run(releasePath(d.build,'starterctl'),['check'],{env:{...process.env,STARTER_DATABASE_DSN:d.dataset.ownerDSN}})
 await saveDataset(d.dataset);await manager.save(d)
}
export async function writeTLSIdentity(d){
 const file=join(d.tls.directory,'oidc.json')
 if(!d.idp){await fs.rm(file,{force:true});return}
 await write(file,{'session-key-env':'STARTER_TLS_SESSION_KEY',providers:[{id:'keycloak',label:'Keycloak',issuer:d.idp.issuer,'client-id':d.idp.clientId,'client-secret-env':'STARTER_TLS_OIDC_SECRET'}]});await fs.chmod(file,0o644)
}
export async function provisionTLSIdentity(manager,d){
 if(d.fixture==='none'){d.idp=null;await writeTLSIdentity(d);await manager.save(d);return}
 await createDevIdP(d,releasePath(d.build),{tls:{port:d.tls.idpPort,directory:d.tls.directory}})
 const personas=await json(datasetPrivate(d.dataset,'personas.json'))
 for(const [name,external] of [['alice','00000000-0000-0000-0000-000000000001'],['bob','00000000-0000-0000-0000-000000000003']]){
  if(personas.subjects[name])await run(releasePath(d.build,'starterctl'),['bind','-issuer',d.idp.issuer,'-external-subject',external,'-subject',personas.subjects[name]],{env:{...process.env,STARTER_DATABASE_DSN:d.dataset.ownerDSN}})
 }
 await writeTLSIdentity(d);await manager.save(d)
}
export async function resumeTLS(manager,d){
 if(d.tls.state!=='prepared'||hash(await fs.readFile(join(d.tls.directory,'ca.crt')))!==d.tls.caSHA256)fail('TLS identity incomplete or changed; no implicit trust/realm replacement')
 if(d.idp)await resumeIdP(d.idp)
 if(!await alive(d.tls.gatewayProcess)){
  await free(d.tls.port)
  const config=join(d.tls.directory,'gateway.json');await write(config,{key:join(d.tls.directory,'server.key'),cert:join(d.tls.directory,'server.crt'),upstream:d.slot,port:d.tls.port})
  const log=join(d.root,'runtime','gateway-'+uuid()+'.log');await fs.mkdir(join(d.root,'runtime'),{recursive:true,mode:0o700})
  d.tls.gatewayProcess=await startProcess(process.execPath,[modulePath('./tls-gateway.mjs'),config],{env:process.env,log});d.tls.gatewayLog=log;await manager.save(d)
 }
}
export async function probeTLS(d,build){
 if(d.idp)await verifyDevRealm(d.idp)
 if(!await alive(d.tls.gatewayProcess))fail('owned TLS gateway identity lost')
 const target=join(d.tls.directory,'probe-'+uuid()+'.json');await write(target,{origin:d.origins.local,instance:{instanceId:d.instanceId},build})
 try{await run(process.execPath,[modulePath('./probe-cli.mjs'),target],{env:{...process.env,NODE_EXTRA_CA_CERTS:join(d.tls.directory,'ca.crt')}})}finally{await fs.rm(target,{force:true})}
}
export async function stopTLS(manager,d){
 if(await alive(d.tls.gatewayProcess))await stopProcess(d.tls.gatewayProcess)
 if(d.tls.gatewayLog){const raw=await fs.readFile(d.tls.gatewayLog);(d.runtimeLogEvidence||=[]).push({file:d.tls.gatewayLog,sha256:hash(raw),kind:'TLS gateway'});d.tls.gatewayLog=null}
 // Stop retains the IdP's exclusive container filesystem/realm and private credentials.
 if(d.idp?.ready){const {inspectOwned}=await import('./containers.mjs');const c=await inspectOwned(d.idp.resource,{allowAbsent:true});if(!c)d.idp.resourceMissing=true;else if(c.State.Running)await stopIdP(d.idp)}
 await manager.save(d)
}
