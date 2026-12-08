#!/usr/bin/env python3
"""Prepare a separate branded source from a clean generated application, preserving its receipt."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', required=True)
    parser.add_argument('--source', required=True)
    parser.add_argument('--receipt', required=True)
    parser.add_argument('--out', required=True)
    args = parser.parse_args()
    os.umask(0o077)
    repo, out = Path(args.repo).resolve(), Path(args.out).absolute()
    if out.exists() or out.parent.resolve() != out.parent or out.is_relative_to(repo):
        parser.error('new ordinary evidence directory outside the application required')
    out.mkdir(mode=0o700)
    sequence = 0

    def run(command, cwd=repo):
        nonlocal sequence
        sequence += 1
        result = subprocess.run(command, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        (out / f'{sequence:02d}.log').write_bytes(result.stdout)
        if result.returncode:
            raise RuntimeError(f'command {sequence} failed; see private log')
        return result.stdout.decode().strip()

    if run(['git', 'rev-parse', 'HEAD']) != args.source or len(args.source) != 40:
        parser.error('exact current immutable application source required')
    if run(['git', 'status', '--porcelain', '--untracked-files=normal']):
        parser.error('clean generated application required')
    receipt = json.loads(Path(args.receipt).read_text())['files']
    if len(receipt) != 9:
        parser.error('exact nine-file generated receipt required')

    def check(directory):
        for name, digest in receipt.items():
            path = Path(name)
            if path.is_absolute() or '..' in path.parts:
                raise ValueError('unsafe receipt path')
            if hashlib.sha256((directory / path).read_bytes()).hexdigest() != digest:
                raise ValueError('generated receipt mismatch')

    check(repo)
    app = out / 'application'
    run(['git', 'worktree', 'add', '--detach', str(app), args.source])
    declaration = json.loads((app / 'web/application.json').read_text())
    declaration['name'] = {
        'zh-CN': '星辰协作中心与跨区域企业日常业务管理应用 · 长名称运营工作台',
        'en-US': 'Orion Enterprise Collaboration and Regional Operations Application with an Extended Business Workspace Name'
    }
    declaration['subtitle'] = {'zh-CN': '为跨区域团队清晰、安全地组织日常业务。', 'en-US': 'Organize everyday business clearly and securely across regional teams.'}
    declaration['about'] = {
        'zh-CN': ('这是当前企业应用的产品说明，适用功能以账号的真实权限为准。支持跨区域团队协作、业务记录查询和明确的操作结果核对。' * 13).strip(),
        'en-US': ('This application supports everyday teamwork and business records. Available actions follow the account permissions. Check the result of an uncertain submission before closing its draft. ' * 5).strip()
    }
    declaration['logo'] = {'light': '/brand/orion-light.svg', 'dark': '/brand/orion-dark.svg'}
    declaration['favicon'] = '/brand/orion-icon.svg'
    declaration['links'] = [{'label': {'zh-CN': '当前应用帮助', 'en-US': 'Application help'}, 'href': '/brand/help.txt'}]
    assets = app / 'web/public/brand'
    assets.mkdir()
    for name, color in [('orion-light', '#175dc5'), ('orion-dark', '#8ebaff'), ('orion-icon', '#175dc5')]:
        (assets / (name + '.svg')).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="{color}" d="M16 1 31 16 16 31 1 16Z"/><path fill="white" d="m16 8 8 8-8 8-8-8Z"/></svg>\n')
    (assets / 'help.txt').write_text('Application help / 当前应用帮助\n')
    (app / 'web/application.json').write_text(json.dumps(declaration, ensure_ascii=False, indent=2) + '\n')
    run(['node', 'scripts/validate-application-branding.mjs'], cwd=app / 'web')
    check(app)
    run(['git', 'add', 'web/application.json', 'web/public/brand'], cwd=app)
    run(['git', '-c', 'user.name=Starter fixture', '-c', 'user.email=starter-fixture@example.invalid', 'commit', '-m', 'Declare independent custom application branding'], cwd=app)
    source = run(['git', 'rev-parse', 'HEAD'], cwd=app)
    check(app)
    report = {'format': 'starter-branding-fixture/v1', 'status': 'prepared-not-verified', 'foundationSource': args.source, 'applicationSource': source, 'application': str(app), 'generatedFilesSHA256': receipt, 'generatedFilesUnmodified': True, 'declarationSHA256': hashlib.sha256((app / 'web/application.json').read_bytes()).hexdigest()}
    (out / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
    print(json.dumps({'status': report['status'], 'applicationSource': source, 'report': str(out / 'report.json')}))


if __name__ == '__main__':
    main()
