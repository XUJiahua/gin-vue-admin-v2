-- DESIGN DRAFT ONLY: not an installed migration, no DROP or production seed.
-- Read identity-design.md; governance invariants require its locked service transaction.
-- Shared PostgreSQL / SQLite DDL. Resource UUIDs and UTC timestamps come from the service.
-- Tenant IDs are immutable user-editable-at-creation slugs, NOT UUIDs (1..100 ASCII chars).
-- SQLite callers MUST enable PRAGMA foreign_keys=ON on EVERY connection.
-- Application validates lengths, canonical UUID/usernames and compiled permission keys.
-- C1-C8, G1, online provider management and P1/P2 are confirmed design decisions.
-- Implementation is authorized; the reviewed installed form is migration 0012.

CREATE TABLE starter_identity_settings (
 singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
 initialized_at TIMESTAMP,
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0)
);
-- The future migration inserts singleton=1 with initialized_at=NULL; init locks it.

CREATE TABLE starter_accounts (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 display_name VARCHAR(100),
 email VARCHAR(320),
 profile_seen_at TIMESTAMP,
 enabled BOOLEAN NOT NULL DEFAULT TRUE CHECK (enabled IN (TRUE,FALSE)),
 deleted_at TIMESTAMP,
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 platform_assignment_version BIGINT NOT NULL DEFAULT 1 CHECK (platform_assignment_version > 0),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL
);
-- UUID is the ONLY internal account identity. No username on OIDC accounts.
-- display_name/email are nullable verified-claim display/search projections;
-- local creation may initialize local profile values. No identity matching by them.
CREATE INDEX starter_accounts_display ON starter_accounts(display_name,id);
CREATE INDEX starter_accounts_email ON starter_accounts(email,id);
-- B-tree indexes do not promise substring search acceleration. Search remains bounded.

CREATE TABLE starter_password_credentials (
 account_id VARCHAR(36) PRIMARY KEY NOT NULL REFERENCES starter_accounts(id),
 username VARCHAR(64) UNIQUE,
 password_hash TEXT NOT NULL,
 must_change BOOLEAN NOT NULL CHECK (must_change IN (TRUE,FALSE)),
 temporary_expires_at TIMESTAMP,
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 changed_at TIMESTAMP NOT NULL,
 CHECK (username IS NULL OR (length(username) BETWEEN 5 AND 64 AND username=lower(username))),
 CHECK (length(password_hash) > 0),
 CHECK ((must_change=TRUE AND temporary_expires_at IS NOT NULL)
     OR (must_change=FALSE AND temporary_expires_at IS NULL))
);
-- No credential row => no local password login/reset; NULL username cannot log in.
-- Normal local/mixed password provisioning requires a canonical, non-NULL username.

CREATE TABLE starter_oidc_providers (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 name VARCHAR(100) NOT NULL,
 issuer VARCHAR(512) NOT NULL UNIQUE,
 client_id VARCHAR(255) NOT NULL,
 client_secret_cipher TEXT NOT NULL,
 secret_key_id VARCHAR(64) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE CHECK (enabled IN (TRUE,FALSE)),
 allow_jit BOOLEAN NOT NULL DEFAULT TRUE CHECK (allow_jit IN (TRUE,FALSE)),
 display_name_claim VARCHAR(100) NOT NULL DEFAULT 'name',
 email_claim VARCHAR(100) NOT NULL DEFAULT 'email',
 email_verified_claim VARCHAR(100) NOT NULL DEFAULT 'email_verified',
 scopes_json TEXT NOT NULL DEFAULT '["openid","profile","email"]',
 token_auth_method VARCHAR(30) NOT NULL DEFAULT 'client_secret_basic'
   CHECK (token_auth_method IN ('client_secret_basic','client_secret_post')),
 signing_algs_json TEXT NOT NULL DEFAULT '["RS256"]',
 auth_params_json TEXT NOT NULL DEFAULT '{}',
 discovery_json TEXT NOT NULL,
 jwks_json TEXT NOT NULL,
 introspection_endpoint VARCHAR(2048),
 session_check_mode VARCHAR(20) NOT NULL CHECK (session_check_mode IN ('introspection','refresh')),
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 auth_revision BIGINT NOT NULL DEFAULT 1 CHECK (auth_revision > 0),
 last_checked_at TIMESTAMP NOT NULL,
 created_by VARCHAR(36) NOT NULL,
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL,
 UNIQUE (id,issuer),
 CHECK (length(issuer) BETWEEN 1 AND 512),
 CHECK (length(client_id)>0 AND length(client_secret_cipher)>0 AND length(secret_key_id)>0),
 CHECK ((session_check_mode='introspection' AND introspection_endpoint IS NOT NULL
          AND length(introspection_endpoint)>0)
     OR (session_check_mode='refresh' AND introspection_endpoint IS NULL))
);
-- Issuer is SERVICE-IMMUTABLE; there is NO physical-delete API or soft-delete flag.
-- Retaining UNIQUE issuer prevents a replacement provider from claiming old bindings.
-- client_secret_cipher: versioned AES-GCM envelope, fresh nonce, AAD includes
-- provider UUID + issuer + purpose. Key material ONLY comes from the environment.
-- All GET/diagnostics/audit responses omit ciphertext/plaintext; show boolean only.
-- auth_revision is a technical credential/cache revision, NOT member generation.

