-- Operational observation only, never an authorization or token-validity input.
ALTER TABLE starter_oidc_providers ADD COLUMN renewal_status VARCHAR(20) NOT NULL DEFAULT 'unverified' CHECK (renewal_status IN ('unverified','available','unavailable'));
ALTER TABLE starter_oidc_providers ADD COLUMN renewal_observed_at TIMESTAMP;
