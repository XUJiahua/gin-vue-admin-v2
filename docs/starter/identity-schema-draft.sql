-- DESIGN DRAFT ONLY: not an installed migration, no DROP or production seed.
-- Read identity-design.md; governance invariants require its locked service transaction.
-- Shared PostgreSQL / SQLite DDL. UUIDs and UTC timestamps are supplied by the service.
-- SQLite callers MUST enable PRAGMA foreign_keys=ON on EVERY connection.
-- Application validates lengths, canonical UUID/usernames and compiled permission keys.

CREATE TABLE starter_identity_settings (
 singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
 initialized_at TIMESTAMP,
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0)
);
-- The future migration inserts singleton=1 with initialized_at=NULL; init locks it.

CREATE TABLE starter_accounts (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 username VARCHAR(64) NOT NULL UNIQUE,
 display_name VARCHAR(100) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE CHECK (enabled IN (TRUE,FALSE)),
 deleted_at TIMESTAMP,
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 platform_assignment_version BIGINT NOT NULL DEFAULT 1 CHECK (platform_assignment_version > 0),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL,
 CHECK (length(username) BETWEEN 5 AND 64),
 CHECK (username = lower(username))
);

CREATE TABLE starter_password_credentials (
 account_id VARCHAR(36) PRIMARY KEY NOT NULL REFERENCES starter_accounts(id),
 password_hash TEXT NOT NULL,
 must_change BOOLEAN NOT NULL CHECK (must_change IN (TRUE,FALSE)),
 temporary_expires_at TIMESTAMP,
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 changed_at TIMESTAMP NOT NULL,
 CHECK (length(password_hash) > 0),
 CHECK ((must_change=TRUE AND temporary_expires_at IS NOT NULL)
     OR (must_change=FALSE AND temporary_expires_at IS NULL))
);
-- No credential row => local password login/reset forbidden.

CREATE TABLE starter_tenants (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 display_name VARCHAR(100) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE CHECK (enabled IN (TRUE,FALSE)),
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL
);

CREATE TABLE starter_tenant_members (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 tenant_id VARCHAR(36) NOT NULL REFERENCES starter_tenants(id),
 account_id VARCHAR(36) NOT NULL REFERENCES starter_accounts(id),
 enabled BOOLEAN NOT NULL DEFAULT TRUE CHECK (enabled IN (TRUE,FALSE)),
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 assignment_version BIGINT NOT NULL DEFAULT 1 CHECK (assignment_version > 0),
 platform_appointed_by VARCHAR(36),
 platform_appointed_at TIMESTAMP,
 platform_appointment_reason VARCHAR(500),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL,
 UNIQUE (tenant_id,account_id),
 UNIQUE (tenant_id,id),
 CHECK ((platform_appointed_by IS NULL AND platform_appointed_at IS NULL
          AND platform_appointment_reason IS NULL)
     OR (platform_appointed_by IS NOT NULL AND platform_appointed_at IS NOT NULL
          AND platform_appointment_reason IS NOT NULL AND length(platform_appointment_reason) > 0))
);
CREATE INDEX starter_tenant_members_account ON starter_tenant_members(account_id,enabled,tenant_id);
-- Appointment provenance is retained, not an account FK: audit survives lifecycle changes.
-- On disable: assignments are untouched. On enable: all assignments are rechecked.
-- On remove: delete assignments then member; recreate => a NEW member id, never reuse.

CREATE TABLE starter_roles (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 kind VARCHAR(10) NOT NULL CHECK (kind IN ('platform','tenant')),
 tenant_id VARCHAR(36) REFERENCES starter_tenants(id),
 builtin_key VARCHAR(30),
 name VARCHAR(100) NOT NULL,
 canonical_name VARCHAR(100) NOT NULL,
 description VARCHAR(500) NOT NULL DEFAULT '',
 enabled BOOLEAN NOT NULL DEFAULT TRUE CHECK (enabled IN (TRUE,FALSE)),
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL,
 UNIQUE (id,kind),
 UNIQUE (tenant_id,id),
 CHECK ((kind='platform' AND tenant_id IS NULL AND builtin_key IS NOT NULL AND builtin_key='platform_admin')
     OR (kind='tenant' AND tenant_id IS NOT NULL AND (builtin_key IS NULL OR builtin_key='tenant_owner'))),
 CHECK (builtin_key IS NULL OR enabled=TRUE)
);
CREATE UNIQUE INDEX starter_roles_platform_builtin ON starter_roles(builtin_key) WHERE kind='platform';
CREATE UNIQUE INDEX starter_roles_tenant_builtin ON starter_roles(tenant_id,builtin_key) WHERE builtin_key IS NOT NULL AND kind='tenant';
CREATE UNIQUE INDEX starter_roles_tenant_name ON starter_roles(tenant_id,canonical_name) WHERE kind='tenant';
-- No platform custom roles in this proposal. Builtin matrices are service-immutable.

