#!/usr/bin/env python3
"""Disposable GitHub Actions only: real release + least privilege + restore drill."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import time
import socket
import urllib.error
import urllib.request
import uuid
import secrets
from starter_environment import Environment, private_directory
from starter_fixture import CORE_MODULES, bootstrap_plan, role_id

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get('STARTER_RELEASE_DIR', str(ROOT / 'starter-release')))
if not OUT.is_absolute(): OUT = ROOT / OUT
# Both levels are explicit private producers. Path.mkdir(parents=True, mode=0700)
# applies that mode only to the leaf, so the family previously inherited0755/0775.
ORACLES = private_directory(Path(os.environ['STARTER_PREVIEW_HOME']) / 'oracles')
REPORT = ORACLES / ('delivery-'+str(uuid.uuid4()))
PG = os.environ.get('STARTER_DELIVERY_POSTGRES_CONTAINER', '')
PASSWORD = secrets.token_hex(24)
JWT = 'ci-jwt-independent-4f7866d6ff294f50a1f5d9e4'
OBSERVE = 'ci-observe-independent-fdf13c4a1eea4438ba21343c'
OWNER = 'starter_owner'
APP = 'starter_app'
PG_PORT = int(os.environ.get('STARTER_DELIVERY_POSTGRES_PORT', '5432'))
BASE_PORT = int(os.environ.get('STARTER_DELIVERY_BASE_PORT', '18081'))
NAME_PREFIX = os.environ.get('STARTER_DELIVERY_NAME_PREFIX', 'starter-delivery')
IMAGE = NAME_PREFIX + ':ci'
BASE = f'http://127.0.0.1:{BASE_PORT}'
checks = []
containers = []
manager = Environment(REPORT)
targets = {}
datasets = {}

def run(args, *, data=None, env=None, check=True):
    result = subprocess.run(args, input=data, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env, cwd=ROOT)
    if check and result.returncode:
        # All inputs here are synthetic CI fixtures. Keep SQL/user values out of reports.
        raise RuntimeError(f'{args[0]} failed: {result.stderr.decode()[-4000:]}')
    return result

def sql(query, *, db='starter_delivery', role=OWNER, password=None, check=True):
    d=datasets[db];role=d['app'] if role==APP else d['owner']
    # Existing oracle SQL names denote the two exact roles in its exclusive Dataset.
    query=query.replace('starter_app',d['app']).replace('starter_owner',d['owner'])
    password=d['passwords']['app' if role==d['app'] else 'owner']
    return run(['docker','exec','-i','-e','PGPASSWORD='+password,d['containerId'],'psql','-h','127.0.0.1','-U',role,'-d',d['database'],'-v','ON_ERROR_STOP=1','-A','-t','-c',query],check=check)

def scalar(query, db='starter_delivery'):
    return sql(query, db=db).stdout.decode().strip()

def owner_env(db='starter_delivery'):
    return {**os.environ,'STARTER_DATABASE_DSN':datasets[db]['ownerDSN'],'DELIVERY_CI_PASSWORD':PASSWORD}

def ctl(*args, db='starter_delivery'):
    return run([str(OUT/'starterctl'),*args],env=owner_env(db)).stdout

def http(path, method='GET', data=None, token='', headers=None, base=None, expected=200):
    base=base or BASE
    hdr = dict(headers or {})
    if token:
        hdr['x-token'] = token
    if isinstance(data, dict):
        data = json.dumps(data).encode()
        hdr['Content-Type'] = 'application/json'
    request = urllib.request.Request(base + path, data=data, method=method, headers=hdr)
    try:
        response = urllib.request.urlopen(request, timeout=10)
    except urllib.error.HTTPError as error:
        response = error
    raw = response.read()
    assert response.status == expected, (path, response.status, raw.decode(errors='replace')[:400])
    return raw, response.headers

def login(username='delivery.alice', base=None):
    raw, hdr = http('/api/base/login', 'POST', {'username': username, 'password': PASSWORD}, base=base)
    value = json.loads(raw)
    assert value['code'] == 0, value
    assert not any('x-token=' in cookie for cookie in hdr.get_all('Set-Cookie', []))
    return value['data']['token']

def data(path, method='GET', body=None, token='', base=None, headers=None):
    raw, hdr = http(path, method, body, token, headers, base=base)
    value = json.loads(raw)
    assert value['code'] == 0, value
    return value.get('data'), hdr

def grants(db='starter_delivery'):
    d=datasets[db]
    run(['docker','exec','-i','-e','PGPASSWORD='+d['passwords']['owner'],d['containerId'],'psql','-X','-h','127.0.0.1','-U',d['owner'],'-d',d['database'],'-v','app_role='+d['app'],'-v','ON_ERROR_STOP=1'],data=(OUT/'runtime-grants.sql').read_bytes())

def start(name, port, db):
    global BASE, JWT, OBSERVE
    target=manager.call('start',targets[db]) if db=='starter_delivery' else targets[db]
    targets[db]=target;d=manager.control(target);datasets[db]=d['dataset']
    inspected=json.loads(run(['docker','inspect',d['artifactContainer']['id']]).stdout)[0]
    assert inspected['HostConfig']['ReadonlyRootfs'] and inspected['Config']['User']=='65532:65532'
    runtime=json.loads(Path(d['privateEnvironmentFile']).read_text());JWT=runtime['STARTER_JWT_KEY'];OBSERVE=runtime['STARTER_OBSERVE_TOKEN']
    containers.append(d['artifactContainer']['id'])
    if db=='starter_delivery':BASE=d['origins']['local']
    return d['origins']['local']

def browser(base, suffix):
    target=next(t for t in targets.values() if t['origins']['local']==base)
    manager.call('browser',target,worktree=target['worktree'],suite='embedded',personas=str(REPORT/'personas.json'),evidence=str(REPORT/('browser-'+suffix)),expected=3)
    checks.append('built frontend browser: '+suffix+' (3 tests)')

def snapshot(db):
    tables = ['starter_v2_schema_migrations','sys_users','jwt_blacklists','starter_account_provisions','starter_identity_bindings','starter_oidc_flows','starter_oidc_sessions','starter_memberships','starter_membership_managers','starter_projects','starter_workorders','starter_customers','starter_customer_imports','starter_attachments','starter_attachment_blobs','starter_attachment_imports','starter_audit_events','starter_access_namespaces','starter_access_roles','starter_access_role_permissions','starter_access_bindings','starter_access_profiles','starter_access_change_details']
    # Optional tables are explicitly installed offline even when the module is
    # disabled. Preserve the original inventory and digest all six new stores.
    tables += ['starter_tunnel_sites','starter_tunnel_agents','starter_tunnel_applications','starter_tunnel_enrollments','starter_tunnel_tickets','starter_tunnel_sessions']
    actual=scalar("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename",db).splitlines()
    assert set(actual)==set(tables), ('snapshot inventory drift',actual)

    result = {}
    for table in tables:
        # Digest all rows (not just counts), deterministic row order, never publish payloads.
        raw = sql(f"SELECT coalesce(json_agg(r ORDER BY row_to_json(r)::text)::text,'[]') FROM (SELECT * FROM {table}) r", db=db).stdout
        result[table] = hashlib.sha256(raw).hexdigest()
    return result

def main():
    private_directory(REPORT)
    artifact=json.loads((OUT/'manifest.json').read_text());source=artifact['revision']
    worktree=manager.linked(ROOT,source,OUT/'manifest.json')
    target=manager.call('allocate',artifact=str(OUT/'manifest.json'),worktree=worktree,fixture='none',runId=manager.run_id)
    targets['starter_delivery']=target;datasets['starter_delivery']=manager.control(target)['dataset']
    # Existing-role collision setup is replaced by exact registered cluster/role/database OID ownership.
    assert datasets['starter_delivery']['objectIdentity'] and datasets['starter_delivery']['clusterSystemIdentifier']
    subjects = {}
    for name in ['alice', 'reader', 'ungranted', 'operator', 'delegate']:
        user_uuid = str(uuid.uuid4())
        subjects[name] = 'gva:' + user_uuid
        path = REPORT / (name + '-plan.json')
        path.write_text(json.dumps({'format': 'starter-account-provision/v1', 'uuid': user_uuid, 'username': 'delivery.' + name, 'nickname': name, 'mode': 'local-password'}))
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        ctl('account-apply', '-plan', str(path), '-plan-sha256', digest, '-password-env', 'DELIVERY_CI_PASSWORD')
    (REPORT/'personas.json').write_text(json.dumps({'password':PASSWORD}));(REPORT/'personas.json').chmod(0o600)
    initial=bootstrap_plan('alpha',subjects['operator'],[{'subject':subjects['alice'],'readScope':'own','writeScope':'own'},{'subject':subjects['reader'],'readScope':'tenant','writeScope':'none'},{'subject':subjects['delegate'],'readScope':'own','writeScope':'own'}],CORE_MODULES,manager_subjects=[subjects['alice']])
    delegate_role=role_id('alpha',subjects['delegate'])
    initial['roles']=[r for r in initial['roles'] if r['id']!=delegate_role]
    initial['bindings']=[b for b in initial['bindings'] if b['subject']!=subjects['delegate']]
    access_path=REPORT/'explicit-access.json';access_path.write_text(json.dumps(initial))
    ctl('access-check','-plan',str(access_path))
    ctl('access-apply','-plan',str(access_path),'-plan-sha256',hashlib.sha256(access_path.read_bytes()).hexdigest())
    ctl('bind', '-issuer', 'https://identity.example/ci', '-external-subject', 'fixed-ci-subject', '-subject', subjects['alice'])
    grants()
    denied = ["CREATE TABLE should_deny (id int)", "CREATE TEMP TABLE should_deny (id int)", "UPDATE sys_users SET enable=1 WHERE false", "UPDATE starter_v2_schema_migrations SET checksum='x' WHERE false", "UPDATE starter_account_provisions SET mode='local-password' WHERE false", "UPDATE starter_membership_managers SET enabled=true WHERE false", "TRUNCATE starter_projects", "UPDATE starter_identity_bindings SET enabled=true WHERE false", "DELETE FROM starter_customer_imports WHERE false", "DELETE FROM starter_attachment_imports WHERE false", "SELECT actor FROM starter_audit_events", "INSERT INTO starter_access_namespaces(id,kind,tenant_id,bootstrapped,version,revision) VALUES('tenant:forbidden','tenant','forbidden',false,1,1)", "UPDATE starter_access_namespaces SET bootstrapped=true WHERE false", "UPDATE starter_access_namespaces SET version=2 WHERE false", "UPDATE starter_access_profiles SET can_edit_roles=true WHERE false", "DELETE FROM starter_access_roles WHERE false", "DELETE FROM starter_access_bindings WHERE false", "SELECT before_json FROM starter_access_change_details"]
    for query in denied:
        result = sql(query, role=APP, password='app-ci-only', check=False)
        assert result.returncode != 0 and b'permission denied' in result.stderr, (query, result.stderr)
    checks.append(str(len(denied))+' least-privilege SQL denials; no DDL/account/fixed-profile/namespace-bootstrap/hard-delete/proof/global audit access')
    # Default grants remain unchanged: only the separate tunnel-grants.sql can
    # authorize the optional module. These are additional, independent denials.
    for table in ['starter_tunnel_sites','starter_tunnel_agents','starter_tunnel_applications','starter_tunnel_enrollments','starter_tunnel_tickets','starter_tunnel_sessions']:
        result = sql('SELECT * FROM '+table+' LIMIT 0', role=APP, check=False)
        assert result.returncode != 0 and b'permission denied' in result.stderr, table
    checks.append('6 additional disabled-tunnel store read denials under unchanged default grants')
    start(NAME_PREFIX+'-source', BASE_PORT, 'starter_delivery')
    token = login()
    http('/api/starter/me', token='', expected=401)
    http('/api/starter/me', headers={'Cookie': 'x-token=' + token}, expected=401)
    for path in ['/api/autoCode/getDB', '/api/customer/getExaCustomerList', '/api/sysExportTemplate/exportExcel', '/api/swagger/index.html', '/not-a-build-asset', '/api/user/getUserInfo']:
        http(path, token=token, expected=404)
    checks.append('production HTTP surface and ambient cookie rejection')
    # Actual role/binding writes under the unprivileged embedded process, not owner SQL.
    delegate_token=login('delivery.delegate')
    http('/api/starter/tenants/alpha/projects',token=delegate_token,expected=403)
    access='/api/starter/tenants/alpha/access'
    def access_mutate(input, method, path, auth, base=None):
        preview,_=data(access+'/'+('roles' if input['kind']=='role' else 'bindings')+'/preview','POST',input,auth,base=base)
        input={**input,'previewHash':preview['previewHash']}
        return data(access+path,method,input,auth,base=base)[0]
    roles,_=data(access+'/roles',token=token)
    change={'kind':'role','expectedRevision':roles['namespace']['revision'],'role':{'name':'Runtime-created readers','description':'Low-privilege administration proof','administrative':False,'enabled':True,'version':0,'permissions':{'projects.read':'own'}}}
    created_role=access_mutate(change,'POST','/roles',token)['after']
    def binding_change(auth, enabled, base=None):
        bindings,_=data(access+'/bindings?subject='+subjects['delegate'],token=auth,base=base)
        items=[{'roleId':b['roleId'],'enabled':b['enabled']} for b in bindings['bindings'] if b['roleId']!=created_role['id']]
        items.append({'roleId':created_role['id'],'enabled':enabled})
        return access_mutate({'kind':'bindings','expectedRevision':bindings['namespace']['revision'],'bindings':{'subject':subjects['delegate'],'setHash':bindings['setHash'],'items':items}},'PUT','/bindings',auth,base)
    binding_change(token,True)
    http('/api/starter/tenants/alpha/projects',token=delegate_token)
    http('/api/starter/tenants/alpha/projects','POST',{'title':'missing create key'},delegate_token,expected=403)
    http('/api/starter/tenants/alpha/customers',token=delegate_token,expected=403)
    http('/api/starter/tenants/alpha/members',token=delegate_token,expected=403)
    checks.append('unprivileged embedded HTTP role CRUD/preview/binding/audit and explicit-key default-deny')

    trace = '00-12345678901234567890123456789012-1234567890123456-01'
    customer, corr = data('/api/starter/tenants/alpha/customers', 'POST', {'name': 'Restore customer', 'phone': 'private-contact-ci'}, token, headers={'traceparent': trace, 'X-Request-ID': 'forged'})
    assert corr['X-Request-ID'] != 'forged'
    assert scalar("SELECT trace_id FROM starter_audit_events WHERE resource_id='" + customer['id'] + "'") == '12345678901234567890123456789012'
    data('/api/starter/tenants/alpha/projects', 'POST', {'title': 'Delivery project'}, token)
    order, order_headers = data('/api/starter/tenants/alpha/workorders', 'POST', {'title': 'Delivery order', 'status': 'open', 'priority': 1, 'urgent': False}, token)
    assert scalar("SELECT request_id FROM starter_audit_events WHERE resource_id='" + order['id'] + "'") == order_headers['X-Request-ID']
    boundary = 'starter-ci-boundary'
    payload = b'private-attachment-ci\n'
    multipart = ('--' + boundary + '\r\nContent-Disposition: form-data; name="file"; filename="restore-ci.txt"\r\nContent-Type: application/octet-stream\r\n\r\n').encode() + payload + ('\r\n--' + boundary + '--\r\n').encode()
    attachment = json.loads(http('/api/starter/tenants/alpha/attachments', 'POST', multipart, token, {'Content-Type': 'multipart/form-data; boundary=' + boundary})[0])['data']
    assert http('/api/starter/tenants/alpha/attachments/' + attachment['id'] + '/content', token=token)[0] == payload
    checks.append('low-privilege real CRUD projects/workorders/customers/blob + request/trace audit')
    http('/metrics', token=token, expected=401)
    metrics = http('/metrics', headers={'X-Starter-Observe-Token': OBSERVE})[0].decode()
    assert 'starter_http_duration_seconds_bucket' in metrics and 'private-contact-ci' not in metrics and customer['id'] not in metrics
    sql('REVOKE INSERT ON starter_audit_events FROM starter_app')
    http('/readyz', expected=503)
    http('/api/health')
    http('/api/starter/tenants/alpha/customers', 'POST', {'name': 'Must rollback', 'phone': ''}, token, expected=500)
    assert scalar("SELECT count(*) FROM starter_customers WHERE name='Must rollback'") == '0'
    sql('GRANT INSERT ON starter_audit_events TO starter_app')
    http('/readyz')
    sql('ALTER TABLE starter_account_provisions RENAME TO hidden_account_provisions')
    http('/readyz', expected=503)
    http('/api/health')
    sql('ALTER TABLE hidden_account_provisions RENAME TO starter_account_provisions')
    http('/readyz')
    checks.append('audit permission fault rollback; physical store failure readiness503/liveness200')
    browser(BASE, 'source')
    ctl('audit-read', '-tenant', 'alpha', '-limit', '100')
    ctl('audit-read', '-global-audit', '-limit', '100')
    before = snapshot('starter_delivery')
    backup=manager.call('backup',targets['starter_delivery'])
    backup_manifest=json.loads(Path(backup['manifestPath']).read_text());dump=Path(backup_manifest['path']).read_bytes()
    restored_target=manager.call('restore',targets['starter_delivery'],backup=backup['manifestPath'],worktree=manager.linked(ROOT,source,OUT/'manifest.json'))
    targets['starter_restored']=restored_target;datasets['starter_restored']=manager.control(restored_target)['dataset']
    after=snapshot('starter_restored')
    assert before==after,'restored data digests differ'
    ctl('check',db='starter_restored')
    restored=start(NAME_PREFIX+'-restored',BASE_PORT+1,'starter_restored')
    restored_token = login(base=restored)
    assert http('/api/starter/tenants/alpha/attachments/' + attachment['id'] + '/content', token=restored_token, base=restored)[0] == payload
    restored_customer, _ = data('/api/starter/tenants/alpha/customers/' + customer['id'], token=restored_token, base=restored)
    assert restored_customer['phone'] == 'private-contact-ci'
    restored_delegate=login('delivery.delegate',restored)
    http('/api/starter/tenants/alpha/projects',token=restored_delegate,base=restored)
    restored_roles,_=data(access+'/roles',token=restored_token,base=restored)
    assert any(r['id']==created_role['id'] and r['permissions']==created_role['permissions'] for r in restored_roles['roles'])
    binding_change(restored_token,False,restored)
    http('/api/starter/tenants/alpha/projects',token=restored_delegate,base=restored,expected=403)
    browser(restored, 'restored')
    checks.append('pg_dump/restore full-row digests for '+str(len(before))+' stores including roles/profile/bindings/generation/audit details, offline checks, original credentials, local role revocation and exact blob download')
    # A positive control proves shared issuer/key acceptance BEFORE logout, so401 is not an issuer mismatch.
    manager.call('destroy',targets['starter_restored'])
    replica=manager.call('replica',targets['starter_delivery'],worktree=manager.linked(ROOT,source,OUT/'manifest.json'))
    second=replica['origins']['local'];containers.append(manager.control(replica)['artifactContainer']['id'])
    revoked_token=login()
    http('/api/starter/me',token=revoked_token,base=second)
    data('/api/starter/auth/logout','POST',token=revoked_token)
    http('/api/starter/me',token=revoked_token,expected=401)
    http('/api/starter/me',token=revoked_token,base=second,expected=401)
    checks.append('database logout revocation visible to fresh replica')
    logs = b''
    for target in manager.targets:
        public=json.loads((Path(os.environ['STARTER_PREVIEW_HOME'])/'instances'/target['instanceId']/'environment.json').read_text())
        for record in public.get('runtimeLogEvidence',[]):
            raw=Path(record['file']).read_bytes();assert hashlib.sha256(raw).hexdigest()==record['sha256'];logs+=raw
    for name in containers:
        result = run(['docker', 'logs', name],check=False)
        logs += result.stdout + result.stderr
    for secret in [JWT, OBSERVE, PASSWORD, token, revoked_token, 'private-contact-ci', 'private-attachment-ci']:
        assert secret.encode() not in logs, 'runtime log redaction failed'
    (REPORT / 'runtime.jsonl').write_bytes(logs)
    (REPORT / 'runtime.jsonl').chmod(0o600)
    report = {'format': 'starter-delivery-verification/v1', 'status': 'passed', 'checks': checks,'runId':manager.run_id,'sourceCommit':source,'sourceHash':artifact['sourceHash'],'buildId':artifact['buildId'],'artifactSHA256':artifact['files']['starterd'],'instanceIds':[t['instanceId'] for t in manager.targets], 'readiness':{'command':'starterd in read-only container, user 65532:65532, host network','host':'127.0.0.1','origins':[BASE,restored,second],'probeURLs':[origin+'/readyz' for origin in [BASE,restored,second]],'expectedStatus':200},'sourceSnapshot': before, 'restoredSnapshot': after, 'backupSha256': hashlib.sha256(dump).hexdigest(), 'releaseManifestSha256': hashlib.sha256((OUT / 'manifest.json').read_bytes()).hexdigest(), 'limitations': ['synthetic isolated CI only', 'no real staging/production target', 'no capacity/availability guarantee']}
    (REPORT / 'report.json').write_text(json.dumps(report, indent=2) + '\n')
    (REPORT / 'report.json').chmod(0o600)
    print(json.dumps({'status': 'passed', 'checks': checks}, indent=2))

if __name__ == '__main__':
    try:
        main()
    finally:
        try:manager.close()
        finally:(REPORT/'personas.json').unlink(missing_ok=True)
