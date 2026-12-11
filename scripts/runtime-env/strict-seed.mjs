// Explicit test-only business samples through production authentication and APIs.
import {sessionCookieName} from './identity-contract.mjs'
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
 await page.goto('/#/login');await page.getByRole('button',{name:'使用 Keycloak 登录'}).click();await page.waitForURL(/protocol\/openid-connect\/auth/)
 const auth=new URL(page.url());assert.equal(auth.protocol,'https:');assert.equal(auth.searchParams.get('code_challenge_method'),'S256');assert.equal(auth.searchParams.get('redirect_uri'),c.origin+'/api/starter/auth/oidc/'+c.providerId+'/callback')
 await page.getByRole('textbox',{name:/username|email/i}).fill('oidc-unbound');await page.getByLabel('Password',{exact:true}).fill(c.oidcPassword);await page.getByRole('button',{name:/sign in/i}).click();await page.getByText('尚未加入任何租户，请联系管理员').waitFor()
 const cookie=(await context.cookies()).find(value=>value.name===sessionCookieName(true));assert.ok(cookie?.secure&&cookie.httpOnly&&cookie.path==='/'&&cookie.sameSite==='Lax')
 if(c.sessionEvidence)writeFileSync(c.sessionEvidence,JSON.stringify({cookie:{name:cookie.name,value:cookie.value},localToken:token})+'\n',{mode:0o600})
 await context.close()
 writeFileSync(c.result,JSON.stringify({status:'passed',method:'explicit API test samples; HTTPS CodePKCE; verified production cookie',checks:['Bob owner samples','JIT bare witness has no tenant grants','normal browser CA/hostname validation','S256 PKCE/exact callback','__Host Secure HttpOnly Lax cookie']})+'\n',{mode:0o600})
}finally{await browser.close()}
