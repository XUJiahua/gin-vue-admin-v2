package tunnel

import (
	"context"
	"errors"
	"strings"

	"gorm.io/gorm"
)

var ErrSchema = errors.New("tunnel offline schema/grants check failed")

// CheckSchema is read-only and called only by explicit enabled-module wiring.
// Disabled base startup needs neither these table grants nor device secrets.
func CheckSchema(ctx context.Context, db *gorm.DB) error {
	if db == nil {
		return ErrSchema
	}
	tables := map[string][]string{
		"starter_tunnel_sites":        {"id", "tenant_id", "owner_id", "title", "enabled", "deleted", "version", "created_at", "updated_at"},
		"starter_tunnel_agents":       {"id", "tenant_id", "owner_id", "site_id", "title", "enabled", "deleted", "generation", "credential_hash", "version", "created_at", "updated_at"},
		"starter_tunnel_applications": {"id", "tenant_id", "owner_id", "site_id", "title", "public_host", "public_hostname", "target_url", "enabled", "deleted", "version", "created_at", "updated_at"},
		"starter_tunnel_enrollments":  {"token_hash", "tenant_id", "owner_id", "site_id", "agent_id", "generation", "consumed", "expires_at", "created_at"},
		"starter_tunnel_tickets":      {"token_hash", "tenant_id", "owner_id", "application_id", "application_version", "public_host", "session_kind", "session_reference", "session_cipher", "session_expires_at", "consumed", "expires_at", "created_at"},
		"starter_tunnel_sessions":     {"token_hash", "tenant_id", "owner_id", "application_id", "application_version", "public_host", "session_kind", "session_reference", "session_cipher", "session_expires_at", "expires_at", "created_at"},
	}
	for table, columns := range tables {
		rows, e := db.WithContext(ctx).Raw("SELECT " + strings.Join(columns, ",") + " FROM " + table + " LIMIT 0").Rows()
		if e != nil {
			return ErrSchema
		}
		rows.Close()
	}
	// Independent live index checks complement append-only file checksums.
	for name, fragment := range map[string]string{
		"starter_tunnel_sites_scope":     "(tenant_id,owner_id,id)",
		"starter_tunnel_agents_scope":    "(tenant_id,owner_id,id)",
		"starter_tunnel_apps_scope":      "(tenant_id,owner_id,id)",
		"starter_tunnel_active_agent":    "(site_id)",
		"starter_tunnel_public_hostname": "(public_hostname)",
		"starter_tunnel_credential":      "(credential_hash)",
	} {
		var definition string
		switch db.Dialector.Name() {
		case "postgres":
			if e := db.WithContext(ctx).Raw("SELECT indexdef FROM pg_indexes WHERE schemaname=current_schema() AND indexname=?", name).Scan(&definition).Error; e != nil {
				return ErrSchema
			}
		case "sqlite":
			if e := db.WithContext(ctx).Raw("SELECT sql FROM sqlite_master WHERE type='index' AND name=?", name).Scan(&definition).Error; e != nil {
				return ErrSchema
			}
		default:
			return ErrSchema
		}
		normalized := strings.NewReplacer(" ", "", "\n", "", "\t", "", "\"", "").Replace(strings.ToLower(definition))
		if !strings.Contains(normalized, fragment) {
			return ErrSchema
		}
		if name == "starter_tunnel_active_agent" || name == "starter_tunnel_public_hostname" || name == "starter_tunnel_credential" {
			if !strings.Contains(normalized, "uniqueindex") || !strings.Contains(normalized, "deleted=false") {
				return ErrSchema
			}
		}
	}
	return nil
}
