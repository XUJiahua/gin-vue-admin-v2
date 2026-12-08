// Acceptance-only observations. Never serialize browser URLs, titles or errors.
export function finiteBrowserError(error){
 const name=['TimeoutError','AssertionError','TypeError','SyntaxError','ReferenceError','Error'].includes(error?.name)?error.name:'other'
 const locations=[...String(error?.stack||'').matchAll(/\b(tunnel-browser\.mjs|tunnel-attribution\.mjs|tunnel-attribution\.spec\.js|application\.spec\.js|tunnel\.spec\.js):(\d+):(\d+)/g)].slice(0,8).map(([,file,line,column])=>({file,line:Number(line),column:Number(column)}))
 return {name,locations}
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
