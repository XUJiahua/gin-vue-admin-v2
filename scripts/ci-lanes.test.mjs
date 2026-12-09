import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,mkdirSync,symlinkSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {classify,eventRefs} from './ci-lanes.mjs'
import {inventory,requireAllNeeds} from './require-starter-gates.mjs'
test('real git changes and unsafe boundaries fail closed',()=>{
 const original=process.cwd(),dir=mkdtempSync(join(tmpdir(),'ci-lanes-'))
 const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim()
 try{
  process.chdir(dir);git('init','-q');git('config','user.email','ci@example.invalid');git('config','user.name','CI')
  writeFileSync('README.md','first\n');git('add','.');git('commit','-qm','base');const base=git('rev-parse','HEAD')
  function commit(){git('add','-A');git('commit','-qm','case');return git('rev-parse','HEAD')}
  writeFileSync('README.md','second\n');assert.equal(classify(base,commit()).lane,'docs')
  for(const path of ['scripts/ci-lanes.mjs','.github/workflows/test.yml','web/test.js','contracts/test.md','docs/unknown.md','pnpm-lock.yaml']){
   git('reset','--hard',base);mkdirSync(join(path,'..'),{recursive:true});writeFileSync(path,'x');assert.equal(classify(base,commit()).lane,'full',path)
  }
  git('reset','--hard',base);git('mv','README.md','moved.md');assert.equal(classify(base,commit()).lane,'full')
  git('reset','--hard',base);rmSync('README.md');assert.equal(classify(base,commit()).lane,'full')
  git('reset','--hard',base);rmSync('README.md');symlinkSync('target','README.md');assert.equal(classify(base,commit()).lane,'full')
  git('reset','--hard',base);writeFileSync('README.md',Buffer.from([255]));assert.equal(classify(base,commit()).lane,'full')
  git('reset','--hard',base);writeFileSync(Buffer.concat([Buffer.from(dir+'/'),Buffer.from([255])]),'x');assert.equal(classify(base,commit()).lane,'full')
  for(const bad of [undefined,'0'.repeat(40),'a'.repeat(40),'x'])assert.equal(classify(bad,base).lane,'full')
  assert.equal(classify(base,base).lane,'full')
 }finally{process.chdir(original);rmSync(dir,{recursive:true,force:true})}
})
test('event identity uses current base and never dispatch override',()=>{
 const p={pull_request:{base:{sha:'new-base'},head:{sha:'head'}},before:'before',inputs:{lane:'docs'}}
 assert.deepEqual(eventRefs('pull_request',p,'merge'),{base:'new-base',head:'head'})
 assert.deepEqual(eventRefs('push',p,'pushhead'),{base:'before',head:'pushhead'})
 assert.equal(eventRefs('workflow_dispatch',p,'head').base,null)
})
test('every active inventory rejects failed cancelled skipped missing and absent report',()=>{
 const all=['changes',...inventory.docs,...inventory.full]
 for(const lane of ['docs','full']){
  const active=['changes',...inventory[lane]],needs=Object.fromEntries(all.map(id=>[id,{result:active.includes(id)?'success':'skipped',...(id==='changes'?{outputs:{lane}}:{})}]))
  assert.deepEqual(requireAllNeeds(needs,lane),active)
  for(const id of active)for(const result of ['failure','cancelled','skipped',undefined])assert.throws(()=>requireAllNeeds({...needs,[id]:{result}},lane))
  for(const id of all){const missing={...needs};delete missing[id];assert.throws(()=>requireAllNeeds(missing,lane))}
  assert.throws(()=>requireAllNeeds({...needs,extra:{result:'success'}},lane));assert.throws(()=>requireAllNeeds({...needs,changes:{result:'success'}},lane))
  assert.throws(()=>requireAllNeeds(needs,'unknown'));assert.throws(()=>requireAllNeeds(needs));assert.throws(()=>requireAllNeeds(needs,''))
 }
})
test('real YAML graph and exact gate inventory agree; original acceptance commands retained',()=>{
 const wf=readFileSync('.github/workflows/ci.yaml','utf8'),jobs=wf.split('\njobs:\n')[1],names=[...jobs.matchAll(/^  ([\w-]+):$/gm)].map(m=>m[1]),expected=['changes',...inventory.docs,...inventory.full]
 assert.deepEqual(names.filter(n=>n!=='starter-gate').sort(),[...expected].sort())
 const gate=jobs.split('\n  starter-gate:')[1];assert.deepEqual(gate.match(/needs: \[([^\]]+)\]/)[1].split(',').map(x=>x.trim()).sort(),[...expected].sort())
 for(const id of inventory.full){const chunk=jobs.split(`  ${id}:\n`)[1].split(/^  [\w-]+:/m)[0];assert.match(chunk,/needs: .*changes/);assert.match(chunk,/if: needs.changes.outputs.lane == 'full'/)}
 for(const command of ['scripts/verify-default-experience.py','scripts/verify-delivery.py','scripts/verify-fresh-application.py','scripts/verify-fresh-runtime.py','scripts/verify-fresh-browser-retention.py','bash scripts/verify.sh','--suite module-quality','--suite module:stocktasks','STARTER_E2E_SUITE=oidc'])assert.ok(wf.includes(command),command)
 assert.equal((wf.match(/python3 scripts\/verify-fresh-application.py/g)||[]).length,1)
 const needsOf=id=>jobs.split(`  ${id}:\n`)[1].split(/^  [\w-]+:/m)[0].match(/needs: ([^\n]+)/)[1]
 for(const id of ['preview-manager','strict-tls','delivery','module-quality'])assert.equal(needsOf(id),'[changes, release]')
 for(const id of ['fresh-runtime','fresh-verify','fresh-postgres','fresh-dependencies','fresh-oidc','fresh-retention'])assert.equal(needsOf(id),'[changes, fresh-prepare]')
 for(const id of ['release','default-shape','fresh-prepare'])assert.equal(needsOf(id),'changes')
 assert.match(jobs.split('  fresh-prepare:\n')[1].split(/^  [\w-]+:/m)[0],/fetch-depth: 0/,'transport requires complete ancestry')
 for(const id of ['fresh-runtime','fresh-verify','fresh-oidc'])assert.match(jobs.split(`  ${id}:\n`)[1].split(/^  [\w-]+:/m)[0],/name: Independently require complete declared suite receipts\n        run: node scripts\/ci-suite-evidence.mjs/,'receipt guard must be a separate step outside stage stdin')
 const frozen=JSON.parse(readFileSync('plans/010-BASELINE.json','utf8'))
 for(const id of frozen.jobs.filter(id=>id!=='starter-gate'))assert.ok(inventory.full.includes(id),'original job retained: '+id)
 // Pin the entire trigger block: Draft opened already runs CI; Ready at the same SHA must not rerun it.
 assert.equal(wf.match(/^on:\n([\s\S]*?)(?=^\S)/m)[1].trimEnd(),[
  '  pull_request:',
  '    types: [opened, synchronize, reopened]',
  '  push:',
  '    branches: [main]',
  '  workflow_dispatch:',
 ].join('\n'))
 assert.doesNotMatch(wf,/paths-ignore|types:.*edited/)
})

