import test from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {requireSuiteEvidence} from './ci-suite-evidence.mjs'
import {suiteDirectory} from './runtime-env/suites.mjs'
test('independent receipts reject omitted, partial, failed, wrong Source/Build and duplicate cases',async()=>{
 const home=await fs.mkdtemp(join(tmpdir(),'ci-suite-')),source='a'.repeat(40),suite='module:stocktasks',root=join(home,'runs','run'),dir=join(root,suiteDirectory(suite))
 const write=async(p,v)=>{await fs.mkdir(join(p,'..'),{recursive:true});await fs.writeFile(p,JSON.stringify(v))}
 const index={format:'starter-test-index/v1',runId:'run',sourceCommit:source,scope:'full-suites',status:'passed',results:[{suite}]},selection={scope:'full-suite',discovered:['case1'],selected:['case1'],uncovered:[]},result={suite,sourceCommit:source,source:{commit:source,sourceHash:'hash'},buildId:'build',status:'passed',cleanup:'success',exitCode:0,caseCount:1,cases:[{caseId:'case1',status:'expected',attempts:[{status:'passed',retry:0}],networkMode:'live'}]}
 try{
  await fs.mkdir(join(home,'runs'));await assert.rejects(requireSuiteEvidence(home,source,[suite]),/complete suite/)
  await write(join(root,'index.json'),index);await write(join(dir,'selection.json'),selection);await write(join(dir,'attempt/result.json'),result)
  assert.equal((await requireSuiteEvidence(home,source,[suite],{buildId:'build',sourceHash:'hash'})).suites[0].caseCount,1)
  for(const change of [{status:'failed'},{cleanup:'failed'},{sourceCommit:'b'.repeat(40)},{caseCount:2},{cases:[]},{cases:[{...result.cases[0],attempts:[{status:'failed',retry:0}]}]}]){await write(join(dir,'attempt/result.json'),{...result,...change});await assert.rejects(requireSuiteEvidence(home,source,[suite]))}
  await write(join(dir,'attempt/result.json'),result)
  await assert.rejects(requireSuiteEvidence(home,source,[suite],{buildId:'wrong'}),/mismatch/)
  await write(join(dir,'selection.json'),{...selection,uncovered:['case2']});await assert.rejects(requireSuiteEvidence(home,source,[suite]),/partial/)
  await write(join(dir,'selection.json'),selection);await write(join(dir,'duplicate/result.json'),result);await assert.rejects(requireSuiteEvidence(home,source,[suite]),/duplicate/)
 }finally{await fs.rm(home,{recursive:true,force:true})}
})
