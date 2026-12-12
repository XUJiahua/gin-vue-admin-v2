// Acceptance calls the current audited governance HTTP surface. No old access
// namespace revisions, Manager/profile privileges or private permission writes.
export async function changeTunnelRole(admin,key,remove,restoreRange='own'){
 return admin.page.evaluate(async({key,remove,restoreRange})=>{
  const root='/api/starter/tenants/alpha',request=async(path,method='GET',body)=>{const r=await fetch(root+path,{method,headers:{'x-token':localStorage.getItem('token')||''},...(body?{headers:{'Content-Type':'application/json','x-token':localStorage.getItem('token')||''},body:JSON.stringify(body)}:{})});return {status:r.status,body:await r.json()}}
  const listed=await request('/roles');if(listed.status!==200)return {stage:'list',status:listed.status}
  const row=listed.body.data.find(role=>role.name==='Business alice');if(!row)return {stage:'role missing',status:0}
  const input={name:row.name,description:row.description,enabled:row.enabled,version:row.version,permissions:{...row.permissions},reason:'Explicit live tunnel acceptance role change'}
  if(remove)delete input.permissions[key];else input.permissions[key]=restoreRange
  const preview=await request('/role-preview','POST',{id:row.id,...input});if(preview.status!==200)return {stage:'preview',status:preview.status}
  const applied=await request('/roles/'+row.id,'PATCH',input);return {stage:'apply',status:applied.status}
 },{key,remove,restoreRange})
}
