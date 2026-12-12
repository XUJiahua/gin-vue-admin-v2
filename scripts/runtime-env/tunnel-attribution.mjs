// Acceptance-only observations. Never serialize browser URLs, titles or raw errors.
const browserOperations=['page.goto','page.waitForURL','page.waitForEvent','locator.click','locator.waitFor','browserContext.waitForEvent']
const browserErrorCodes=new Set(['ERR_ABORTED','ERR_CONNECTION_CLOSED','ERR_CONNECTION_RESET','ERR_CONNECTION_REFUSED','ERR_NAME_NOT_RESOLVED','ERR_TIMED_OUT','ERR_HTTP2_PROTOCOL_ERROR','ERR_SSL_PROTOCOL_ERROR','ERR_CERT_AUTHORITY_INVALID','ERR_CERT_COMMON_NAME_INVALID','ERR_CERT_DATE_INVALID','ERR_NETWORK_CHANGED','ERR_EMPTY_RESPONSE','ERR_HTTP_RESPONSE_CODE_FAILURE','ERR_TOO_MANY_REDIRECTS'])
export function finiteBrowserError(error){
 const name=['TimeoutError','AssertionError','TypeError','SyntaxError','ReferenceError','Error'].includes(error?.name)?error.name:'other'
 const locations=[...String(error?.stack||'').matchAll(/\b(tunnel-browser\.mjs|tunnel-attribution\.mjs|tunnel-attribution\.spec\.js|application\.spec\.js|tunnel\.spec\.js):(\d+):(\d+)/g)].slice(0,8).map(([,file,line,column])=>({file,line:Number(line),column:Number(column)}))
 // Only the bounded first API error line may identify an operation/code.
 // Call logs, locator text, URLs and arbitrary future codes are never exported.
 const first=typeof error?.message==='string'?error.message.slice(0,512).split(/\r?\n/,1)[0]:''
 const operation=browserOperations.find(value=>first.startsWith(value+':'))||'unknown'
 const detail=operation==='unknown'?'':first.slice(operation.length+1).trimStart()
 const code=/^net::(ERR_[A-Z0-9_]+)(?=\s|$)/.exec(detail)?.[1]
 const browserErrorCode=browserErrorCodes.has(code)?code:detail.startsWith('Target page, context or browser has been closed')?'TARGET_CLOSED':'unknown'
 return {name,locations,operation,browserErrorCode}
}
export function routeClass(hash){
 const path=String(hash).replace(/^#/,'').split('?')[0]
 return path==='/login'?'login':path==='/starter/projects'?'projects':path==='/starter/tunnel'?'tunnel':/^\/starter\/tunnel\/sites\/[^/]+$/.test(path)?'tunnel-site':path==='/starter'?'home':'other'
}
export async function viewObservation(page,siteTitle){
 try{return await page.evaluate(({siteTitle})=>{
  const path=location.hash.replace(/^#/,'').split('?')[0],heading=document.querySelector('main h1')?.textContent.trim()
  const hashRoute=path==='/login'?'login':path==='/starter/projects'?'projects':path==='/starter/tunnel'?'tunnel':/^\/starter\/tunnel\/sites\/[^/]+$/.test(path)?'tunnel-site':path==='/starter'?'home':'other'
  const committedView=heading&&siteTitle&&heading===siteTitle?'requested-site':heading==='项目管理'?'projects':heading==='工作台'?'home':document.querySelector('.starter-login-panel')?'login':'unknown'
  const buttons=[...document.querySelectorAll('.tunnel-page button')].filter(el=>el.textContent.trim()==='打开应用')
  return {hashRoute,committedView,committedViewSource:'rendered-main-heading',launchButtons:buttons.length,launchEnabled:buttons.filter(el=>!el.disabled&&!el.closest('[inert]')).length,documentReady:document.readyState}
 },{siteTitle})}catch{return {hashRoute:'unknown',committedView:'unknown',committedViewSource:'unavailable'}}
}
export async function observeLaunch(h,key,transport){
 const row={case:h.caseKey||'tunnel',pageKey:'control',targetPageKey:key+(transport?'-stream':'-application'),phase:'launch-observer',at:Date.now(),requestedRoute:'tunnel-site',click:{status:'pending'},page:{status:'pending'},ownedPages:0,posts:[]}
 ;(h.attribution||=[]).push(row)
 const expectedPath='/api/starter/tenants/alpha/tunnel/applications/'+h.sites[key].applications.find(a=>a.transport===transport).id+'/launch'
 const isPost=request=>request.method()==='POST'&&new URL(request.url()).origin===h.c.origins.control&&new URL(request.url()).pathname===expectedPath
 const requestListener=request=>{if(isPost(request))row.posts.push({at:Date.now(),status:'pending'})}
 const responseListener=response=>{if(isPost(response.request())){const post=row.posts.find(p=>p.status==='pending');if(post)post.status=response.status()}}
 const pageListener=()=>{row.ownedPages++}
 h.page.on('request',requestListener);h.page.on('response',responseListener);h.context.on('page',pageListener)
 try{await h.page.evaluate(()=>{
  const key=Symbol.for('starter.acceptance.launch'),original=window.open,state={calls:0,returnedNull:0,threw:0}
  function observed(...args){state.calls++;try{const popup=Reflect.apply(original,this,args);if(popup===null)state.returnedNull++;return popup}catch(error){state.threw++;throw error}}
  window[key]={original,observed,state};window.open=observed
 })}catch{row.openObservation='unavailable'}
 return {row,async finish(){
  h.page.off('request',requestListener);h.page.off('response',responseListener);h.context.off('page',pageListener)
  try{row.synchronousOpen=await h.page.evaluate(()=>{const key=Symbol.for('starter.acceptance.launch'),v=window[key];if(!v)return null;if(window.open===v.observed)window.open=v.original;delete window[key];return v.state})}catch{row.openObservation='unavailable'}
  Object.assign(row,await viewObservation(h.page,h.sites[key].site.title));row.endedAt=Date.now()
 }}
}
export function observedResult(promise,row,key){
 // Both handlers are attached immediately. Keep the exact error object privately.
 return promise.then(value=>{row[key]={status:'fulfilled',at:Date.now()};return {status:'fulfilled',value}},error=>{row[key]={status:'rejected',at:Date.now(),error:finiteBrowserError(error)};return {status:'rejected',error}})
}
