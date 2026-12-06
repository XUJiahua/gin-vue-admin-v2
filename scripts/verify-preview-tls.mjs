#!/usr/bin/env node
// Early strict production feasibility spike. Resources and raw failures remain attributable.
import * as fs from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { startProcess } from './runtime-env/process.mjs'
import { Environment } from './runtime-env/environment.mjs'
import { json,write,run,uuid,identity,alive,stopProcess,hash } from './runtime-env/core.mjs'
import { sql,inspectDataset } from './runtime-env/dataset.mjs'
import { startOwned,removeOwned,inspectOwned } from './runtime-env/containers.mjs'
import { createServer } from 'node:net'
import { parseArgs } from 'node:util'
const {values}=parseArgs({options:{instance:{type:'string'},home:{type:'string'}}})
const env=new Environment(values.home);await env.init()
for(const port of [31680,31690,31691])await new Promise((yes,no)=>{const s=createServer();s.once('error',()=>no(new Error('strict TLS port occupied; no existing service reused')));s.listen(port,'127.0.0.1',()=>s.close(yes))})
const source=await env.select(values.instance)
if(!source.build)throw new Error('completed immutable build required')
const d=await env.up({mode:'test',fixture:'roles-basic',build:source.build})
const root=join(d.root,'evidence',uuid());await fs.mkdir(root,{recursive:true,mode:0o700})
const resources=[],managerId=d.managerId,allocationId=d.allocationId
let gateway, outcome={format:'starter-strict-tls/v1',status:'environment-failed',source:d.source,buildId:d.build.buildId,artifactSHA256:d.build.artifactSHA256,instanceId:d.instanceId,datasetId:d.dataset.datasetId,public:'not-configured'}
const owned=async(name,args,extraEnv)=>startOwned({name:'starter-tls-'+d.instanceId+'-'+name,allocationId,managerId,task:d.task,args,env:extraEnv,record:async resource=>{const n=resources.findIndex(r=>r.name===resource.name);if(n<0)resources.push(resource);else resources[n]=resource;await write(join(root,'resources.json'),resources)}})
try {
 await env.stop(d.instanceId)
 for(const [name,args] of [
  ['ca',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=Starter task-only test CA','-keyout',join(root,'ca.key'),'-out',join(root,'ca.crt')]],
  ['server',['req','-newkey','rsa:2048','-nodes','-subj','/CN=localhost','-keyout',join(root,'server.key'),'-out',join(root,'server.csr')]]
 ])await run('openssl',args)
 await fs.writeFile(join(root,'extensions'),'subjectAltName=DNS:localhost,IP:127.0.0.1\nextendedKeyUsage=serverAuth\n',{mode:0o600})
 await run('openssl',['x509','-req','-in',join(root,'server.csr'),'-CA',join(root,'ca.crt'),'-CAkey',join(root,'ca.key'),'-CAcreateserial','-days','2','-extfile',join(root,'extensions'),'-out',join(root,'server.crt')])
 for(const name of ['ca.key','server.key'])await fs.chmod(join(root,name),0o600)
 await inspectDataset(d.dataset)
 for(const name of ['server.key','server.crt'])await run('docker',['cp',join(root,name),d.dataset.containerId+':/var/lib/postgresql/'+name])
 await run('docker',['exec','-u','0',d.dataset.containerId,'chown',`${process.getuid()}:${process.getgid()}`,'/var/lib/postgresql/server.key','/var/lib/postgresql/server.crt'])
 for(const setting of ["ssl='on'","ssl_cert_file='/var/lib/postgresql/server.crt'","ssl_key_file='/var/lib/postgresql/server.key'"])await sql(d.dataset,'ALTER SYSTEM SET '+setting+';')
 await sql(d.dataset,'SELECT pg_reload_conf();')
 for(let n=0;n<100;n++){try{await sql(d.dataset,'SELECT 1');break}catch(e){if(n===99)throw e;await new Promise(r=>setTimeout(r,250))}}
 const pgState=await inspectDataset(d.dataset), pgPort=pgState.NetworkSettings.Ports['5432/tcp'][0].HostPort
 for(const field of ['ownerDSN','appDSN']){const url=new URL(d.dataset[field]);url.port=pgPort;d.dataset[field]=url.href}
 const strictOwner=new URL(d.dataset.ownerDSN);strictOwner.searchParams.set('sslmode','verify-full');strictOwner.searchParams.set('sslrootcert',join(root,'ca.crt'))
 await run('psql',[strictOwner.href,'-X','-At','-c','SELECT 1'])
 const issuer='https://localhost:31690/realms/starter-'+d.dataset.datasetId
 const origin='https://localhost:31680', clientSecret=randomBytes(32).toString('hex')
 const keycloakRoot=join(d.build.directory,'source/server/internal/starter/e2e/keycloak')
 const realm=await json(join(keycloakRoot,'realm.json'));realm.realm='starter-'+d.dataset.datasetId;realm.id=uuid();realm.sslRequired='all';realm.users=await json(join(keycloakRoot,'users.json'));realm.clients=await json(join(keycloakRoot,'clients.json'))
 for(const c of realm.clients){c.secret=clientSecret;c.redirectUris=[origin+'/api/starter/auth/oidc/keycloak/callback'];c.webOrigins=[origin]}
 const imports=join(root,'import');await fs.mkdir(imports,{mode:0o700});await write(join(imports,'realm.json'),realm)
 const kc=await owned('keycloak',['--user','0:0','--cap-drop=ALL','--cap-add=DAC_OVERRIDE','--security-opt=no-new-privileges','--network','host','--memory=1g','--cpus=2','-v',imports+':/opt/keycloak/data/import:ro','-v',join(root,'server.crt')+':/tls/server.crt:ro','-v',join(root,'server.key')+':/tls/server.key:ro','quay.io/keycloak/keycloak:26.8.2','start','--import-realm','--hostname=https://localhost:31690','--https-port=31690','--https-certificate-file=/tls/server.crt','--https-certificate-key-file=/tls/server.key','--http-enabled=false'])
 for(let n=0;n<180;n++){try{await run('curl',['--fail','--silent','--cacert',join(root,'ca.crt'),issuer+'/.well-known/openid-configuration']);break}catch(e){if(n===179)throw e;await new Promise(r=>setTimeout(r,500))}}
 const ownerDSN=new URL(d.dataset.ownerDSN);ownerDSN.searchParams.set('sslmode','verify-full');ownerDSN.searchParams.set('sslrootcert',join(root,'ca.crt'))
 const personas=await json(join(d.dataset.path,'personas.json'))
 await run(join(d.build.directory,'release/starterctl'),['bind','-issuer',issuer,'-external-subject','00000000-0000-0000-0000-000000000001','-subject',personas.subjects.alice],{env:{...process.env,STARTER_DATABASE_DSN:ownerDSN.href}})
 await write(join(root,'oidc.json'),{'session-key-env':'STARTER_TLS_SESSION_KEY','providers':[{id:'keycloak',label:'Keycloak',issuer,'client-id':'starter-web','client-secret-env':'STARTER_TLS_OIDC_SECRET'}]})
 const appDSN=new URL(d.dataset.appDSN);appDSN.searchParams.set('sslmode','verify-full');appDSN.searchParams.set('sslrootcert','/tls/ca.crt')
 // The app and browser trust the CA only inside their exclusive containers.
 const runtime={STARTER_LISTEN:`127.0.0.1:${d.slot}`,STARTER_PUBLIC_URL:origin,STARTER_DATABASE_DSN:appDSN.href,STARTER_PREVIEW_INSTANCE:d.instanceId,STARTER_JWT_KEY:randomBytes(32).toString('hex'),STARTER_OBSERVE_TOKEN:randomBytes(32).toString('hex'),STARTER_TLS_SESSION_KEY:randomBytes(32).toString('base64'),STARTER_TLS_OIDC_SECRET:clientSecret,STARTER_OIDC_CONFIG:'/tls/oidc.json',SSL_CERT_FILE:'/tls/ca.crt'}
 await write(join(root,'runtime.json'),runtime)
 // Use explicit bind files, never mount the Dataset operator credential directory into app.
 const args=['--network','host','--read-only','--cap-drop=ALL','--security-opt=no-new-privileges','--user',`${process.getuid()}:${process.getgid()}`,'-v',join(d.build.directory,'release/starterd')+':/starterd:ro']
 for(const name of ['ca.crt','oidc.json'])args.push('-v',join(root,name)+':/tls/'+name+':ro')
 for(const key of Object.keys(runtime))args.push('-e',key)
 args.push('--entrypoint','/starterd','ubuntu:24.04')
 await owned('app',args,{...process.env,...runtime})
 await write(join(root,'gateway.json'),{key:join(root,'server.key'),cert:join(root,'server.crt'),upstream:d.slot,port:31680})
 const launchGateway=async()=>{gateway=await startProcess(process.execPath,[resolve('scripts/runtime-env/tls-gateway.mjs'),join(root,'gateway.json')],{env:process.env,log:join(root,'gateway-'+uuid()+'.log')});await write(join(root,'gateway-identity.json'),gateway)}
 await launchGateway()
 await write(join(root,'gateway-identity.json'),gateway)
 for(let n=0;n<120;n++){try{await run('curl',['--fail','--silent','--cacert',join(root,'ca.crt'),origin+'/readyz']);break}catch(e){if(n===119)throw e;await new Promise(r=>setTimeout(r,500))}}
 await write(join(root,'probe.json'),{origin,instance:{instanceId:d.instanceId},build:d.build})
 const probeEnv={...process.env,NODE_EXTRA_CA_CERTS:join(root,'ca.crt')}
 await run(process.execPath,['scripts/runtime-env/probe-cli.mjs',join(root,'probe.json')],{env:probeEnv})
 await stopProcess(gateway)
 await write(join(root,'gateway.json'),{key:join(root,'server.key'),cert:join(root,'server.crt'),upstream:source.slot,port:31680})
 await launchGateway()
 let identifiedWrongRoute=false
 for(let n=0;n<40;n++){try{const meta=JSON.parse(await run('curl',['--fail','--silent','--cacert',join(root,'ca.crt'),origin+'/__starter/preview']));if(meta.instanceId===source.instanceId){identifiedWrongRoute=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}
 if(!identifiedWrongRoute)throw new Error('wrong-route fixture did not reach the other real instance')
 try{await run(process.execPath,['scripts/runtime-env/probe-cli.mjs',join(root,'probe.json')],{env:probeEnv});throw new Error('wrong route unexpectedly accepted')}catch(e){if(e.message.includes('unexpectedly'))throw e}
 await write(join(root,'wrong-route-result.json'),{status:'rejected',expectedInstance:d.instanceId,actualInstance:source.instanceId,tls:'verified'})
 await stopProcess(gateway)
 await write(join(root,'gateway.json'),{key:join(root,'server.key'),cert:join(root,'server.crt'),upstream:d.slot,port:31680})
 await launchGateway()
 // Negative certificate/hostname and wrong slot probes must fail with ordinary verification.
 try{await run('curl',['--fail','--silent',origin+'/readyz']);throw new Error('untrusted CA unexpectedly accepted')}catch(e){if(e.message.includes('unexpectedly'))throw e}
 const meta=JSON.parse(await run('curl',['--fail','--silent','--cacert',join(root,'ca.crt'),origin+'/__starter/preview']));if(meta.instanceId!==d.instanceId||meta.buildId!==d.build.buildId)throw new Error('strict TLS wrong route/build')
 if(!await alive(gateway))throw new Error('gateway identity lost')
 const appTLS=(await sql(d.dataset,"SELECT count(*) FROM pg_stat_ssl s JOIN pg_stat_activity a USING(pid) WHERE s.ssl AND a.usename='app' AND a.application_name='starterd';")).toString().trim();if(Number(appTLS)<1)throw new Error('PG app connection is not TLS')
 const script="set -eu; cp /tls/ca.crt /usr/local/share/ca-certificates/starter-task.crt; update-ca-certificates >/dev/null; apt-get -o Acquire::http::Proxy=false -o Acquire::https::Proxy=false update -qq >/dev/null; apt-get -o Acquire::http::Proxy=false -o Acquire::https::Proxy=false install -y -qq libnss3-tools >/dev/null; mkdir -p /root/.pki/nssdb; certutil -N -d sql:/root/.pki/nssdb --empty-password; certutil -A -d sql:/root/.pki/nssdb -n starter-task -t 'C,,' -i /tls/ca.crt; if command -v google-chrome >/dev/null; then chrome=google-chrome; else chrome=$(find /ms-playwright -maxdepth 4 -name chrome -type f -print -quit); fi; exec \"$chrome\" --headless --no-sandbox --disable-dev-shm-usage --remote-debugging-port=31691 --remote-debugging-address=127.0.0.1 --user-data-dir=/tmp/starter-chrome about:blank"
 const browserResource=await owned('browser',['--network','host','--memory=1g','--shm-size=256m','-v',join(root,'ca.crt')+':/tls/ca.crt:ro','--entrypoint','sh',process.env.STARTER_PREVIEW_BROWSER_IMAGE||'mcr.microsoft.com/playwright:v1.61.1-noble','-c',script])
 for(let n=0;n<240;n++){if(!(await inspectOwned(browserResource)).State.Running)throw new Error('dedicated browser container exited; see private log');try{await run('curl',['--fail','--silent','http://127.0.0.1:31691/json/version']);break}catch(e){if(n===239)throw e;await new Promise(r=>setTimeout(r,500))}}
 await write(join(root,'browser.json'),{origin,cdp:'http://127.0.0.1:31691',playwrightPackage:join(d.build.scratchDirectory||d.build.directory,'source/web/package.json'),result:join(root,'browser-result.json')})
 outcome.status='failed'
 await run(process.execPath,['scripts/runtime-env/strict-browser.mjs',join(root,'browser.json')])
 outcome={...outcome,status:'passed',checks:(await json(join(root,'browser-result.json'))).checks,public:'not-configured',tls:'strict-local-task-ca',realmId:realm.id}
}catch(e){outcome.error=e.message;await fs.writeFile(join(root,'failure.log'),String(e.cause||e.stack),{mode:0o600});throw e}
finally{
 await write(join(root,'result.json'),outcome)
 const cleanup=[]
 if(gateway&&await alive(gateway)){try{await stopProcess(gateway)}catch(e){cleanup.push(e.message)}}
 for(const resource of resources.toReversed().filter(r=>r.id)){try{await inspectOwned(resource);const logs=await run('docker',['logs',resource.id],{combined:true});await fs.writeFile(join(root,resource.name+'.log'),logs,{mode:0o600});await removeOwned(resource)}catch(e){cleanup.push(e.message)}}
 try{await env.closeRun(d.instanceId,d.allocationId)}catch(e){cleanup.push(e.message)}
 await write(join(root,'cleanup.json'),{status:cleanup.length?'partial':'success',errors:cleanup})
 console.log(JSON.stringify({status:outcome.status,evidence:root,cleanup:cleanup.length?'partial':'success'}))
}