CREATE TABLE starter_oidc_provider_checks (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 actor_account_id VARCHAR(36) NOT NULL REFERENCES starter_accounts(id),
 candidate_provider_id VARCHAR(36) NOT NULL,
 expected_version BIGINT NOT NULL CHECK (expected_version>=0),
 candidate_hmac VARCHAR(64) NOT NULL CHECK (length(candidate_hmac)=64),
 candidate_cipher TEXT NOT NULL,
 secret_key_id VARCHAR(64) NOT NULL,
 ssrf_policy_hash VARCHAR(64) NOT NULL CHECK (length(ssrf_policy_hash)=64),
 checked_at TIMESTAMP NOT NULL,
 expires_at TIMESTAMP NOT NULL,
 CHECK (expires_at>checked_at AND length(candidate_cipher)>0)
);
CREATE INDEX starter_oidc_provider_checks_expiry ON starter_oidc_provider_checks(expires_at);
-- Only SUCCESSFUL discovery/JWKS checks create receipts (default 5 minutes).
-- Candidate includes CONNECTION FIELDS + validated metadata + encrypted pending secret.
-- Label, reason, allow_jit and optional display claim mappings are NOT connection inputs;
-- changing them alone requires permission/version/audit, not a new receipt.
-- New providers, connection changes and enabling always require a fresh receipt.
-- New provider IDs do not exist yet: deliberately no FK for candidate_provider_id.
-- With receipt: save rechecks actor/version/connection-HMAC/policy/freshness under governance lock,
-- writes provider + scrubbed audit, then DELETEs receipt in the SAME transaction.

CREATE TABLE starter_tenants (
 id VARCHAR(100) PRIMARY KEY NOT NULL,
 display_name VARCHAR(100) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE CHECK (enabled IN (TRUE,FALSE)),
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL,
 CHECK (length(id) BETWEEN 1 AND 100),
 CHECK (trim(id,'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-')=''),
 CHECK (trim(substr(id,1,1),'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')='')
);
-- The trim checks enforce ^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$ on both engines.
-- Generated defaults are lowercase-hyphenated; manual ASCII case/underscore is retained.
-- PK/UNIQUE uses exact case-sensitive IDs. No separate UUID or slug/alias table.
-- Service rejects ID updates after creation; default FK NO ACTION prevents changing
-- a referenced ID too. Display-name changes never rename IDs or business tenant keys.

