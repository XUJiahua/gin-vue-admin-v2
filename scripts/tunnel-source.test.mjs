import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {run,hash} from './runtime-env/core.mjs'
import {fingerprint} from './runtime-env/source.mjs'
import {verifyTunnelSource,tunnelFixtureFiles} from './runtime-env/tunnel-source.mjs'
test('flat-artifact fixture source rejects wrong Source missing changed bytes modes and symlinks before resources',async t=>{
 const root=await fs.mkdtemp(join(tmpdir(),'starter-tunnel-source-'));t.after(()=>fs.rm(root,{recursive:true}));const checkout=join(root,'pinned-checkout'),release=join(root,'flat-release');await fs.mkdir(checkout);await fs.mkdir(release)
 for(const args of [['init','-q'],['config','user.name','Fixture'],['config','user.email','fixture@example.invalid']])await run('git',args,{cwd:checkout})
 for(const name of tunnelFixtureFiles){const file=join(checkout,name);await fs.mkdir(join(file,'..'),{recursive:true});await fs.writeFile(file,'finite fixture '+name,{mode:0o644});await fs.chmod(file,0o644)}
 await run('git',['add','.'],{cwd:checkout});await run('git',['commit','-qm','finite fixture'],{cwd:checkout})
 const source={format:'starter-source/v1',commit:(await run('git',['rev-parse','HEAD'],{cwd:checkout})).toString().trim(),...await fingerprint(checkout)}
 await fs.writeFile(join(release,'manifest.json'),JSON.stringify({source}));assert.equal(await fs.stat(join(root,'source')).then(()=>true,()=>false),false)
 assert.equal((await verifyTunnelSource(checkout,source)).sourceHash,source.sourceHash)
 await assert.rejects(verifyTunnelSource(checkout,{...source,commit:'0'.repeat(40)}),/Source commit/)
 const file=join(checkout,tunnelFixtureFiles[0]),original=await fs.readFile(file)
 await fs.appendFile(file,' changed');await assert.rejects(verifyTunnelSource(checkout,source));await fs.writeFile(file,original)
 await fs.chmod(file,0o600);await assert.rejects(verifyTunnelSource(checkout,source),/bytes changed/);await fs.chmod(file,0o644)
 await fs.unlink(file);await assert.rejects(verifyTunnelSource(checkout,source));await fs.writeFile(file,original,{mode:0o644});await fs.chmod(file,0o644)
 const link=join(root,'linked-checkout');await fs.symlink(checkout,link);await assert.rejects(verifyTunnelSource(link,source),/ordinary checkout/)
 const files=source.files.slice(1);await assert.rejects(verifyTunnelSource(checkout,{...source,files,sourceHash:hash(JSON.stringify(files))}),/required finite/)
})
