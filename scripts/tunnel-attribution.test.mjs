import {test} from 'node:test'
import assert from 'node:assert/strict'
import {finiteBrowserError,routeClass,observedResult} from './runtime-env/tunnel-attribution.mjs'
import {EventEmitter} from 'node:events'
import {TunnelBrowser} from './runtime-env/tunnel-browser.mjs'
import {prepareEdgePersonas} from './runtime-env/tunnel-personas.mjs'
import {createTunnelHandlerJobs} from '../web/tests/fixtures/tunnel-handler-jobs.js'

test('attribution excludes raw browser errors and routes while retaining source locations',()=>{
 const error=Error('synthetic-sensitive-value')
 error.stack='TypeError: synthetic-sensitive-value\n at https://host.invalid/?private=value\n at /task/scripts/runtime-env/tunnel-browser.mjs:100:30'
 const safe=finiteBrowserError(error)
 assert.deepEqual(safe,{name:'Error',locations:[{file:'tunnel-browser.mjs',line:100,column:30}]})
 assert.equal(JSON.stringify(safe).includes('synthetic-sensitive-value'),false)
 for(const hash of ['#/starter/tunnel/sites/synthetic-id?secret=synthetic','#/starter/tunnel/sites/other'])assert.equal(routeClass(hash),'tunnel-site')
 assert.equal(routeClass('#/starter/projects?tenant=synthetic'),'projects')
})
test('page and click rejection are immediately handled and preserve both exact errors',async()=>{
 const row={},pageError=Error('synthetic-page'),clickError=Error('synthetic-click')
 const page=observedResult(Promise.reject(pageError),row,'page')
 const click=observedResult(Promise.reject(clickError),row,'click')
 const [p,c]=await Promise.all([page,click])
 assert.equal(p.error,pageError);assert.equal(c.error,clickError)
 assert.equal(row.page.status,'rejected');assert.equal(row.click.status,'rejected')
 assert.equal(Object.hasOwn(row.page.error,'message'),false)
})

test('actual launch retains response observer until original destination wait settles and removes listeners',async()=>{
 const destination=Promise.withResolvers(),arrived=Promise.withResolvers(),page=new EventEmitter(),context=new EventEmitter(),edge=new EventEmitter()
 const site={id:'synthetic-site',title:'synthetic-title'},app={id:'synthetic-app',title:'synthetic-app',transport:false}
 const request={method:()=> 'POST',url:()=> 'https://control.boundary.test/api/starter/tenants/alpha/tunnel/applications/synthetic-app/launch'}
 page.evaluate=async()=>({hashRoute:'tunnel-site',committedView:'unknown'})
 page.getByRole=()=>({})
 page.goto=async()=>null
 page.locator=()=>({filter:()=>({getByRole:()=>({click:async()=>{page.emit('request',request);context.emit('page',edge)}})})})
 edge.waitForURL=()=>{arrived.resolve();return destination.promise}
 context.waitForEvent=name=>new Promise(resolve=>context.once(name,resolve))
 const h=Object.assign(new TunnelBrowser(),{page,context,c:{origins:{control:'https://control.boundary.test',a:'https://edge.boundary.test'}},sites:{a:{site,applications:[app]}},owned:[],events:[],responseObservers:[]})
 const launched=h.launch('a',false,{probe:false})
 try{
  await arrived.promise
  page.emit('response',{request:()=>request,status:()=>200})
  assert.equal(h.attribution.at(-1).posts[0].status,200)
 }finally{
  destination.resolve();await launched
  assert.equal(page.listenerCount('request'),0);assert.equal(page.listenerCount('response'),0);assert.equal(context.listenerCount('page'),0)
 }
})

