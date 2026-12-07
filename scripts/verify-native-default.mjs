#!/usr/bin/env node
// Optional Linux native text zoom / Orca evidence, using the existing Environment.
import {parseArgs} from 'node:util'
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
const runtime=await fs.mkdtemp('/tmp/starter-006-session-');await fs.chmod(runtime,0o700)
const manager=new Environment();await manager.init()
const build=await loadArtifact(resolve(values.artifact)),worktree=join(out,'source')
const harness={commit:(await run('git',['rev-parse','HEAD'])).toString().trim(),dirty:!!(await run('git',['status','--porcelain'])).length,files:{}};for(const file of ['scripts/verify-native-default.mjs','scripts/verify-native-default.py','scripts/verify-orca-default.mjs'])harness.files[file]=hash(await fs.readFile(file))
let d,checkout=false,status='failed',cleanup='not-run'
try{
 await checkoutSource(repo,worktree,build.source.commit,build.source);checkout=true
 d=await manager.prepareRun(build,'module:qualitytasks',{worktree,clean:true,targetKind:'artifact',build,suite:'module:qualitytasks',runId:'native-'+out.split('/').at(-1)})
 const target=join(out,'target.json');await write(target,describe(d))
 try{
  const stdout=await run('dbus-run-session',['--',...(values.orca?[process.execPath,resolve('scripts/verify-orca-default.mjs')]:['/usr/bin/python3',resolve('scripts/verify-native-default.py')]),'--target',target,'--personas',datasetPrivate(d.dataset,'personas.json'),'--out',join(out,'browser')],{env:{...process.env,XDG_RUNTIME_DIR:runtime,STARTER_NATIVE_RUNTIME:runtime}})
  await fs.writeFile(join(out,'stdout.log'),stdout,{mode:0o600});status='passed'
 }catch(e){await fs.writeFile(join(out,'stdout.log'),e.stdout||'',{mode:0o600});await fs.writeFile(join(out,'failure.log'),String(e.cause||e.stack),{mode:0o600});throw e}
}finally{
 try{await withCleanup(async()=>{if(d)await manager.closeRun(d.instanceId,d.allocationId);if(checkout)await run('git',['worktree','remove','--force',worktree],{cwd:repo});await fs.rm(runtime,{recursive:true})});cleanup='success'}catch(e){cleanup='failed';await fs.writeFile(join(out,'cleanup-failure.log'),String(e.stack),{mode:0o600})}
 await write(join(out,'result.json'),{format:'starter-native-quality/v1',harness,status:cleanup==='success'?status:'failed',cleanup,source:build.source,buildId:build.buildId,artifactSHA256:build.artifactSHA256,scope:values.orca?'real Chrome/Orca utterances, keyboard and navigation':'native Firefox textZoom + exact BiDi layout viewport; screen reader verified separately'})
}
if(status!=='passed'||cleanup!=='success')process.exitCode=1
