import { json } from './core.mjs'
import { probe } from './probe.mjs'
const {origin,instance,build}=await json(process.argv[2])
try{await probe(origin,instance,build);console.log(JSON.stringify({status:'ready',instanceId:instance.instanceId,buildId:build.buildId}))}
catch(e){console.error(JSON.stringify({status:'not-ready',error:e.message}));process.exitCode=1}
