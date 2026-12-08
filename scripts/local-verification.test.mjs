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
