"""Explicit roles-basic/v1 offline fixture for an allocated private Dataset."""
import argparse,hashlib,json,os,subprocess,uuid
from pathlib import Path
from starter_fixture import bootstrap_plan, CORE_MODULES
p=argparse.ArgumentParser();p.add_argument('--dataset',required=True);p.add_argument('--ctl',required=True);a=p.parse_args()
f=Path(a.dataset);d=json.loads(f.read_text());assert d['format']=='starter-dataset/v1'
module=d['fixtureVersion'][7:-3] if d['fixtureVersion'].startswith('module:') and d['fixtureVersion'].endswith('/v1') else None
assert module or d['fixtureVersion'] in ['roles-basic/v1','embedded-delivery/v1','oidc-strict/v1']
recipe=json.loads((Path(a.ctl).parent/'module-fixtures.json').read_text())[module] if module else None
if module:assert __import__('re').fullmatch('[a-z][a-z0-9]{1,30}',module) and recipe['module']==module and recipe['recipe']=='crud-role-matrix/v1'
root=Path(d['path']);plans=Path(d.get('privatePath',d['path']))
assert f.parent==plans and root.name==d['datasetId'] and root.stat().st_mode&0o077==0
password=os.urandom(24).hex();env={**os.environ,'STARTER_DATABASE_DSN':d['ownerDSN'],'PREVIEW_FIXTURE_PASSWORD':password}
def ctl(*args):subprocess.run([a.ctl,*args],env=env,check=True,stdout=subprocess.DEVNULL)
def plan(name,value,command):
 path=plans/(name+'.json');raw=(json.dumps(value,indent=2)+'\n').encode();path.write_bytes(raw);path.chmod(0o600)
 ctl(command.replace('-apply','-check'),'-plan',str(path))
 ctl(command,'-plan',str(path),'-plan-sha256',hashlib.sha256(raw).hexdigest(),*(['-password-env','PREVIEW_FIXTURE_PASSWORD'] if command=='account-apply' and value['mode']=='local-password' else []))
subjects={}
strict=d['fixtureVersion']=='oidc-strict/v1'
prefix='module.' if module else 'delivery.' if d['fixtureVersion']=='embedded-delivery/v1' else ''
names=['alice','bob','reader','operator','newmember','manager','oidc-unbound'] if strict else ['alice','bob','reader','writer','operator','manager'] if module else ['alice','reader','operator','delegate','ungranted']
usernames={name:('local.bob' if strict and name=='bob' else prefix+name) for name in names}
for name in names:
 uid='00000000-0000-0000-0000-000000000010' if strict and name=='newmember' else str(uuid.uuid4());subjects[name]='gva:'+uid
 plan(name,{'format':'starter-account-provision/v1','uuid':uid,'username':usernames[name],'nickname':name,'mode':'external-only' if strict and name=='alice' else 'local-password'},'account-apply')
if strict:
 members=[{'subject':subjects[name],'readScope':read,'writeScope':write} for name,read,write in [('alice','own','own'),('bob','own','own'),('reader','tenant','none'),('manager','none','none')]]
 plan('access',bootstrap_plan('alpha',subjects['operator'],members,CORE_MODULES,manager_subjects=[subjects['alice'],subjects['manager']]),'access-apply')
 plan('beta-access',bootstrap_plan('beta',subjects['operator'],[{'subject':subjects['alice'],'readScope':'own','writeScope':'own'}],CORE_MODULES,manager_subjects=[subjects['alice']]),'access-apply')
 platform=bootstrap_plan('',subjects['operator'],[],[])
 platform['bindings'].append({'subject':subjects['alice'],'setHash':__import__('starter_fixture').EMPTY_SET,'items':[{'roleId':platform['roles'][0]['id'],'enabled':True}]})
 plan('platform-access',platform,'access-apply')
elif module:
 for tenant in ['alpha','beta']:
  members=[{'subject':subjects[name],'readScope':read,'writeScope':write} for name,read,write in [('alice','own','own'),('bob','own','own'),('reader','tenant','none'),('writer','none','own'),('manager','none','none')]]
  value=bootstrap_plan(tenant,subjects['operator'],members,CORE_MODULES+[module],manager_subjects=[subjects['manager']])
  value['profiles'][0]['grants'].update(recipe.get('delegation',{}))
  plan(tenant+'-access',value,'access-apply')
else:
 plan('access',bootstrap_plan('alpha',subjects['operator'],[{'subject':subjects['alice'],'readScope':'own','writeScope':'own'},{'subject':subjects['reader'],'readScope':'tenant','writeScope':'none'},{'subject':subjects['delegate'],'readScope':'own','writeScope':'own'}],CORE_MODULES,manager_subjects=[subjects['alice']]),'access-apply')
(plans/'personas.json').write_text(json.dumps({'password':password,'subjects':subjects,'usernames':usernames}));(plans/'personas.json').chmod(0o600)
