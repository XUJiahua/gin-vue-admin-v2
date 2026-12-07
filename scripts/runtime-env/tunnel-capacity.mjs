// Bounded real load and conservative process measurements on one owned topology.
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import * as http from 'node:http'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {identity,alive,run,write} from './core.mjs'

const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const digest=createHash('sha256').update(Buffer.alloc(1024,120)).digest('hex')
const percentile=values=>[...values].sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1]
async function protectedGoCount(h,ref){
 const network=h.d.tunnel.networks.find(r=>r.key==='control'),peer=(await h.resources.endpoints(ref)).find(r=>r.networkId===network.id)
 assert.ok(peer)
 const body=await new Promise((resolve,reject)=>{
  const request=http.request({host:peer.ipv4,port:8080,path:'/metrics',headers:{Host:new URL(h.c.origins.control).host,'X-Starter-Observe-Token':h.c.runtimeEnvironments.control.STARTER_OBSERVE_TOKEN},signal:AbortSignal.timeout(1000)},response=>{
   const chunks=[];let size=0
   response.on('data',chunk=>{size+=chunk.length;if(size>256*1024)request.destroy(new Error('finite metrics limit'));else chunks.push(chunk)})
   response.on('end',()=>response.statusCode===200?resolve(Buffer.concat(chunks).toString()):reject(new Error('protected resource observation unavailable')))
   response.on('error',()=>reject(new Error('resource response unavailable')))
  });request.on('error',()=>reject(new Error('resource request unavailable')));request.end()
 })
 const match=body.match(/^starter_go_goroutines (\d+)$/m);assert.ok(match);return {at:Date.now(),goroutines:Number(match[1])}
}
async function processSample(h,ref,fence){
 const before=await h.resources.inspectContainer(ref)
 assert.equal(before.State.Running,true);assert.equal(before.State.Pid,fence.process.pid);assert.equal(before.State.StartedAt,fence.startedAt);assert.equal(await alive(fence.process),true)
 const raw=await fs.readFile('/proc/'+fence.process.pid+'/status','utf8'),read=name=>{const m=raw.match(new RegExp('^'+name+':\\s+(\\d+) kB$','m'));assert.ok(m);return Number(m[1])*1024}
 let sockets=0
 for(const fd of await fs.readdir('/proc/'+fence.process.pid+'/fd')){try{if((await fs.readlink('/proc/'+fence.process.pid+'/fd/'+fd)).startsWith('socket:['))sockets++}catch(e){if(e.code!=='ENOENT')throw e}}
 const memory={at:Date.now(),rssBytes:read('VmRSS'),hwmBytes:read('VmHWM'),sockets}
 let go
 if(ref.key==='starter-control')go=await protectedGoCount(h,ref)
 else{
  const started=Date.now();await run('docker',['kill','--signal=USR1',ref.id])
  for(let i=0;i<10;i++){
   const log=await run('docker',['logs','--since',String(Math.floor(started/1000)),'--tail','20',ref.id],{combined:true})
   for(const line of log.toString().split('\n')){let row;try{row=JSON.parse(line)}catch{continue};if(row.status==='resources'&&Number.isSafeInteger(row.at)&&row.at>=started&&Number.isSafeInteger(row.goroutines)&&row.goroutines>0&&row.goroutines<10000)go={at:row.at,goroutines:row.goroutines}}
   if(go)break;await wait(50)
  }
  assert.ok(go,'owned Agent did not emit its finite resource sample')
 }
 assert.equal(await alive(fence.process),true)
 return {key:ref.key,containerId:ref.id,pid:fence.process.pid,...memory,...{goAt:go.at,goroutines:go.goroutines}}
}
async function startSampling(h){
 const refs=['starter-control','agent-a','agent-b'].map(key=>h.d.tunnel.containers.find(r=>r.key===key)),fences=new Map(),rows=[]
 for(const ref of refs){const actual=await h.resources.inspectContainer(ref),process=await identity(actual.State.Pid);assert.ok(process);const args=(await fs.readFile('/proc/'+process.pid+'/cmdline')).toString().split('\0');assert.equal(args[0],ref.key==='starter-control'?'/release/starterd':'/release/starteredge');fences.set(ref.key,{process,startedAt:actual.State.StartedAt})}
 let stopping=false,failure
 const sample=async()=>{const started=Date.now(),processes=[];for(const ref of refs)processes.push(await processSample(h,ref,fences.get(ref.key)));rows.push({started,ended:Date.now(),processes,rssBytes:processes.reduce((sum,r)=>sum+r.rssBytes,0),conservativePeakBytes:processes.reduce((sum,r)=>sum+r.hwmBytes,0),observedGoroutines:processes.reduce((sum,r)=>sum+r.goroutines,0)})}
 await sample()
 const loop=(async()=>{try{while(!stopping){await wait(500);if(!stopping)await sample()}}catch(error){failure=error}})()
 return {rows,async stop(){stopping=true;await loop;if(failure)throw failure;return rows}}
}
async function gatewaySamples(page){
 return page.evaluate(async()=>{
  const samples=[]
  for(let i=0;i<220;i++){
   const url=location.origin+'/one-kib?capacity-sample='+i,start=performance.now(),r=await fetch(url,{cache:'no-store'}),body=await r.arrayBuffer(),milliseconds=performance.now()-start
   const timing=performance.getEntriesByName(url).at(-1),sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',body))].map(n=>n.toString(16).padStart(2,'0')).join('')
   if(i>=20)samples.push({milliseconds,status:r.status,bytes:body.byteLength,protocol:timing?.nextHopProtocol||'unknown',sha256})
   if(r.status!==200||body.byteLength!==1024)break
  }
  return {warmups:20,samples}
 })
}
function requireSamples(batch){assert.equal(batch.warmups,20);assert.equal(batch.samples.length,200);for(const r of batch.samples){assert.equal(r.status,200);assert.equal(r.bytes,1024);assert.equal(r.sha256,digest);assert.ok(['HTTP/1.1','h2','http/1.1'].includes(r.protocol));assert.ok(Number.isFinite(r.milliseconds)&&r.milliseconds>=0)}}

