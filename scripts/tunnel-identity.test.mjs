import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fixtureOwner,fixtureContainerUser,fixtureExecUser,parseProcessIdentity,verifyProcessIdentity} from './runtime-env/tunnel-identity.mjs'

test('finite fixture profile uses only nonroot task owner with explicit IdP group and browser setup',()=>{
 for(const uid of [1000,1001]){const owner=fixtureOwner(uid,uid);assert.equal(fixtureContainerUser('pg-control',owner),uid+':'+uid);assert.equal(fixtureExecUser('agent-a',owner),uid+':'+uid);assert.equal(fixtureContainerUser('idp',owner),uid+':0');assert.equal(fixtureExecUser('idp',owner),uid+':0');assert.equal(fixtureContainerUser('browser',owner),'0:0');assert.equal(fixtureExecUser('browser',owner),uid+':'+uid);assert.equal(fixtureContainerUser('negative-copied-foreign-key',owner),'0:0')}
 for(const uid of [0,-1,1.5,'1001',NaN,2**32])assert.throws(()=>fixtureOwner(uid,1001))
 assert.throws(()=>fixtureContainerUser('arbitrary-worker'))
})
const status=(uid=1001,gid=1001,caps='0',nnp=1)=>`Name:\tignored\nUid:\t${[uid,uid,uid,uid].join('\t')}\nGid:\t${[gid,gid,gid,gid].join('\t')}\nNoNewPrivs:\t${nnp}\nCapEff:\t${caps}\nPrivateIgnored:\tprivate-value-not-exported\n`
const process=(user='1001:1001')=>({Id:'a'.repeat(64),Config:{User:user},State:{Running:true,Pid:12345,StartedAt:'2026-12-08T00:00:00.000Z'}})
test('PID1 observation is numeric bounded and rejects changed PID source owner or privileges',()=>{
 const owner=fixtureOwner(1001,1001),before=process(),after=process(),observed=verifyProcessIdentity('pg-control',owner,before,after,status())
 assert.deepEqual(observed.uids,[1001,1001,1001,1001]);assert.equal(JSON.stringify(observed).includes('private-value'),false)
 for(const raw of [status(1000),status(1001,1000),status(1001,1001,'1'),status(1001,1001,'0',0),status().replace('Uid:','Other:'),status()+'Uid: 1 1 1 1\n',status().replace('CapEff:\t0','CapEff:\tinvalid')])assert.throws(()=>verifyProcessIdentity('pg-control',owner,before,after,raw))
 for(const changed of [{...after,Id:'b'.repeat(64)},{...after,Config:{User:'0:0'}},{...after,State:{...after.State,Pid:12346}},{...after,State:{...after.State,StartedAt:'later'}},{...after,State:{...after.State,Running:false}}])assert.throws(()=>verifyProcessIdentity('pg-control',owner,before,changed,status()))
 assert.throws(()=>parseProcessIdentity('x'.repeat(32769)))
})
test('browser root setup and nonroot ready are independent actual privilege proofs',()=>{
 const owner=fixtureOwner(1001,1001),browser=process('0:0')
 assert.equal(verifyProcessIdentity('browser',owner,browser,browser,status(0,0,'1cb'),'started').observedPrivilegeState,'browser-root-setup')
 assert.equal(verifyProcessIdentity('browser',owner,browser,browser,status(),'started').observedPrivilegeState,'nonroot-owner')
 assert.equal(verifyProcessIdentity('browser',owner,browser,browser,status(),'ready').observedPrivilegeState,'nonroot-owner')
 for(const raw of [status(1001,0),status(0,1001),status(1001,1001,'1'),status().replace('1001\t1001\t1001\t1001','0\t1001\t1001\t1001')])assert.throws(()=>verifyProcessIdentity('browser',owner,browser,browser,raw,'started'))
 assert.throws(()=>verifyProcessIdentity('browser',owner,browser,browser,status(0,0,'1cb'),'ready'))
 assert.throws(()=>verifyProcessIdentity('browser',owner,browser,browser,status(0,0,'ffffffff'),'started'))
 const idp=process('1001:0');verifyProcessIdentity('idp',owner,idp,idp,status(1001,0))
 assert.throws(()=>verifyProcessIdentity('idp',owner,idp,idp,status(0,0)))
})
