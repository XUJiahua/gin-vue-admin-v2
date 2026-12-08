"""Finite current-model SQL fixtures for exclusively owned disposable databases.

Not imported by production or exposed as a starterctl command. Callers first run
real install/init, then explicitly provide an owner SQL executor. Password hashes
come from that init credential; no hashing or authentication protocol is copied.
Online creation/protection/authorization is exercised separately over real HTTP.
"""
import re
import uuid

CORE_MODULES = ['projects', 'workorders', 'customers', 'attachments']
MANAGEMENT_KEYS = ['tenant.read', 'tenant.update', 'members.read', 'members.manage',
                   'accounts.search', 'accounts.create', 'roles.read', 'roles.manage',
                   'assignments.read', 'assignments.manage', 'audit.read']


def literal(value):
    return "'" + str(value).replace("'", "''") + "'"


def role_id(tenant, label):
    return str(uuid.uuid5(uuid.NAMESPACE_URL, 'starter-disposable:' + tenant + ':' + label))


def business_permissions(modules, read, write):
    grants = {}
    for module in modules:
        assert re.fullmatch('[a-z][a-z0-9]*', module)
        if read != 'none': grants[module + '.read'] = read
        if write != 'none':
            grants[module + '.create'] = 'own'
            grants[module + '.update'] = write
            grants[module + '.delete'] = write
    return grants


class IdentityFixture:
    def __init__(self, sql, initialized_account_id):
        self.sql = sql
        self.operator = str(uuid.UUID(initialized_account_id))
        # Deliberate fixture-only conversion. Product init remains restricted and
        # first-login rotation is covered by the identity journey, not bypassed there.
        self.sql(f'UPDATE starter_password_credentials SET must_change=FALSE, temporary_expires_at=NULL WHERE account_id={literal(self.operator)};')

    def account(self, username, name, *, account_id=None, local=True):
        account_id = str(uuid.UUID(account_id)) if account_id else str(uuid.uuid4())
        self.sql(f'''INSERT INTO starter_accounts(id,display_name,email,enabled,created_at,updated_at)
VALUES({literal(account_id)},{literal(name)},{literal(username + '@example.test')},TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);''')
        if local:
            self.sql(f'''INSERT INTO starter_password_credentials(account_id,username,password_hash,must_change,changed_at)
SELECT {literal(account_id)},{literal(username)},password_hash,FALSE,CURRENT_TIMESTAMP
FROM starter_password_credentials WHERE account_id={literal(self.operator)};''')
        return 'gva:' + account_id

    def tenant(self, tenant, owner_subject, modules):
        assert re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}', tenant)
        self.sql(f'''INSERT INTO starter_tenants(id,display_name,enabled,created_at,updated_at)
VALUES({literal(tenant)},{literal(tenant)},TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);''')
        owner_role = self.role(tenant, 'owner', {**business_permissions(modules, 'tenant', 'tenant'), **dict.fromkeys(MANAGEMENT_KEYS, 'tenant')}, builtin='tenant_owner')
        self.member(tenant, owner_subject, [owner_role])
        return owner_role

    def role(self, tenant, label, permissions, *, builtin=None):
        rid = role_id(tenant, label)
        self.sql(f'''INSERT INTO starter_roles(id,kind,tenant_id,builtin_key,name,canonical_name,description,enabled,created_at,updated_at)
VALUES({literal(rid)},'tenant',{literal(tenant)},{literal(builtin) if builtin else 'NULL'},
{literal(label)},{literal(label.lower())},'Explicit disposable fixture',TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);''')
        self.permissions(rid, permissions)
        return rid

    def permissions(self, rid, permissions):
        rid = str(uuid.UUID(rid))
        statements = [f'DELETE FROM starter_role_permissions WHERE role_id={literal(rid)};']
        for key, scope in sorted(permissions.items()):
            assert re.fullmatch('[a-z][a-zA-Z0-9.]*', key) and scope in ['own', 'tenant']
            statements.append(f"INSERT INTO starter_role_permissions(role_id,role_kind,permission_key,data_range) VALUES({literal(rid)},'tenant',{literal(key)},{literal(scope)});")
        self.sql('BEGIN;\n' + '\n'.join(statements) + '\nCOMMIT;')

    def member(self, tenant, subject, roles=()):
        account_id = str(uuid.UUID(subject.removeprefix('gva:')))
        mid = role_id(tenant, 'member:' + account_id)
        self.sql(f'''INSERT INTO starter_tenant_members(id,tenant_id,account_id,enabled,created_at,updated_at)
VALUES({literal(mid)},{literal(tenant)},{literal(account_id)},TRUE,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP);''')
        for rid in roles: self.bind(tenant, mid, rid)
        return mid

    def bind(self, tenant, member_id, rid):
        self.sql(f'''INSERT INTO starter_tenant_assignments(tenant_id,member_id,role_id,source,granted_by,reason,granted_at)
VALUES({literal(tenant)},{literal(member_id)},{literal(rid)},'tenant','operator','Explicit disposable fixture',CURRENT_TIMESTAMP);''')
