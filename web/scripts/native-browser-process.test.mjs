import {test} from 'node:test'
import assert from 'node:assert/strict'
import {nativeBrowserProcessGone} from './native-browser-process.mjs'
const failure=code=>async()=>{throw Object.assign(new Error('synthetic process observation fault'),{code})}
for(const code of ['ENOENT','EACCES','EIO'])test('native process '+code+' has its exact absence or unknown meaning',async()=>{
 if(code==='ENOENT')assert.equal(await nativeBrowserProcessGone(123,failure(code)),true)
 else await assert.rejects(nativeBrowserProcessGone(123,failure(code)))
})
test('native valid live identity is never an absent process',async()=>{
 const fields=['S',...Array(18).fill('1'),'123456']
 assert.equal(await nativeBrowserProcessGone(123,async()=>`123 (synthetic browser) ${fields.join(' ')}`),false)
})
test('native malformed identity remains unknown',async()=>{
 await assert.rejects(nativeBrowserProcessGone(123,async()=>'malformed'))
})
