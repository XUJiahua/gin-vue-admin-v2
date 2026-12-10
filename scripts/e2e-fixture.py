"""Explicit current-model fixture for an allocated private Dataset (never startup)."""
import argparse
import json
import os
from pathlib import Path
import subprocess
from starter_fixture import IdentityFixture, CORE_MODULES, MANAGEMENT_KEYS, business_permissions, literal

p = argparse.ArgumentParser(); p.add_argument('--dataset', required=True); p.add_argument('--ctl', required=True); a = p.parse_args()
f = Path(a.dataset); d = json.loads(f.read_text()); assert d['format'] == 'starter-dataset/v1'
module = d['fixtureVersion'][7:-3] if d['fixtureVersion'].startswith('module:') and d['fixtureVersion'].endswith('/v1') else None
assert module or d['fixtureVersion'] in ['roles-basic/v1', 'embedded-delivery/v1', 'oidc-strict/v1']
recipe = json.loads((Path(a.ctl).parent / 'module-fixtures.json').read_text())[module] if module else None
if module: assert __import__('re').fullmatch('[a-z][a-z0-9]{1,30}', module) and recipe['module'] == module and recipe['recipe'] == 'crud-role-matrix/v1'
root = Path(d['path']); private = Path(d.get('privatePath', d['path']))
assert f.parent == private and root.name == d['datasetId'] and root.stat().st_mode & 0o077 == 0
password = os.urandom(24).hex()
env = {**os.environ, 'STARTER_DATABASE_DSN': d['ownerDSN'], 'PREVIEW_FIXTURE_PASSWORD': password}
strict = d['fixtureVersion'] == 'oidc-strict/v1'
prefix = 'module.' if module else 'delivery.' if d['fixtureVersion'] == 'embedded-delivery/v1' else ''
initialized = json.loads(subprocess.check_output([a.ctl, 'init', '-username', prefix + 'operator', '-display-name', 'operator', '-password-env', 'PREVIEW_FIXTURE_PASSWORD'], env=env))
def sql(query):
    subprocess.run(['docker', 'exec', '-i', '-e', 'PGPASSWORD=' + d['passwords']['owner'], d['containerId'], 'psql', '-X', '-h', '127.0.0.1', '-U', d['owner'], '-d', d['database'], '-v', 'ON_ERROR_STOP=1'], input=query.encode(), check=True, stdout=subprocess.DEVNULL)
fixture = IdentityFixture(sql, initialized['accountId'])
subjects = {'operator': 'gva:' + initialized['accountId']}; usernames = {'operator': prefix + 'operator'}
names = ['alice', 'bob', 'reader', 'newmember', 'manager', 'oidc-unbound'] if strict else ['alice', 'bob', 'reader', 'writer', 'manager'] if module else ['alice', 'reader', 'delegate', 'ungranted']
for name in names:
    usernames[name] = 'local.bob' if strict and name == 'bob' else prefix + name
    subjects[name] = fixture.account(usernames[name], name, account_id='00000000-0000-0000-0000-000000000010' if strict and name == 'newmember' else None)
if strict:
    fixture.sql("UPDATE starter_accounts SET email='alice@example.com' WHERE id=" + literal(subjects['oidc-unbound'].removeprefix('gva:')) + ';')
modules = CORE_MODULES + ([module] if module else [])
for tenant in ['alpha', 'beta'] if strict or module else ['alpha']:
    # A separate owner preserves Alice's actual own-only business boundary.
    owner = fixture.account(prefix + tenant + '.owner', tenant + ' owner')
    fixture.tenant(tenant, owner, modules)
    for name in names:
        if name in ['newmember', 'oidc-unbound', 'ungranted'] or subjects[name] == owner: continue
        grants = business_permissions(modules, 'tenant' if name == 'reader' else 'none' if name in ['writer', 'manager'] else 'own', 'none' if name in ['reader', 'manager'] else 'own')
        if name in ['alice','manager']: grants.update(dict.fromkeys(MANAGEMENT_KEYS, 'tenant'))
        # Generated read/command delegation uses a separate narrow role. A
        # manager must actually possess every granted range in the new model;
        # own read reveals none of Alice's rows and never grants create/update.
        extra = []
        if module and name == 'alice':
            grants.pop(module + '.read', None)
            extra.append(fixture.role(tenant, 'Module reader ' + subjects[name], {module + '.read': 'own'}))
        if module and name == 'manager':
            grants[module + '.read'] = 'own'
            grants.update(recipe.get('delegation', {}))
        rid = fixture.role(tenant, subjects[name], grants) if grants else None
        fixture.member(tenant, subjects[name], ([rid] if rid else []) + extra)
(private / 'personas.json').write_text(json.dumps({'password': password, 'subjects': subjects, 'usernames': usernames})); (private / 'personas.json').chmod(0o600)
