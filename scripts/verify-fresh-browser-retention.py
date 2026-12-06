#!/usr/bin/env python3
"""A separate test-only fresh assertion failure; outer retention PASS never changes inner FAILED."""
import argparse,hashlib,json,os,subprocess,sys,uuid,zipfile,stat
from pathlib import Path
from starter_environment import Environment,private_directory

ROOT=Path(__file__).resolve().parents[1]
def put(path,value):
    with path.open('xb') as output:
        os.fchmod(output.fileno(),0o600);output.write((json.dumps(value,indent=2)+'\n').encode())
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def run(args,cwd=None):
    r=subprocess.run(args,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
    if r.returncode:raise RuntimeError(str(args[:2])+': '+r.stdout.decode()[-4000:])
    return r.stdout.decode().strip()
def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--fixture',required=True);args=parser.parse_args()
    source=json.loads((Path(args.fixture)/'report.json').read_text())
    family=private_directory(Path(os.environ['STARTER_PREVIEW_HOME'])/'retention-controls')
    directory=family/str(uuid.uuid4());manager=Environment(directory)
    result={'format':'starter-fresh-retention-control/v1','scope':'test-only-deliberate-fresh-browser-assertion','controllerCommit':run(['git','rev-parse','HEAD'],ROOT),'foundationCommit':source['foundationCommit'],'normalFreshSource':source['applicationCommit'],'status':'failed'}
    try:
        release=Path(source['release']);artifact=json.loads((release/'manifest.json').read_text())
        worktree=Path(manager.linked(Path(source['application']),artifact['revision'],release/'manifest.json'))
        file=worktree/'web/tests/fresh-application.spec.js';original=file.read_text();trigger='  await login(page)\n'
        assert original.count(trigger)>=1
        marker='fresh-retention-deliberate-assertion-failure'
        insertion="""  const health = await page.request.get('/readyz')
  expect(health.status()).toBe(200)
  await test.info().attach('fresh-retention-health', { body: Buffer.from(JSON.stringify({ readyStatus: health.status(), page: page.url(), heading: '工作台' })), contentType: 'application/json' })
  await page.screenshot({ path: test.info().outputPath('fresh-retention-health.png') })
  await expect(page.getByRole('heading', { name: 'fresh-retention-deliberate-assertion-failure', exact: true })).toBeVisible({ timeout: 1000 })
"""
        file.write_text(original.replace(trigger,trigger+insertion,1))
        patch=run(['git','diff','--','web/tests/fresh-application.spec.js'],worktree)
        with (directory/'variant.patch').open('xb') as output:os.fchmod(output.fileno(),0o600);output.write(patch.encode())
        run(['git','add','web/tests/fresh-application.spec.js'],worktree)
        run(['git','-c','core.hooksPath=/dev/null','-c','user.name=Starter retention fixture','-c','user.email=starter-fixture@example.invalid','commit','-m','fixture: deliberate fresh browser retention failure'],worktree)
        variant=run(['git','rev-parse','HEAD'],worktree);built=manager.call('build',worktree=str(worktree))
        fixture=private_directory(directory/'fixture')
        put(fixture/'report.json',{**source,'application':str(worktree),'applicationCommit':variant,'release':str(Path(built['manifestPath']).parent),'sourceHash':built['source']['sourceHash'],'buildId':built['buildId'],'artifactSHA256':built['artifactSHA256'],'control':'test-only expected browser assertion failure, not normal acceptance'})
        result.update(variantSource=variant,sourceHash=built['source']['sourceHash'],buildId=built['buildId'],artifactSHA256=built['artifactSHA256'],patchSHA256=digest(directory/'variant.patch'))
        completed=subprocess.run([sys.executable,str(ROOT/'scripts/verify-fresh-runtime.py'),'--fixture',str(fixture)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
        with (directory/'runner.log').open('xb') as output:os.fchmod(output.fileno(),0o600);output.write(completed.stdout)
        assert completed.returncode!=0,'deliberate assertion must remain a nonzero normal fresh verification'
        summary=fixture/'runtime-lifecycle/browser/result.json';inner=json.loads(summary.read_text());evidence=Path(inner['ownedEvidence'])
        assert evidence.parent.parent==Path(os.environ['STARTER_PREVIEW_HOME'])/'oracles' and evidence.parent.name.startswith('fresh-runtime-')
        assert inner['status']=='failed' and inner['cleanup']=='success' and inner['exitCode']==1
        assert inner['source']['commit']==variant and inner['buildId']==built['buildId'] and inner['source']['sourceHash']==built['source']['sourceHash']
        raw=evidence/'raw-result.json';assert digest(raw)==inner['rawSHA256'];body=json.loads(raw.read_text())
        cases=[]
        def cases_from(suite):
            for spec in suite.get('specs',[]):
                for test in spec.get('tests',[]):cases.append((spec,test))
            for child in suite.get('suites',[]):cases_from(child)
        cases_from(body);assert len(cases)==4
        failed=[(s,t) for s,t in cases if t['results'][0]['status']=='failed'];assert len(failed)==1 and all(len(t['results'])==1 for _,t in cases)
        assert failed[0][0]['title']=='fresh embedded application discovers generated module and performs domain command'
        assert marker in json.dumps(failed[0][1])
        health=[a for a in failed[0][1]['results'][0]['attachments'] if a['name']=='fresh-retention-health'];assert len(health)==1
        import base64
        assert isinstance(health[0].get('body'),str),'health receipt must be original embedded report bytes, never an external path'
        receipt=json.loads(base64.b64decode(health[0]['body'],validate=True))
        assert receipt['readyStatus']==200 and receipt['heading']=='工作台'
        cleanup=json.loads((fixture/'runtime-lifecycle/cleanup-result.json').read_text());assert cleanup['status']=='success'
        state=Path(os.environ['STARTER_PREVIEW_HOME'])/'instances'/inner['instanceId'];descriptor=json.loads((state/'environment.json').read_text())
        assert descriptor['state']=='destroyed' and not (state/'private').exists() and not (evidence.parent/'personas.json').exists()
        assert 'passwords' not in descriptor['dataset']
        traces=list(evidence.rglob('trace.zip'));screens=list(evidence.rglob('fresh-retention-health.png'));assert len(traces)==1 and len(screens)==1
        with zipfile.ZipFile(traces[0]) as archive:assert any(name.endswith('.trace') for name in archive.namelist())
        assert screens[0].read_bytes().startswith(b'\x89PNG\r\n\x1a\n')
        files=[]
        for path in [evidence,*evidence.rglob('*')]:
            info=path.lstat();assert path.resolve()==path and info.st_uid==os.getuid() and not stat.S_ISLNK(info.st_mode)
            assert info.st_mode&0o777==(0o700 if path.is_dir() else 0o600)
            if path.is_file():files.append({'path':str(path),'sha256':digest(path),'bytes':info.st_size})
        assert (evidence/'failure.log').stat().st_size>0
        logs=descriptor.get('runtimeLogEvidence',[]);assert logs
        for log in logs:assert digest(Path(log['file']))==log['sha256']
        result.update(status='passed',innerStatus=inner['status'],innerExitCode=inner['exitCode'],innerCleanup=inner['cleanup'],targetCleanup=cleanup['status'],runId=inner['runId'],attemptId=inner['attemptId'],instanceId=inner['instanceId'],datasetId=inner['datasetId'],rawSHA256=inner['rawSHA256'],ownedEvidence=str(evidence),summary=str(summary),health=receipt,failedCaseId=inner['cases'][0]['caseId'],files=files,traces=[{'path':str(p),'sha256':digest(p)} for p in traces],screenshots=[{'path':str(p),'sha256':digest(p)} for p in screens],serviceLogs=logs,credentialDirectoryDeleted=True,personasDeleted=True,controlCaseCount=4,normalDenominatorUnchanged=True)
    except Exception as error:
        result['error']=str(error)
        import traceback
        with (directory/'failure.log').open('xb') as output:os.fchmod(output.fileno(),0o600);output.write(traceback.format_exc().encode())
        raise
    finally:
        try:manager.close();result['outerCleanup']='success'
        except Exception as error:result['outerCleanup']='failed';result['outerCleanupError']=str(error);raise
        finally:put(directory/'fresh-retention-result.json',result);print(json.dumps({'status':result['status'],'scope':result['scope'],'innerStatus':result.get('innerStatus'),'cleanup':result.get('outerCleanup'),'evidence':str(directory)}))
if __name__=='__main__':main()
