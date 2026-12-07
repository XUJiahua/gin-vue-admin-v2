#!/usr/bin/env python3
"""Offline installation plan/patch and read-only doctor. Never connects to a database."""
import argparse
import difflib
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys


def digest(data):
    return hashlib.sha256(data).hexdigest()


def regular(path):
    path = Path(os.path.abspath(path))
    for parent in [path, *path.parents]:
        if parent.is_symlink():
            raise ValueError(f'symbolic link refused: {parent}')
    if not path.is_file() or path.stat().st_size > 32 * 1024 * 1024:
        raise ValueError(f'bounded regular file required: {path}')
    return path.read_bytes()


def run(repo, *args):
    return subprocess.check_output(args, cwd=repo)


def source(repo):
    if run(repo, 'git', 'status', '--porcelain', '--untracked-files=all').strip():
        raise ValueError('source must be clean, including untracked files')
    files = {}
    for raw in run(repo, 'git', 'ls-files', '-z').split(b'\0'):
        if raw:
            name = raw.decode()
            safe(name)
            files[name] = digest(regular(repo / name))
    return files


def safe(path):
    if not isinstance(path, str) or not path or '\\' in path or Path(path).is_absolute() or any(p in ('', '.', '..') for p in path.split('/')):
        raise ValueError('illegal path')


def candidate(root, report):
    raw = regular(root / 'manifest.json')
    manifest = json.loads(raw)
    name = manifest['name']
    migration = manifest['migration']
    if not re.fullmatch('[a-z][a-z0-9]{2,31}', name) or not re.fullmatch('[0-9]{4}_' + name, migration):
        raise ValueError('illegal module/migration')
    if name == 'tunnel':
        raise ValueError('reserved advanced module namespace; ordinary source PR required')
    paths = [f'server/internal/starter/modules/{name}/{file}.go' for file in ('service', 'http', 'permissions')]
    paths += [f'server/internal/starter/migrate/sql/{migration}.sql', f'web/src/api/starter/generated/{name}.js', f'web/src/view/starter/generated/{name}.vue', f'web/src/starter/modules/{name}/index.js', f'contracts/modules/{name}.json', f'contracts/seeds/{name}.json']
    receipt = json.loads(regular(root / 'bundle.json'))
    if receipt['format'] != 'starter-bundle/v3' or receipt['generator'] != 'startergen/v3' or receipt['manifestSha256'] != digest(raw) or set(receipt['files']) != set(paths):
        raise ValueError('receipt mismatch')
    files = {path: regular(root / 'files' / path) for path in paths}
    state = bytearray(raw)
    for path in sorted(files):
        h = digest(files[path])
        if receipt['files'][path] != h:
            raise ValueError('candidate hash mismatch: ' + path)
        state.extend(path.encode() + b'\0' + h.encode() + b'\0')
    actual = set()
    for directory, dirs, names in os.walk(root, followlinks=False):
        for namepart in dirs + names:
            path = Path(directory) / namepart
            if path.is_symlink():
                raise ValueError('candidate symlink refused')
        actual.update(str((Path(directory) / f).relative_to(root)) for f in names)
    if actual != {'manifest.json', 'bundle.json'} | {'files/' + p for p in paths}:
        raise ValueError('candidate has unexpected files')
    verified = json.loads(regular(report))
    if verified.get('status') != 'passed' or verified.get('expected') != 28 or verified.get('passed') != 28 or verified.get('roleExpected') != 14 or verified.get('rolePassed') != 14 or verified.get('candidateSha256') != digest(state):
        raise ValueError('matching independent 28+14 verification required')
    return manifest, files, digest(state), verified


def replace_once(text, old, new):
    if text.count(old) != 1:
        raise ValueError('unknown public wiring structure; manual review required: ' + old)
    return text.replace(old, new, 1)


SUPPORTED_WIRING = {'server/internal/starter/modules/registry.go': 'bc065bf59edef84c90d1d27c7c56144da5de8639f08c7712fc84d1484b08d12e', 'server/config/starter.go': 'bd22584660253329056297fca52bb6b8d7a44a688459ece51e4fb277e3b84814', 'server/cmd/starterd/config.go': '760db08891ca0bd3c920785b06e006903a2dc95d0a6a30c94ebc7a62f5412d4d', 'web/src/starter/modules/index.js': '827b2d0112f8689e284814b3b85b0f551f4246af17b7d6354b1021a459f46b6f', 'deploy/starter/runtime-grants.sql': 'f48ea714def96a6a25c42f8fa2df75bddd38b05db8b88ba5000c396f3a9c610b'}


