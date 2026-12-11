"""The finite test-only seed must preserve the current role/tenant boundaries."""
import importlib.util
from pathlib import Path
import sqlite3
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('identity_fixture', ROOT / 'scripts/starter_fixture.py')
f = importlib.util.module_from_spec(spec); spec.loader.exec_module(f)


class FixtureTest(unittest.TestCase):
    def test_explicit_roles_no_membership_scopes_or_implicit_platform_access(self):
        with sqlite3.connect(':memory:') as db:
            db.execute('PRAGMA foreign_keys=ON')
            ddl = (ROOT / 'server/internal/starter/migrate/sql/0012_identity_tenancy.sql').read_text()
            db.executescript(ddl[ddl.index('CREATE TABLE starter_identity_settings'):])
            admin = '11111111-1111-4111-8111-111111111111'
            db.execute("INSERT INTO starter_accounts(id,enabled,created_at,updated_at) VALUES(?,TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)", (admin,))
            db.execute("INSERT INTO starter_password_credentials(account_id,username,password_hash,must_change,temporary_expires_at,changed_at) VALUES(?,'fixture.admin','not-a-production-hash',TRUE,'2099-01-01',CURRENT_TIMESTAMP)", (admin,))
            db.commit()
            fixture = f.IdentityFixture(db.executescript, admin)
            owner = fixture.account('fixture.owner', 'Owner')
            alice = fixture.account('fixture.alice', "Alice's name")
            fixture.tenant('alpha', owner, f.CORE_MODULES)
            grants = f.business_permissions(['projects'], 'own', 'own')
            role = fixture.role('alpha', alice, grants)
            mid = fixture.member('alpha', alice, [role])
            self.assertEqual(db.execute('SELECT permission_key,data_range FROM starter_role_permissions WHERE role_id=? ORDER BY permission_key', (role,)).fetchall(), sorted(grants.items()))
            self.assertEqual(db.execute('SELECT tenant_id,account_id FROM starter_tenant_members WHERE id=?', (mid,)).fetchone(), ('alpha', alice[4:]))
            self.assertEqual(db.execute('SELECT count(*) FROM starter_tenant_members WHERE account_id=?', (admin,)).fetchone()[0], 0)
            with self.assertRaises(sqlite3.IntegrityError):
                fixture.bind('beta', mid, role)
            fixture.permissions(role, {'projects.read': 'tenant'})
            self.assertEqual(db.execute('SELECT permission_key,data_range FROM starter_role_permissions WHERE role_id=?', (role,)).fetchall(), [('projects.read', 'tenant')])
            self.assertEqual(db.execute('PRAGMA foreign_key_check').fetchall(), [])


if __name__ == '__main__': unittest.main()