CREATE TABLE starter_tenant_members (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 tenant_id VARCHAR(100) NOT NULL REFERENCES starter_tenants(id),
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
 tenant_id VARCHAR(100) REFERENCES starter_tenants(id),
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
 tenant_id VARCHAR(100) NOT NULL,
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
 account_id VARCHAR(36) REFERENCES starter_accounts(id),
 provider_id VARCHAR(36) NOT NULL,
 issuer VARCHAR(512) NOT NULL,
 external_subject VARCHAR(255) NOT NULL,
 link_state VARCHAR(10) NOT NULL DEFAULT 'bound' CHECK (link_state IN ('bound','unlinked')),
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 external_display_name VARCHAR(100),
 external_email VARCHAR(320),
 external_email_verified BOOLEAN CHECK (external_email_verified IN (TRUE,FALSE)),
 profile_seen_at TIMESTAMP,
 authenticated_auth_revision BIGINT,
 authenticated_at TIMESTAMP,
 created_at TIMESTAMP NOT NULL,
 linked_at TIMESTAMP NOT NULL,
 unlinked_at TIMESTAMP,
 UNIQUE (issuer,external_subject),
 UNIQUE (id,account_id),
 UNIQUE (provider_id,id,account_id),
 FOREIGN KEY (provider_id,issuer) REFERENCES starter_oidc_providers(id,issuer),
 CHECK (length(issuer) BETWEEN 1 AND 512),
 CHECK (length(external_subject) BETWEEN 1 AND 255),
 CHECK ((link_state='bound' AND account_id IS NOT NULL AND unlinked_at IS NULL)
     OR (link_state='unlinked' AND account_id IS NULL AND unlinked_at IS NOT NULL)),
 CHECK ((authenticated_auth_revision IS NULL AND authenticated_at IS NULL)
     OR (authenticated_auth_revision IS NOT NULL AND authenticated_auth_revision>0
          AND authenticated_at IS NOT NULL))
);
CREATE INDEX starter_external_identities_account ON starter_external_identities(account_id,link_state);
-- issuer/sub are immutable. Platform unlink deletes related sessions FIRST, then
-- clears account_id and increments version, retaining the unique identity row.
-- Login does NOT JIT an unlinked identity. Only verified mixed self-link can bind
-- it to a new UUID; no direct admin transfer or movement of memberships/roles.
-- Snapshot claims may be NULL and emails are NOT unique.
-- Only a real validated login/self-link sets authentication proof for the current
-- provider auth_revision. A discovery/JWKS check alone does not prove login works.

CREATE TABLE starter_sessions (
 token_hash VARCHAR(64) PRIMARY KEY NOT NULL,
 account_id VARCHAR(36) NOT NULL REFERENCES starter_accounts(id),
 kind VARCHAR(20) NOT NULL CHECK (kind IN ('local','oidc','password_change')),
 external_identity_id VARCHAR(36),
 provider_id VARCHAR(36),
 provider_auth_revision BIGINT,
 access_cipher TEXT,
 oidc_check_mode VARCHAR(20) CHECK (oidc_check_mode IN ('introspection','refresh')),
 refresh_cipher TEXT,
 oidc_nonce VARCHAR(100),
 original_auth_time TIMESTAMP,
 version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
 refresh_owner VARCHAR(64),
 refresh_lease_until TIMESTAMP,
 created_at TIMESTAMP NOT NULL,
 expires_at TIMESTAMP NOT NULL,
 absolute_expires_at TIMESTAMP NOT NULL,
 UNIQUE (token_hash,account_id),
 FOREIGN KEY (external_identity_id,account_id) REFERENCES starter_external_identities(id,account_id),
 FOREIGN KEY (provider_id,external_identity_id,account_id)
   REFERENCES starter_external_identities(provider_id,id,account_id),
 CHECK (length(token_hash)=64),
 CHECK (expires_at > created_at),
 CHECK (absolute_expires_at >= expires_at),
 CHECK ((kind='oidc' AND external_identity_id IS NOT NULL AND provider_id IS NOT NULL
          AND provider_auth_revision IS NOT NULL AND provider_auth_revision>0
          AND access_cipher IS NOT NULL AND oidc_check_mode IS NOT NULL AND oidc_nonce IS NOT NULL)
     OR (kind IN ('local','password_change') AND external_identity_id IS NULL
          AND provider_id IS NULL AND provider_auth_revision IS NULL
          AND access_cipher IS NULL AND oidc_check_mode IS NULL
          AND refresh_cipher IS NULL AND oidc_nonce IS NULL AND original_auth_time IS NULL
          AND absolute_expires_at=expires_at)),
 CHECK (refresh_cipher IS NULL OR (kind='oidc' AND oidc_check_mode='refresh')),
 CHECK ((refresh_owner IS NULL AND refresh_lease_until IS NULL)
     OR (refresh_owner IS NOT NULL AND refresh_lease_until IS NOT NULL
          AND kind='oidc' AND oidc_check_mode='refresh' AND refresh_cipher IS NOT NULL))
);
CREATE INDEX starter_sessions_account ON starter_sessions(account_id,expires_at);
CREATE INDEX starter_sessions_identity ON starter_sessions(external_identity_id);
CREATE INDEX starter_sessions_expiry ON starter_sessions(expires_at);
-- Local token is opaque x-token; OIDC token is opaque HttpOnly cookie.
-- Password-change sessions authorize ONLY change-password/logout, enforced on every request.
-- Revoke via deletion, not generation. No JWT blacklist.
-- refresh_cipher is AES-GCM ciphertext, AAD-bound to session/provider/identity.
-- expires_at is the current verified period; after it, NO business access before
-- successful refresh. Cookie lookup can last to absolute_expires_at (default 8h).
-- Lease + version/CAS serialize rotating refresh; network calls remain outside locks.
-- Deletion/unlink during refresh must win: never recreate a deleted session.
-- Introspection sessions never store refresh; no refresh grant => re-login on expiry.
-- Every OIDC request checks live provider.enabled and auth_revision. Disable or
-- credential changes DELETE ALL provider sessions/flows atomically, keeping bindings.

