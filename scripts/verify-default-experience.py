#!/usr/bin/env python3
"""Finite default-product downstream: untouched generated list + local hidden detail contribution."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def run(args, cwd=ROOT):
    result = subprocess.run(args, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    if result.returncode:
        raise RuntimeError('command failed: ' + repr(args) + '\n' + result.stdout.decode()[-8000:])
    return result.stdout.decode().strip()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    out = Path(args.out).absolute()
    out.mkdir(mode=0o700)
    repo = out / 'application'
    sha = run(['git', 'rev-parse', 'HEAD'])
    run(['python3', 'scripts/starter-app.py', 'create', '--source', str(ROOT), '--commit', sha, '--name', 'default-product-quality', '--out', str(repo)])
    # starter-app emits explicit untracked foundation metadata; establish the clean
    # downstream baseline before independent verification and installation planning.
    run(['git', 'add', 'starter.base.json'], cwd=repo)
    run(['git', '-c', 'user.name=Starter fixture', '-c', 'user.email=starter-fixture@example.invalid', 'commit', '-m', 'Record downstream foundation metadata'], cwd=repo)
    m = json.loads((ROOT / 'contracts/examples/qualitytasks.json').read_text())
    last = max(int(p.name[:4]) for p in (repo / 'server/internal/starter/migrate/sql').glob('*.sql'))
    m['migration'] = f'{last+1:04d}_qualitytasks'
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
    # Preserve generated list bytes exactly; add only a static sibling detail page.
    generated = repo / 'web/src/view/starter/generated/qualitytasks.vue'
    original = generated.read_bytes()
    detail = repo / 'web/src/view/starter/qualitytasks-detail.vue'
    shutil.copyfile(ROOT / 'scripts/fixtures/qualitytasks-e2e/detail.vue', detail)
    descriptor = repo / 'web/src/starter/modules/qualitytasks/index.js'
    text = descriptor.read_text()
    anchor = 'pages: ['
    assert text.count(anchor) == 1
    pages = '''pages: [
    { name: 'StarterQualitytasksDetail', path: 'qualitytasks/detail/:id', title: '产品质量任务详情', icon: 'Box', order: 101, entry: 'dataReadable', hidden: true, navOwner: 'StarterQualitytasks', component: () => import('@/view/starter/qualitytasks-detail.vue') },
    { name: 'StarterQualitytasksMissing', path: 'qualitytasks/detail', title: '产品质量任务详情', icon: 'Box', order: 102, entry: 'dataReadable', hidden: true, navOwner: 'StarterQualitytasks', component: () => import('@/view/starter/qualitytasks-detail.vue') },'''
    descriptor.write_text(text.replace(anchor, pages))
    fixtures = repo / 'web/tests/modules/qualitytasks'
    fixtures.mkdir(parents=True)
    for name in ('suite.json', 'fixture.json', 'qualitytasks.spec.js'):
        shutil.copyfile(ROOT / 'scripts/fixtures/qualitytasks-e2e' / name, fixtures / name)
    assert generated.read_bytes() == original
    run(['git', 'add', '.'], cwd=repo)
    run(['git', '-c', 'user.name=Starter fixture', '-c', 'user.email=starter-fixture@example.invalid', 'commit', '-m', 'Install default product and finite hidden detail fixture'], cwd=repo)
    downstream_sha = run(['git', 'rev-parse', 'HEAD'], cwd=repo)
    # The existing Environment owns Build, per-case Dataset/personas and cleanup.
    log = out / 'suite.log'
    with log.open('wb') as output:
        result = subprocess.run(['node', 'scripts/test-e2e.mjs', '--suite', 'module:qualitytasks', '--source', downstream_sha], cwd=repo, stdout=output, stderr=subprocess.STDOUT)
    (out / 'report.json').write_text(json.dumps({'sourceCommit': sha, 'applicationCommit': downstream_sha, 'generatedListUnmodified': True, 'suiteExitCode': result.returncode, 'suiteLog': str(log), 'status': 'passed' if result.returncode == 0 else 'failed'}, indent=2) + '\n')
    raise SystemExit(result.returncode)


if __name__ == '__main__':
    main()
