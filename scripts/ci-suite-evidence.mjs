#!/usr/bin/env node
// Independent step: a successful shell stage cannot substitute for actual full-suite receipts.
import * as fs from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'
import {suiteDirectory} from './runtime-env/suites.mjs'
async function json(path){
 const stat=await fs.lstat(path)
 if(!stat.isFile()||stat.isSymbolicLink()||await fs.realpath(path)!==resolve(path))throw Error('ordinary suite receipt required')
 return JSON.parse(await fs.readFile(path,'utf8'))
}
export async function requireSuiteEvidence(home,source,suites,{buildId,sourceHash}={}){
 if(!/^[a-f0-9]{40}$/.test(source)||!suites.length||new Set(suites).size!==suites.length)throw Error('explicit Source and suite inventory required')
 const runs=join(home,'runs'),entries=await fs.readdir(runs,{withFileTypes:true}),found=new Map(suites.map(s=>[s,[]]))
 for(const entry of entries){
  if(!entry.isDirectory()||entry.isSymbolicLink())throw Error('ordinary run directory required')
  const root=join(runs,entry.name),index=await json(join(root,'index.json'))
  if(index.sourceCommit!==source)continue
  for(const suite of suites){
   if(!index.results?.some(r=>r.suite===suite))continue
   if(index.format!=='starter-test-index/v1'||index.status!=='passed'||index.scope!=='full-suites')throw Error('full successful run index required')
   const directory=join(root,suiteDirectory(suite)),selection=await json(join(directory,'selection.json'))
   if(selection.scope!=='full-suite'||!selection.discovered?.length||selection.uncovered?.length||JSON.stringify([...selection.discovered].sort())!==JSON.stringify([...selection.selected].sort()))throw Error('partial or empty suite selection refused')
   const cases=[]
   for(const attempt of await fs.readdir(directory,{withFileTypes:true})){
    if(attempt.isSymbolicLink())throw Error('symlink attempt refused')
    if(!attempt.isDirectory())continue
    const result=await json(join(directory,attempt.name,'result.json'))
    if(result.suite!==suite||result.sourceCommit!==source||result.source?.commit!==source||result.status!=='passed'||result.cleanup!=='success'||result.exitCode!==0||result.caseCount!==result.cases?.length)throw Error('successful Source-matched attempt required')
    if(buildId&&result.buildId!==buildId||sourceHash&&result.source.sourceHash!==sourceHash)throw Error('suite Build/Source mismatch')
    for(const c of result.cases){
     if(c.status!=='expected'||c.attempts?.length!==1||c.attempts[0].status!=='passed'||c.attempts[0].retry!==0)throw Error('failed/retried case refused')
     cases.push({caseId:c.caseId,file:c.file,title:c.title,project:c.project,networkMode:c.networkMode})
    }
   }
   const ids=cases.map(c=>c.caseId)
   if(new Set(ids).size!==ids.length||JSON.stringify([...ids].sort())!==JSON.stringify([...selection.discovered].sort()))throw Error('missing/duplicate suite cases')
   found.get(suite).push({suite,runId:index.runId,caseCount:cases.length,cases})
  }
 }
 for(const [suite,records] of found)if(records.length!==1)throw Error('exactly one complete suite execution required: '+suite)
 return {format:'starter-ci-suite-evidence/v1',status:'passed',sourceCommit:source,suites:[...found.values()].flat()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {values}=parseArgs({options:{fixture:{type:'string'},source:{type:'string'},suite:{type:'string'},out:{type:'string'},'require-runtime':{type:'boolean'},'match-build':{type:'boolean'}}})
 const fixture=values.fixture?await json(values.fixture):null
 if(values['require-runtime']&&fixture?.status!=='runtime-passed')throw Error('fresh runtime stage did not complete')
 const report=await requireSuiteEvidence(process.env.STARTER_PREVIEW_HOME,values.source||fixture?.applicationCommit,(values.suite||'').split(',').filter(Boolean),values['match-build']?fixture:{})
 if(values.out)await fs.writeFile(values.out,JSON.stringify(report,null,2)+'\n',{mode:0o600})
 console.log(JSON.stringify({status:report.status,sourceCommit:report.sourceCommit,suites:report.suites.map(({suite,caseCount})=>({suite,caseCount}))}))
}
