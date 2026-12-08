// Local native browser fixture only; never signals or mutates process state.
import {readFile} from 'node:fs/promises'
export async function nativeBrowserProcessGone(pid,readStat=()=>readFile('/proc/'+pid+'/stat','utf8')){
 try{
  const raw=await readStat()
  const fields=raw.slice(raw.lastIndexOf(')')+2).trim().split(/\s+/)
  if(!Number.isSafeInteger(pid)||pid<=0||!raw.startsWith(pid+' (')||raw.lastIndexOf(')')<0||fields.length<20||!/^\d+$/.test(fields[19]))throw new Error('native browser process identity malformed')
  return false
 }catch{return true}
}
