import test from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash,randomUUID} from 'node:crypto'
import {requireSuiteEvidence} from './ci-suite-evidence.mjs'
import {suiteDirectory,suites as definitions} from './runtime-env/suites.mjs'
import {caseResults} from './runtime-env/results.mjs'
const source='a'.repeat(40),suite='module:stocktasks',buildId=randomUUID(),sourceHash='c'.repeat(64),artifactSHA256='d'.repeat(64),sha=s=>createHash('sha256').update(s).digest('hex')
const full10={app:3,'frontend-integration':27,presentation:1,roles:4,workorders:5,'admin-boundary':4,members:4,attachments:4,provisioning:2,customers:4}
// Current 008 producer adds safe-error mocks, administrative write faults and product experience.
const full11={...full10,'frontend-integration':30,roles:5,members:5,'product-experience':13}
async function fixture(request={[suite]:2}){
 const home=await fs.mkdtemp(join(tmpdir(),'ci-suite-')),records={}
 const write=async(p,v)=>{await fs.mkdir(join(p,'..'),{recursive:true});const bytes=JSON.stringify(v);await fs.writeFile(p,bytes);return sha(bytes)}
 const read=async p=>JSON.parse(await fs.readFile(p,'utf8'))
 for(const [name,count] of Object.entries(request)){
  const runId=randomUUID(),root=join(home,'runs',runId),dir=join(root,suiteDirectory(name)),kind=name.startsWith('module:')?'artifact':definitions[name].kind
  const spec=n=>({id:'case'+n,title:'Case '+n,file:name.replace(':','-')+'.spec.js',line:n,tests:[{testId:'case'+n,projectName:name,status:'expected',results:[]}]})
  const discovery={suites:[{specs:Array.from({length:count},(_,i)=>spec(i+1))}]},ids=caseResults(discovery,name).map(c=>c.caseId),selection={scope:'full-suite',discovered:ids,selected:ids,uncovered:[]},index={format:'starter-test-index/v1',runId,sourceCommit:source,scope:'full-suites',status:'passed',results:[]},attempts=[]
  await write(join(dir,'case-inventory.json'),discovery);await write(join(dir,'selection.json'),selection)
  const groups=name==='frontend-integration'?[Array.from({length:count},(_,i)=>i+1)]:Array.from({length:count},(_,i)=>[i+1])
  for(const numbers of groups){
   const attemptId=randomUUID(),rawSpecs=numbers.map(n=>{const s=spec(n);s.tests[0].results=[{status:'passed',retry:0,duration:1}];return s}),raw={suites:[{specs:rawSpecs}],stats:{unexpected:0,skipped:0}},rawSHA256=await write(join(dir,attemptId,'raw-result.json'),raw)
   const shared={suite:name,source:{commit:source,sourceHash,dirty:false},buildId:kind==='artifact'?buildId:null,artifactSHA256:kind==='artifact'?artifactSHA256:null,datasetId:randomUUID(),rawSHA256,status:'passed',cleanup:'success'}
   const result={...shared,format:'starter-test-result/v1',runId,attemptId,suiteDirectory:suiteDirectory(name),project:name,targetKind:kind,layer:kind==='artifact'?'embedded-e2e':definitions[name].layer,sourceCommit:source,selectedCase:name==='frontend-integration'?null:'case'+numbers[0],exitCode:0,caseCount:numbers.length,cases:caseResults(raw,name)}
   await write(join(dir,attemptId,'result.json'),result);index.results.push({...shared,caseId:result.selectedCase});attempts.push({id:attemptId,path:join(dir,attemptId),result})
  }
  await write(join(root,'index.json'),index);records[name]={root,dir,index,selection,discovery,attempts}
 }
 const first=records[Object.keys(request)[0]]
 return {home,...first,records,write,read,check:(options={sourceHash})=>requireSuiteEvidence(home,source,Object.keys(request),options),close:()=>fs.rm(home,{recursive:true,force:true})}
}
async function withFixture(fn,request){const f=await fixture(request);try{await fn(f)}finally{await f.close()}}
test('legitimate artifact stocktasks explicit Build shape passes',()=>withFixture(async f=>{const r=await f.check({buildId,sourceHash,artifactSHA256});assert.equal(r.suites[0].caseCount,1)}, {[suite]:1}))
test('legitimate complete full10 dev fixtures explicitly null Builds pass',()=>withFixture(async f=>{const r=await f.check();assert.equal(r.suites.length,10);assert.equal(r.suites.reduce((n,s)=>n+s.caseCount,0),58);assert.ok(r.suites.every(s=>s.attempts.every(a=>a.buildId===null&&a.artifactSHA256===null)))},full10))
test('current full11 producer preserves all76 dev cases and explicit null Builds',()=>withFixture(async f=>{const r=await f.check();assert.equal(r.suites.length,11);assert.equal(r.suites.reduce((n,s)=>n+s.caseCount,0),76);assert.deepEqual(Object.fromEntries(r.suites.map(s=>[s.suite,s.caseCount])),full11);assert.ok(r.suites.every(s=>s.attempts.every(a=>a.buildId===null&&a.artifactSHA256===null)))},full11))
test('legitimate OIDC5 dev fixture explicitly null Build passes',()=>withFixture(async f=>assert.equal((await f.check()).suites[0].caseCount,5),{oidc:5}))
test('dev Source fingerprint can differ from embedded snapshot but remains required and bound',()=>withFixture(async f=>{
 for(const a of f.attempts){const p=join(a.path,'result.json'),r=await f.read(p);r.source.sourceHash='e'.repeat(64);await f.write(p,r)}
 f.index.results=f.index.results.map(r=>({...r,source:{...r.source,sourceHash:'e'.repeat(64)}}));await f.write(join(f.root,'index.json'),f.index)
 assert.equal((await f.check({})).suites[0].caseCount,5)
},{oidc:5}))
test('R1 A rejects selection/result jointly truncating discovery denominator',()=>withFixture(async f=>{
 await f.write(join(f.dir,'selection.json'),{...f.selection,discovered:['case1'],selected:['case1']});await fs.rm(f.attempts[1].path,{recursive:true});f.index.results.pop();await f.write(join(f.root,'index.json'),f.index);await assert.rejects(f.check(),/discovery/)
}))
test('R1 B rejects changed file title project with unchanged IDs',()=>withFixture(async f=>{
 const p=join(f.attempts[0].path,'result.json'),r=await f.read(p);Object.assign(r.cases[0],{file:'unrelated.spec.js',title:'Unrelated',project:'other'});await f.write(p,r);await assert.rejects(f.check(),/raw result|identity/)
}))
test('missing empty duplicate and wrong-project discovery fail',()=>withFixture(async f=>{
 const p=join(f.dir,'case-inventory.json');await fs.unlink(p);await assert.rejects(f.check())
 for(const specs of [[],[f.discovery.suites[0].specs[0],f.discovery.suites[0].specs[0]],[{...f.discovery.suites[0].specs[0],tests:[{testId:'case1',projectName:'other'}]}]]){await f.write(p,{suites:[{specs}]});await assert.rejects(f.check(),/discovery/)}
}))
test('selection index and attempt reference differences fail',()=>withFixture(async f=>{
 await f.write(join(f.dir,'selection.json'),{...f.selection,selected:['case1'],uncovered:['case2']});await assert.rejects(f.check(),/selection/);await f.write(join(f.dir,'selection.json'),f.selection)
 for(const change of [{results:f.index.results.slice(0,1)},{results:[...f.index.results,f.index.results[0]]},{runId:'other'},{status:'failed'},{scope:'explicit-case'},{results:f.index.results.map(r=>({...r,rawSHA256:'e'.repeat(64)}))},{results:f.index.results.map(r=>({...r,source:{...r.source,sourceHash:'e'.repeat(64)}}))},{results:f.index.results.map(r=>({...r,buildId:'wrong'}))},{results:f.index.results.map(r=>({...r,datasetId:randomUUID()}))},{results:f.index.results.map(r=>({...r,cleanup:'failed'}))},{results:f.index.results.map(r=>({...r,caseId:'other'}))}]){await f.write(join(f.root,'index.json'),{...f.index,...change});await assert.rejects(f.check())}
}))
test('raw hash identity and structured source build retry cleanup failures fail',()=>withFixture(async f=>{
 const p=join(f.attempts[0].path,'result.json'),original=await f.read(p)
 for(const change of [{sourceCommit:'b'.repeat(40)},{buildId:'wrong'},{artifactSHA256:'wrong'},{cleanup:'failed'},{status:'failed'},{attemptId:randomUUID()},{rawSHA256:'e'.repeat(64)},{cases:[{...original.cases[0],attempts:[{status:'passed',retry:1}]}]}]){await f.write(p,{...original,...change});await assert.rejects(f.check())}
 await f.write(p,original);const rawPath=join(f.attempts[0].path,'raw-result.json'),raw=await f.read(rawPath);raw.suites[0].specs[0].title='Forged actual identity';const digest=await f.write(rawPath,raw);original.rawSHA256=digest;original.cases=caseResults(raw,suite);await f.write(p,original);f.index.results[0].rawSHA256=digest;await f.write(join(f.root,'index.json'),f.index);await assert.rejects(f.check(),/identity/)
}))
test('missing raw result cannot be replaced by agreeing summaries',()=>withFixture(async f=>{await fs.unlink(join(f.attempts[0].path,'raw-result.json'));await assert.rejects(f.check())}))
test('omitted suite has no substitute receipt',async()=>{const home=await fs.mkdtemp(join(tmpdir(),'ci-suite-empty-'));try{await fs.mkdir(join(home,'runs'));await assert.rejects(requireSuiteEvidence(home,source,[suite]),/complete suite/)}finally{await fs.rm(home,{recursive:true,force:true})}})
async function mutateBoth(f,mutate){
 const r=await f.read(join(f.attempts[0].path,'result.json')),ref=f.index.results[0];mutate(r);mutate(ref);await f.write(join(f.attempts[0].path,'result.json'),r);await f.write(join(f.root,'index.json'),f.index)
}
test('R2 mutually missing Dataset cannot pass undefined equality',()=>withFixture(async f=>{await mutateBoth(f,r=>delete r.datasetId);await assert.rejects(f.check({}),/attempt|Dataset/)}))
test('R2 mutually missing Source hash cannot pass without optional expected hash',()=>withFixture(async f=>{await mutateBoth(f,r=>delete r.source.sourceHash);await assert.rejects(f.check({}),/attempt|Source/)}))
test('R2 finite mandatory identity fields reject missing empty null and malformed values on both sides',()=>withFixture(async f=>{
 const original=await f.read(join(f.attempts[0].path,'result.json')),ref=structuredClone(f.index.results[0])
 const changes=[r=>delete r.datasetId,r=>r.datasetId='',r=>r.datasetId=null,r=>r.datasetId='invalid',r=>r.datasetId='00000000-0000-0000-0000-000000000000',r=>delete r.source,r=>delete r.source.commit,r=>r.source.commit='',r=>delete r.source.sourceHash,r=>r.source.sourceHash='',r=>r.source.sourceHash='invalid',r=>delete r.source.dirty,r=>delete r.buildId,r=>r.buildId='',r=>r.buildId=null,r=>delete r.artifactSHA256,r=>r.artifactSHA256='',r=>r.artifactSHA256=null]
 for(const mutate of changes){await f.write(join(f.attempts[0].path,'result.json'),original);f.index.results[0]=structuredClone(ref);await mutateBoth(f,mutate);await assert.rejects(f.check({}))}
}))
test('R2 dev null is explicit and cannot be replaced by missing Build fields',()=>withFixture(async f=>{
 const original=await f.read(join(f.attempts[0].path,'result.json')),ref=structuredClone(f.index.results[0])
 for(const mutate of [r=>delete r.buildId,r=>delete r.artifactSHA256,r=>{delete r.buildId;delete r.artifactSHA256},r=>r.buildId='',r=>r.artifactSHA256='',r=>{r.buildId=buildId;r.artifactSHA256=artifactSHA256}]){await f.write(join(f.attempts[0].path,'result.json'),original);f.index.results[0]=structuredClone(ref);await mutateBoth(f,mutate);await assert.rejects(f.check({}))}
},{oidc:1}))
test('R2 run attempt and selected-case references cannot be absent or empty',()=>withFixture(async f=>{
 const p=join(f.attempts[0].path,'result.json'),original=await f.read(p)
 for(const key of ['runId','attemptId','selectedCase','suite','suiteDirectory','project','targetKind']){const copy=structuredClone(original);delete copy[key];await f.write(p,copy);await assert.rejects(f.check({}))}
 await f.write(p,original);for(const change of [{runId:undefined},{runId:''},{sourceCommit:undefined}]){await f.write(join(f.root,'index.json'),{...f.index,...change});await assert.rejects(f.check({}))}
}))

