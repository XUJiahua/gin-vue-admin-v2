// Finite acceptance-only pool; no daemon mutation or caller CIDR override.
import * as fs from 'node:fs/promises'
import {run,hash,fail} from './core.mjs'

function range(cidr){
 const match=/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/.exec(cidr)
 if(!match)fail('invalid IPv4 network inventory')
 const parts=match.slice(1,5).map(Number),prefix=Number(match[5])
 if(parts.some(n=>n>255)||prefix>32)fail('invalid IPv4 network inventory')
 const n=parts.reduce((v,p)=>v*256+p,0),size=2**(32-prefix),lo=Math.floor(n/size)*size
 return [lo,lo+size-1]
}
export function overlaps(a,b){const [al,ah]=range(a),[bl,bh]=range(b);return al<=bh&&bl<=ah}
export function routeSubnets(raw){
 return raw.trim().split('\n').slice(1).flatMap(line=>{
  const fields=line.trim().split(/\s+/)
  if(fields.length<8||!/^\w+$/.test(fields[0])||![fields[1],fields[7]].every(s=>/^[a-f0-9]{8}$/i.test(s)))fail('invalid host IPv4 route inventory')
  const bits=fields[7].match(/../g).reverse().map(s=>parseInt(s,16).toString(2).padStart(8,'0')).join('')
  if(!/^1*0*$/.test(bits))fail('noncontiguous host IPv4 route mask')
  const prefix=bits.indexOf('0')===-1?32:bits.indexOf('0')
  if(!prefix)return [] // The ordinary default route does not reserve all RFC1918.
  const ip=fields[1].match(/../g).reverse().map(s=>parseInt(s,16)).join('.')
  return [ip+'/'+prefix]
 })
}
export function selectSubnet(allocation,occupied){
 if(!/^[a-f0-9-]{36}$/.test(allocation)||!Array.isArray(occupied))fail('owned allocation/network inventory required')
 const start=parseInt(hash(allocation).slice(0,2),16)
 for(let offset=0;offset<256;offset++){const candidate='10.203.'+((start+offset)%256)+'.0/24';if(!occupied.some(cidr=>overlaps(candidate,cidr)))return candidate}
 fail('finite tunnel subnet pool exhausted; operator resource required')
}
export async function chooseTunnelSubnet(allocation){
 const ids=(await run('docker',['network','ls','--no-trunc','-q'])).toString().trim().split(/\s+/).filter(Boolean)
 if(ids.some(id=>!/^[a-f0-9]{64}$/.test(id)))fail('invalid Docker network identity inventory')
 const networks=ids.length?JSON.parse(await run('docker',['network','inspect',...ids])):[],occupied=[]
 if(!Array.isArray(networks)||networks.length!==ids.length)fail('incomplete Docker network inventory')
 for(const network of networks)for(const item of network.IPAM?.Config||[]){if(typeof item.Subnet!=='string')fail('missing Docker network CIDR');if(!item.Subnet.includes(':')){range(item.Subnet);occupied.push(item.Subnet)}}
 const routes=routeSubnets(await fs.readFile('/proc/net/route','utf8'))
 return {subnet:selectSubnet(allocation,[...occupied,...routes]),pool:'10.203.0.0/16',dockerNetworks:networks.length,nonDefaultRoutes:routes.length,inventorySHA256:hash(JSON.stringify({occupied,routes}))}
}