CREATE TABLE starter_role_permissions (
 role_id VARCHAR(36) NOT NULL,
 role_kind VARCHAR(10) NOT NULL CHECK (role_kind IN ('platform','tenant')),
 permission_key VARCHAR(160) NOT NULL,
 data_range VARCHAR(10) NOT NULL CHECK (data_range IN ('own','tenant','platform')),
 PRIMARY KEY (role_id,permission_key),
 FOREIGN KEY (role_id,role_kind) REFERENCES starter_roles(id,kind),
 CHECK ((role_kind='platform' AND data_range='platform' AND permission_key LIKE 'platform.%')
     OR (role_kind='tenant' AND data_range IN ('own','tenant') AND permission_key NOT LIKE 'platform.%'))
);
-- Compiled catalog further limits keys/ranges: e.g. members.manage=tenant, create=own.
-- Missing key means none. No deny, wildcard, raw profile or administrative role type.

CREATE TABLE starter_platform_assignments (
 account_id VARCHAR(36) NOT NULL REFERENCES starter_accounts(id),
 role_id VARCHAR(36) NOT NULL,
 role_kind VARCHAR(10) NOT NULL DEFAULT 'platform' CHECK (role_kind='platform'),
 source VARCHAR(10) NOT NULL CHECK (source IN ('operator','platform')),
 granted_by VARCHAR(200) NOT NULL,
 granted_at TIMESTAMP NOT NULL,
 PRIMARY KEY (account_id,role_id),
 FOREIGN KEY (role_id,role_kind) REFERENCES starter_roles(id,kind)
);
-- DELETE revokes. Version for PUT set replacement is on starter_accounts.

CREATE TABLE starter_tenant_assignments (
 tenant_id VARCHAR(36) NOT NULL,
 member_id VARCHAR(36) NOT NULL,
 role_id VARCHAR(36) NOT NULL,
 source VARCHAR(10) NOT NULL CHECK (source IN ('tenant','platform')),
 granted_by VARCHAR(200) NOT NULL,
 reason VARCHAR(500) NOT NULL DEFAULT '',
 granted_at TIMESTAMP NOT NULL,
 PRIMARY KEY (member_id,role_id),
 FOREIGN KEY (tenant_id,member_id) REFERENCES starter_tenant_members(tenant_id,id),
 FOREIGN KEY (tenant_id,role_id) REFERENCES starter_roles(tenant_id,id),
 CHECK (source <> 'platform' OR length(reason) > 0)
);
CREATE INDEX starter_tenant_assignments_role ON starter_tenant_assignments(tenant_id,role_id,member_id);
-- Composite FKs prevent assigning a foreign tenant or platform role to a member.
-- source=platform is service-limited to the builtin owner; persistent member badge above.

CREATE TABLE starter_external_identities (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 account_id VARCHAR(36) NOT NULL REFERENCES starter_accounts(id),
 issuer VARCHAR(512) NOT NULL,
 external_subject VARCHAR(255) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE CHECK (enabled IN (TRUE,FALSE)),
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 external_display_name VARCHAR(100),
 external_email VARCHAR(320),
 external_email_verified BOOLEAN CHECK (external_email_verified IN (TRUE,FALSE)),
 profile_seen_at TIMESTAMP,
 created_at TIMESTAMP NOT NULL,
 closed_at TIMESTAMP,
 UNIQUE (issuer,external_subject),
 UNIQUE (id,account_id),
 CHECK (length(issuer) BETWEEN 1 AND 512),
 CHECK (length(external_subject) BETWEEN 1 AND 255),
 CHECK ((enabled=TRUE AND closed_at IS NULL) OR (enabled=FALSE AND closed_at IS NOT NULL))
);
CREATE INDEX starter_external_identities_account ON starter_external_identities(account_id,enabled);
-- Never transfer account_id/issuer/sub; close, delete related sessions, retain unique key.
-- No automatic resurrection or JIT bypass for a closed identity. No email uniqueness.

