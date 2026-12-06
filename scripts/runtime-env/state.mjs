// Public environment identity is separate from the private operator control state.
import { join } from 'node:path'
import { write,fail,privateRoot } from './core.mjs'
export function datasetBrief(d){
 if(!d)return null
 const {passwords,ownerDSN,appDSN,idp,...safe}=d
 return {...safe,...(idp?{idp:idpBrief(idp)}:{})}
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

export function datasetPrivate(d,name='control.json'){if(d.privatePath&&d.privatePath!==join(d.path,'private'))fail('Dataset private directory identity mismatch');return join(d.privatePath||d.path,d.privatePath?name:name==='control.json'?'dataset.json':name)}
export async function saveDataset(d){
 if(d.privatePath)await privateRoot(d.privatePath)
 await write(datasetPrivate(d),d)
 if(d.privatePath)await write(join(d.path,'dataset.json'),datasetBrief(d))
}
