import { createRequire } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const c=JSON.parse(readFileSync(process.argv[2]))
const require=createRequire(c.playwrightPackage)
const {chromium}=require('@playwright/test')
const browser=await chromium.connectOverCDP(c.cdp)
try {
 const context=await browser.newContext(), page=await context.newPage()
 await page.goto(c.origin+'/#/starter/projects')
 await page.getByRole('button',{name:'使用 Keycloak 登录'}).click()
 await page.waitForURL(/protocol\/openid-connect\/auth/)
 const auth=new URL(page.url());assert.equal(auth.protocol,'https:');assert.equal(auth.searchParams.get('code_challenge_method'),'S256')
 assert.equal(auth.searchParams.get('redirect_uri'),c.origin+'/api/starter/auth/oidc/keycloak/callback')
 await page.getByRole('textbox',{name:/username|email/i}).fill('oidc-alice')
 await page.getByLabel('Password',{exact:true}).fill('starter-oidc-password')
 await page.getByRole('button',{name:/sign in/i}).click()
 await page.waitForURL(c.origin+'/#/starter/projects')
 await page.getByRole('heading',{name:'项目管理'}).waitFor()
 const cookie=(await context.cookies()).find(x=>x.name==='__Host-starter_session')
 assert.ok(cookie?.secure&&cookie.httpOnly);assert.equal(cookie.sameSite,'Lax');assert.equal(cookie.path,'/')
 const statuses=await page.evaluate(async()=>{
  const good=await fetch('/api/starter/me')
  const bad=await fetch('/api/starter/tenants/alpha/projects',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:'Strict TLS PKCE browser'})})
  return [good.status,bad.status]
 })
 assert.deepEqual(statuses,[200,200])
 writeFileSync(c.result,JSON.stringify({format:'starter-strict-browser/v1',status:'passed',checks:['normal CA/hostname validation','HTTPS authorization S256 PKCE and exact callback','production __Host Secure HttpOnly SameSite cookie','live embedded PG API read and mutation']},null,2)+'\n',{mode:0o600})
 await context.close()
}finally{await browser.close()}
