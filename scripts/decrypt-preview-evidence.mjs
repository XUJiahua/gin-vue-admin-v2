#!/usr/bin/env node
// Operator only: decrypt to a new0700 directory with an opaque portable file map, never restore arbitrary paths.
import * as fs from 'node:fs/promises'
import {createReadStream,createWriteStream} from 'node:fs'
import {resolve,join} from 'node:path'
import {parseArgs} from 'node:util'
import {createPrivateKey,createPublicKey,privateDecrypt,createDecipheriv} from 'node:crypto'
import {pipeline} from 'node:stream/promises'
import {hash,json,run,privateRoot,fail} from './runtime-env/core.mjs'
const {values}=parseArgs({options:{bundle:{type:'string'},key:{type:'string'},out:{type:'string'}}}),bundle=resolve(values.bundle),keyPath=resolve(values.key),out=resolve(values.out),stat=await fs.lstat(keyPath)
if(stat.isSymbolicLink()||!stat.isFile()||stat.uid!==process.getuid()||(stat.mode&0o077))fail('operator private key must be an owned0600 ordinary file')
if(await fs.lstat(out).then(()=>true,()=>false))fail('decryption requires a new private output path')
const header=await json(join(bundle,'envelope.json')),key=createPrivateKey(await fs.readFile(keyPath)),recipientSHA256=hash(createPublicKey(key).export({type:'spki',format:'der'}))
if(header.format!=='starter-encrypted-diagnostics/v1'||header.recipientSHA256!==recipientSHA256||hash(await fs.readFile(join(bundle,'private-evidence.aesgcm')))!==header.ciphertextSHA256)fail('private evidence identity/ciphertext mismatch')
const {iv,tag,wrappedKey,ciphertextSHA256,files,plaintextManifestSHA256,...aad}=header,secret=privateDecrypt({key,oaepHash:'sha256'},Buffer.from(wrappedKey,'base64')),cipher=createDecipheriv('aes-256-gcm',secret,Buffer.from(iv,'base64'));cipher.setAAD(Buffer.from(JSON.stringify(aad)));cipher.setAuthTag(Buffer.from(tag,'base64'))
await fs.mkdir(out,{mode:0o700});const archive=join(out,'private.tar.gz')
try{await pipeline(createReadStream(join(bundle,'private-evidence.aesgcm')),cipher,createWriteStream(archive,{mode:0o600,flags:'wx'}))}finally{secret.fill(0)}
await run('python3',['-c',`import tarfile,sys,re,pathlib,json,hashlib,os
root=pathlib.Path(sys.argv[1]);archive=tarfile.open(root/'private.tar.gz')
for item in archive.getmembers():
 if not ((item.isfile() and (item.name=='manifest.json' or re.fullmatch(r'files/[a-f0-9]{64}\\.bin',item.name))) or (item.isdir() and item.name=='files')):raise RuntimeError('unsafe private archive member')
 if item.size>128*1024**2:raise RuntimeError('oversized private archive member')
archive.extractall(root,filter='data')
manifest=json.loads((root/'manifest.json').read_text())
if hashlib.sha256((root/'manifest.json').read_bytes()).hexdigest()!=sys.argv[2]:raise RuntimeError('private manifest hash mismatch')
for entry in manifest['entries']:
 if not re.fullmatch(r'files/[a-f0-9]{64}\\.bin',entry['entry']):raise RuntimeError('unsafe opaque entry')
 path=root/entry['entry'];raw=path.read_bytes()
 if len(raw)!=entry['bytes'] or hashlib.sha256(raw).hexdigest()!=entry['sha256']:raise RuntimeError('private diagnostic hash mismatch')
 path.chmod(0o600)
(root/'manifest.json').chmod(0o600);(root/'files').chmod(0o700)
`,out,plaintextManifestSHA256])
await fs.rm(archive);await privateRoot(out);console.log(JSON.stringify({status:'decrypted',out,sourceCommit:header.sourceCommit,runId:header.runId,event:header.event,job:header.job,files,recipientSHA256}))
