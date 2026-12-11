import {datasetPrivate} from './state.mjs'
// Offline test operator only. No HTTP control route and no application import.
import * as fs from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {Environment} from './environment.mjs'
import {json,fail,run} from './core.mjs'
import {inspectDataset} from './dataset.mjs'
export async function changeLiveAccount(path,subject,enabled){
 if(!/^[a-f0-9-]{36}$/.test(subject)||![1,2].includes(enabled))fail('invalid account fixture action')
 const state=await json(path)
 if(state.format==='starter-account-test-state/v1'){
  const manager=new Environment(),d=await manager.select(state.instanceId)
  if(d.mode!=='test'||d.managerId!==state.managerId||d.allocationId!==state.allocationId||d.dataset.datasetId!==state.datasetId)fail('account fixture allocation mismatch')
  const personas=await json(datasetPrivate(d.dataset,'personas.json'));if(personas.subjects.bob!=='gva:'+subject)fail('account fixture may change only its exact Bob persona')
  await inspectDataset(d.dataset)
  const changed=(await run('docker',['exec','-i',d.dataset.containerId,'psql','-X','-U','operator','-d','business','-At','-v','ON_ERROR_STOP=1'],{input:`WITH changed AS (UPDATE starter_accounts SET enabled=${enabled === 1 ? 'TRUE' : 'FALSE'}, version=version+1 WHERE id='${subject}' RETURNING id) SELECT count(*) FROM changed;`})).toString().trim()
  if(changed!=='1')fail('account fixture changed unexpected row count')
 }else {
  execFileSync('python3',['-c',`import pathlib,sqlite3,sys
root=pathlib.Path(sys.argv[1]);path=pathlib.Path(sys.argv[2])
assert root.name.startswith('starter-browser-') and path==root/'fixture.sqlite'
with sqlite3.connect(path) as db:
 db.execute('PRAGMA foreign_keys=ON')
 changed=db.execute('UPDATE starter_accounts SET enabled=?, version=version+1 WHERE id=?',(int(sys.argv[4])==1,sys.argv[3]))
 assert changed.rowcount==1
`,state.root,state.dsn,subject,String(enabled)])
 }
}