def wiring(repo, name, base=None):
    read = lambda path: base[path] if base is not None else regular(repo / path)
    for path, expected in SUPPORTED_WIRING.items():
        if digest(read(path)) != expected:
            raise ValueError("unknown public wiring structure; manual review required: " + path)
    # Only these finite current integration points are supported. No arbitrary code editor.
    edits = {}
    path = 'server/internal/starter/modules/registry.go'
    text = read(path).decode()
    text = replace_once(text, '"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/modules/workorders"', '"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/modules/workorders"\n"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/modules/' + name + '"')
    text = replace_once(text, 'name != "workorders" || seen[name]', f'(name != "workorders" && name != "{name}") || seen[name]')
    text = replace_once(text, 'case "workorders":', f'case "{name}":\nroutes = append(routes, {name}.Routes({name}.New(db))...)\ncase "workorders":')
    text = replace_once(text, 'catalog.Modules = append(catalog.Modules, workorders.Spec, tunnel.Spec)', f'catalog.Modules = append(catalog.Modules, workorders.Spec, tunnel.Spec, {name}.Spec)')
    edits[path] = subprocess.check_output(['gofmt'], input=text.encode())
    path = 'server/config/starter.go'
    text = replace_once(read(path).decode(), 'name != "workorders" || seen[name]', f'(name != "workorders" && name != "{name}") || seen[name]')
    edits[path] = subprocess.check_output(['gofmt'], input=text.encode())
    path = 'server/cmd/starterd/config.go'
    edits[path] = replace_once(read(path).decode(), 'Modules: []string{"workorders"}', f'Modules: []string{{"workorders", "{name}"}}').encode()
    path = 'web/src/starter/modules/index.js'
    text = replace_once(read(path).decode(), 'collectPages([', f'collectPages([\n  {name},')
    edits[path] = (f"import {name} from './{name}'\n" + text).encode()
    path = 'deploy/starter/runtime-grants.sql'
    edits[path] = replace_once(read(path).decode(), 'COMMIT;', f'GRANT SELECT,INSERT,UPDATE,DELETE ON starter_{name} TO :"app_role";\nCOMMIT;').encode()
    return edits


def plan(args):
    repo, root, out = Path(args.repo).absolute(), Path(args.candidate).absolute(), Path(args.out).absolute()
    hashes = source(repo)
    m, files, candidate_hash, verified = candidate(root, Path(args.verification))
    head = run(repo, 'git', 'rev-parse', 'HEAD').decode().strip()
    if verified['baselineCommit'] != head:
        raise ValueError('verification source mismatch')
    name = m['name']
    if any((repo / path).exists() or (repo / path).is_symlink() for path in files):
        raise ValueError('candidate collides with installed files; regeneration never overwrites modules')
    last = max(int(Path(p).name[:4]) for p in hashes if p.startswith('server/internal/starter/migrate/sql/') and p.endswith('.sql'))
    if int(m['migration'][:4]) <= last:
        raise ValueError('migration must append after installed sequence')
    edits = wiring(repo, name)
    patch = []
    changes = []
    for path, data in sorted({**files, **edits}.items()):
        before = regular(repo / path) if path in edits else b''
        changes.append({'path': path, 'before': digest(before) if path in edits else None, 'after': digest(data), 'kind': 'wiring' if path in edits else 'generated'})
        patch.extend(difflib.unified_diff(before.decode().splitlines(True), data.decode().splitlines(True), fromfile='a/' + path if path in edits else '/dev/null', tofile='b/' + path))
    patch = ''.join(patch).encode()
    result = {'format': 'starter-install-plan/v1', 'module': name, 'migration': m['migration'], 'sourceCommit': head, 'sourceFiles': hashes, 'sourceSha256': digest(json.dumps(hashes, sort_keys=True).encode()), 'candidateSha256': candidate_hash, 'verificationSha256': digest(regular(Path(args.verification))), 'changes': changes, 'patchSha256': digest(patch), 'database': 'unknown: offline tool never connects', 'authorization': 'unknown: explicit role/profile review required; installation grants no application permissions', 'permissionKeysPendingApproval': [name + '.' + action for action in ('read', 'create', 'update', 'delete')], 'unfinished': ['review and explicitly apply patch', 'offline migration', 'review and execute minimum PG grant', 'explicit bounded role/profile assignment', 'live authorization and embedded UI verification']}
    # Output is new, outside inputs; plan generation itself never mutates source/candidate.
    for base in (repo, root):
        if out == base or base in out.parents:
            raise ValueError('output must be outside source/candidate')
    for parent in out.parents:
        if parent.is_symlink():
            raise ValueError('output symlink ancestor')
    out.mkdir(mode=0o700)
    (out / 'plan.json').write_text(json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2) + '\n')
    (out / 'installation.patch').write_bytes(patch)
    (out / 'pg-grant-review.sql').write_text(f'-- Review only; never executed by plan/doctor.\nGRANT SELECT,INSERT,UPDATE,DELETE ON starter_{name} TO :"app_role";\n')
    print('plan generated; installed=false; database/authorization=unknown')


