#!/usr/bin/env node
// A deliberate failing browser assertion is a control for evidence retention, never a product pass.
import {suiteDirectory} from './runtime-env/suites.mjs'
import {checkoutSource} from './runtime-env/source.mjs'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import { join,resolve } from 'node:path'
import { Environment } from './runtime-env/environment.mjs'
import { run,write,json,uuid,hash,home,exists } from './runtime-env/core.mjs'
const baseline=(await run('git',['rev-parse','HEAD'])).toString().trim()
const root=join(home(),'retention-controls',uuid()),worktree=join(root,'variant');await fs.mkdir(root,{recursive:true,mode:0o700})
const title='external-only Keycloak browser login, scoped CRUD, CSRF rejection and logout'
let result={format:'starter-retention-control/v1',scope:'deliberate-failure-control',baselineSourceCommit:baseline,status:'failed'}
try{
 await checkoutSource(process.cwd(),worktree,baseline)
 const file=join(worktree,'web/tests/oidc.spec.js'),original=await fs.readFile(file,'utf8')
 const trigger="  await oidcSignIn(page, 'oidc-alice')"
 assert.ok(original.includes(trigger))
 await fs.writeFile(file,original.replace(trigger,trigger+"\n  await expect(page.getByRole('heading', { name: 'diagnostic-retention-marker' })).toBeVisible({ timeout: 1000 })"))
 const diff=await run('git',['diff','--','web/tests/oidc.spec.js'],{cwd:worktree});await fs.writeFile(join(root,'variant.patch'),diff,{mode:0o600})
 await run('git',['add','web/tests/oidc.spec.js'],{cwd:worktree});await run('git',['-c','core.hooksPath=/dev/null','-c','user.name=Preview fixture','-c','user.email=preview@example.invalid','commit','-m','fixture: deliberate browser failure for private diagnostic retention'],{cwd:worktree})
 const variant=(await run('git',['rev-parse','HEAD'],{cwd:worktree})).toString().trim();result.variantSourceCommit=variant;result.patchSHA256=hash(diff)
 let failed=false
 try{await run(process.execPath,[resolve('scripts/test-e2e.mjs'),'--suite','oidc','--case',title,'--source',variant])}catch(e){assert.equal(e.exitCode,1);failed=true;await fs.writeFile(join(root,'runner.stdout'),e.stdout||'',{mode:0o600})}
 assert.equal(failed,true,'deliberate browser assertion must fail')
 const candidates=[]
 for(const id of await fs.readdir(join(home(),'runs'))){const path=join(home(),'runs',id,'index.json');if(await exists(path)){const index=await json(path);if(index.sourceCommit===variant)candidates.push({id,index})}}
 assert.equal(candidates.length,1)
 const runRoot=join(home(),'runs',candidates[0].id,suiteDirectory('oidc')),attempts=(await fs.readdir(runRoot)).filter(n=>/^[a-f0-9-]{36}$/.test(n));assert.equal(attempts.length,1)
 const evidence=join(runRoot,attempts[0]),inner=await json(join(evidence,'result.json'))
 assert.equal(inner.status,'failed');assert.equal(inner.cleanup,'success');assert.equal(inner.caseCount,1);assert.equal(inner.cases[0].attempts[0].status,'failed')
 const raw=await fs.readFile(join(evidence,'raw-result.json'));assert.equal(hash(raw),inner.rawSHA256);assert.ok(raw.includes('diagnostic-retention-marker'))
 assert.equal(inner.evidenceStatus,'passed',inner.evidenceError)
 assert.ok(Array.isArray(inner.rawLogs))
 assert.ok(inner.rawLogs.some(log=>log.bytes>0),'real IdP/service startup bytes must survive cleanup')
 for(const log of inner.rawLogs)assert.equal(hash(await fs.readFile(join(evidence,log.file))),log.sha256)
 const traces=[]
 async function walk(path){for(const item of await fs.readdir(path,{withFileTypes:true})){const child=join(path,item.name),stat=await fs.lstat(child);assert.equal(stat.mode&0o777,item.isDirectory()?0o700:0o600);if(item.isDirectory())await walk(child);else if(item.name==='trace.zip')traces.push({path:child,sha256:hash(await fs.readFile(child))})}}
 await walk(evidence);assert.ok(traces.length>0)
 const manager=new Environment(),d=await manager.select(inner.instanceId)
 assert.equal(d.state,'destroyed');assert.equal(await exists(join(d.root,'private')),false)
 assert.equal(d.idp.adminPassword,undefined);assert.equal(d.idp.clientSecret,undefined);assert.equal(d.dataset.passwords,undefined)
 for(const log of d.runtimeLogEvidence||[])assert.equal(hash(await fs.readFile(log.file)),log.sha256)
 assert.ok(d.idp.logEvidence?.length)
 for(const log of d.idp.logEvidence)assert.equal(hash(await fs.readFile(log.path)),log.sha256)
 result={...result,status:'passed',innerCaseStatus:inner.status,innerCleanup:inner.cleanup,sourceHash:inner.source.sourceHash,instanceId:inner.instanceId,datasetId:inner.datasetId,rawResultSHA256:inner.rawSHA256,traces,serviceLogs:inner.rawLogs,evidence}
}catch(e){result.error=e.message;await fs.writeFile(join(root,'failure.log'),String(e.cause||e.stack),{mode:0o600});throw e}
finally{
 try{if(await exists(worktree))await run('git',['worktree','remove','--force',worktree]);result.outerCleanup={status:'success'}}catch(error){const raw=String(error.cause||error.stack),file=join(root,'outer-cleanup-failure-'+uuid()+'.log');await fs.writeFile(file,raw,{mode:0o600});result.outerCleanup={status:'failed',error:error.message,rawLog:file,sha256:hash(raw)};process.exitCode=1}
 await write(join(root,'retention-control-result.json'),result);console.log(JSON.stringify({status:result.status,scope:result.scope,cleanup:result.outerCleanup.status,evidence:root}))
}
