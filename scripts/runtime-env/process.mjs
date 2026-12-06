import * as fs from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import { spawn } from 'node:child_process'
import { identity, alive, stopProcess, fail } from './core.mjs'
export async function startProcess(command,args,{env,cwd,log}) {
 const output=await fs.open(log,'wx',0o600)
 try {
  const child=spawn(process.execPath,[fileURLToPath(new URL('./process-host.mjs',import.meta.url)),command,...args],{env,cwd,detached:true,stdio:['ignore',output.fd,output.fd]})
  await new Promise((yes,no)=>{child.once('spawn',yes);child.once('error',no)})
  const owned=await identity(child.pid);if(!owned)fail('process exited before identity could be recorded')
  child.unref();return owned
 }finally{await output.close()}
}
export async function waitReady(process,probe){
 for(let n=0;n<240;n++){
  if(!await alive(process))fail('owned process exited before readiness')
  try{return await probe()}catch(e){if(n===239)throw e}
  await new Promise(r=>setTimeout(r,250))
 }
}
