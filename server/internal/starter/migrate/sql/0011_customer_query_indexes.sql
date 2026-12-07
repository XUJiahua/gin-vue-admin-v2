CREATE INDEX starter_customers_owner_name ON starter_customers (tenant_id, owner_id, name, id) WHERE deleted_at IS NULL;
CREATE INDEX starter_customers_tenant_name ON starter_customers (tenant_id, name, id) WHERE deleted_at IS NULL;
