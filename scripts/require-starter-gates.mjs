#!/usr/bin/env node
import {readFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
export const inventory=JSON.parse(readFileSync(new URL('./ci-inventory.json',import.meta.url)))
export const PARTIAL_NOTICE='PARTIAL RUN: only the ci-lanes selection was executed. A partial run is diagnostic only and must never be used as merge evidence.'
function checkInventory(){
 if(inventory.format!=='starter-ci-inventory/v1'||!Array.isArray(inventory.full)||!Array.isArray(inventory.docs)||inventory.docs.length!==1||inventory.docs[0]!=='docs'||inventory.full.some(id=>typeof id!=='string'||['changes','docs','starter-gate'].includes(id))||new Set(inventory.full).size!==inventory.full.length)throw Error('unknown or invalid CI inventory')
 const requires=inventory.requires
 if(!requires||typeof requires!=='object'||Array.isArray(requires)||Object.entries(requires).some(([id,deps])=>!inventory.full.includes(id)||!Array.isArray(deps)||deps.some(dep=>!inventory.full.includes(dep)||dep===id)))throw Error('unknown or invalid CI inventory')
}
function checkKeys(needs){
 const expected=['changes',...inventory.docs,...inventory.full]
 if(!needs||typeof needs!=='object'||Array.isArray(needs)||JSON.stringify(Object.keys(needs).sort())!==JSON.stringify([...expected].sort()))throw Error('exact declared job inventory required')
 return expected
}
export function requireAllNeeds(needs,lane){
 checkInventory()
 if(lane==='partial')throw Error(PARTIAL_NOTICE)
 if(!['full','docs'].includes(lane))throw Error('unknown CI lane')
 const expected=checkKeys(needs)
 const active=['changes',...inventory[lane]],inactive=expected.filter(id=>!active.includes(id))
 for(const id of active)if(needs[id]?.result!=='success')throw Error('active job did not succeed: '+id+':'+needs[id]?.result)
 for(const id of inactive)if(needs[id]?.result!=='skipped')throw Error('inactive job must be explicitly skipped: '+id)
 if(needs.changes.outputs?.lane!==lane)throw Error('missing or mismatched classification report')
 return active
}
// Diagnostic report for a ci-lanes partial run. The gate always fails for it;
// selectedPassed only tells the developer whether the selected jobs were green.
export function partialReport(needs){
 checkInventory();const expected=checkKeys(needs)
 if(needs.changes.result!=='success'||needs.changes.outputs?.lane!=='partial')throw Error('missing or mismatched classification report')
 const selected=String(needs.changes.outputs.jobs||'').split(',').filter(Boolean)
 if(!selected.length||selected.some(id=>!inventory.full.includes(id)))throw Error('invalid partial job selection')
 const results=Object.fromEntries(expected.map(id=>[id,needs[id]?.result]))
 const selectedPassed=selected.every(id=>results[id]==='success')&&expected.filter(id=>id!=='changes'&&!selected.includes(id)).every(id=>results[id]==='skipped')
 return {status:'partial-not-passing',notice:PARTIAL_NOTICE,selected,selectedPassed,results}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const summary=text=>{if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,text+'\n')}
 try{
  const lane=process.env.STARTER_GATE_LANE,needs=JSON.parse(process.env.STARTER_GATE_NEEDS||'null')
  if(lane==='partial'){
   const report=partialReport(needs)
   console.log(JSON.stringify(report));console.log('::error title=starter-gate partial run::'+PARTIAL_NOTICE)
   summary(`## starter-gate: PARTIAL (not passing)\n\n${PARTIAL_NOTICE}\n\nSelected jobs: ${report.selected.join(', ')} — ${report.selectedPassed?'all selected jobs succeeded':'at least one selected job did not succeed'}.\n\n\`\`\`json\n${JSON.stringify(report)}\n\`\`\``)
   process.exitCode=1
  }else{
   const jobs=requireAllNeeds(needs,lane)
   const report={status:'passed',lane,jobs,notExecuted:Object.keys(needs).filter(id=>!jobs.includes(id))}
   console.log(JSON.stringify(report));summary(JSON.stringify(report))
  }
 }catch(error){console.error(error.message);process.exitCode=1}
}
