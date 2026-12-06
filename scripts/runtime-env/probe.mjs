import * as fs from 'node:fs/promises'
import { join } from 'node:path'
import { hash, fail, json } from './core.mjs'

export async function probe(origin, instance, build) {
 const fetchExact = async (path,type) => {
  const response=await fetch(new URL(path,origin),{redirect:'manual',signal:AbortSignal.timeout(3000)})
  if(response.status!==200 || (type&&!response.headers.get('content-type')?.includes(type)))fail('probe status/type mismatch: '+path)
  return Buffer.from(await response.arrayBuffer())
 }
 await fetchExact('/api/health','json');await fetchExact('/readyz')
 const meta=JSON.parse(await fetchExact('/__starter/preview','json'))
 if(meta.instanceId!==instance.instanceId||meta.buildId!==build.buildId||meta.sourceHash!==build.source.sourceHash||meta.revision!==build.source.commit||meta.assetManifestHash!==build.manifest.files['assets.json'])fail('wrong instance/build identity')
 const assets=await json(join(build.directory,'release/assets.json'))
 const html=await fetchExact('/','text/html')
 if(hash(html)!==assets['index.html']||!html.includes(`name="starter-build" content="${build.buildId}"`))fail('HTML identity mismatch')
 const scripts=[...html.toString().matchAll(/<script[^>]+src="([^"?#]+\.js)"/g)].map(m=>m[1])
 if(!scripts.length)fail('missing real frontend entry')
 for(const script of scripts) {
  const url=new URL(script,origin)
  if(url.origin!==new URL(origin).origin||url.search||url.hash)fail('cross origin asset')
  const bytes=await fetchExact(url.pathname,'javascript')
  if(hash(bytes)!==assets[url.pathname.slice(1)]||!bytes.includes('starter-build:'+build.buildId))fail('JS identity/hash mismatch')
 }
 return 'ready'
}
