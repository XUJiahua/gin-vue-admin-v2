import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {timed} from './runtime-env/timing.mjs'

test('timing returns original value and preserves failure/cancellation identity without logging secrets',async()=>{
 for(const code of [0,19,130,143]){
  const rows=[],error=Object.assign(new Error('private credential'),{exitCode:code})
  if(code)await assert.rejects(timed('fixture-compile','preparation',()=>Promise.reject(error),r=>rows.push(r)),e=>e===error)
  else assert.equal(await timed('fixture-compile','preparation',async()=>42,r=>rows.push(r)),42)
  assert.equal(rows.length,2);assert.equal(rows[0].event,'start');assert.equal(rows[1].event,'end')
  assert.equal(rows[1].exitCode,code);assert.equal(rows[1].status,code?'failed':'passed')
  assert.ok(rows[1].durationMs>=0);assert.ok(Date.parse(rows[1].endedAt)>=Date.parse(rows[0].startedAt))
  assert.ok(!JSON.stringify(rows).includes('private credential'))
 }
})

test('verify stage timing keeps errexit across frontend subshell and backend; later gates never mask failure',async t=>{
 const root=await fs.mkdtemp(join(tmpdir(),'starter-local-timing-'));t.after(()=>fs.rm(root,{recursive:true,force:true}))
 await fs.mkdir(join(root,'scripts'));await fs.mkdir(join(root,'web'));await fs.mkdir(join(root,'bin'))
 await fs.copyFile(new URL('./verify.sh',import.meta.url),join(root,'scripts/verify.sh'))
 const stub='#!/bin/bash\nif [[ "$*" == "$FAIL_ARGS" ]]; then exit "$FAIL_CODE"; fi\n'
 for(const name of ['node','python3','corepack'])await fs.writeFile(join(root,'bin',name),stub,{mode:0o700})
 for(const name of ['backend','generated'])await fs.writeFile(join(root,'scripts','verify-'+name+'.sh'),'#!/bin/bash\nexit "${'+name.toUpperCase()+'_CODE:-0}"\n')
 for(const options of [{},{BACKEND_CODE:'23'},{FAIL_ARGS:'pnpm run lint:starter',FAIL_CODE:'29'},{FAIL_ARGS:'pnpm run test:e2e',FAIL_CODE:'143'}]){
  const result=spawnSync('/bin/bash',['scripts/verify.sh'],{cwd:root,env:{...process.env,PATH:join(root,'bin')+':'+process.env.PATH,...options},encoding:'utf8'})
  const rows=result.stderr.trim().split('\n').map(s=>JSON.parse(s)),ends=rows.filter(r=>r.event==='end')
  assert.equal(result.status,Number(options.BACKEND_CODE||options.FAIL_CODE||0),result.stderr)
  assert.equal(rows.filter(r=>r.event==='start').length,ends.length)
  assert.equal(ends.at(-1).exitCode,result.status)
  if(result.status)assert.ok(!rows.some(r=>r.stage==='generated'))
  else assert.equal(ends.filter(r=>r.stage.startsWith('e2e-')).length,10)
 }
})


test('real runner cancellation still completes withCleanup and records the failed stage',async()=>{
 const core=new URL('./runtime-env/core.mjs',import.meta.url).href,timing=new URL('./runtime-env/timing.mjs',import.meta.url).href
 const script=`import {run,installCancellation,withCleanup} from ${JSON.stringify(core)};
 import {timed} from ${JSON.stringify(timing)};
 installCancellation();
 try {await timed('case-execution','test',()=>run(process.execPath,['-e','console.log("ready");setInterval(()=>{},1000)'],{log:1}))}
 catch(e){process.exitCode=e.exitCode||1}
 finally {await withCleanup(()=>run(process.execPath,['-e','console.log("cleaned")'],{log:1}))}`
 const child=spawn(process.execPath,['--input-type=module','-e',script],{stdio:['ignore','pipe','pipe']})
 let output='',errors='',signalled=false
 child.stderr.on('data',b=>{errors+=b})
 child.stdout.on('data',b=>{output+=b;if(!signalled&&output.includes('ready')){signalled=true;child.kill('SIGTERM')}})
 const [code,signal]=await once(child,'exit')
 assert.equal(code,1);assert.equal(signal,null);assert.ok(output.includes('cleaned'))
 const rows=errors.trim().split('\n').map(s=>JSON.parse(s))
 assert.equal(rows.length,2);assert.equal(rows[1].status,'failed')
})

test('explicit disk budget rejects low space, excess usage, memory filesystems and unknown mode; default keeps bounded tmpfs contract',async()=>{
 const {checkBuildBudget}=await import('./runtime-env/build.mjs')
 const disk={type:0xef53,bsize:4096,blocks:100*1024**3/4096,bavail:20*1024**3/4096}
 assert.doesNotThrow(()=>checkBuildBudget(disk,{mode:'disk',used:8*1024**3}))
 assert.throws(()=>checkBuildBudget(disk),/bounded tmpfs/)
 assert.throws(()=>checkBuildBudget(disk,{mode:'unknown'}),/unknown/)
 assert.throws(()=>checkBuildBudget(disk,{mode:'disk',used:8*1024**3+1}),/8GiB/)
 assert.throws(()=>checkBuildBudget({...disk,bavail:5*1024**3/4096-1},{mode:'disk'}),/low disk/)
 for(const type of [0x1021994,0x858458f6])assert.throws(()=>checkBuildBudget({...disk,type},{mode:'disk'}),/memory filesystems/)
 assert.doesNotThrow(()=>checkBuildBudget({...disk,type:0x1021994,blocks:8*1024**3/4096}))
 assert.throws(()=>checkBuildBudget({...disk,type:0x1021994}),/bounded tmpfs/)
})

test('disk budget refuses unsafe and overlapping paths without repairing them, before expensive commands',async t=>{
 const {budget}=await import('./runtime-env/build.mjs'),{run}=await import('./runtime-env/core.mjs')
 const root=await fs.mkdtemp(join(tmpdir(),'starter-disk-budget-'));t.after(()=>fs.rm(root,{recursive:true,force:true}))
 const saved={};for(const key of ['STARTER_PREVIEW_BUILD_MODE','STARTER_PREVIEW_HOME','STARTER_PREVIEW_BUILD_HOME'])saved[key]=process.env[key]
 t.after(()=>{for(const [k,v] of Object.entries(saved))if(v===undefined)delete process.env[k];else process.env[k]=v})
 process.env.STARTER_PREVIEW_BUILD_MODE='disk';process.env.STARTER_PREVIEW_HOME=join(root,'state')
 const scratch=join(root,'scratch');await fs.mkdir(scratch,{mode:0o700});await fs.mkdir(join(root,'state'),{mode:0o700})
 process.env.STARTER_PREVIEW_BUILD_HOME=scratch;await budget(scratch)
 await fs.chmod(scratch,0o755);await assert.rejects(budget(scratch),/owned0700/)
 await assert.rejects(run('bash',['-c','touch "$1"','test',join(root,'unexpected')]),/owned0700/)
 await assert.rejects(fs.stat(join(root,'unexpected')));assert.equal((await fs.stat(scratch)).mode&0o777,0o755)
 await fs.chmod(scratch,0o700);await fs.symlink(scratch,join(root,'link'));await assert.rejects(budget(join(root,'link')),/owned0700/)
 process.env.STARTER_PREVIEW_HOME=join(scratch,'state');await assert.rejects(budget(scratch),/separate/)
})