export async function capacity(h){
 await h.startStreams()
 const a=h.streams.find(r=>r.key==='a').page,b=h.streams.find(r=>r.key==='b').page,agent=h.d.tunnel.containers.find(r=>r.key==='agent-a'),browser=h.d.tunnel.containers.find(r=>r.key==='browser'),front=h.d.tunnel.containers.find(r=>r.key==='front')
 const edge=h.d.tunnel.networks.find(r=>r.key==='edge-a'),publicNet=h.d.tunnel.networks.find(r=>r.key==='public'),endpoint=(await h.resources.endpoints(front)).find(r=>r.networkId===publicNet.id)
 const cookies=await h.context.cookies(h.c.origins.streamA),cookie=cookies.find(c=>c.name==='__Host-starter_gateway');assert.ok(cookie)
 const sampling=await startSampling(h)
 let stoppedSampling=false,slow,slowResult,slowError
 try{
  await h.checkpoint('capacity slow reader and dual-edge workload')
  slow=h.resources.exec(browser,['/release/tunnel-fixture','-request-stdin'],{input:JSON.stringify({mode:'slow-client',targets:[endpoint.ipv4+':8443'],hosts:['stream-a.tunnel.test'],cookie:cookie.name+'='+cookie.value})}).then(raw=>{slowResult=JSON.parse(raw)},error=>{slowError=error})
  const uploads=Promise.all([a,b].map(page=>page.evaluate(async()=>{const r=await fetch('/upload?capacity',{method:'POST',body:new Uint8Array(32*1024*1024)});return {status:r.status,body:await r.json()}}))).then(value=>({value}),()=>({failed:true}))
  const direct=JSON.parse(await h.resources.exec(agent,['/release/tunnel-fixture','-request-stdin'],{input:JSON.stringify({mode:'measure',targets:[h.resources.ip(edge,6)+':8081']})})),gateway=await gatewaySamples(a)
  requireSamples(direct);requireSamples(gateway)
  const directP95=percentile(direct.samples.map(r=>r.milliseconds)),gatewayP95=percentile(gateway.samples.map(r=>r.milliseconds)),addedP95=gatewayP95-directP95
  await write(join(h.evidence,'tunnel-capacity-latency.json'),{source:h.d.source,buildId:h.d.build.buildId,direct,gateway,directP95,gatewayP95,addedP95,method:'nearest-rank ceil(0.95*n)-1; gateway p95 minus direct p95; same 1KiB payload/target; browser HTTPS/public front versus own-Agent HTTP/private target; both edges WS/SSE and concurrent workload'})
  assert.ok(addedP95<=100,'frozen100ms added HTTP p95 exceeded')
  const zero=createHash('sha256');for(let i=0;i<512;i++)zero.update(Buffer.alloc(65536));const expectedUpload=zero.digest('hex')
  const uploadedBatch=await uploads;assert.equal(uploadedBatch.failed,undefined)
  for(const uploaded of uploadedBatch.value){assert.equal(uploaded.status,200);assert.equal(uploaded.body.bytes,32*1024*1024);assert.equal(uploaded.body.sha256,expectedUpload)}
  await slow;assert.equal(slowError,undefined);assert.equal(slowResult.status,200);assert.equal(slowResult.verifiedTLS,true);assert.equal(slowResult.readBytes,1024);assert.ok(slowResult.milliseconds>=60000);assert.ok(slowResult.receiveBufferEffectiveBytes>0&&slowResult.receiveBufferEffectiveBytes<=64*1024)
  h.steps.push({step:'both edges legal32MiB uploads and real TCP slow reader60s while HTTP1KiB added p95 stays100ms',passed:true,directP95,gatewayP95,addedP95,slow:slowResult})
  await h.checkpoint('capacity exact16 active plus bounded pending saturation')
  for(const page of [a,b])await page.evaluate(()=>{const state={headers:[],controllers:[],pending:[]};window.capacityHeld=state;for(let i=0;i<6;i++){const c=new AbortController();state.controllers.push(c);state.pending.push(fetch('/held',{signal:c.signal}).then(async r=>{state.headers.push(r.status);try{await r.text()}catch{}},()=>{state.headers.push(0)}))}})
  for(const page of [a,b]){await page.waitForFunction(()=>window.capacityHeld.headers.length===6);assert.deepEqual(await page.evaluate(()=>window.capacityHeld.headers),[200,200,200,200,200,200])}
  const overflow=await a.evaluate(async()=>{const results=await Promise.all(Array.from({length:32},(_,i)=>fetch('/held?overflow='+i).then(async r=>{await r.body.cancel();return {status:r.status,code:r.headers.get('x-starter-tunnel-error')}})));return results})
  assert.equal(overflow.length,32);assert.ok(overflow.every(r=>r.status===429&&r.code==='gateway_capacity'))
  for(const page of [a,b])await page.evaluate(async()=>{for(const c of window.capacityHeld.controllers)c.abort();await Promise.all(window.capacityHeld.pending)})
  for(const page of [a,b])assert.equal(await page.evaluate(async()=>{const r=await fetch('/one-kib');await r.body.cancel();return r.status}),200)
  h.steps.push({step:'16 active with12 confirmed held HTTP plus4 WS/SSE,32 overflow requests rejected429; cancellation releases slots',passed:true,overflow})
  for(const {key,page}of h.streams){const metrics=await page.evaluate(()=>{const s=window.tunnelStreams;return {milliseconds:performance.now()-s.start,wsCount:s.wsCount,sseCount:s.sseCount,wsClosed:s.wsClosed,sseErrors:s.sseErrors}});assert.ok(metrics.milliseconds>=60000&&!metrics.wsClosed&&!metrics.sseErrors);h.steps.push({step:'existing '+key+' WS/SSE progress throughout capacity workload',passed:true,metrics})}
  const samples=await sampling.stop();stoppedSampling=true
  const rss=Math.max(...samples.map(r=>r.rssBytes)),peak=Math.max(...samples.map(r=>r.conservativePeakBytes)),go=Math.max(...samples.map(r=>r.observedGoroutines))
  await write(join(h.evidence,'tunnel-capacity-resources.json'),{source:h.d.source,buildId:h.d.build.buildId,method:'actual fenced owned PID1 /proc VmRSS/VmHWM; sum lifetime HWM conservative upper bound; total process Go count sampled (not continuous peak); desired interval500ms plus observation cost; static bounded worker lifecycle and join tests also required',samples,maxAbsoluteRSSBytes:rss,conservativePeakBytes:peak,maxObservedTotalGoCount:go})
  assert.ok(samples.length>=30);assert.ok(rss<=256*1024**2,'frozen steady RSS budget exceeded');assert.ok(peak<=512*1024**2,'frozen peak RSS budget exceeded');assert.ok(go<=384,'frozen observed worker budget exceeded')
  h.steps.push({step:'whole controller plus2agents absolute RSS/HWM and observed Go counts within original256/512MiB/384 budgets',passed:true,samples:samples.length,rssBytes:rss,conservativePeakBytes:peak,maxObservedGoCount:go})
  // Real shutdown, not merely closing the browser's local stream objects.
  const control=h.d.tunnel.containers.find(r=>r.key==='starter-control');const before=await h.resources.inspectContainer(control),started=Date.now()
  await run('docker',['stop','--time','10',control.id]);const after=await h.resources.inspectContainer(control)
  assert.equal(after.State.Running,false);assert.equal(after.State.ExitCode,0);assert.equal(after.State.OOMKilled,false);assert.equal(after.State.StartedAt,before.State.StartedAt);assert.ok(Date.now()-started<=10000)
  for(const {page}of h.streams)await page.waitForFunction(()=>window.tunnelStreams.wsClosed&&window.tunnelStreams.sseErrors>0,null,{timeout:Math.max(1,started+10000-Date.now())})
  h.steps.push({step:'actual owned controller Drain exits0 and closes both edge WS/SSE within10s',passed:true,milliseconds:Date.now()-started,containerId:control.id})
 }finally{
  try{if(slow)await slow}finally{if(!stoppedSampling){try{const samples=await sampling.stop();await write(join(h.evidence,'tunnel-capacity-resources-failed.json'),{source:h.d.source,buildId:h.d.build.buildId,samples})}catch{await write(join(h.evidence,'tunnel-capacity-resources-failed.json'),{source:h.d.source,buildId:h.d.build.buildId,status:'observation failed'})}}}
 }
}
