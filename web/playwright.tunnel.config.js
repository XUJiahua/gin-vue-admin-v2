import {defineConfig} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {tunnelProfile} from '../scripts/runtime-env/tunnel-profile.mjs'
const suite=process.env.STARTER_E2E_SUITE,profile=tunnelProfile(suite)
const target=JSON.parse(readFileSync(process.env.STARTER_E2E_TARGET,'utf8'))
if(target.mode!=='test'||target.state!=='ready'||target.targetKind!=='tunnel-topology'||target.fixture!==profile.fixture)throw Error('explicit owned tunnel profile artifact target required')
export default defineConfig({testDir:'./tests',projects:[{name:suite,testMatch:'**/'+suite+'.spec.js'}],workers:1,fullyParallel:false,retries:0,timeout:180000,use:{trace:'off',screenshot:'off',video:'off'}})
