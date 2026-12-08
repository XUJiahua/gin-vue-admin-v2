// One finite task-owned browser dependency image; no registry/cache service.
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {home,run,hash,uuid,json,write,lock,privateRoot,fail} from './core.mjs'
import {inspectOwnedImage,removeOwnedImage} from './containers.mjs'
export const browserBase='mcr.microsoft.com/playwright@sha256:cf0daee9b994042e011bc29f20cdff1a9f682a039b43fcd738f7d8a9d3bcd9d6'
const recipeURL=new URL('./browser-dependencies.Dockerfile',import.meta.url)
const instruction='Explicitly run preview-setup --suite oidc-embedded --prepare-images with STARTER_PREVIEW_TASK before creating test identities.'
const imageID=value=>typeof value==='string'&&/^sha256:[a-f0-9]{64}$/.test(value)
const uuidValue=value=>typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value)
async function record(root){
 await privateRoot(root)
 const path=join(root,'browser-image.json');let stat
 try{stat=await fs.lstat(path)}catch(error){if(error.code==='ENOENT')return null;throw error}
 if(!stat.isFile()||stat.isSymbolicLink()||stat.uid!==process.getuid()||(stat.mode&0o777)!==0o600)fail('private browser image record ownership/mode mismatch')
 const r=await json(path),resource=r.resource
 if(r.format!=='starter-browser-image/v1'||!resource||!uuidValue(resource.managerId)||!uuidValue(resource.allocationId)||resource.task!==process.env.STARTER_PREVIEW_TASK||resource.name!=='starter-browser-dependencies-'+resource.allocationId||resource.id!==null&&!imageID(resource.id)||r.baseReference!==browserBase||!imageID(r.baseImageId)||!/^[a-f0-9]{64}$/.test(r.recipeSHA256)||!['preparing','ready','removed'].includes(r.state))fail('browser image record identity mismatch')
 return r
}
function verifyLabels(image,r){
 const labels=image.Config?.Labels||{}
 if(labels['starter.browser.base']!==r.baseReference||labels['starter.browser.base-id']!==r.baseImageId||labels['starter.browser.recipe']!==r.recipeSHA256)fail('prepared browser base/recipe identity mismatch')
}
async function prepared(root,r,execute){
 if(r.state!=='ready'||!imageID(r.resource.id))fail('browser dependency preparation incomplete; finish exact task cleanup first. '+instruction)
 if(hash(await fs.readFile(recipeURL))!==r.recipeSHA256)fail('browser recipe changed; clean up and explicitly prepare a new task image')
 const info=await inspectOwnedImage(r.resource,{execute});verifyLabels(info,r)
 return {reference:r.resource.name,imageId:info.Id,source:'task-prepared browser dependency image',baseReference:r.baseReference,baseImageId:r.baseImageId,recipeSHA256:r.recipeSHA256}
}
export async function browserImage(root=home(),{execute=run,override=process.env.STARTER_PREVIEW_BROWSER_IMAGE}={}){
 const r=await record(root)
 if(r&&r.state!=='removed'&&(!override||[r.resource.name,r.resource.id].includes(override)))return prepared(root,r,execute)
 if(!override)fail('trusted browser dependencies are not prepared. '+instruction)
 if(!/^[a-z0-9][a-z0-9._:/@-]*$/.test(override)||override.length>256||override.includes('@')&&!/^[a-z0-9][a-z0-9._:/-]*@sha256:[a-f0-9]{64}$/.test(override))fail('explicit credential-free browser image reference required')
 const info=JSON.parse(await execute('docker',['image','inspect',override]))[0]
 if(!imageID(info?.Id))fail('browser override image identity missing')
 return {reference:override,imageId:info.Id,source:'explicit pre-existing local image; build recipe not provided'}
}
export async function prepareBrowserImage(root=home(),{execute=run,signal,check=async()=>{},log=process.stderr.fd}={}){
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(process.env.STARTER_PREVIEW_TASK||''))fail('browser dependency preparation requires an explicit task identity')
 await privateRoot(root)
 return lock(join(root,'browser-image.lock'),async()=>{
  const prior=await record(root);if(prior&&prior.state!=='removed')return prepared(root,prior,execute)
  await check()
  const base=JSON.parse(await execute('docker',['image','inspect',browserBase]))[0],recipe=await fs.readFile(recipeURL)
  if(!imageID(base?.Id)||!recipe.toString().startsWith('FROM '+browserBase+'\n'))fail('fixed browser base/recipe required')
  const allocationId=uuid(),r={format:'starter-browser-image/v1',state:'preparing',baseReference:browserBase,baseImageId:base.Id,recipeSHA256:hash(recipe),resource:{name:'starter-browser-dependencies-'+allocationId,id:null,managerId:uuid(),allocationId,task:process.env.STARTER_PREVIEW_TASK}}
  await write(join(root,'browser-image.json'),r)
  const labels={task:r.resource.task,'starter.manager':r.resource.managerId,'starter.allocation':allocationId,'starter.browser.base':browserBase,'starter.browser.base-id':base.Id,'starter.browser.recipe':r.recipeSHA256}
  // Stdin is the entire Dockerfile/empty context. No checkout, private state or CA enters the build.
  await execute('docker',['build','--pull=false','--network=host','--tag',r.resource.name,...Object.entries(labels).flatMap(([k,v])=>['--label',k+'='+v]),'-'],{input:recipe,log,signal:AbortSignal.any([...(signal?[signal]:[]),AbortSignal.timeout(120000)])})
  const info=await inspectOwnedImage(r.resource,{execute});verifyLabels(info,r)
  r.state='ready';await write(join(root,'browser-image.json'),r);await check()
  return prepared(root,r,execute)
 })
}
export async function cleanupBrowserImage(root=home(),{execute=run}={}){
 await privateRoot(root)
 return lock(join(root,'browser-image.lock'),async()=>{
  const r=await record(root);if(!r||r.state==='removed')return {status:'already-absent'}
  const result=await removeOwnedImage(r.resource,{execute});r.state='removed';await write(join(root,'browser-image.json'),r);return result
 })
}
