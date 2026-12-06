#!/usr/bin/env node
import { installCancellation } from './runtime-env/core.mjs'
installCancellation()
import { parseArgs } from 'node:util'
import { Environment, describe } from './runtime-env/environment.mjs'
try {
 const {values,positionals}=parseArgs({allowPositionals:true,options:{fixture:{type:'string'},instance:{type:'string'},'expected-allocation':{type:'string'},slot:{type:'string'},build:{type:'string'},json:{type:'boolean'},'dry-run':{type:'boolean'},execute:{type:'boolean'}}})
 const [command]=positionals;if(positionals.length!==1)throw new Error('one command required')
 const env=new Environment();await env.init()
 let result
 if(command==='status')result=(await env.status(values.instance)).map(describe)
 else if(command==='up')result=describe(await env.up(values))
 else if(command==='routes')result=(await env.status(values.instance)).map(d=>({instanceId:d.instanceId,upstream:d.origins.local,public:d.origins.public,status:d.readiness.public,action:'configure externally; no DNS changes performed'}))
 else if(command==='gc') {if(values.execute&&values['dry-run'])throw new Error('conflicting GC options');if(!values.execute&&!values['dry-run'])throw new Error('gc requires --dry-run or --execute');result=await env.gc({dryRun:!values.execute})}
 else {const d=await env.select(values.instance);if(command==='recover')result=describe(await env.recover(d.instanceId,values.build));else if(command==='refresh')result=describe(await env.refresh(d.instanceId));else if(command==='stop')result=describe(await env.stop(d.instanceId));else if(command==='destroy')result=await env.destroy(d.instanceId,values['expected-allocation']);else throw new Error('unknown preview command')}
 console.log(JSON.stringify({format:'starter-preview-result/v1',result},null,2))
}catch(e){console.error(JSON.stringify({format:'starter-preview-result/v1',status:'environment-failed',error:e.message}));process.exitCode=1}
