import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { hash, run, lock, identity, stopProcess, alive, privateRoot } from './runtime-env/core.mjs'
import { snapshot, fingerprint } from './runtime-env/source.mjs'
import { selectSuites } from './runtime-env/suites.mjs'
import { Environment } from './runtime-env/environment.mjs'

async function temp(t){const p=await fs.mkdtemp(join(tmpdir(),'starter-preview-test-'));t.after(()=>fs.rm(p,{recursive:true,force:true}));return p}
test('explicit suites reject unknown, empty, duplicate selections',()=>{
 for(const s of ['',',','app,','APP','app,app','unknown'])assert.throws(()=>selectSuites(s))
 assert.deepEqual(selectSuites('app,roles'),['app','roles'])
})
test('real flock excludes concurrent callers and releases after exception',async t=>{
 const p=await temp(t);let inside
 const gate=new Promise(r=>{inside=r});let release
 const wait=new Promise(r=>{release=r})
 const held=lock(join(p,'lock'),async()=>{inside();await wait})
 await gate;await assert.rejects(lock(join(p,'lock'),()=>assert.fail('entered held lock')))
 release();await held
 await assert.rejects(lock(join(p,'lock'),()=>{throw new Error('fail')}))
 assert.equal(await lock(join(p,'lock'),()=>7),7)
})
test('PID identity never signals foreign start identity; real child stops',async t=>{
 const child=spawn(process.execPath,['-e','setInterval(()=>{},1000)'],{stdio:'ignore'});await once(child,'spawn')
 t.after(()=>{if(child.exitCode===null)child.kill()})
 const id=await identity(child.pid)
 await assert.rejects(stopProcess({...id,start:'invalid'}));assert.equal(await alive(id),true)
 await stopProcess(id);assert.equal(await alive(id),false)
})
test('snapshot includes dirty/new files, excludes ignored/secrets, refuses symlinks, does not touch source',async t=>{
 const p=await temp(t), repo=join(p,'repo');await fs.mkdir(repo)
 for(const args of [['init','-q'],['config','user.email','preview@example.invalid'],['config','user.name','Preview']])await run('git',args,{cwd:repo})
 await fs.writeFile(join(repo,'tracked'),'base');await fs.writeFile(join(repo,'.gitignore'),'ignored\n')
 await run('git',['add','.'],{cwd:repo});await run('git',['commit','-qm','base'],{cwd:repo})
 await fs.writeFile(join(repo,'tracked'),'dirty');await fs.writeFile(join(repo,'new'),'new');await fs.writeFile(join(repo,'ignored'),'ignored');await fs.writeFile(join(repo,'.env.local'),'secret')
 const before=await fingerprint(repo), s=await snapshot(repo,join(p,'snapshot'))
 assert.equal(s.dirty,true);assert.deepEqual(s.files.map(f=>f.path),['.gitignore','new','tracked']);assert.equal((await fingerprint(repo)).sourceHash,before.sourceHash)
 await assert.rejects(snapshot(repo,join(p,'clean'),{clean:true}))
 await fs.symlink('/etc/passwd',join(repo,'escape'));await assert.rejects(snapshot(repo,join(p,'escaped')))
})
test('private root refuses symlink and world readable directory',async t=>{
 const p=await temp(t),open=join(p,'open');await fs.mkdir(open,{mode:0o755});await assert.rejects(privateRoot(open));await fs.symlink(p,join(p,'link'));await assert.rejects(privateRoot(join(p,'link')))
})
test('main checkout and unknown slots are rejected without starting a process',async t=>{
 const p=await temp(t),repo=join(p,'repo'),root=join(p,'registry');await fs.mkdir(repo)
 await run('git',['init','-q'],{cwd:repo});await fs.mkdir(root,{mode:0o700});const env=new Environment(root)
 await assert.rejects(env.up({worktree:repo,fixture:'none'}),/main checkout/)
 assert.deepEqual(await env.status(),[])
})

