#!/usr/bin/env node
import {execFileSync} from 'node:child_process'
import {readFileSync,appendFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{maxBuffer:16*1024*1024})
export const docsPaths=['README.md','docs/starter/ci-throughput.md','docs/starter/handoff.md']
export function classify(base,head){
 if(!/^[a-f0-9]{40}$/.test(base)||/^0+$/.test(base)||!/^[a-f0-9]{40}$/.test(head))return {lane:'full',reason:'invalid base/head'}
 try{
  git('cat-file','-e',base+'^{commit}');git('cat-file','-e',head+'^{commit}')
  const raw=git('diff','--raw','-z','--no-renames',base,head),text=new TextDecoder('utf-8',{fatal:true}).decode(raw),tokens=text.split('\0');tokens.pop()
  const files=[]
  for(let i=0;i<tokens.length;i+=2){
   const m=/^:(\d{6}) (\d{6}) [a-f0-9]+ [a-f0-9]+ ([AM])$/.exec(tokens[i]),path=tokens[i+1]
   if(!m||!['000000','100644'].includes(m[1])||m[2]!=='100644'||!docsPaths.includes(path))return {lane:'full',reason:'non-whitelisted change'}
   // Decode content too: binary/invalid UTF8 is never documentation validation.
   const body=new TextDecoder('utf-8',{fatal:true}).decode(git('show',head+':'+path));if(body.includes('\0'))throw Error('binary document')
   files.push(path)
  }
  return files.length?{lane:'docs',reason:'verified ordinary documentation diff',files}:{lane:'full',reason:'empty diff'}
 }catch{return {lane:'full',reason:'classification unavailable'}}
}
export function eventRefs(event,payload,sha){
 if(event==='pull_request')return {base:payload.pull_request?.base?.sha,head:payload.pull_request?.head?.sha}
 if(event==='push')return {base:payload.before,head:sha}
 return {base:null,head:sha}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const payload=JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH,'utf8')),refs=eventRefs(process.env.GITHUB_EVENT_NAME,payload,process.env.GITHUB_SHA)
 const result={format:'starter-ci-lane/v1',event:process.env.GITHUB_EVENT_NAME,...refs,...classify(refs.base,refs.head)}
 if(process.argv.includes('--docs-check')){
  if(result.lane!=='docs')throw Error('documentation lane could not be independently verified')
  git('diff','--check',refs.base,refs.head)
 }
 console.log(JSON.stringify(result))
 if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,`lane=${result.lane}\n`)
 if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,`CI lane: **${result.lane}** (${result.reason}). ${result.lane==='docs'?'Business verification is not executed.':'Complete verification required.'}\n`)
}