test('R2 explicit expected anchors cannot silently disable comparisons with undefined or empty values',()=>withFixture(async f=>{
 for(const options of [{sourceHash:undefined},{sourceHash:''},{sourceHash:null},{buildId:undefined},{buildId:''},{artifactSHA256:undefined},{artifactSHA256:''}])await assert.rejects(f.check(options),/expected/)
}))

test('completed private starterverify log siblings coexist with full suite receipts',()=>withFixture(async f=>{
 const root=join(f.home,'runs','independent-verifier-1234567890');await fs.mkdir(root,{mode:0o700})
 await f.write(join(root,'context.json'),{report:join(f.home,'verifier-report.json'),baselineCommit:source,candidateSha256:'f'.repeat(64)})
 await fs.chmod(join(root,'context.json'),0o600)
 assert.equal((await f.check()).suites[0].caseCount,2)
}))
test('verifier-family exception refuses incomplete forged unsafe or run-index directories',()=>withFixture(async f=>{
 const root=join(f.home,'runs','independent-verifier-123');await fs.mkdir(root,{mode:0o700})
 await assert.rejects(f.check())
 const context={report:join(f.home,'report.json'),baselineCommit:source,candidateSha256:'f'.repeat(64)},p=join(root,'context.json')
 for(const change of [{baselineCommit:''},{candidateSha256:''},{report:'relative'},{extra:'unexpected'}]){await f.write(p,{...context,...change});await fs.chmod(p,0o600);await assert.rejects(f.check())}
 await f.write(p,context);await fs.chmod(p,0o600);await f.write(join(root,'index.json'),f.index);await assert.rejects(f.check());await fs.unlink(join(root,'index.json'))
 await fs.chmod(root,0o755);await assert.rejects(f.check());await fs.chmod(root,0o700)
 await fs.chmod(p,0o644);await assert.rejects(f.check());await fs.unlink(p)
 await fs.symlink(join(f.dir,'case-inventory.json'),p);await assert.rejects(f.check());await fs.unlink(p)
 await fs.rm(root,{recursive:true});await fs.symlink(f.root,root);await assert.rejects(f.check())
}))
