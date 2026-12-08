#!/usr/bin/env node
// Optional Linux native text zoom / Orca evidence, using the existing Environment.
import {parseArgs} from 'node:util'
import {spawn} from 'node:child_process'
import * as fs from 'node:fs/promises'
import {resolve,join,dirname} from 'node:path'
import {Environment,describe} from './runtime-env/environment.mjs'
import {loadArtifact} from './runtime-env/artifact.mjs'
import {checkoutSource} from './runtime-env/source.mjs'
import {datasetPrivate} from './runtime-env/state.mjs'
import {write,run,hash,installCancellation,withCleanup,fail} from './runtime-env/core.mjs'
installCancellation()
const {values}=parseArgs({options:{artifact:{type:'string'},repo:{type:'string'},out:{type:'string'},orca:{type:'boolean'},help:{type:'boolean'}}})
if(values.help){console.log('usage: verify-native-default.mjs --artifact FILE --repo DOWNSTREAM --out NEW_PRIVATE_DIR [--orca]');process.exit(0)}
if(!values.artifact||!values.repo||!values.out)fail('usage: verify-native-default.mjs --artifact FILE --repo DOWNSTREAM --out NEW_PRIVATE_DIR')
const repo=resolve(values.repo),out=resolve(values.out)
if(out===repo||out.startsWith(repo+'/')||out.startsWith(process.cwd()+'/')||await fs.realpath(dirname(out))!==dirname(out))fail('native evidence must be new and outside source under an ordinary parent')
await fs.mkdir(out,{mode:0o700})
const build=await loadArtifact(resolve(values.artifact)),worktree=join(out,'source')
const manager=new Environment();await manager.init()
const harness={commit:(await run('git',['rev-parse','HEAD'])).toString().trim(),dirty:!!(await run('git',['status','--porcelain'])).length,files:{}};for(const file of ['scripts/verify-native-default.mjs','scripts/verify-native-default.py','scripts/verify-orca-default.mjs'])harness.files[file]=hash(await fs.readFile(file))
// Validate inputs before allocating a runtime, including on a bad artifact path.
const runtime=await fs.mkdtemp('/tmp/starter-008-session-');await fs.chmod(runtime,0o700)
async function privateAudio() {
 const binary=process.env.STARTER_NATIVE_PULSE_BINARY||'pulseaudio',modules=process.env.STARTER_NATIVE_PULSE_MODULES
 const directory=join(out,'audio');await fs.mkdir(directory,{mode:0o700})
 const socket=join(runtime,'pulse.sock'),config=join(directory,'pulse.pa')
 await fs.writeFile(config,`load-module module-native-protocol-unix socket=${socket} auth-anonymous=1
load-module module-null-sink sink_name=starter008 sink_properties=device.description=Starter008PrivateEvidence
set-default-sink starter008
set-default-source starter008.monitor
`,{mode:0o600})
 const busSocket=join(runtime,'pulse-bus.sock'),busAddress='unix:path='+busSocket
 const env={...process.env,DBUS_SESSION_BUS_ADDRESS:busAddress,...(modules?{LD_LIBRARY_PATH:[modules,process.env.LD_LIBRARY_PATH].filter(Boolean).join(':')}:{}),XDG_RUNTIME_DIR:runtime,PULSE_RUNTIME_PATH:runtime,PULSE_STATE_PATH:join(runtime,'pulse-state'),XDG_CONFIG_HOME:join(runtime,'config'),XDG_STATE_HOME:join(runtime,'state')}
 for(const path of [env.PULSE_STATE_PATH,env.XDG_CONFIG_HOME,env.XDG_STATE_HOME])await fs.mkdir(path,{mode:0o700})
 const log=await fs.open(join(directory,'pulse.log'),'wx',0o600)
 const args=['--daemonize=no','--exit-idle-time=-1','--use-pid-file=no','--realtime=no','--high-priority=no','--disable-shm=yes','--log-target=stderr','-n','--file='+config,...(modules?['--dl-search-path='+modules]:[])]
 const children=[],launchErrors=new Map()
 function launch(command,arguments_) { const child=spawn(command,arguments_,{env,stdio:['ignore',log.fd,log.fd]});children.push(child);child.once('error',error=>launchErrors.set(child,error));return child }
 let closed=false
 const close=async()=>{
  if(closed)return;closed=true
  // Stop/reap the direct Pulse child before its private bus; no orphaning wrapper.
  for(const child of [...children].reverse())if(child.exitCode===null&&child.signalCode===null&&!launchErrors.has(child)){
   const exited=new Promise(resolve=>child.once('exit',resolve));child.kill('SIGTERM')
   await Promise.race([exited,new Promise(resolve=>setTimeout(resolve,3000))])
   if(child.exitCode===null&&child.signalCode===null){child.kill('SIGKILL');await exited}
  }
  await log.close()
 }
 async function readySocket(path,child) {
  for(let n=0;n<100;n++){
   if(launchErrors.has(child)||child.exitCode!==null||child.signalCode!==null)throw Error('private audio process failed; see private pulse.log')
   if(await fs.stat(path).then(s=>s.isSocket(),()=>false)){await fs.chmod(path,0o600);return}
   await new Promise(resolve=>setTimeout(resolve,100))
  }
  throw Error('private audio socket not ready; see private pulse.log')
 }
 try{
  const bus=launch('dbus-daemon',['--session','--nofork','--nopidfile','--address='+busAddress]);await readySocket(busSocket,bus)
  const child=launch(binary,args);await readySocket(socket,child)
  await write(join(directory,'owner.json'),{format:'starter-native-audio/v1',pid:child.pid,busPid:bus.pid,binary,args,socket,busSocket,scope:'dedicated Unix sockets under0700 runtime; direct supervised Pulse and private bus; null sink only; no hardware or global service changes'})
  return {env:{PULSE_SERVER:'unix:'+socket,PULSE_SOURCE:'starter008.monitor'},close}
 }catch(error){await close();throw error}
}
let d,audio,checkout=false,status='failed',cleanup='not-run'
try{
 await checkoutSource(repo,worktree,build.source.commit,build.source);checkout=true
 d=await manager.prepareRun(build,'module:qualitytasks',{worktree,clean:true,targetKind:'artifact',build,suite:'module:qualitytasks',runId:'native-'+out.split('/').at(-1)})
 const target=join(out,'target.json');await write(target,describe(d))
 if(values.orca)audio=await privateAudio()
 try{
  const stdout=await run('dbus-run-session',['--',...(values.orca?[process.execPath,resolve('scripts/verify-orca-default.mjs')]:['/usr/bin/python3',resolve('scripts/verify-native-default.py')]),'--target',target,'--personas',datasetPrivate(d.dataset,'personas.json'),'--out',join(out,'browser')],{env:{...process.env,...audio?.env,XDG_RUNTIME_DIR:runtime,STARTER_NATIVE_RUNTIME:runtime}})
  await fs.writeFile(join(out,'stdout.log'),stdout,{mode:0o600});status='passed'
 }catch(e){await fs.writeFile(join(out,'stdout.log'),e.stdout||'',{mode:0o600});await fs.writeFile(join(out,'failure.log'),String(e.cause||e.stack),{mode:0o600});throw e}
}finally{
 try{await withCleanup(async()=>{if(audio)await audio.close();if(d)await manager.closeRun(d.instanceId,d.allocationId);if(checkout)await run('git',['worktree','remove','--force',worktree],{cwd:repo});await fs.rm(runtime,{recursive:true})});cleanup='success'}catch(e){cleanup='failed';await fs.writeFile(join(out,'cleanup-failure.log'),String(e.stack),{mode:0o600})}
 await write(join(out,'result.json'),{format:'starter-native-quality/v1',harness,status:cleanup==='success'?status:'failed',cleanup,source:build.source,buildId:build.buildId,artifactSHA256:build.artifactSHA256,scope:values.orca?'real Chrome/Orca utterances, keyboard and navigation':'native Firefox textZoom + exact BiDi layout viewport; screen reader verified separately'})
}
if(status!=='passed'||cleanup!=='success')process.exitCode=1
