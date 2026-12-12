-- Optional compiled tunnel module. Installed only by explicit offline migration.
-- HTTP startup never creates tables or enables the module.
CREATE TABLE starter_tunnel_sites (
 id VARCHAR(36) PRIMARY KEY,
 tenant_id VARCHAR(100) NOT NULL,
 owner_id VARCHAR(200) NOT NULL,
 title VARCHAR(200) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE,
 deleted BOOLEAN NOT NULL DEFAULT FALSE,
 version BIGINT NOT NULL DEFAULT 1 CHECK(version > 0),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL,
 UNIQUE(tenant_id,id)
);
CREATE INDEX starter_tunnel_sites_scope ON starter_tunnel_sites(tenant_id,owner_id,id);
CREATE TABLE starter_tunnel_agents (
 id VARCHAR(36) PRIMARY KEY,
 tenant_id VARCHAR(100) NOT NULL,
 owner_id VARCHAR(200) NOT NULL,
 site_id VARCHAR(36) NOT NULL,
 title VARCHAR(200) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE,
 deleted BOOLEAN NOT NULL DEFAULT FALSE,
 generation BIGINT NOT NULL DEFAULT 1 CHECK(generation > 0),
 credential_hash VARCHAR(64) NOT NULL DEFAULT '' CHECK(length(credential_hash) IN (0,64)),
 version BIGINT NOT NULL DEFAULT 1 CHECK(version > 0),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL,
 FOREIGN KEY(tenant_id,site_id) REFERENCES starter_tunnel_sites(tenant_id,id),
 UNIQUE(tenant_id,id),
 UNIQUE(tenant_id,site_id,id)
);
CREATE INDEX starter_tunnel_agents_scope ON starter_tunnel_agents(tenant_id,owner_id,id);
CREATE UNIQUE INDEX starter_tunnel_active_agent ON starter_tunnel_agents(site_id) WHERE deleted=FALSE;
CREATE UNIQUE INDEX starter_tunnel_credential ON starter_tunnel_agents(credential_hash) WHERE credential_hash<>'' AND deleted=FALSE;
CREATE TABLE starter_tunnel_applications (
 id VARCHAR(36) PRIMARY KEY,
 tenant_id VARCHAR(100) NOT NULL,
 owner_id VARCHAR(200) NOT NULL,
 site_id VARCHAR(36) NOT NULL,
 title VARCHAR(200) NOT NULL,
 public_host VARCHAR(259) NOT NULL,
 public_hostname VARCHAR(253) NOT NULL,
 target_url VARCHAR(2048) NOT NULL,
 enabled BOOLEAN NOT NULL DEFAULT TRUE,
 deleted BOOLEAN NOT NULL DEFAULT FALSE,
 version BIGINT NOT NULL DEFAULT 1 CHECK(version > 0),
 created_at TIMESTAMP NOT NULL,
 updated_at TIMESTAMP NOT NULL,
 FOREIGN KEY(tenant_id,site_id) REFERENCES starter_tunnel_sites(tenant_id,id),
 UNIQUE(tenant_id,id)
);
CREATE INDEX starter_tunnel_apps_scope ON starter_tunnel_applications(tenant_id,owner_id,id);
CREATE UNIQUE INDEX starter_tunnel_public_hostname ON starter_tunnel_applications(public_hostname) WHERE deleted=FALSE;
CREATE TABLE starter_tunnel_enrollments (
 token_hash VARCHAR(64) PRIMARY KEY CHECK(length(token_hash)=64),
 tenant_id VARCHAR(100) NOT NULL,
 owner_id VARCHAR(200) NOT NULL,
 site_id VARCHAR(36) NOT NULL,
 agent_id VARCHAR(36) NOT NULL,
 generation BIGINT NOT NULL CHECK(generation>0),
 consumed BOOLEAN NOT NULL DEFAULT FALSE,
 expires_at TIMESTAMP NOT NULL,
 created_at TIMESTAMP NOT NULL,
 FOREIGN KEY(tenant_id,site_id,agent_id) REFERENCES starter_tunnel_agents(tenant_id,site_id,id)
);
CREATE INDEX starter_tunnel_enroll_scope ON starter_tunnel_enrollments(tenant_id,owner_id,agent_id);
CREATE INDEX starter_tunnel_enroll_expiry ON starter_tunnel_enrollments(expires_at);
CREATE TABLE starter_tunnel_tickets (
 token_hash VARCHAR(64) PRIMARY KEY CHECK(length(token_hash)=64),
 tenant_id VARCHAR(100) NOT NULL,
 owner_id VARCHAR(200) NOT NULL,
 application_id VARCHAR(36) NOT NULL,
 application_version BIGINT NOT NULL CHECK(application_version>0),
 public_host VARCHAR(259) NOT NULL,
 session_kind VARCHAR(10) NOT NULL CHECK(session_kind IN ('oidc','jwt')),
 session_reference VARCHAR(64) NOT NULL CHECK(length(session_reference)=64),
 session_cipher TEXT NOT NULL DEFAULT '',
 session_expires_at TIMESTAMP NOT NULL,
 consumed BOOLEAN NOT NULL DEFAULT FALSE,
 expires_at TIMESTAMP NOT NULL,
 created_at TIMESTAMP NOT NULL,
 FOREIGN KEY(tenant_id,application_id) REFERENCES starter_tunnel_applications(tenant_id,id)
);
CREATE INDEX starter_tunnel_ticket_scope ON starter_tunnel_tickets(tenant_id,owner_id,application_id);
CREATE INDEX starter_tunnel_ticket_expiry ON starter_tunnel_tickets(expires_at);
CREATE TABLE starter_tunnel_sessions (
 token_hash VARCHAR(64) PRIMARY KEY CHECK(length(token_hash)=64),
 tenant_id VARCHAR(100) NOT NULL,
 owner_id VARCHAR(200) NOT NULL,
 application_id VARCHAR(36) NOT NULL,
 application_version BIGINT NOT NULL CHECK(application_version>0),
 public_host VARCHAR(259) NOT NULL,
 session_kind VARCHAR(10) NOT NULL CHECK(session_kind IN ('oidc','jwt')),
 session_reference VARCHAR(64) NOT NULL CHECK(length(session_reference)=64),
 session_cipher TEXT NOT NULL DEFAULT '',
 session_expires_at TIMESTAMP NOT NULL,
 expires_at TIMESTAMP NOT NULL,
 created_at TIMESTAMP NOT NULL,
 FOREIGN KEY(tenant_id,application_id) REFERENCES starter_tunnel_applications(tenant_id,id)
);
CREATE INDEX starter_tunnel_session_scope ON starter_tunnel_sessions(tenant_id,owner_id,application_id);
CREATE INDEX starter_tunnel_session_expiry ON starter_tunnel_sessions(expires_at);
