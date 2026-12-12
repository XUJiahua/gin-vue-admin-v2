-- Human trust references now use canonical opaque local or OIDC sessions.
-- Invalidate only transient launch tickets and gateway sessions. Site/agent/app data is preserved.
DROP TABLE starter_tunnel_tickets;
DROP TABLE starter_tunnel_sessions;
CREATE TABLE starter_tunnel_tickets (
 token_hash VARCHAR(64) PRIMARY KEY CHECK(length(token_hash)=64),
 tenant_id VARCHAR(100) NOT NULL,
 owner_id VARCHAR(200) NOT NULL,
 application_id VARCHAR(36) NOT NULL,
 application_version BIGINT NOT NULL CHECK(application_version>0),
 public_host VARCHAR(259) NOT NULL,
 session_kind VARCHAR(10) NOT NULL CHECK(session_kind IN ('oidc','local')),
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
 session_kind VARCHAR(10) NOT NULL CHECK(session_kind IN ('oidc','local')),
 session_reference VARCHAR(64) NOT NULL CHECK(length(session_reference)=64),
 session_cipher TEXT NOT NULL DEFAULT '',
 session_expires_at TIMESTAMP NOT NULL,
 expires_at TIMESTAMP NOT NULL,
 created_at TIMESTAMP NOT NULL,
 FOREIGN KEY(tenant_id,application_id) REFERENCES starter_tunnel_applications(tenant_id,id)
);
CREATE INDEX starter_tunnel_session_scope ON starter_tunnel_sessions(tenant_id,owner_id,application_id);
CREATE INDEX starter_tunnel_session_expiry ON starter_tunnel_sessions(expires_at);
