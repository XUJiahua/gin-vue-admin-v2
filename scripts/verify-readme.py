#!/usr/bin/env python3
"""Replay documented development commands and original CRUD assertions with owned lifecycle."""
import argparse,hashlib,json,os,subprocess,urllib.request,urllib.error
from pathlib import Path
from starter_environment import Environment
ROOT=Path(__file__).resolve().parents[1]
def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--out',required=True);args=parser.parse_args()
    out=Path(args.out).absolute();out.mkdir(parents=True,exist_ok=False,mode=0o700)
    manager=Environment(out/'lifecycle')
    try:
        sha=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()
        worktree=manager.linked(ROOT,sha)
        target=manager.call('readme',worktree=worktree,commit=sha,runId=manager.run_id)
        d=manager.control(target);base=d['backendOrigin'];password=d['dataset']['passwords']['firstuser']
        def call(path,method='GET',body=None,token=''):
            request=urllib.request.Request(base+path,data=None if body is None else json.dumps(body).encode(),headers={'Content-Type':'application/json','x-token':token},method=method)
            with urllib.request.urlopen(request,timeout=10) as response:return json.load(response)
        result=call('/base/login','POST',{'username':'firstuser','password':password});assert result['code']==0,result
        assert result['data']['nextAction'] == 'changePassword'
        call('/starter/auth/change-password','POST',{'currentPassword':password,'newPassword':password+'-changed'},result['data']['token'])
        token=call('/base/login','POST',{'username':'firstuser','password':password+'-changed'})['data']['token']
        me=call('/starter/me',token=token)['data']
        tenant=call('/starter/platform/tenants','POST',{'displayName':'README example','initialOwnerAccountId':me['account']['id'],'reason':'documented online first tenant'},token)['data']
        assert tenant['id']=='readme-example',tenant
        path='/starter/tenants/'+tenant['id']+'/projects'
        created=call(path,'POST',{'title':'README project'},token)['data']
        updated=call(path+'/'+created['id'],'PATCH',{'title':'README updated','version':1},token)['data'];assert updated['version']==2
        assert len(call(path,token=token)['data'])==1
        call(path+'/'+created['id'],'DELETE',{'version':2},token);assert call(path,token=token)['data']==[]
        with urllib.request.urlopen(d['origins']['local'],timeout=10) as response:
            html=response.read();assert response.status==200 and b'/@vite/client' in html
        report={'format':'starter-readme-verification/v2','status':'passed','layer':'documentation-dev-fixture','commit':sha,'sourceHash':d['source']['sourceHash'],'instanceId':d['instanceId'],'datasetId':d['dataset']['datasetId'],'fixture':{'version':d['dataset']['fixtureVersion'],'codeSHA256':d['dataset']['fixtureCodeSHA256'],'planHashes':d['dataset']['planHashes']},'backendBinarySHA256':d['backendBinarySHA256'],'readiness':{'backendCommand':'(cd server && go run ./cmd/starterdev)','backendOrigin':base,'frontendCommand':'documented Vite block with explicit test port override','frontendOrigin':d['origins']['local'],'listenerProofs':d['listenerProofs']},'checks':['exact committed source snapshot; source checkout unmodified','original README install/init setup; required first password rotation and online tenant creation executed','privileged third block checked but never run by manager','documented starterdev and Vite commands with owned group/socket identity, real JSON API and JS probes','password login and versioned project create/read/update/delete'],'limits':['synthetic local SQLite development fixture; embedded production is a separate suite','no host privilege/trust/DNS changes','human browser review separate']}
        file=out/'report.json';file.write_text(json.dumps(report,indent=2)+'\n');file.chmod(0o600);print(file)
    finally:manager.close()
if __name__=='__main__':main()
