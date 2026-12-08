#!/usr/bin/env python3
"""Finite default-product downstream: untouched generated list, detail, query and form."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
COMMAND_LOGS = None
COMMAND_SEQUENCE = 0


def run(args, cwd=ROOT):
    global COMMAND_SEQUENCE
    result = subprocess.run(args, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if COMMAND_LOGS is not None:
        COMMAND_SEQUENCE += 1
        log = COMMAND_LOGS / f'{COMMAND_SEQUENCE:03d}.log'
        with log.open('xb') as output: output.write(result.stdout)
        log.chmod(0o600)
    if result.returncode:
        raise RuntimeError('command failed: ' + repr(args) + '\n' + result.stdout.decode()[-8000:])
    return result.stdout.decode().strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', required=True)
    parser.add_argument('--module', choices=['qualitytasks', 'inventory', 'fieldmatrix'], default='qualitytasks')
    parser.add_argument('--columns-subset', action='store_true', help='Independent legal qualitytasks displayField omitted from columns regression')
    args = parser.parse_args()
    global COMMAND_LOGS
    os.umask(0o077)
    module = args.module
    out = Path(args.out).absolute()
    out.mkdir(mode=0o700)
    COMMAND_LOGS = out / 'commands'
    COMMAND_LOGS.mkdir(mode=0o700)
    repo = out / 'application'
    sha = run(['git', 'rev-parse', 'HEAD'])
    run(['python3', 'scripts/starter-app.py', 'create', '--source', str(ROOT), '--commit', sha, '--name', 'default-product-' + module, '--out', str(repo)])
    # starter-app emits explicit untracked foundation metadata; establish the clean
    # downstream baseline before independent verification and installation planning.
    run(['git', 'add', 'starter.base.json'], cwd=repo)
    run(['git', '-c', 'user.name=Starter fixture', '-c', 'user.email=starter-fixture@example.invalid', 'commit', '-m', 'Record downstream foundation metadata'], cwd=repo)
    m = json.loads((ROOT / ('contracts/examples/' + module + '.json')).read_text())
    if args.columns_subset:
        if module != 'qualitytasks': parser.error('--columns-subset requires qualitytasks')
        m['presentation']['columns'] = ['status']
    last = max(int(p.name[:4]) for p in (repo / 'server/internal/starter/migrate/sql').glob('*.sql'))
    m['migration'] = f'{last+1:04d}_{module}'
    manifest = out / 'manifest.json'
    manifest.write_text(json.dumps(m, ensure_ascii=False))
    for name in ['candidate', 'replay']:
        run(['go', 'run', './cmd/startergen', '-manifest', str(manifest), '-out', str(out / name)], cwd=ROOT / 'server')
    run(['diff', '-r', str(out / 'candidate'), str(out / 'replay')])
    run(['corepack', 'pnpm', 'install', '--frozen-lockfile'], cwd=repo / 'web')
    report = out / 'independent-verification.json'
    run(['go', 'run', './cmd/starterverify', '-repo', str(repo), '-candidate', str(out / 'candidate'), '-report', str(report)], cwd=ROOT / 'server')
    tool = ['python3', str(ROOT / 'scripts/module-install.py')]
    run(tool + ['plan', '--repo', str(repo), '--candidate', str(out / 'candidate'), '--verification', str(report), '--out', str(out / 'plan')])
    run(tool + ['doctor', '--repo', str(repo), '--plan', str(out / 'plan/plan.json'), '--stage', 'source'])
    run(['git', 'apply', '--check', str(out / 'plan/installation.patch')], cwd=repo)
    run(['git', 'apply', str(out / 'plan/installation.patch')], cwd=repo)
    run(tool + ['doctor', '--repo', str(repo), '--plan', str(out / 'plan/plan.json')])
    # All business UI and route descriptors come from the candidate, without edits.
    receipt = json.loads((out / 'candidate/bundle.json').read_text())
    originals = {repo / name: (out / 'candidate/files' / name).read_bytes() for name in receipt['files']}
    assert all(hashlib.sha256(content).hexdigest() == receipt['files'][str(p.relative_to(repo))] for p, content in originals.items())
    assert all(p.read_bytes() == content for p, content in originals.items())
    fixtures = repo / ('web/tests/modules/' + module)
    fixtures.mkdir(parents=True)
    fixture_source = ROOT / ('scripts/fixtures/' + module + ('-subset-e2e' if args.columns_subset else '-e2e'))
    for name in ('suite.json', 'fixture.json', module + ('-subset' if args.columns_subset else '') + '.spec.js'):
        shutil.copyfile(fixture_source / name, fixtures / name)
    assert all(p.read_bytes() == content for p, content in originals.items())
    run(['git', 'add', '.'], cwd=repo)
    run(['git', '-c', 'user.name=Starter fixture', '-c', 'user.email=starter-fixture@example.invalid', 'commit', '-m', 'Install unmodified generated default product'], cwd=repo)
    downstream_sha = run(['git', 'rev-parse', 'HEAD'], cwd=repo)
    # The existing Environment owns Build, per-case Dataset/personas and cleanup.
    log = out / 'suite.log'
    with log.open('wb') as output:
        result = subprocess.run(['node', 'scripts/test-e2e.mjs', '--suite', 'module:' + module, '--source', downstream_sha], cwd=repo, stdout=output, stderr=subprocess.STDOUT)
    (out / 'report.json').write_text(json.dumps({'module': module, 'columnsSubset': args.columns_subset, 'sourceCommit': sha, 'applicationCommit': downstream_sha, 'generatedListDetailFormAndDescriptorUnmodified': True, 'generatedFilesSHA256': receipt['files'], 'suiteExitCode': result.returncode, 'suiteLog': str(log), 'status': 'passed' if result.returncode == 0 else 'failed'}, indent=2) + '\n')
    raise SystemExit(result.returncode)


if __name__ == '__main__':
    main()
