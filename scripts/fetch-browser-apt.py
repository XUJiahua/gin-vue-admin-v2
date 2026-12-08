#!/usr/bin/env python3
# Source-owned finite recipe, adopted from this task operator preparation.
from pathlib import Path
import subprocess,os,json,hashlib,lzma,gzip,re,datetime,concurrent.futures,time
import argparse
parser=argparse.ArgumentParser(description='Fetch only finite signed public Noble NSS acceptance dependencies')
parser.add_argument('--directory',required=True)
parser.add_argument('--task',required=True)
args=parser.parse_args()
root=Path(args.directory).absolute();assert root.is_dir() and not root.is_symlink()
bundle=root/'bundle';bundle.mkdir(mode=0o700,exist_ok=False)
for name in ['metadata','packages','proof']: (bundle/name).mkdir(mode=0o700,exist_ok=True)
gpg_home=root/'gpg-home';gpg_home.mkdir(mode=0o700,exist_ok=True)
env=os.environ.copy()
for k in ['HTTP_PROXY','HTTPS_PROXY','ALL_PROXY','http_proxy','https_proxy','all_proxy']:env.pop(k,None)
env['NO_PROXY']='*';env['no_proxy']='*'
def fetch(url,path,max_size):
 t=time.monotonic();part=path.with_suffix(path.suffix+'.partial')
 result=subprocess.run(['curl','--fail','--location','--silent','--show-error','--retry','0','--connect-timeout','10','--max-time','60','--max-filesize',str(max_size),url,'-o',str(part)],env=env,capture_output=True)
 (root/(path.name+'.download.log')).write_bytes(result.stderr)
 if result.returncode: raise RuntimeError('official download failed: '+path.name+' exit'+str(result.returncode))
 assert part.stat().st_size<=max_size;part.replace(path);path.chmod(0o600)
 print(json.dumps({'downloaded':path.name,'bytes':path.stat().st_size,'seconds':round(time.monotonic()-t,2)}),flush=True)
 return hashlib.sha256(path.read_bytes()).hexdigest()
def metadata(suite,origin):
 dest=bundle/'metadata'/suite;dest.mkdir(mode=0o700,exist_ok=True)
 inrelease=dest/'InRelease';fetch(origin+'/dists/'+suite+'/InRelease',inrelease,1024*1024)
 release=dest/'Release'
 r=subprocess.run(['gpgv','--homedir',str(gpg_home),'--status-fd','1','--keyring',str(root/'ubuntu-archive-keyring.gpg'),'--output',str(release),str(inrelease)],capture_output=True)
 (dest/'signature-status.txt').write_bytes(r.stdout);(root/(suite+'.signature.log')).write_bytes(r.stderr)
 if r.returncode or b'[GNUPG:] VALIDSIG ' not in r.stdout: raise RuntimeError('signature rejected '+suite)
 entries={};inside=False
 for line in release.read_text().splitlines():
  if line=='SHA256:':inside=True;continue
  if inside:
   if not line.startswith(' '):break
   parts=line.split()
   if len(parts)==3:entries[parts[2]]={'sha256':parts[0],'size':int(parts[1])}
 name=next(x for x in ['main/binary-amd64/Packages.xz','main/binary-amd64/Packages.gz'] if x in entries)
 expected=entries[name];assert expected['size']<10*1024**2
 index=dest/Path(name).name;actual=fetch(origin+'/dists/'+suite+'/main/binary-amd64/by-hash/SHA256/'+expected['sha256'],index,10*1024**2)
 assert actual==expected['sha256'] and index.stat().st_size==expected['size']
 data=lzma.decompress(index.read_bytes()) if name.endswith('.xz') else gzip.decompress(index.read_bytes())
 assert len(data)<100*1024**2
 plain=entries['main/binary-amd64/Packages'];assert len(data)==plain['size'] and hashlib.sha256(data).hexdigest()==plain['sha256']
 packages={}
 for block in data.decode().split('\n\n'):
  fields={}
  for line in block.splitlines():
   if line and not line[0].isspace() and ': ' in line:
    k,v=line.split(': ',1);fields[k]=v
  if fields.get('Package') in ['libnss3-tools','libnss3','util-linux']:
   packages[fields['Package']]={k:fields.get(k) for k in ['Package','Version','Architecture','Filename','Size','SHA256','Depends']}
 return {'suite':suite,'origin':origin,'inReleaseSHA256':hashlib.sha256(inrelease.read_bytes()).hexdigest(),'signedIndex':expected,'uncompressedIndex':plain,'packages':packages}
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
 futures=[pool.submit(metadata,*row) for row in [('noble-updates','https://archive.ubuntu.com/ubuntu'),('noble-security','https://security.ubuntu.com/ubuntu')]]
 metas=[f.result() for f in futures]
chosen={}
for m in metas:
 for name,p in m['packages'].items():
  old=chosen.get(name)
  if old is None or subprocess.run(['dpkg','--compare-versions',p['Version'],'gt',old['package']['Version']]).returncode==0:chosen[name]={'package':p,'origin':m['origin'],'suite':m['suite']}
proof={'format':'starter-task-public-apt-bundle/v1','task':args.task,'createdAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'baseImage':'mcr.microsoft.com/playwright@sha256:cf0daee9b994042e011bc29f20cdff1a9f682a039b43fcd738f7d8a9d3bcd9d6','keyringSHA256':hashlib.sha256((root/'ubuntu-archive-keyring.gpg').read_bytes()).hexdigest(),'metadata':metas,'packages':[]}
assert chosen['libnss3']['package']['Version']==chosen['libnss3-tools']['package']['Version']=='2:3.98-1ubuntu0.3'
for name in ['libnss3','libnss3-tools']:
 item=chosen[name];p=item['package'];assert p['Architecture']=='amd64' and p['Filename'].startswith('pool/main/n/nss/')
 file=bundle/'packages'/Path(p['Filename']).name
 actual=fetch(item['origin']+'/'+p['Filename'],file,10*1024**2)
 assert actual==p['SHA256'] and file.stat().st_size==int(p['Size'])
 proof['packages'].append({**item,'localPath':'packages/'+file.name,'verifiedSHA256':actual})
(bundle/'ubuntu-archive-keyring.gpg').write_bytes((root/'ubuntu-archive-keyring.gpg').read_bytes())
p=bundle/'manifest.json';p.write_text(json.dumps(proof,indent=2)+'\n');p.chmod(0o600)
print(json.dumps({'status':'download-and-signature-verified','packages':[{'name':x['package']['Package'],'version':x['package']['Version'],'bytes':x['package']['Size']} for x in proof['packages']],'manifestSHA256':hashlib.sha256(p.read_bytes()).hexdigest()}),flush=True)
