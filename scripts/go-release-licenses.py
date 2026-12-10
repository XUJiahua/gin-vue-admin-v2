#!/usr/bin/env python3
"""Retain license and notice texts for the actual Go release dependency closure."""
import hashlib
import json
import os
from pathlib import Path
import subprocess


def collect(server):
    raw = subprocess.check_output([
        'go', 'list', '-mod=readonly', '-deps', '-json',
        './cmd/starterd', './cmd/starterctl',
    ], cwd=server, text=True)
    decoder = json.JSONDecoder()
    modules = {}
    while raw.strip():
        value, end = decoder.raw_decode(raw.lstrip())
        raw = raw.lstrip()[end:]
        module = value.get('Module')
        if module and not module.get('Main'):
            if module.get('Replace'):
                raise RuntimeError('release dependencies must not use module replacements')
            modules[module['Path']] = module
    inventory, sections = [], []
    for name, module in sorted(modules.items()):
        root = Path(module['Dir'])
        texts = sorted(p for p in root.iterdir() if p.is_file() and not p.is_symlink()
                       and p.name.upper().startswith(('LICENSE', 'COPYING', 'NOTICE', 'COPYRIGHT')))
        if not any(p.name.upper().startswith(('LICENSE', 'COPYING')) for p in texts):
            raise RuntimeError('missing release dependency license: ' + name)
        item = {'module': name, 'version': module['Version'], 'texts': {}}
        for path in texts:
            data = path.read_bytes()
            item['texts'][path.name] = hashlib.sha256(data).hexdigest()
            sections.append('\n===== ' + name + '@' + module['Version'] + ' / ' + path.name + ' =====\n' + data.decode('utf-8'))
        inventory.append(item)
    return inventory, ''.join(sections)


def main():
    out = Path(os.environ['STARTER_RELEASE_DIR'])
    inventory, texts = collect(Path(__file__).resolve().parents[1] / 'server')
    # Fail rather than overwrite retained release evidence on repeated invocation.
    with (out / 'go-dependencies.json').open('x') as target:
        target.write(json.dumps({'format': 'starter-go-licenses/v1', 'dependencies': inventory}, indent=2) + '\n')
    with (out / 'THIRD-PARTY-GO-LICENSES.txt').open('x') as target:
        target.write(texts)
    print('retained Go release licenses and notices: ' + str(len(inventory)) + ' modules')


if __name__ == '__main__':
    main()