CREATE TABLE starter_oidc_flows (
 state_hash VARCHAR(64) PRIMARY KEY NOT NULL,
 provider_id VARCHAR(36) NOT NULL REFERENCES starter_oidc_providers(id),
 provider_version BIGINT NOT NULL CHECK (provider_version>0),
 nonce VARCHAR(100) NOT NULL,
 verifier VARCHAR(100) NOT NULL,
 purpose VARCHAR(10) NOT NULL CHECK (purpose IN ('login','link')),
 initiator_account_id VARCHAR(36),
 initiator_session_hash VARCHAR(64),
 initiator_credential_version BIGINT,
 reauthenticated_at TIMESTAMP,
 callback_verified_at TIMESTAMP,
 link_proof_cipher TEXT,
 expires_at TIMESTAMP NOT NULL,
 FOREIGN KEY (initiator_session_hash,initiator_account_id)
   REFERENCES starter_sessions(token_hash,account_id) ON DELETE CASCADE,
 CHECK (length(state_hash)=64),
 CHECK ((purpose='login' AND initiator_account_id IS NULL AND initiator_session_hash IS NULL
          AND initiator_credential_version IS NULL AND reauthenticated_at IS NULL)
     OR (purpose='link' AND initiator_account_id IS NOT NULL AND initiator_session_hash IS NOT NULL
          AND initiator_credential_version IS NOT NULL AND initiator_credential_version > 0
          AND reauthenticated_at IS NOT NULL AND expires_at > reauthenticated_at)),
 CHECK ((callback_verified_at IS NULL AND link_proof_cipher IS NULL)
     OR (purpose='link' AND callback_verified_at IS NOT NULL AND link_proof_cipher IS NOT NULL
          AND callback_verified_at < expires_at))
);
CREATE INDEX starter_oidc_flows_expiry ON starter_oidc_flows(expires_at);
-- Consume once transactionally; browser flow cookie/state correlation remains mandatory.
-- link requires a mixed-mode LOCAL full session and recent password reauthentication;
-- the FK alone cannot prove session kind, credential version or 5-minute freshness.
-- Callback must recheck these under the governance lock. Target UUID comes from
-- this server-side flow, never a browser supplied target/sub. login and link differ.
-- A link callback marks itself consumed and encrypts the verified issuer/sub/claim
-- proof, AAD-bound to state_hash. The account page auto-POSTs complete with the
-- ORIGINAL x-token and flow cookie; only then bind and DELETE the flow once.
-- This avoids assuming a browser GET callback can carry the local x-token header.

CREATE TABLE starter_identity_audit_events (
 id VARCHAR(36) PRIMARY KEY NOT NULL,
 tenant_id VARCHAR(100),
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

-- Without receipt, save must prove every submitted connection field equals the current
-- stored connection under the same lock (no stale-hash trust); only nonconnection edits.
-- Temporary password plaintext is never stored or returned: the UI retains its submitted
-- value only until the one-time success panel closes. No password-reveal database table.
-- Operational observation only, never an authorization or token-validity input.
ALTER TABLE starter_oidc_providers ADD COLUMN renewal_status VARCHAR(20) NOT NULL DEFAULT 'unverified' CHECK (renewal_status IN ('unverified','available','unavailable'));
ALTER TABLE starter_oidc_providers ADD COLUMN renewal_observed_at TIMESTAMP;
