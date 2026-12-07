#!/usr/bin/env python3
"""Check the preserved tunnel transport source/patch/license receipt."""
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
receipt = json.loads((root / 'contracts/advanced/remotedialer-provenance.json').read_text())
expected_commit = '405d6e542a67555f04196eacc0b1cab51480a813'
expected_version = 'v0.6.2-0.20261014155149-1e594259f9fc'
if receipt['sourceCommit'] != expected_commit or receipt['upstreamVersion'] != expected_version:
    raise SystemExit('unreviewed transport source')
base = root / 'server/third_party/remotedialer'
expected = {}
for entry in receipt['files']:
    path = Path(entry['path'])
    if path.is_absolute() or '..' in path.parts or entry['path'] in expected:
        raise SystemExit('unsafe or duplicate provenance path')
    expected[entry['path']] = entry['sha256']
actual = {}
for path in base.rglob('*'):
    if path.is_symlink():
        raise SystemExit('symlink in preserved transport')
    if path.is_file():
        actual[path.relative_to(base).as_posix()] = hashlib.sha256(path.read_bytes()).hexdigest()
if actual != expected:
    raise SystemExit('preserved transport changed; review provenance and patch history')
if not {'LICENSE', 'README.md', 'PATCHES.md', 'go.mod', 'go.sum', 'wsconn_patch_test.go'} <= actual.keys():
    raise SystemExit('missing transport license/metadata/patch evidence')
print(json.dumps({'sourceCommit': expected_commit, 'upstreamVersion': expected_version,
                  'files': len(actual), 'sha256Verified': True}))
