// Replay the documented SQLite development commands through the same owned lifecycle.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {randomBytes} from 'node:crypto'
import {snapshot} from './source.mjs'
import {budget} from './build.mjs'
import {run,write,json,uuid,hash,fail,lock,buildHome,privateRoot,alive} from './core.mjs'
import {startProcess,waitReady} from './process.mjs'
import {saveDataset} from './state.mjs'
async function ownsListener(root,port){
 const rows=(await fs.readFile('/proc/net/tcp','utf8')).trim().split('\n').slice(1),hex=port.toString(16).toUpperCase().padStart(4,'0')
 const inodes=new Set(rows.map(row=>row.trim().split(/\s+/)).filter(row=>row[1]==='0100007F:'+hex&&row[3]==='0A').map(row=>row[9]))
 const visit=async pid=>{
  const {identity}=await import('./core.mjs'),current=await identity(pid)
  if(!current||current.boot!==root.boot||current.group!==root.group||current.session!==root.session)return null
  for(const fd of await fs.readdir(`/proc/${pid}/fd`).catch(()=>[])){const link=await fs.readlink(`/proc/${pid}/fd/${fd}`).catch(()=>'');if(/^socket:\[\d+\]$/.test(link)&&inodes.has(link.slice(8,-1)))return current}
  for(const child of (await fs.readFile(`/proc/${pid}/task/${pid}/children`,'utf8').catch(()=>'')).trim().split(/\s+/).map(Number).filter(Boolean)){const found=await visit(child);if(found)return found}
  return null
 }
 return visit(root.pid)
}
export async function probeDocumented(d){
 if(d.targetKind!=='readme-dev'||d.processes.length!==2)fail('documented dev identity incomplete')
 for(const process of d.processes)if(!await alive(process))fail('documented owned process identity lost')
 d.listenerProofs=[]
 for(const [index,port] of [[0,d.backendPort],[1,d.slot]]){const process=await ownsListener(d.processes[index],port);if(!process)fail('listener is not owned by the recorded process group');d.listenerProofs.push({port,process})}
 for(const url of [d.backendOrigin+'/health',d.origins.local+'/api/starter/me']){const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(2000)});if(response.status!==(url.endsWith('/health')?200:401)||!response.headers.get('content-type')?.includes('json'))fail('documented API probe must reach real backend JSON')}
 const response=await fetch(d.origins.local,{redirect:'error',signal:AbortSignal.timeout(2000)}),html=await response.text()
 if(response.status!==200||!html.includes('/@vite/client'))fail('real documented Vite HTML required')
 const js=await fetch(d.origins.local+'/@vite/client',{redirect:'error',signal:AbortSignal.timeout(2000)});if(js.status!==200||!js.headers.get('content-type')?.includes('javascript'))fail('real documented JS module required')
 return 'ready'
}
export async function startDocumented(manager,d,request){
 if(d.mode!=='test'||d.dataset)fail('README replay requires a new dedicated test allocation')
 const scratchRoot=buildHome();await budget(scratchRoot);await privateRoot(scratchRoot)
 const id=uuid(),directory=join(scratchRoot,id);d.targetKind='readme-dev';d.devSourceId=id;d.devDirectory=directory;d.devScratchRoot=scratchRoot;d.devSourceReusable=false;d.build=null;d.processes=[];await manager.save(d)
 await fs.mkdir(directory,{mode:0o700});await fs.mkdir(join(directory,'tmp'),{mode:0o700});await fs.mkdir(join(d.root,'runtime'),{recursive:true,mode:0o700})
 const source=await snapshot(d.worktree,join(directory,'source'),{clean:true});await fs.cp(join(directory,'source'),join(d.root,'source'),{recursive:true});await write(join(d.root,'source.json'),source)
 d.source={commit:source.commit,sourceHash:source.sourceHash,dirty:false};d.backendPort=d.slot+100;d.backendOrigin='http://127.0.0.1:'+d.backendPort
 const datasetId=uuid(),path=join(d.root,'datasets',datasetId),privatePath=join(path,'private');await fs.mkdir(privatePath,{recursive:true,mode:0o700})
 d.dataset={format:'starter-dataset/v1',mode:'test',kind:'sqlite-development',datasetId,path,privatePath,managerId:d.managerId,allocationId:d.allocationId,fixtureVersion:'readme/v1',passwords:{firstuser:randomBytes(24).toString('hex')}};await saveDataset(d.dataset);await manager.save(d)
 const readme=await fs.readFile(join(directory,'source/README.md'),'utf8'),blocks=[...readme.matchAll(/```bash\n([\s\S]*?)```/g)].map(match=>match[1]),start='(cd server && go run ./cmd/starterdev)'
 if(blocks.length!==4||blocks[1].split(start).length!==2||!blocks[3].includes('sudo mount -t tmpfs')||!blocks[3].includes('preview-setup.mjs'))fail('review README command-block migration')
 let setup=blocks[0]+blocks[1].replace(start,'')
 if(/\b(?:sudo|mount|umount)\b/.test(setup+blocks[2]))fail('privileged README operator block must never run in manager')
 const capture=join(d.root,'private/readme-env.json')
 setup+="\npython3 - <<'PY_README_CAPTURE'\nimport os,json\nfrom pathlib import Path\np=Path(os.environ['STARTER_README_CAPTURE']);p.write_text(json.dumps({key:os.environ[key] for key in ['STARTER_DEV_ROOT','STARTER_DATABASE_DSN','STARTER_JWT_KEY']}));p.chmod(0o600)\nPY_README_CAPTURE\n"
 const environment={...process.env,TMPDIR:join(directory,'tmp'),STARTER_DEV_DATA_PARENT:privatePath,STARTER_README_CAPTURE:capture,STARTER_LISTEN:'127.0.0.1:'+d.backendPort,STARTER_WEB_PORT:String(d.slot),VITE_SERVER_PORT:String(d.backendPort),VITE_BASE_API:'/api',VITE_FILE_API:'/api',VITE_BASE_PATH:'http://127.0.0.1',VITE_POSITION:'closed',VITE_CLI_PORT:String(d.slot)}
 const log=await fs.open(join(d.root,'runtime','readme-setup-'+uuid()+'.log'),'wx',0o600)
 try{await lock(join(scratchRoot,'build.lock'),()=>run('bash',['-euc',setup],{cwd:join(directory,'source'),env:environment,input:d.dataset.passwords.firstuser+'\n',log:log.fd}))}finally{await log.close()}
 const fixture=await json(capture)
 if(!fixture.STARTER_DEV_ROOT.startsWith(privatePath+'/starter-dev.')||fixture.STARTER_DATABASE_DSN!==join(fixture.STARTER_DEV_ROOT,'starter.sqlite')||await fs.realpath(fixture.STARTER_DEV_ROOT)!==fixture.STARTER_DEV_ROOT)fail('README Dataset path ownership mismatch')
 d.dataset.sqlitePath=fixture.STARTER_DATABASE_DSN;d.dataset.dataRoot=fixture.STARTER_DEV_ROOT;d.dataset.fixtureCodeSHA256=hash(readme);d.dataset.planHashes=[]
 for(const name of ['first-account.json','tenant-access.json','platform-access.json'])d.dataset.planHashes.push({name,sha256:hash(await fs.readFile(join(fixture.STARTER_DEV_ROOT,name)))})
 const app={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:join(directory,'tmp'),STARTER_DATABASE_DSN:fixture.STARTER_DATABASE_DSN,STARTER_JWT_KEY:fixture.STARTER_JWT_KEY,STARTER_LISTEN:environment.STARTER_LISTEN,STARTER_WEB_PORT:String(d.slot),VITE_SERVER_PORT:String(d.backendPort),VITE_BASE_API:'/api',VITE_FILE_API:'/api',VITE_BASE_PATH:'http://127.0.0.1',VITE_POSITION:'closed',VITE_CLI_PORT:String(d.slot)}
 d.privateEnvironmentFile=join(d.root,'private/runtime-env.json');await write(d.privateEnvironmentFile,app);await saveDataset(d.dataset);await manager.save(d)
 d.processes.push(await startProcess('go',['run','./cmd/starterdev'],{env:app,cwd:join(directory,'source/server'),log:join(d.root,'runtime','starterdev-'+uuid()+'.log')}));await manager.save(d)
 await waitReady(d.processes[0],async()=>{if(!await ownsListener(d.processes[0],d.backendPort))fail('backend listener ownership');const response=await fetch(d.backendOrigin+'/health');if(response.status!==200)fail('backend health')})
 // Execute the documented Vite block itself with its documented optional port override.
 d.processes.push(await startProcess('bash',['-euc',blocks[2]],{env:app,cwd:join(directory,'source'),log:join(d.root,'runtime','readme-vite-'+uuid()+'.log')}));await manager.save(d)
 await waitReady(d.processes[1],()=>probeDocumented(d));d.backendBinarySHA256=hash(await fs.readFile('/proc/'+d.listenerProofs[0].process.pid+'/exe'));d.state='ready';d.readiness.local='ready';await manager.save(d);return d
}
