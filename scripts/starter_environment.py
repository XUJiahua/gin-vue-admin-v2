"""Private finite bridge to the shared Node Environment; no independent supervisor."""
import json,os,subprocess,uuid,signal,stat
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def private_directory(directory):
    """Create exactly one controlled directory; never let parents=True apply a public umask."""
    path=Path(directory)
    if not path.is_absolute():raise RuntimeError('private oracle directory must be absolute')
    parent=path.parent;parent_info=parent.lstat()
    if parent.resolve()!=parent or not stat.S_ISDIR(parent_info.st_mode) or parent_info.st_uid!=os.getuid() or parent_info.st_mode&0o077:raise RuntimeError('private oracle parent ownership/mode mismatch; no creation or repair')
    path.mkdir(exist_ok=True,mode=0o700)
    info=path.lstat()
    if path.resolve()!=path or not stat.S_ISDIR(info.st_mode) or info.st_uid!=os.getuid() or info.st_mode&0o077:raise RuntimeError('private oracle directory ownership/mode mismatch; no chmod or reuse')
    return path

class Environment:
    def __init__(self, directory):
        self.directory=private_directory(directory)
        def cancelled(signum,frame):raise KeyboardInterrupt('acceptance cancelled; owned cleanup follows')
        signal.signal(signal.SIGTERM,cancelled)
        self.run_id=str(uuid.uuid4());self.targets=[];self.worktrees=[];self.operations=[]
        marker=self.directory/'oracle.json'
        if marker.exists() or marker.is_symlink():raise RuntimeError('oracle directory already has a run; no identity replacement')
        with os.fdopen(os.open(marker,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600),'w') as output:
            json.dump({'format':'starter-oracle/v1','directory':str(self.directory),'runId':self.run_id},output)
    @classmethod
    def owned(cls, kind):
        if kind!='fresh-runtime':raise RuntimeError('unknown owned oracle kind')
        family=private_directory(Path(os.environ['STARTER_PREVIEW_HOME'])/'oracles')
        return cls(family/(kind+'-'+str(uuid.uuid4())))
    def publish_summaries(self, destination):
        """Finite structured mirrors only; authoritative diagnostics never leave owned state."""
        destination=private_directory(destination)
        for relative in ['browser/result.json','cleanup-result.json']:
            source=self.directory/relative
            if not source.exists():continue
            info=source.lstat()
            if source.resolve()!=source or not stat.S_ISREG(info.st_mode) or info.st_uid!=os.getuid() or info.st_mode&0o077:raise RuntimeError('unsafe oracle summary; no copy or repair')
            parent=destination/'browser' if relative.startswith('browser/') else destination
            if parent!=destination:private_directory(parent)
            target=parent/source.name
            if target.exists() or target.is_symlink():raise RuntimeError('oracle summary destination already exists; no overwrite')
            with target.open('xb') as output:os.fchmod(output.fileno(),0o600);output.write(source.read_bytes())
    def call(self, action, target=None, **values):
        key=str(uuid.uuid4());request=self.directory/(key+'-request.json');result=self.directory/(key+'-result.json')
        payload={'action':action,**values}
        if target:payload.update(instanceId=target['instanceId'],allocationId=target['allocationId'])
        request.write_text(json.dumps(payload));request.chmod(0o600)
        completed=subprocess.run(['node',str(ROOT/'scripts/environment-bridge.mjs'),str(request),str(result)],stdout=subprocess.PIPE,stderr=subprocess.PIPE)
        log=self.directory/(key+'-bridge.log');log.write_bytes(completed.stdout+completed.stderr);log.chmod(0o600)
        outcome=json.loads(result.read_text()) if result.exists() else {'status':'environment-failed','error':'bridge result missing'}
        self.operations.append({'action':action,'result':str(result),'status':outcome['status']})
        if completed.returncode or outcome['status']!='success':raise RuntimeError(f"{action} failed; private result {result}: {outcome.get('error','see bridge log')}")
        value=outcome['result']
        if action in ['allocate','restore','replica','readme']:self.targets.append(value)
        return value
    def linked(self, repository, commit, artifact=None):
        path=self.directory/('worktree-'+str(uuid.uuid4()))
        self.call('checkout',repository=str(repository),worktree=str(path),commit=commit,**({'artifact':str(artifact)} if artifact else {}))
        self.worktrees.append((repository,path));return str(path)
    def control(self,target):
        root=Path(os.environ['STARTER_PREVIEW_HOME'])/'instances'/target['instanceId']
        d=json.loads((root/'private/control.json').read_text())
        assert d['allocationId']==target['allocationId'] and d['mode']=='test'
        return d
    def close(self):
        errors=[]
        for target in reversed(self.targets):
            try:self.call('destroy',target)
            except Exception as error:errors.append(str(error))
        try:self.call('cleanup-run',runId=self.run_id)
        except Exception as error:errors.append(str(error))
        for repo,path in reversed(self.worktrees):
            if path.exists():
                done=subprocess.run(['git','worktree','remove','--force',str(path)],cwd=repo,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
                if done.returncode:errors.append('worktree cleanup failed: '+str(path))
        result={'format':'starter-oracle-cleanup/v1','status':'failed' if errors else 'success','errors':errors,'operations':self.operations}
        path=self.directory/'cleanup-result.json';path.write_text(json.dumps(result,indent=2)+'\n');path.chmod(0o600)
        if errors:raise RuntimeError('owned cleanup failed; inspect '+str(path))