test('focused fixture successful handler leaves zero pending or rejected work',async()=>{
 const jobs=createTunnelHandlerJobs()
 await jobs.track(async()=>undefined)
 assert.equal(jobs.summary().pending,0)
 const result=await jobs.join()
 assert.equal(result.pending,0);assert.equal(result.rejected,0)
})
test('focused fixture retains a rejection settled before cleanup when pending is already zero',async()=>{
 const jobs=createTunnelHandlerJobs(),sentinel=Error('synthetic private response body')
 const job=jobs.track(()=>{throw sentinel})
 await assert.rejects(job,error=>error===sentinel)
 assert.equal(jobs.summary().pending,0)
 assert.equal((await jobs.join()).rejected,1)
 assert.equal((await jobs.join()).rejected,1)
 assert.equal(JSON.stringify(jobs.summary()).includes(sentinel.message),false)
})
test('focused fixture joins in-progress cleanup rejection once and retains it across later joins',async()=>{
 const jobs=createTunnelHandlerJobs(),gate=Promise.withResolvers(),sentinel=TypeError('synthetic request payload')
 const job=jobs.track(()=>gate.promise),joined=jobs.join()
 assert.equal(jobs.summary().pending,1)
 gate.reject(sentinel)
 await assert.rejects(job,error=>error===sentinel)
 const result=await joined
 assert.equal(result.pending,0);assert.equal(result.rejected,1)
 assert.equal((await jobs.join()).rejected,1)
})

function loginPhaseHarness(failure) {
 const id='00000000-0000-4000-8000-000000000003'
 let closed=false
 const page={setViewportSize:async()=>{},goto:async()=>{},getByRole:()=>({click:async()=>{}}),locator:selector=>({fill:async()=>{if(selector==='#username'&&failure)throw failure},click:async()=>{}}),evaluate:async()=>({status:200,body:{data:{account:{id},tenantRoles:[]}}})}
 const context={clearCookies:async()=>{},addInitScript:async()=>{},setDefaultTimeout:()=>{},newPage:async()=>page,close:async()=>{closed=true}}
 const h=Object.assign(new TunnelBrowser(),{context,page,steps:[],caseKey:'memory-only',phase:'caller-phase',c:{people:{alice:{username:'synthetic-private-user',password:'synthetic-private-password'}},subjects:{control:{alice:'gva:'+id}},origins:{control:'https://control.fixture.test',a:'https://a.fixture.test',b:'https://b.fixture.test'}},browser:{newContext:async()=>context}})
 h.controlCallback=async()=>{}
 return {h,closed:()=>closed}
}
test('actual controller login failure preserves error and exposes only finite phase',async()=>{
 const sentinel=Error('synthetic-private-failure https://private.invalid/?credential=hidden');sentinel.name='TimeoutError'
 const {h}=loginPhaseHarness(sentinel)
 await assert.rejects(h.login(),error=>error===sentinel)
 assert.equal(h.phase,'controller-login-username')
 assert.equal(h.attribution.at(-1).phase,'controller-login-username')
 assert.equal(h.attribution.at(-1).error.name,'TimeoutError')
 assert.equal(JSON.stringify(h.attribution).includes('synthetic-private'),false)
 assert.equal(JSON.stringify(h.attribution).includes('private.invalid'),false)
 assert.equal(h.privateFailures[0].stack.includes(sentinel.message),true)
})
test('owned persona failure propagates finite attribution and closes before rejection',async()=>{
 const sentinel=Error('synthetic-private-persona')
 const {h,closed}=loginPhaseHarness(sentinel)
 await assert.rejects(prepareEdgePersonas(h),error=>error===sentinel)
 assert.equal(closed(),true)
 assert.equal(h.phase,'controller-login-username')
 assert.equal(h.attribution.at(-1).phase,'controller-login-username')
 assert.equal(JSON.stringify(h.attribution).includes(sentinel.message),false)
})
test('successful controller login leaves caller phase and original identity proof intact',async()=>{
 const {h}=loginPhaseHarness()
 await h.login()
 assert.equal(h.phase,'caller-phase')
 assert.equal(h.lastLocalIdentity.subject,h.c.subjects.control.alice)
 assert.deepEqual(h.attribution,[])
 assert.deepEqual(h.privateFailures,[])
})
