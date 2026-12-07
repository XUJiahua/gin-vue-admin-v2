// The package entry uses the same environment owner as CI and standalone runner.
import { spawn,execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const args=process.argv.slice(2)
if(!args.includes('--suite'))args.unshift('--suite',process.env.STARTER_E2E_SUITE||'app')
if(!args.includes('--source')&&!args.includes('--artifact')&&!args.includes('--target'))args.push('--source',execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim())
const child=spawn(process.execPath,[fileURLToPath(new URL('../../scripts/test-e2e.mjs',import.meta.url)),...args],{cwd:root,stdio:'inherit'})
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>child.kill(signal))
child.once('error',()=>{process.exitCode=1})
child.once('exit',code=>{process.exitCode=code??1})
