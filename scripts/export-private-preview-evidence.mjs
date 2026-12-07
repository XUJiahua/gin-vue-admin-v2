#!/usr/bin/env node
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {home,write,run} from './runtime-env/core.mjs'
import {fingerprint} from './runtime-env/source.mjs'
import {exportPrivateEvidence,diagnosticFamilies} from './runtime-env/private-evidence.mjs'
const root=home()
if(!process.env.STARTER_PREVIEW_HOME)throw new Error('explicit owned evidence state required')
try{
 const result=await exportPrivateEvidence(root,process.env.STARTER_PREVIEW_EVIDENCE_PUBLIC_KEY,{sourceCommit:(await run('git',['rev-parse','HEAD'])).toString().trim(),controllerSourceHash:(await fingerprint(process.cwd())).sourceHash,runId:process.env.GITHUB_RUN_ID||'local',event:process.env.GITHUB_EVENT_NAME||'local',job:process.env.GITHUB_JOB||'local'})
 await write(join(root,'encrypted-evidence-result.json'),result)
 if(process.env.GITHUB_OUTPUT)await fs.appendFile(process.env.GITHUB_OUTPUT,'directory='+result.output+'\n')
 console.log(JSON.stringify(result))
}catch(error){
 console.error('Private evidence export failed'+(diagnosticFamilies.includes(error.family)?' for family '+error.family:'')+'; original diagnostics retained. Inspect owned state/evidence-export-failure records and setup key configuration.')
 process.exitCode=1
}
