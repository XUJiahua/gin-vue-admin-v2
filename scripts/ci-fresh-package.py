#!/usr/bin/env python3
"""Finite public CI preparation transport. Never copy private Environment state."""
import argparse
import hashlib
import json
import re
from pathlib import Path
import shutil
import stat
import sys
import subprocess

ROOT=Path(__file__).resolve().parents[1]
def run(*args,cwd=None):
    try:return subprocess.check_output(args,cwd=cwd or ROOT,stderr=subprocess.PIPE).decode().strip()
    except subprocess.CalledProcessError as error:
        sys.stderr.buffer.write(error.stderr or b'');raise
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ordinary(p):
    if p.is_symlink() or not p.is_file():raise ValueError('ordinary preparation file required')
def artifact(release,commit):
    run('node',str(ROOT/'scripts/verify-artifact.mjs'),'--restore-modes','--source',commit,str(release/'manifest.json'))
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command',choices=['pack','unpack']);parser.add_argument('--fixture',required=True);parser.add_argument('--out',required=True)
    args=parser.parse_args();fixture=Path(args.fixture).absolute();out=Path(args.out).absolute()
    assert out.resolve()==out and fixture.resolve()==fixture, 'aliased preparation path refused'
    foundation=run('git','rev-parse','HEAD')
    if args.command=='pack':
        report=json.loads((fixture/'report.json').read_text());repo=Path(report['application']);release=Path(report['release'])
        assert report['foundationCommit']==foundation and report['applicationCommit']==run('git','rev-parse','HEAD',cwd=repo)
        if run('git','rev-parse','--is-shallow-repository',cwd=repo)!='false':raise ValueError('self-contained preparation requires complete Git ancestry')
        assert not run('git','status','--porcelain','--untracked-files=no',cwd=repo)
        artifact(release,report['applicationCommit'])
        out.mkdir(mode=0o700);(out/'release').mkdir()
        run('git','bundle','create',str(out/'source.bundle'),'HEAD',cwd=repo)
        (out/'source.bundle').chmod(0o644)
        manifest=json.loads((release/'manifest.json').read_text())
        for name in ['manifest.json',*manifest['files']]:
            assert Path(name).name==name
            ordinary(release/name);shutil.copyfile(release/name,out/'release'/name);(out/'release'/name).chmod(0o644)
        receipt={k:report[k] for k in ['foundationCommit','applicationCommit','sourceHash','buildId','artifactSHA256','installationPaths']}
        receipt.update(format='starter-fresh-prepared/v1',files={str(p.relative_to(out)):digest(p) for p in sorted(out.rglob('*')) if p.is_file()})
        (out/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
    else:
        ordinary(out/'receipt.json');receipt=json.loads((out/'receipt.json').read_text())
        assert receipt['format']=='starter-fresh-prepared/v1' and receipt['foundationCommit']==foundation
        assert re.fullmatch('[a-f0-9]{40}',receipt['applicationCommit'])
        files=receipt['files'];assert isinstance(files,dict) and files
        actual=set()
        for p in out.rglob('*'):
            if p.is_symlink():raise ValueError('symlink refused')
            if p.is_file():actual.add(str(p.relative_to(out)))
            elif not p.is_dir() or p!=out/'release':raise ValueError('unexpected directory or special file refused')
        assert actual==set(files)|{'receipt.json'}
        for name,expected in files.items():
            assert name=='source.bundle' or name.startswith('release/') and len(Path(name).parts)==2
            ordinary(out/name);assert digest(out/name)==expected
            assert stat.S_IMODE((out/name).stat().st_mode) in [0o600,0o644,0o755]
        manifest=json.loads((out/'release/manifest.json').read_text())
        assert set(files)=={'source.bundle','release/manifest.json'}|{'release/'+n for n in manifest['files']}
        assert receipt['buildId']==manifest['buildId'] and receipt['sourceHash']==manifest['sourceHash'] and receipt['artifactSHA256']==manifest['files']['starterd']
        # Verify copy and restore only documented modes, preserving the downloaded package.
        fixture.mkdir(mode=0o700);shutil.copytree(out/'release',fixture/'release')
        artifact(fixture/'release',receipt['applicationCommit'])
        repo=fixture/'application'
        run('git','-c','core.hooksPath=/dev/null','clone','--no-checkout',str(out/'source.bundle'),str(repo))
        run('git','-c','core.hooksPath=/dev/null','checkout','--detach',receipt['applicationCommit'],cwd=repo)
        run('git','merge-base','--is-ancestor',foundation,receipt['applicationCommit'],cwd=repo)
        run('node',str(ROOT/'scripts/verify-artifact.mjs'),'--source',receipt['applicationCommit'],'--repo',str(repo),str(fixture/'release/manifest.json'))
        lock=json.loads((repo/'starter.base.json').read_text());assert lock['baseCommit']==foundation
        run('python3','scripts/verification-context.py',cwd=repo)
        report={k:v for k,v in receipt.items() if k not in ['files','format']}
        report.update(status='build-passed-runtime-pending',application=str(repo),release=str(fixture/'release'))
        (fixture/'report.json').write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':main()
