// Explicit test-only business samples through production authentication and APIs.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const c=JSON.parse(readFileSync(process.argv[2])),require=createRequire(c.package)
const {chromium}=require('@playwright/test'),browser=await chromium.connectOverCDP(c.endpoint,{artifactsDir:c.artifacts,isLocal:true})
try{
 const context=await browser.newContext({baseURL:c.origin,locale:'zh-CN'}),page=await context.newPage()
 const local=await context.request.post('/api/base/login',{data:{username:'local.bob',password:c.password}});assert.equal(local.status(),200);const token=(await local.json()).data.token;assert.ok(token)
 const headers={'x-token':token}
 for(const [module,data] of [['projects',{title:'Bob private'}],['customers',{name:'Bob customer',phone:'peer-contact'}]])assert.equal((await context.request.post('/api/starter/tenants/alpha/'+module,{headers,data})).status(),200)
 assert.equal((await context.request.post('/api/starter/tenants/alpha/attachments',{headers,multipart:{file:{name:'Bob attachment.txt',mimeType:'text/plain',buffer:Buffer.from('bob private bytes')}}})).status(),200)
 await page.goto('/#/starter/projects');await page.getByRole('button',{name:'使用 Keycloak 登录'}).click();await page.waitForURL(/protocol\/openid-connect\/auth/)
 const auth=new URL(page.url());assert.equal(auth.protocol,'https:');assert.equal(auth.searchParams.get('code_challenge_method'),'S256');assert.equal(auth.searchParams.get('redirect_uri'),c.origin+'/api/starter/auth/oidc/keycloak/callback')
 await page.getByRole('textbox',{name:/username|email/i}).fill('oidc-alice');await page.getByLabel('Password',{exact:true}).fill(c.oidcPassword);await page.getByRole('button',{name:/sign in/i}).click();await page.getByRole('heading',{name:'项目管理'}).waitFor()
 const cookie=(await context.cookies()).find(value=>value.name==='__Host-starter_session');assert.ok(cookie?.secure&&cookie.httpOnly&&cookie.path==='/'&&cookie.sameSite==='Lax')
 const originHeaders={Origin:c.origin}
 assert.equal((await context.request.post('/api/starter/tenants/alpha/customers',{headers:originHeaders,data:{name:'Imported customer',phone:'+1 reviewed fixture'}})).status(),200)
 assert.equal((await context.request.post('/api/starter/tenants/alpha/attachments',{headers:originHeaders,multipart:{file:{name:'Imported private.txt',mimeType:'text/plain',buffer:Buffer.from('Reviewed legacy attachment bytes\n')}}})).status(),200)
 for(const [module,data] of [['projects',{title:'Beta confidential'}],['customers',{name:'Beta customer',phone:'beta-contact'}]])assert.equal((await context.request.post('/api/starter/tenants/beta/'+module,{headers:originHeaders,data})).status(),200)
 if(c.sessionEvidence)writeFileSync(c.sessionEvidence,JSON.stringify({cookie:{name:cookie.name,value:cookie.value},localJWT:token})+'\n',{mode:0o600})
 await context.close()
 writeFileSync(c.result,JSON.stringify({status:'passed',method:'explicit API test samples; HTTPS CodePKCE; verified production cookie',checks:['Bob owner samples','Alice alpha customer/blob samples','Alice beta tenant samples','normal browser CA/hostname validation','S256 PKCE/exact callback','__Host Secure HttpOnly Lax cookie']})+'\n',{mode:0o600})
}finally{await browser.close()}
