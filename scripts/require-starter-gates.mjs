#!/usr/bin/env node
import {readFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export const inventory=JSON.parse(readFileSync(new URL('./ci-inventory.json',import.meta.url)))
export function requireAllNeeds(needs,lane){
 if(inventory.format!=='starter-ci-inventory/v1'||!Array.isArray(inventory.full)||!Array.isArray(inventory.docs)||inventory.docs.length!==1||inventory.docs[0]!=='docs'||inventory.full.some(id=>typeof id!=='string'||['changes','docs','starter-gate'].includes(id))||new Set(inventory.full).size!==inventory.full.length)throw Error('unknown or invalid CI inventory')
 if(!['full','docs'].includes(lane))throw Error('unknown CI lane')
 const expected=['changes',...inventory.docs,...inventory.full]
 if(!needs||typeof needs!=='object'||Array.isArray(needs)||JSON.stringify(Object.keys(needs).sort())!==JSON.stringify([...expected].sort()))throw Error('exact declared job inventory required')
 const active=['changes',...inventory[lane]],inactive=expected.filter(id=>!active.includes(id))
 for(const id of active)if(needs[id]?.result!=='success')throw Error('active job did not succeed: '+id+':'+needs[id]?.result)
 for(const id of inactive)if(needs[id]?.result!=='skipped')throw Error('inactive job must be explicitly skipped: '+id)
 if(needs.changes.outputs?.lane!==lane)throw Error('missing or mismatched classification report')
 return active
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const lane=process.env.STARTER_GATE_LANE,needs=JSON.parse(process.env.STARTER_GATE_NEEDS||'null'),jobs=requireAllNeeds(needs,lane)
  const report={status:'passed',lane,jobs,notExecuted:Object.keys(needs).filter(id=>!jobs.includes(id))}
  console.log(JSON.stringify(report));if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,JSON.stringify(report)+'\n')
 }catch(error){console.error(error.message);process.exitCode=1}
}
