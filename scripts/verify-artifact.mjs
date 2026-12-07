#!/usr/bin/env node
import * as fs from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {parseArgs} from 'node:util'
import {loadArtifact} from './runtime-env/artifact.mjs'
const {values,positionals}=parseArgs({allowPositionals:true,options:{'restore-modes':{type:'boolean'}}})
if(positionals.length!==1)throw new Error('one manifest path required')
const artifact=await loadArtifact(positionals[0],{ignoreModes:values['restore-modes']})
if(values['restore-modes']){
 if(!artifact.manifest.modes)throw new Error('manifest has no file modes')
 for(const [name,mode] of Object.entries(artifact.manifest.modes))await fs.chmod(join(dirname(positionals[0]),name),mode)
}
await loadArtifact(positionals[0]);console.log(JSON.stringify({status:'passed',buildId:artifact.buildId,sourceCommit:artifact.source.commit,sourceHash:artifact.source.sourceHash,artifactSHA256:artifact.artifactSHA256}))