test('linked allocation rejects unknown/full/occupied slots before build and preserves listener',async t=>{
 const {createServer}=await import('node:net')
 const p=await temp(t),repo=join(p,'repo'),linked=join(p,'linked'),root=join(p,'registry');await fs.mkdir(repo)
 for(const args of [['init','-q'],['config','user.email','preview@example.invalid'],['config','user.name','Preview']])await run('git',args,{cwd:repo})
 await fs.writeFile(join(repo,'source'),'x');await run('git',['add','.'],{cwd:repo});await run('git',['commit','-qm','base'],{cwd:repo});await run('git',['worktree','add','--detach',linked],{cwd:repo})
 const listener=createServer(s=>s.end());await new Promise(r=>listener.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>listener.close(r)))
 await fs.mkdir(root,{mode:0o700});const port=listener.address().port, env=new Environment(root);await env.init()
 const file=join(root,'registry.json'),registry=JSON.parse(await fs.readFile(file));registry.slots=[port];await fs.writeFile(file,JSON.stringify(registry))
 await assert.rejects(env.up({worktree:linked,fixture:'none',slot:port+1}),/unknown or full/)
 await assert.rejects(env.up({worktree:linked,fixture:'none',slot:port}),/occupied port/)
 registry.instances.push({instanceId:'11111111-1111-1111-1111-111111111111',allocationId:'22222222-2222-2222-2222-222222222222',worktree:'other',slot:port});await fs.writeFile(file,JSON.stringify(registry))
 await assert.rejects(env.up({worktree:linked,fixture:'none'}),/unknown or full/)
 assert.equal(listener.listening,true)
})
test('strict probe rejects wrong-slot, stale build, placeholder HTML and missing/altered JS despite HTTP200',async t=>{
 const {createServer}=await import('node:http'),{probe}=await import('./runtime-env/probe.mjs')
 const p=await temp(t),buildId='11111111-1111-1111-1111-111111111111',instanceId='22222222-2222-2222-2222-222222222222'
 const html=`<html><head><meta name="starter-build" content="${buildId}"></head><body><script src="/app.js"></script></body></html>`,js=`/* starter-build:${buildId} */ actualVueEntry()`
 await fs.mkdir(join(p,'release'));const assetBytes=JSON.stringify({'index.html':hash(html),'app.js':hash(js)});await fs.writeFile(join(p,'release/assets.json'),assetBytes)
 const build={buildId,directory:p,source:{sourceHash:hash('source'),commit:'a'.repeat(40)},manifest:{files:{'assets.json':hash(assetBytes)}}}
 let variant='ok'
 const server=createServer((req,res)=>{
  if(req.url==='/__starter/preview'){res.setHeader('content-type','application/json');res.end(JSON.stringify({instanceId:variant==='slot'?'foreign':instanceId,buildId:variant==='stale'?'stale':buildId,sourceHash:build.source.sourceHash,revision:build.source.commit,assetManifestHash:build.manifest.files['assets.json']}))}
  else if(req.url==='/'){res.setHeader('content-type','text/html');res.end(variant==='html'?'placeholder':html)}
  else if(req.url==='/app.js'){res.setHeader('content-type',variant==='missing'?'text/html':'text/javascript');res.end(variant==='js'?'other':js)}
  else{res.setHeader('content-type','application/json');res.end('{}')}
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)))
 const origin=`http://127.0.0.1:${server.address().port}`
 assert.equal(await probe(origin,{instanceId},build),'ready')
 for(variant of ['slot','stale','html','missing','js'])await assert.rejects(probe(origin,{instanceId},build))
})

