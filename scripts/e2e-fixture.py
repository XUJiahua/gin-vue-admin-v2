"""Explicit roles-basic/v1 offline fixture for an allocated private Dataset."""
import argparse,hashlib,json,os,subprocess,uuid
from pathlib import Path
from starter_fixture import bootstrap_plan, CORE_MODULES
p=argparse.ArgumentParser();p.add_argument('--dataset',required=True);p.add_argument('--ctl',required=True);a=p.parse_args()
f=Path(a.dataset);d=json.loads(f.read_text());assert d['format']=='starter-dataset/v1' and d['fixtureVersion'] in ['roles-basic/v1','embedded-delivery/v1']
root=f.parent
assert root.name==d['datasetId'] and root.stat().st_mode&0o077==0
password=os.urandom(24).hex();env={**os.environ,'STARTER_DATABASE_DSN':d['ownerDSN'],'PREVIEW_FIXTURE_PASSWORD':password}
def ctl(*args):subprocess.run([a.ctl,*args],env=env,check=True,stdout=subprocess.DEVNULL)
def plan(name,value,command):
 path=root/(name+'.json');raw=(json.dumps(value,indent=2)+'\n').encode();path.write_bytes(raw);path.chmod(0o600)
 ctl(command.replace('-apply','-check'),'-plan',str(path))
 ctl(command,'-plan',str(path),'-plan-sha256',hashlib.sha256(raw).hexdigest(),*(['-password-env','PREVIEW_FIXTURE_PASSWORD'] if command=='account-apply' else []))
subjects={}
prefix='delivery.' if d['fixtureVersion']=='embedded-delivery/v1' else ''
for name in ['alice','reader','operator','delegate','ungranted']:
 uid=str(uuid.uuid4());subjects[name]='gva:'+uid
 plan(name,{'format':'starter-account-provision/v1','uuid':uid,'username':prefix+name,'nickname':name,'mode':'local-password'},'account-apply')
plan('access',bootstrap_plan('alpha',subjects['operator'],[{'subject':subjects['alice'],'readScope':'own','writeScope':'own'},{'subject':subjects['reader'],'readScope':'tenant','writeScope':'none'},{'subject':subjects['delegate'],'readScope':'own','writeScope':'own'}],CORE_MODULES,manager_subjects=[subjects['alice']]),'access-apply')
(root/'personas.json').write_text(json.dumps({'password':password,'subjects':subjects,'usernames':{name:prefix+name for name in subjects}}));(root/'personas.json').chmod(0o600)
