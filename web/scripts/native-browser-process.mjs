// Local native browser fixture only; never signals or mutates process state.
import {readFile} from 'node:fs/promises'
export async function nativeBrowserProcessGone(pid,readStat=()=>readFile('/proc/'+pid+'/stat','utf8')){
 if(!Number.isSafeInteger(pid)||pid<=0)throw new Error('native browser process identity malformed')
 try{
  const raw=await readStat()
  const fields=raw.slice(raw.lastIndexOf(')')+2).trim().split(/\s+/)
  if(!raw.startsWith(pid+' (')||raw.lastIndexOf(')')<0||fields.length<20||!/^\d+$/.test(fields[19]))throw new Error('native browser process identity malformed')
  return false
 }catch(error){
  if(error?.code==='ENOENT')return true
  throw new Error('native browser process state unavailable; fixture retained')
 }
}
