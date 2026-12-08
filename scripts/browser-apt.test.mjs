import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import verifier from './runtime-env/browser-apt-verify.cjs'
import {home} from './runtime-env/core.mjs'
import {checkedBrowserAPT} from './runtime-env/browser-apt.mjs'

async function cache(t){
 const original=await checkedBrowserAPT(home()),root=await fs.mkdtemp(join(tmpdir(),'starter-public-apt-test-'));await fs.chmod(root,0o700);t.after(()=>fs.rm(root,{recursive:true,force:true}))
 for(const name of verifier.requiredFiles){await fs.mkdir(join(root,name,'..'),{recursive:true,mode:0o700});await fs.copyFile(join(original.directory,name),join(root,name))}
 return root
}
const verify=root=>verifier.verify(root,join(root,'ubuntu-archive-keyring.gpg'))
test('finite public cache verifies original Ubuntu signatures and exact two pinned debs',async t=>{const root=await cache(t),result=verify(root);assert.equal(result.status,'verified');assert.equal(Object.keys(result.files).length,8);assert.equal(result.packages.length,2)})
for(const kind of ['deb','keyring','signature','unknown-file','symlink','wrong-origin'])test('public package cache rejects '+kind+' before installation',async t=>{
 const root=await cache(t)
 if(['deb','keyring','signature'].includes(kind)){
  const name=kind==='deb'?'packages/'+verifier.pins.packages['libnss3-tools'].file:kind==='keyring'?'ubuntu-archive-keyring.gpg':'metadata/noble-updates/InRelease',file=join(root,name),bytes=await fs.readFile(file);bytes[bytes.length-1]^=1;await fs.writeFile(file,bytes)
 }
 if(kind==='unknown-file')await fs.writeFile(join(root,'credential.json'),'untrusted foreign fixture data')
 if(kind==='symlink'){const file=join(root,'ubuntu-archive-keyring.gpg');await fs.unlink(file);await fs.symlink(join(root,'manifest.json'),file)}
 if(kind==='wrong-origin'){const file=join(root,'manifest.json'),m=JSON.parse(await fs.readFile(file));m.metadata[0].origin='https://unapproved.invalid';await fs.writeFile(file,JSON.stringify(m))}
 assert.throws(()=>verify(root))
})
test('operator prototype script is ignored as import data and cannot execute',async t=>{
 const root=await cache(t),marker=join(root,'must-not-exist')
 await fs.writeFile(join(root,'verify.cjs'),"require('fs').writeFileSync("+JSON.stringify(marker)+",'unexpected')")
 assert.throws(()=>verify(root))
 assert.equal(verifier.verify(root,join(root,'ubuntu-archive-keyring.gpg'),{allowOperatorExtras:true}).status,'verified')
 assert.equal(await fs.stat(marker).then(()=>true,()=>false),false)
})