test('unknown inventory format is rejected',()=>{const original=inventory.format;try{inventory.format='unknown';assert.throws(()=>requireAllNeeds({},'full'),/inventory/)}finally{inventory.format=original}})

// 008/main integration: assert the real producer-to-independent-guard seam,
// keeping original full10 fixture history separate from the current11/76.
test('full verification guard and parallel shape jobs preserve current 008 acceptance',()=>{
 const wf=readFileSync('.github/workflows/ci.yaml','utf8'),jobs=wf.split('\njobs:\n')[1]
 const chunk=id=>jobs.split(`  ${id}:\n`)[1].split(/^  [\w-]+:/m)[0]
 const required=['app','frontend-integration','presentation','product-experience','roles','workorders','admin-boundary','members','attachments','provisioning','customers']
 const verify=readFileSync('scripts/verify.sh','utf8'),produced=[...verify.matchAll(/corepack pnpm run test:e2e --suite ([\w,-]+)/g)].flatMap(m=>m[1].split(','))
 assert.deepEqual(produced,required)
 assert.deepEqual(chunk('fresh-verify').match(/ci-suite-evidence\.mjs[^\n]*--suite ([\w,-]+)/)[1].split(','),required)
 const frontend=chunk('frontend');assert.match(frontend,/STARTER_E2E_SUITE: 'product-experience'/)
 const shapes=chunk('default-shape')
 for(const command of ['python3 scripts/verify-default-experience.py --out "$RUNNER_TEMP/starter-default-product"','python3 scripts/verify-default-experience.py --module inventory --out "$RUNNER_TEMP/starter-noenum-product"','python3 scripts/verify-default-experience.py --columns-subset --out "$RUNNER_TEMP/starter-columns-subset-product"','python3 scripts/verify-default-experience.py --module fieldmatrix --out "$RUNNER_TEMP/starter-fieldmatrix-product"']){
  assert.ok(shapes.includes(command),command);assert.equal(wf.split(command).length-1,1,'exactly one shape producer')
 }
 assert.equal((shapes.match(/bash scripts\/ci-step.sh <<'STARTER_CI_STAGE'/g)||[]).length,5,'four shapes and unchanged-source stage use private stdin-isolated runner')
 for(const out of ['starter-default-product','starter-noenum-product','starter-columns-subset-product','starter-fieldmatrix-product']){
  assert.ok(shapes.includes('${{ runner.temp }}/'+out+'/report.json'))
  assert.ok(shapes.includes('${{ runner.temp }}/'+out+'/independent-verification.json'))
 }
 assert.doesNotMatch(chunk('delivery'),/verify-default-experience|--suite module-quality/,'independent parallel jobs own these checks')
})

test('CI image preparation is explicit and limited to suites that require cached runtime images',()=>{
 const wf=readFileSync('.github/workflows/ci.yaml','utf8'),jobs=wf.split('\njobs:\n')[1]
 const chunk=id=>jobs.split(`  ${id}:\n`)[1].split(/^  [\w-]+:/m)[0]
 const selections={keycloak:'oidc','strict-tls':'oidc-embedded','module-quality':'module-quality','default-shape':'module:qualitytasks,module:inventory,module:fieldmatrix','fresh-oidc':'oidc'}
 for(const [job,suites] of Object.entries(selections))assert.ok(chunk(job).includes('image-suites: '+suites),'explicit image preparation for '+job)
 const action=readFileSync('.github/actions/preview-setup/action.yml','utf8')
 assert.match(action,/STARTER_PREVIEW_IMAGE_SUITES: \$\{\{ inputs.image-suites \}\}/)
 assert.match(action,/if \[\[ -n "\$STARTER_PREVIEW_IMAGE_SUITES" \]\]; then setup_args\+=\(--suite "\$STARTER_PREVIEW_IMAGE_SUITES" --prepare-images\); fi/)
 assert.match(action,/node scripts\/preview-setup.mjs "\$\{setup_args\[@\]\}"/)
})
