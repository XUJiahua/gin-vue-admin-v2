// Public environment identity is separate from the private operator control state.
import { join } from 'node:path'
import { write } from './core.mjs'
export function datasetBrief(d){
 if(!d)return null
 const {passwords,ownerDSN,appDSN,...safe}=d
 return safe
}
export function idpBrief(d){
 if(!d)return null
 const {adminUsername,adminPassword,clientSecret,password,...safe}=d
 return safe
}
export function publicState(d){
 const {dataset,idp,retiredDatasets,...safe}=d
 return {...safe,dataset:datasetBrief(dataset),idp:idpBrief(idp),...(retiredDatasets?{retiredDatasets:retiredDatasets.map(datasetBrief)}:{})}
}
export async function saveState(d){
 d.updatedAt=new Date().toISOString()
 if(d.state!=='destroyed')await write(join(d.root,'private/control.json'),d)
 await write(join(d.root,'environment.json'),publicState(d))
}
