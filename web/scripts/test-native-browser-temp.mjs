// Real native launch regression; blank profile, no network/API/credentials.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {chromium} from '@playwright/test'
import {nativeBrowserTemp} from '../../scripts/runtime-env/native-browser-temp.mjs'
import {identity} from '../../scripts/runtime-env/core.mjs'
import {nativeBrowserProcessGone} from './native-browser-process.mjs'
test('native browser uses bounded owned temp independently of deep Dataset path',{timeout:20000},async()=>{
 const root=await fs.mkdtemp('/tmp/starter-native-');await fs.chmod(root,0o700)
 const dataset=join(root,'instances','12345678-1234-1234-1234-123456789abc','private');await fs.mkdir(dataset,{recursive:true,mode:0o700})
 let browser,owner,launchError
 const report={classification:'real blank browser launch; no API/SSO',datasetPathBytes:Buffer.byteLength(dataset)}
 try{
  const temporary=await nativeBrowserTemp(root,dataset);report.selectedTempBytes=Buffer.byteLength(temporary)
  try{browser=await chromium.launchServer({headless:true,host:'127.0.0.1',timeout:10000,env:{...process.env,TMPDIR:temporary},...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});owner=await identity(browser.process().pid);assert.ok(owner)}catch(error){launchError=error;report.socketPathTooLong=String(error).includes('Socket path too long');const matches=[...String(error).matchAll(/<launched> pid=(\d+)/g)];report.failedLaunchPIDAbsent=matches.length===1?await nativeBrowserProcessGone(Number(matches[0][1])):null}
  report.launched=Boolean(browser)
 }finally{
  await browser?.close();report.ownedBrowserGone=owner?await nativeBrowserProcessGone(owner.pid):null
  assert.ok(owner?report.ownedBrowserGone:report.failedLaunchPIDAbsent,'browser identity not confirmed stopped; retain owned fixture root')
  await fs.rm(root,{recursive:true});report.fixtureRootRemoved=await fs.lstat(root).then(()=>false,error=>{if(error.code==='ENOENT')return true;throw error})
  console.log(JSON.stringify(report))
 }
 assert.equal(Boolean(launchError),false,'native blank launch failed; finite observation retained')
 assert.equal(report.launched,true);assert.equal(report.ownedBrowserGone,true);assert.equal(report.fixtureRootRemoved,true)
})

test('native temp rejects overlong roots, public modes and aliases without fallback',async()=>{
 const root=await fs.mkdtemp('/tmp/starter-native-');await fs.chmod(root,0o700)
 try{
  const directory=join(root,'tmp');await fs.mkdir(directory,{mode:0o700});await fs.chmod(directory,0o755)
  await assert.rejects(nativeBrowserTemp(root),/private root ownership\/mode mismatch|symlink root refused/);await fs.chmod(directory,0o700);await fs.rmdir(directory)
  const other=join(root,'other');await fs.mkdir(other,{mode:0o700});await fs.symlink(other,directory)
  await assert.rejects(nativeBrowserTemp(root),/private root ownership\/mode mismatch|symlink root refused/);await fs.unlink(directory)
  const deep=join(root,'a'.repeat(70));await fs.mkdir(deep,{mode:0o700});await assert.rejects(nativeBrowserTemp(deep),/owned native browser temp root exceeds verified socket path budget/)
  assert.equal(await fs.lstat(join(deep,'tmp')).then(()=>true,e=>{if(e.code==='ENOENT')return false;throw e}),false)
 }finally{await fs.rm(root,{recursive:true})}
})
