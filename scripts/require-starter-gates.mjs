#!/usr/bin/env node
import {pathToFileURL} from 'node:url'
export function requireAllNeeds(needs){
 if(!needs||typeof needs!=='object'||Array.isArray(needs)||!Object.hasOwn(needs,'release')||!Object.hasOwn(needs,'strict-tls')||!Object.hasOwn(needs,'tunnel'))throw new Error('all declared needs, including release, strict-tls and tunnel, are required')
 const entries=Object.entries(needs)
 if(entries.some(([,job])=>!job||job.result!=='success'))throw new Error('required jobs did not succeed: '+entries.filter(([,job])=>job?.result!=='success').map(([id,job])=>id+':'+String(job?.result)).join(', '))
 return entries.map(([id])=>id)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify({status:'passed',jobs:requireAllNeeds(JSON.parse(process.env.STARTER_GATE_NEEDS||'null'))}))}catch(error){console.error(error.message);process.exitCode=1}
}
