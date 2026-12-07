import {datasetPrivate} from './state.mjs'
import { join } from 'node:path'
import { json,fail } from './core.mjs'
// Fixture sample data enters through the real least-privilege app and transaction audit.
export async function prepareEmbeddedSamples(d){
 if(d.mode!=='test'||d.fixture!=='embedded-delivery')fail('sample mutations require dedicated embedded test Dataset')
 const personas=await json(datasetPrivate(d.dataset,'personas.json'))
 const login=await fetch(d.origins.local+'/api/base/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:personas.usernames.alice,password:personas.password})})
 const token=(await login.json()).data?.token;if(!token)fail('real embedded fixture login failed')
 const headers={'x-token':token,'Content-Type':'application/json'}
 const customer=await fetch(d.origins.local+'/api/starter/tenants/alpha/customers',{method:'POST',headers,body:JSON.stringify({name:'Restore customer',phone:'private-contact-ci'})})
 if(customer.status!==200||(await customer.json()).code!==0)fail('embedded fixture real customer mutation failed')
 const form=new FormData();form.set('file',new Blob(['private-attachment-ci\n'],{type:'application/octet-stream'}),'restore-ci.txt')
 const blob=await fetch(d.origins.local+'/api/starter/tenants/alpha/attachments',{method:'POST',headers:{'x-token':token},body:form})
 if(blob.status!==200||(await blob.json()).code!==0)fail('embedded fixture real blob mutation failed')
 return {personasFile:datasetPrivate(d.dataset,'personas.json'),networkMode:'live',samples:['Restore customer','restore-ci.txt']}
}
