import test from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import {requireSuiteEvidence} from './ci-suite-evidence.mjs'
import {suiteDirectory} from './runtime-env/suites.mjs'
import {caseResults} from './runtime-env/results.mjs'
const source='a'.repeat(40),suite='module:stocktasks',buildId='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',sourceHash='c'.repeat(64),artifactSHA256='d'.repeat(64),sha=s=>createHash('sha256').update(s).digest('hex')
async function fixture(){
 const home=await fs.mkdtemp(join(tmpdir(),'ci-suite-')),root=join(home,'runs','run'),dir=join(root,suiteDirectory(suite))
 const write=async(p,v)=>{await fs.mkdir(join(p,'..'),{recursive:true});const bytes=JSON.stringify(v);await fs.writeFile(p,bytes);return sha(bytes)}
 const read=async p=>JSON.parse(await fs.readFile(p,'utf8'))
 const spec=n=>({id:'case'+n,title:'Case '+n,file:'stocktasks.spec.js',line:n,tests:[{testId:'case'+n,projectName:suite,status:'expected',results:[]}]})
 const discovery={suites:[{specs:[spec(1),spec(2)]}]},selection={scope:'full-suite',discovered:['case1','case2'],selected:['case1','case2'],uncovered:[]},index={format:'starter-test-index/v1',runId:'run',sourceCommit:source,scope:'full-suites',status:'passed',results:[]}
 await write(join(dir,'case-inventory.json'),discovery);await write(join(dir,'selection.json'),selection)
 for(const n of [1,2]){
  const rawSpec=spec(n);rawSpec.tests[0].results=[{status:'passed',retry:0,duration:1}]
  const raw={suites:[{specs:[rawSpec]}],stats:{unexpected:0,skipped:0}},rawSHA256=await write(join(dir,'attempt'+n,'raw-result.json'),raw)
  const shared={suite,source:{commit:source,sourceHash},buildId,artifactSHA256,datasetId:'dataset'+n,rawSHA256,status:'passed',cleanup:'success'}
  const result={...shared,format:'starter-test-result/v1',runId:'run',attemptId:'attempt'+n,suiteDirectory:suiteDirectory(suite),project:suite,sourceCommit:source,selectedCase:'case'+n,exitCode:0,caseCount:1,cases:caseResults(raw,suite)}
  await write(join(dir,'attempt'+n,'result.json'),result);index.results.push({...shared,caseId:'case'+n})
 }
 await write(join(root,'index.json'),index)
 return {home,root,dir,write,read,index,selection,discovery,check:()=>requireSuiteEvidence(home,source,[suite],{buildId,sourceHash,artifactSHA256}),close:()=>fs.rm(home,{recursive:true,force:true})}
}
async function withFixture(fn){const f=await fixture();try{await fn(f)}finally{await f.close()}}
test('complete real-shaped discovery/index/raw/attempt receipts pass',()=>withFixture(async f=>{const r=await f.check();assert.equal(r.suites[0].caseCount,2);assert.equal(r.suites[0].attempts.length,2)}))
test('R1 A rejects selection/result jointly truncating discovery denominator',()=>withFixture(async f=>{
 await f.write(join(f.dir,'selection.json'),{...f.selection,discovered:['case1'],selected:['case1']});await fs.rm(join(f.dir,'attempt2'),{recursive:true});f.index.results.pop();await f.write(join(f.root,'index.json'),f.index)
 await assert.rejects(f.check(),/discovery/)
}))
test('R1 B rejects changed file title project with unchanged IDs',()=>withFixture(async f=>{
 const p=join(f.dir,'attempt1/result.json'),r=await f.read(p);Object.assign(r.cases[0],{file:'unrelated.spec.js',title:'Unrelated',project:'other'});await f.write(p,r)
 await assert.rejects(f.check(),/raw result|identity/)
}))
test('missing empty duplicate and wrong-project discovery fail',()=>withFixture(async f=>{
 const p=join(f.dir,'case-inventory.json');await fs.unlink(p);await assert.rejects(f.check())
 for(const specs of [[],[f.discovery.suites[0].specs[0],f.discovery.suites[0].specs[0]],[{...f.discovery.suites[0].specs[0],tests:[{testId:'case1',projectName:'other'}]}]]){await f.write(p,{suites:[{specs}]});await assert.rejects(f.check(),/discovery/)}
}))
test('selection index and attempt reference differences fail',()=>withFixture(async f=>{
 await f.write(join(f.dir,'selection.json'),{...f.selection,selected:['case1'],uncovered:['case2']});await assert.rejects(f.check(),/selection/);await f.write(join(f.dir,'selection.json'),f.selection)
 for(const change of [{results:f.index.results.slice(0,1)},{results:[...f.index.results,f.index.results[0]]},{runId:'other'},{status:'failed'},{scope:'explicit-case'},{results:f.index.results.map(r=>({...r,rawSHA256:'e'.repeat(64)}))},{results:f.index.results.map(r=>({...r,source:{...r.source,sourceHash:'e'.repeat(64)}}))},{results:f.index.results.map(r=>({...r,buildId:'wrong'}))},{results:f.index.results.map(r=>({...r,datasetId:'wrong'}))},{results:f.index.results.map(r=>({...r,cleanup:'failed'}))},{results:f.index.results.map(r=>({...r,caseId:'other'}))}]){await f.write(join(f.root,'index.json'),{...f.index,...change});await assert.rejects(f.check())}
}))
test('raw hash identity and structured source build retry cleanup failures fail',()=>withFixture(async f=>{
 const p=join(f.dir,'attempt1/result.json'),original=await f.read(p)
 for(const change of [{sourceCommit:'b'.repeat(40)},{buildId:'wrong'},{artifactSHA256:'wrong'},{cleanup:'failed'},{status:'failed'},{attemptId:'other'},{rawSHA256:'e'.repeat(64)},{cases:[{...original.cases[0],attempts:[{status:'passed',retry:1}]}]}]){await f.write(p,{...original,...change});await assert.rejects(f.check())}
 await f.write(p,original);const rawPath=join(f.dir,'attempt1/raw-result.json'),raw=await f.read(rawPath);raw.suites[0].specs[0].title='Forged actual identity';const digest=await f.write(rawPath,raw);original.rawSHA256=digest;original.cases=caseResults(raw,suite);await f.write(p,original);f.index.results[0].rawSHA256=digest;await f.write(join(f.root,'index.json'),f.index);await assert.rejects(f.check(),/identity/)
}))
test('missing raw result cannot be replaced by agreeing summaries',()=>withFixture(async f=>{await fs.unlink(join(f.dir,'attempt1/raw-result.json'));await assert.rejects(f.check())}))
test('omitted suite has no substitute receipt',async()=>{const home=await fs.mkdtemp(join(tmpdir(),'ci-suite-empty-'));try{await fs.mkdir(join(home,'runs'));await assert.rejects(requireSuiteEvidence(home,source,[suite]),/complete suite/)}finally{await fs.rm(home,{recursive:true,force:true})}})
