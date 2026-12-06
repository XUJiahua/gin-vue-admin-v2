import * as fs from 'node:fs/promises'
import { join } from 'node:path'
import { budget } from './build.mjs'
import { snapshot } from './source.mjs'
import { lock, run, write, uuid, fail, alive, stopProcess,buildHome,privateRoot } from './core.mjs'
import { startProcess, waitReady } from './process.mjs'
export async function probeDev(d){
 for(const p of d.processes)if(!await alive(p))fail('dev-fixture process identity lost')
 const get=async url=>{const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(3000)});if(r.status!==200)fail('dev-fixture probe failed');return r}
 const meta=await(await get(`http://127.0.0.1:${d.backendPort}/__starter/test-instance`)).json()
 if(meta.instanceId!==d.instanceId||meta.sourceHash!==d.source.sourceHash)fail('wrong dev-fixture identity')
 const html=await(await get(d.origins.local)).text()
 if(!html.includes('/@vite/client'))fail('real Vite HTML required')
 const anonymous=await fetch(d.origins.local+'/api/starter/me',{redirect:'manual',signal:AbortSignal.timeout(3000)});if(anonymous.status!==401||!anonymous.headers.get('content-type')?.includes('json'))fail('Vite API routing must reach real unauthenticated backend, never HTML200')
 if(!(await get(d.origins.local+'/@vite/client')).headers.get('content-type')?.includes('javascript'))fail('Vite module missing')
 return 'ready'
}
export async function startDev(manager,d,request){
 const scratchRoot=buildHome();await budget(scratchRoot);await privateRoot(scratchRoot);const dir=join(scratchRoot,d.instanceId);await fs.mkdir(dir,{mode:0o700});d.devDirectory=dir;d.devScratchRoot=scratchRoot;await fs.mkdir(join(d.root,'runtime'),{recursive:true,mode:0o700})
 const source=await snapshot(d.worktree,join(dir,'source'),{clean:request.clean})
 await fs.cp(join(dir,'source'),join(d.root,'source'),{recursive:true,errorOnExist:true,force:false});await write(join(d.root,'source.json'),source)
 d.source={commit:source.commit,sourceHash:source.sourceHash,dirty:source.dirty};d.build=null;d.targetKind='dev-fixture';d.backendPort=d.slot+100
 d.dataset={datasetId:uuid(),fixtureVersion:request.suite+'/v1',path:join(d.root,'private')}
 await fs.mkdir(d.dataset.path,{mode:0o700})
 d.privateEnvironmentFile=join(d.dataset.path,'runtime-env.json')
 const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:d.dataset.path,STARTER_E2E_INSTANCE:d.instanceId,STARTER_E2E_SOURCE_HASH:source.sourceHash,STARTER_E2E_BACKEND_PORT:String(d.backendPort),STARTER_E2E_WEB_PORT:String(d.slot),VITE_SERVER_PORT:String(d.backendPort),VITE_BASE_API:'/api',VITE_FILE_API:'/api',VITE_BASE_PATH:'http://127.0.0.1',VITE_POSITION:'closed',VITE_CLI_PORT:String(d.slot),STARTER_E2E_ACCESS_STATE:join(d.dataset.path,'access.json')}
 if(request.suite==='provisioning')env.STARTER_E2E_PROVISIONING_STATE=join(d.dataset.path,'provisioning.json')
 if(request.suite==='oidc') {if(!request.issuer)fail('explicit IdP dependency missing');env.STARTER_E2E_KEYCLOAK_ISSUER=request.issuer}
 await write(d.privateEnvironmentFile,env);await manager.save(d)
 await lock(join(scratchRoot,'build.lock'),async()=>{
  await run('corepack',['pnpm','install','--frozen-lockfile'],{cwd:join(dir,'source/web')})
  await run('go',['build','-tags=starter_e2e','-o',join(dir,'fixture'),'./internal/starter/e2e'],{cwd:join(dir,'source/server')})
 })
 d.processes=[]
 try{
  d.processes.push(await startProcess(join(dir,'fixture'),[],{env,log:join(d.root,'runtime','backend-'+uuid()+'.log')}));await manager.save(d)
  await waitReady(d.processes[0],async()=>{const r=await fetch(`http://127.0.0.1:${d.backendPort}/health`);if(r.status!==200)fail('fixture health')})
  d.processes.push(await startProcess('corepack',['pnpm','exec','vite','--host','127.0.0.1','--port',String(d.slot),'--strictPort','--mode','test'],{env,cwd:join(dir,'source/web'),log:join(d.root,'runtime','vite-'+uuid()+'.log')}));await manager.save(d)
  await waitReady(d.processes[1],()=>probeDev(d));d.state='ready';d.readiness.local='ready';await manager.save(d);return d
 }catch(e){for(const p of d.processes.toReversed())if(await alive(p))await stopProcess(p);throw e}
}
