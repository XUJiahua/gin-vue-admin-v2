#!/usr/bin/env node
// Read-only setup check: no sudo, mount, trust, registry or package mutation.
import { parseArgs } from 'node:util'
import * as fs from 'node:fs/promises'
import { home,buildHome,privateRoot,run } from './runtime-env/core.mjs'
import { budget,stateBudget } from './runtime-env/build.mjs'
const {values}=parseArgs({options:{home:{type:'string'},json:{type:'boolean'},'build-home':{type:'string'},'budget-only':{type:'boolean'}}})
if(values['build-home'])process.env.STARTER_PREVIEW_BUILD_HOME=values['build-home']
const root=values.home||home(),checks=[]
try{
 await fs.lstat(root);await privateRoot(root);await stateBudget(root);const scratch=buildHome();await fs.lstat(scratch);await privateRoot(scratch);await budget(scratch);checks.push('private owned state; separate build '+(process.env.STARTER_PREVIEW_BUILD_MODE||'tmpfs')+' <=8GiB '+(process.env.STARTER_PREVIEW_BUILD_MODE==='disk'?'software budget (not quota); ':'')+'>=5GiB free')
 if(!values['budget-only']){
 for(const [name,args] of [['node',['--version']],['flock',['--version']],['docker',['version','--format','{{.Server.Version}}']],['python3',['--version']],['tar',['--version']],['openssl',['version']],['curl',['--version']]]){const raw=(await run(name,args)).toString().split('\n')[0];checks.push(name+': '+raw)}
 const go=(await run('go',['version'],{cwd:new URL('../server/',import.meta.url)})).toString().trim()
 const pnpm=(await run('corepack',['pnpm','--version'],{cwd:new URL('../web/',import.meta.url)})).toString().trim()
 if(!/^v24\./.test(process.version)||pnpm!=='10.34.8'||!/^go version go1\.(2[7-9]|[3-9][0-9])\./.test(go)&&!/^go version go1\.26\.(1[0-9]|[2-9][0-9])\b/.test(go))throw new Error('requires Node24, pnpm10.34.8 and Go1.26.10+')
 checks.push(go,'pnpm '+pnpm)
 }
 console.log(JSON.stringify({format:'starter-preview-setup/v1',status:'passed',root,checks},null,2))
}catch(e){console.error(JSON.stringify({format:'starter-preview-setup/v1',status:'environment-failed',root,error:e.code==='ENOENT'?'required private state/build path missing: '+(e.path||'see configured paths'):e.message,requiredAction:process.env.STARTER_PREVIEW_BUILD_MODE==='disk'?'Configure separate owned0700 disk state/scratch, <=8GiB software budget and >=5GiB free. No mount required. See docs/starter/preview.md.':'An operator must create an owned0700 absolute directory and mount dedicated tmpfs size8G uid/gid of the invoking user; manager never elevates or mounts. See docs/starter/preview.md.'}));process.exitCode=1}