CREATE TABLE starter_sessions (
 token_hash VARCHAR(64) PRIMARY KEY NOT NULL,
 account_id VARCHAR(36) NOT NULL REFERENCES starter_accounts(id),
 kind VARCHAR(20) NOT NULL CHECK (kind IN ('local','oidc','password_change')),
 external_identity_id VARCHAR(36),
 provider_id VARCHAR(50),
 access_cipher TEXT,
 created_at TIMESTAMP NOT NULL,
 expires_at TIMESTAMP NOT NULL,
 FOREIGN KEY (external_identity_id,account_id) REFERENCES starter_external_identities(id,account_id),
 CHECK (length(token_hash)=64),
 CHECK (expires_at > created_at),
 CHECK ((kind='oidc' AND external_identity_id IS NOT NULL AND provider_id IS NOT NULL AND access_cipher IS NOT NULL)
     OR (kind IN ('local','password_change') AND external_identity_id IS NULL AND provider_id IS NULL AND access_cipher IS NULL))
);
CREATE INDEX starter_sessions_account ON starter_sessions(account_id,expires_at);
CREATE INDEX starter_sessions_identity ON starter_sessions(external_identity_id);
CREATE INDEX starter_sessions_expiry ON starter_sessions(expires_at);
-- Local token is opaque x-token; OIDC token is opaque HttpOnly cookie.
-- Password-change sessions authorize ONLY change-password/logout, enforced on every request.
-- Revoke via deletion, not generation. No refresh tokens or JWT blacklist.

CREATE TABLE starter_oidc_flows (
 state_hash VARCHAR(64) PRIMARY KEY NOT NULL,
 provider_id VARCHAR(50) NOT NULL,
 nonce VARCHAR(100) NOT NULL,
 verifier VARCHAR(100) NOT NULL,
 expires_at TIMESTAMP NOT NULL,
 CHECK (length(state_hash)=64)
);
CREATE INDEX starter_oidc_flows_expiry ON starter_oidc_flows(expires_at);
-- Consume once transactionally; browser flow cookie/state correlation remains mandatory.
-- No self-link flow here; if C6 changes, add explicit purpose + initiator + reauth evidence.

CREATE TABLE starter_identity_audit_events (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 tenant_id VARCHAR(36),
 actor VARCHAR(200) NOT NULL,
 auth_method VARCHAR(20) NOT NULL,
 action VARCHAR(80) NOT NULL,
 resource_id VARCHAR(200) NOT NULL,
 source VARCHAR(20) NOT NULL,
 reason VARCHAR(500) NOT NULL DEFAULT '',
 before_json TEXT NOT NULL DEFAULT '{}',
 after_json TEXT NOT NULL DEFAULT '{}',
 request_id VARCHAR(100) NOT NULL DEFAULT '',
 trace_id VARCHAR(100) NOT NULL DEFAULT '',
 span_id VARCHAR(100) NOT NULL DEFAULT '',
 created_at TIMESTAMP NOT NULL
);
CREATE INDEX starter_identity_audit_tenant_time ON starter_identity_audit_events(tenant_id,created_at,id);
CREATE INDEX starter_identity_audit_resource ON starter_identity_audit_events(resource_id,created_at,id);
-- JSON is scrubbed structured data, not credential hashes/tokens/passwords or raw input.
-- No lifecycle FK: deletion of members/roles must not erase audit history.
-- Existing starter_audit_events remains the business CRUD audit table (not redefined here).
-- Last-owner/admin counts, own-assignment, snapshot decisions and audit atomicity
-- are mandatory locked service invariants, NOT guaranteed by this DDL alone.
