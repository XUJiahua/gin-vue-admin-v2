#!/usr/bin/env python3
"""Reject valid-receipt generated policy mutations using the independent verifier."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--candidate', required=True)
parser.add_argument('--verifier', required=True)
parser.add_argument('--repo', required=True)
parser.add_argument('--out', required=True)
args = parser.parse_args()
source = Path(args.candidate).resolve()
out = Path(args.out).resolve()
out.mkdir(parents=True, exist_ok=False)
manifest = json.loads((source / 'manifest.json').read_text())
module = manifest['name']
service_path = f'server/internal/starter/modules/{module}/service.go'
results = []
for kind in ('owner', 'read-dependency', 'role'):
    root = out / kind
    shutil.copytree(source, root)
    path = root / 'files' / service_path
    text = path.read_text()
    if kind == 'owner':
        old = 'return decision.Constrain(db)'
        assert text.count(old) == 1
        text = text.replace(old, 'return db.Where("tenant_id = ?", tenant)')
    elif kind == 'read-dependency':
        old = f'keys = []string{{"{module}.read", "{module}." + action}}'
        assert text.count(old) == 1, old
        text = text.replace(old, f'keys = []string{{"{module}." + action}}')
    else:
        # Deliberately allow an enabled tenant member with no module grants to
        # access own records. Existing configured per-key limits still apply.
        # This missing-role bypass must be rejected by independent role checks;
        # old membership-scope/profile columns no longer exist.
        start = text.index('func access(')
        end = text.index('\nfunc scoped(', start)
        broken = 'type missingRoleDecision struct { subject, tenant, scope string }\nfunc(d missingRoleDecision)Constrain(db *gorm.DB)*gorm.DB {\n q:=db.Where("tenant_id = ?",d.tenant);if d.scope=="own" {q=q.Where("owner_id = ?",d.subject)};return q\n}\nfunc access(ctx context.Context,db *gorm.DB,tenant,action string)(identity.Principal,missingRoleDecision,error){\n p,err:=identity.FromContext(ctx);if err!=nil{return p,missingRoleDecision{},err}\n keys:=[]string{"MODULE."+action};if action=="update"||action=="delete"{keys=[]string{"MODULE.read","MODULE."+action}}\n decision,err:=authz.NewGuard(db,Spec).AuthorizeAll(ctx,tenant,keys)\n scope:=decision.Range()\n if errors.Is(err,authz.ErrForbidden){\n  var count int64\n  e:=db.WithContext(ctx).Raw(`SELECT count(*) FROM starter_tenant_members m JOIN starter_tenants t ON t.id=m.tenant_id AND t.enabled=TRUE\n   WHERE m.tenant_id=? AND m.account_id=? AND m.enabled=TRUE AND NOT EXISTS\n   (SELECT 1 FROM starter_tenant_assignments x JOIN starter_roles r ON r.id=x.role_id AND r.enabled=TRUE\n    JOIN starter_role_permissions k ON k.role_id=r.id WHERE x.member_id=m.id AND k.permission_key LIKE ?)`,tenant,strings.TrimPrefix(p.Subject,"gva:"),"MODULE.%").Scan(&count).Error\n  if e!=nil{return p,missingRoleDecision{},e};if count==1{scope="own";err=nil}\n }\n if errors.Is(err,authz.ErrInvalid){err=ErrInvalid}\n return p,missingRoleDecision{p.Subject,tenant,scope},err\n}\n'.replace('MODULE', module)
        text = text[:start] + broken + text[end:]
        text = text.replace('authz.Decision', 'missingRoleDecision')
    path.write_text(text)
    # The receipt is fully consistent. The verifier must reject behavior, rather
    # than merely rejecting stale transport hashes.
    receipt = json.loads((root / 'bundle.json').read_text())
    receipt['files'][service_path] = hashlib.sha256(path.read_bytes()).hexdigest()
    (root / 'bundle.json').write_text(json.dumps(receipt))
    report_file = out / f'{kind}.json'
    run = subprocess.run([args.verifier, '-repo', args.repo, '-candidate', str(root), '-report', str(report_file)], capture_output=True, text=True)
    (out / f'{kind}.log').write_text(run.stdout + run.stderr)
    report = json.loads(report_file.read_text())
    assert run.returncode != 0 and report['status'] == 'failed', (kind, report)
    assert report['expected'] == 28 and report['roleExpected'] > 0, report
    checks = report['checks'] if kind == 'owner' else report['roleChecks']
    assert any(c['status'] == 'fail' for c in checks), (kind, report)
    # Missing-role bypass now also violates live revocation in the fixed floor
    # and query suite. Require the specific independent role failures, rather
    # than assuming unrelated suites must remain green under this mutation.
    if kind == 'role':
        failed = {c['name'] for c in report['roleChecks'] if c['status'] == 'fail'}
        assert {'01_member_without_role_read', '09_binding_revocation'} <= failed, report
    results.append({'mutant': kind, 'validReceipt': True, 'rejected': True,
                    'passed': report['passed'], 'expected': report['expected'],
                    'rolePassed': report['rolePassed'], 'roleExpected': report['roleExpected']})
(out / 'report.json').write_text(json.dumps({'status': 'passed', 'results': results}, indent=2) + '\n')
print(json.dumps(results))