test('environment identity has no owner/IdP secrets; control material stays in0700/0600 private state',async t=>{
 const {saveState}=await import('./runtime-env/state.mjs'),p=await temp(t)
 const d={format:'starter-environment/v1',root:p,state:'preparing',instanceId:'11111111-1111-1111-1111-111111111111',dataset:{datasetId:'22222222-2222-2222-2222-222222222222',passwords:{owner:'private-owner-marker'},ownerDSN:'postgres://owner:private-owner-marker@127.0.0.1/business',appDSN:'postgres://app:private-app-marker@127.0.0.1/business'},idp:{realmId:'realm-id',adminPassword:'private-admin-marker',clientSecret:'private-client-marker',password:'private-user-marker'}}
 await saveState(d)
 const publicBytes=await fs.readFile(join(p,'environment.json'),'utf8')
 for(const secret of ['private-owner-marker','private-app-marker','private-admin-marker','private-client-marker','private-user-marker'])assert.equal(publicBytes.includes(secret),false)
 assert.equal((await fs.stat(join(p,'private'))).mode&0o777,0o700)
 assert.equal((await fs.stat(join(p,'private/control.json'))).mode&0o777,0o600)
 assert.ok((await fs.readFile(join(p,'private/control.json'),'utf8')).includes('private-owner-marker'))
})
test('case selection escapes metacharacters and cannot replace a discovered case with another',async()=>{
 const {escapeCaseTitle,requireCaseIdentity}=await import('./runtime-env/results.mjs')
 const title='field [zero].create (reader)+ $scope?'
 const matcher=new RegExp('^'+escapeCaseTitle(title)+'$')
 assert.equal(matcher.test(title),true);assert.equal(matcher.test('field zeroXcreate reader scope'),false)
 assert.throws(()=>requireCaseIdentity([{caseId:'wrong'}],['expected']))
 requireCaseIdentity([{caseId:'expected'}],['expected'])
})
test('invalid/conflicting CLI selection creates no registry or resources',async t=>{
 const {spawnSync}=await import('node:child_process'),p=await temp(t),state=join(p,'never-created')
 for(const [suite,extra] of [['unknown',{}],['app',{STARTER_E2E_SUITE:'roles'}],['app',{STARTER_E2E_ROLES:'1'}]]){
  const result=spawnSync(process.execPath,['scripts/test-e2e.mjs','--suite',suite,'--source','a'.repeat(40)],{env:{PATH:process.env.PATH,HOME:process.env.HOME,STARTER_PREVIEW_HOME:state,...extra},encoding:'utf8'})
  assert.equal(result.status,1);assert.equal(JSON.parse(result.stderr).status,'environment-failed')
 }
 assert.equal(await fs.stat(state).then(()=>true,()=>false),false)
})
test('service log secret detection treats key names as words, not the public Keycloak issuer/name',async()=>{
 const {secretValues}=await import('./runtime-env/evidence.mjs')
 const values=secretValues({STARTER_E2E_KEYCLOAK_ISSUER:'http://127.0.0.1:33333/realms/public-id',STARTER_E2E_KEYCLOAK_ADMIN_USERNAME:'public-test-admin',STARTER_E2E_KEYCLOAK_ADMIN_PASSWORD:'private-password-value',STARTER_E2E_OIDC_KEY:'private-session-key-value'})
 assert.deepEqual(values,['private-password-value','private-session-key-value'])
})

test('snapshot preserves recorded source modes under private umask077',async t=>{
 const p=await temp(t),repo=join(p,'repo');await fs.mkdir(repo)
 for(const args of [['init','-q'],['config','user.email','preview@example.invalid'],['config','user.name','Preview']])await run('git',args,{cwd:repo})
 await fs.writeFile(join(repo,'source'),'content');await fs.chmod(join(repo,'source'),0o644);await run('git',['add','.'],{cwd:repo});await run('git',['commit','-qm','base'],{cwd:repo})
 const old=process.umask(0o077);try{const source=await snapshot(repo,join(p,'snapshot'));assert.equal((await fs.stat(join(p,'snapshot/source'))).mode&0o777,source.files[0].mode)}finally{process.umask(old)}
})
