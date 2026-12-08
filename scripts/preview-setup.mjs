#!/usr/bin/env node
// Read-only by default. Image preparation requires an explicit bounded opt-in.
import { parseArgs } from 'node:util'
import * as fs from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import { home,buildHome,privateRoot,run,installCancellation,uuid } from './runtime-env/core.mjs'
import { budget,stateBudget } from './runtime-env/build.mjs'
import {selectSuites,suites} from './runtime-env/suites.mjs'
import {absentInspect} from './runtime-env/containers.mjs'

export function requiredImages(raw){
 const selected=selectSuites(raw),images=new Set()
 for(const name of selected){
  if(name!=='smoke'&&(suites[name]?.kind==='artifact'||name.startsWith('module:')))images.add('postgres:17')
  if(['oidc','oidc-embedded'].includes(name))images.add('quay.io/keycloak/keycloak:26.8.2')
  if(name==='oidc-embedded')images.add(process.env.STARTER_PREVIEW_BROWSER_IMAGE||'mcr.microsoft.com/playwright:v1.61.1-noble')
 }
 return [...images]
}
export async function checkImages(raw,{prepare=false,execute=run,signal,log,check=async()=>{}}={}){
 const result=[]
 for(const image of requiredImages(raw)){
  await check()
  const inspect=async()=>JSON.parse(await execute('docker',['image','inspect',image],{signal:AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(15000)])}))[0]
  let info
  try{info=await inspect()}catch(error){
   if(!absentInspect(error,image,'image'))throw new Error('image inspection failed: '+image,{cause:error})
   if(!prepare)throw new Error('required image missing: '+image+'; explicitly run preview-setup --suite SELECTION --prepare-images')
   try{await execute('docker',['pull',image],{...(log!==undefined?{log}:{}),signal:AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(120000)])});info=await inspect()}
   catch(cause){throw new Error('bounded image preparation failed: '+image,{cause})}
  }
  if(!info?.Id)throw new Error('image inspection returned no identity: '+image)
  await check()
  result.push({reference:image,imageId:info.Id})
 }
 return result
}
export async function setup({root=home(),suite,budgetOnly=false,prepareImages=false,signal}={}){
 const checks=[]
 await fs.lstat(root);await privateRoot(root);await stateBudget(root)
 const scratch=buildHome();await fs.lstat(scratch);await privateRoot(scratch);await budget(scratch)
 checks.push('private owned state; separate build '+(process.env.STARTER_PREVIEW_BUILD_MODE||'tmpfs')+' <=8GiB '+(process.env.STARTER_PREVIEW_BUILD_MODE==='disk'?'software budget (not quota); ':'')+'>=5GiB free')
 let images=[]
 if(!budgetOnly){
  const bounded={signal:AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(15000)])}
  for(const [name,args] of [['node',['--version']],['flock',['--version']],['docker',['version','--format','{{.Server.Version}}']],['python3',['--version']],['tar',['--version']],['openssl',['version']],['curl',['--version']]]){const raw=(await run(name,args,bounded)).toString().split('\n')[0];checks.push(name+': '+raw)}
  const go=(await run('go',['version'],{...bounded,cwd:new URL('../server/',import.meta.url)})).toString().trim()
  const pnpm=(await run('corepack',['pnpm','--version'],{...bounded,cwd:new URL('../web/',import.meta.url)})).toString().trim()
  if(!/^v24\./.test(process.version)||pnpm!=='10.34.8'||!/^go version go1\.(2[7-9]|[3-9][0-9])\./.test(go)&&!/^go version go1\.26\.(1[0-9]|[2-9][0-9])\b/.test(go))throw new Error('requires Node24, pnpm10.34.8 and Go1.26.10+')
  checks.push(go,'pnpm '+pnpm)
  if(suite){
   let log
   const path=prepareImages?join(root,'image-prepare-'+uuid()+'.log'):null
   try{if(path)log=await fs.open(path,'wx',0o600);images=await checkImages(suite,{prepare:prepareImages,signal,log:log?.fd,check:async()=>{await stateBudget(root);await budget(scratch)}})}
   catch(error){if(path)error.evidence=path;throw error}
   finally{await log?.close()}
   if(path)checks.push('private image preparation log: '+path)
  }
 }
 return {format:'starter-preview-setup/v1',status:'passed',root,checks,images}
}
async function main(){
 const {values}=parseArgs({options:{home:{type:'string'},json:{type:'boolean'},'build-home':{type:'string'},'budget-only':{type:'boolean'},suite:{type:'string'},'prepare-images':{type:'boolean'}}})
 if(values['build-home'])process.env.STARTER_PREVIEW_BUILD_HOME=values['build-home']
 const root=values.home||home()
 try{
  if(values['prepare-images']&&(!values.suite||values['budget-only']))throw new Error('image preparation requires an explicit suite and full setup')
  console.log(JSON.stringify(await setup({root,suite:values.suite,budgetOnly:values['budget-only'],prepareImages:values['prepare-images'],signal:installCancellation()}),null,2))
 }catch(e){console.error(JSON.stringify({format:'starter-preview-setup/v1',status:'environment-failed',root,evidence:e.evidence||null,error:e.code==='ENOENT'?'required private state/build path missing: '+(e.path||'see configured paths'):e.message,requiredAction:process.env.STARTER_PREVIEW_BUILD_MODE==='disk'?'Configure separate owned0700 disk state/scratch, <=8GiB software budget and >=5GiB free. Check selected images explicitly. No mount required. See docs/starter/preview.md.':'Check private state, dedicated bounded build scratch, toolchain and selected images. See docs/starter/preview.md.'}));process.exitCode=1}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)await main()
