-- Fixed server-owned authentication purpose. No caller-selected identity scope.
ALTER TABLE starter_sessions ADD COLUMN auth_profile VARCHAR(10) NOT NULL DEFAULT 'standard' CHECK(auth_profile IN ('standard','control'));
ALTER TABLE starter_oidc_flows ADD COLUMN auth_profile VARCHAR(10) NOT NULL DEFAULT 'standard' CHECK(auth_profile IN ('standard','control'));
