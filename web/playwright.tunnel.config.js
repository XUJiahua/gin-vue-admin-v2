import {defineConfig} from '@playwright/test'
import {readFileSync} from 'node:fs'
const target=JSON.parse(readFileSync(process.env.STARTER_E2E_TARGET,'utf8'))
if(process.env.STARTER_E2E_SUITE!=='tunnel'||target.mode!=='test'||target.state!=='ready'||target.targetKind!=='tunnel-topology'||target.fixture!=='tunnel/v1')throw Error('explicit owned tunnel artifact target required')
export default defineConfig({testDir:'./tests',projects:[{name:'tunnel',testMatch:'**/tunnel.spec.js'}],workers:1,fullyParallel:false,retries:0,timeout:180000,use:{trace:'off',screenshot:'off',video:'off'}})
