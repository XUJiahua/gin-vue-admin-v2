// Verify the actual dedicated browser rejects TLS peers; do not infer this from curl.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const c=JSON.parse(readFileSync(process.argv[2])),require=createRequire(c.package),{chromium}=require('@playwright/test')
const browser=await chromium.connectOverCDP(c.endpoint,{artifactsDir:c.artifacts,isLocal:true})
try{
 const session=await browser.newBrowserCDPSession(),command=await session.send('Browser.getBrowserCommandLine')
 const forbidden=['--ignore-certificate-errors','--allow-insecure-localhost','--ignore-ssl-errors','--disable-web-security','--unsafely-treat-insecure-origin-as-secure']
 assert.equal(command.arguments.some(argument=>forbidden.some(flag=>argument===flag||argument.startsWith(flag+'='))),false)
 const context=await browser.newContext(),page=await context.newPage()
 assert.equal((await page.goto(c.origin+'/api/health')).status(),200,'positive normal TLS browser request required')
 await assert.rejects(page.goto(c.wrongHostname+'/readyz'),/ERR_CERT_COMMON_NAME_INVALID/)
 await assert.rejects(page.goto(c.untrustedOrigin+'/readyz'),/ERR_CERT_AUTHORITY_INVALID/)
 await context.close()
 writeFileSync(c.result,JSON.stringify({status:'passed',checks:['actual browser normal CA positive','actual browser wrong hostname rejected','actual browser foreign CA rejected','no insecure TLS command-line flags'],commandLineSHA256:createHash('sha256').update(JSON.stringify(command.arguments)).digest('hex')})+'\n',{mode:0o600})
}finally{await browser.close()}