def doctor(args):
    repo, path = Path(args.repo).absolute(), Path(args.plan).absolute()
    p = json.loads(regular(path))
    if p.get('format') != 'starter-install-plan/v1':
        raise ValueError('unsupported plan')
    name = p['module']
    migration = p['migration']
    if not re.fullmatch('[a-z][a-z0-9]{2,31}', name) or not re.fullmatch('[0-9]{4}_' + name, migration) or not re.fullmatch('[a-f0-9]{40}', p['sourceCommit']):
        raise ValueError('invalid plan module/migration/source')
    if not p['sourceFiles'] or digest(json.dumps(p['sourceFiles'], sort_keys=True).encode()) != p['sourceSha256']:
        raise ValueError('plan source hash mismatch')
    generated = {f'server/internal/starter/modules/{name}/{file}.go' for file in ('service', 'http', 'permissions')}
    generated.update([f'server/internal/starter/migrate/sql/{migration}.sql', f'web/src/api/starter/generated/{name}.js', f'web/src/view/starter/generated/{name}.vue', f'web/src/starter/modules/{name}/index.js', f'contracts/modules/{name}.json', f'contracts/seeds/{name}.json'])
    changes = p['changes']
    if len(changes) != len(generated) + len(SUPPORTED_WIRING) or {c['path'] for c in changes} != generated | set(SUPPORTED_WIRING):
        raise ValueError('plan changes differ from exact installation allowlist')
    base = {name: run(repo, 'git', 'show', p['sourceCommit'] + ':' + name) for name in SUPPORTED_WIRING}
    expected_wiring = wiring(repo, p['module'], base)
    for change in changes:
        if not re.fullmatch('[a-f0-9]{64}', change['after']):
            raise ValueError('invalid planned hash')
        if change['path'] in SUPPORTED_WIRING:
            if change['before'] != digest(base[change['path']]) or change['after'] != digest(expected_wiring[change['path']]) or p['sourceFiles'].get(change['path']) != change['before']:
                raise ValueError('plan wiring hash mismatch: ' + change['path'])
        elif change['before'] is not None or change['path'] in p['sourceFiles']:
            raise ValueError('plan overwrites an installed module')
    if digest(regular(path.parent / 'installation.patch')) != p['patchSha256']:
        raise ValueError('plan patch hash mismatch')
    errors = []
    if getattr(args, 'stage', 'installed') == 'source':
        if source(repo) != p['sourceFiles'] or run(repo, 'git', 'rev-parse', 'HEAD').decode().strip() != p['sourceCommit']:
            raise ValueError('stale plan: exact source commit/files required before explicit git apply')
        print('source preflight passed; installation/database/authorization pending')
        return 0
    for change in p['changes']:
        safe(change['path'])
        try:
            if digest(regular(repo / change['path'])) != change['after']:
                errors.append('missing/drifted installation: ' + change['path'])
        except (ValueError, OSError) as error:
            errors.append(str(error))
    for name, before in p['sourceFiles'].items():
        safe(name)
        if name not in {c['path'] for c in p['changes']} and digest(regular(repo / name)) != before:
            errors.append('unrelated source drift: ' + name)
    result = {'format': 'starter-install-doctor/v1', 'installation': 'failed' if errors else 'passed', 'diagnostics': errors, 'database': 'unknown', 'authorization': 'unknown; new keys require explicit approval and live verification'}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 1 if errors else 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    command = commands.add_parser('plan')
    for arg in ('repo', 'candidate', 'verification', 'out'):
        command.add_argument('--' + arg, required=True)
    command = commands.add_parser('doctor')
    for arg in ('repo', 'plan'):
        command.add_argument('--' + arg, required=True)
    command.add_argument('--stage', choices=('source', 'installed'), default='installed')
    args = parser.parse_args()
    try:
        return plan(args) if args.command == 'plan' else doctor(args)
    except (ValueError, OSError, KeyError, subprocess.CalledProcessError) as error:
        print('installation refused: ' + str(error), file=sys.stderr)
        return 1


if __name__ == '__main__':
    sys.exit(main())
