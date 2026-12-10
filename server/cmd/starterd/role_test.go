package main

import (
	"context"
	"net/url"
	"os"
	"strings"
	"testing"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/migrate"
	"github.com/google/uuid"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

// An exclusive database and login role are created inside the disposable test
// cluster. The actual deployment grant file is the positive control.
func TestRuntimeRoleCurrentSchemaAndExcessGrants(t *testing.T) {
	dsn := os.Getenv("STARTER_TEST_POSTGRES_DSN")
	if dsn == "" {
		t.Skip("requires disposable STARTER_TEST_POSTGRES_DSN with CREATE DATABASE/ROLE")
	}
	open := func(value string) *gorm.DB {
		t.Helper()
		db, e := gorm.Open(postgres.Open(value), &gorm.Config{Logger: logger.Discard})
		if e != nil {
			t.Fatal("test database unavailable")
		}
		return db
	}
	control := open(dsn)
	conn, _ := control.DB()
	t.Cleanup(func() { conn.Close() })
	name := "identity_role_" + strings.ReplaceAll(uuid.NewString(), "-", "")
	app := name + "_app"
	exec := func(db *gorm.DB, query string) {
		t.Helper()
		if e := db.Exec(query).Error; e != nil {
			t.Fatalf("test SQL setup failed: %v", e)
		}
	}
	exec(control, `CREATE ROLE "`+app+`" LOGIN PASSWORD '`+name+`' NOINHERIT`)
	t.Cleanup(func() {
		if e := control.Exec(`DROP ROLE "` + app + `"`).Error; e != nil {
			t.Error("owned test role cleanup failed")
		}
	})
	exec(control, `CREATE DATABASE "`+name+`"`)
	t.Cleanup(func() {
		if e := control.Exec(`DROP DATABASE "` + name + `" WITH (FORCE)`).Error; e != nil {
			t.Error("owned test database cleanup failed")
		}
	})
	address, e := url.Parse(dsn)
	if e != nil {
		t.Fatal(e)
	}
	address.Path = "/" + name
	owner := open(address.String())
	ownerSQL, _ := owner.DB()
	t.Cleanup(func() { ownerSQL.Close() })
	if e = migrate.Install(context.Background(), owner); e != nil {
		t.Fatal(e)
	}
	raw, e := os.ReadFile("../../../deploy/starter/runtime-grants.sql")
	if e != nil {
		t.Fatal(e)
	}
	lines := []string{}
	for _, line := range strings.Split(string(raw), "\n") {
		if !strings.HasPrefix(line, "\\set") && !strings.HasPrefix(line, "--") {
			lines = append(lines, line)
		}
	}
	grants := strings.ReplaceAll(strings.ReplaceAll(strings.Join(lines, "\n"), `:"app_role"`, `"`+app+`"`), `:'app_role'`, `'`+app+`'`)
	// psql's two gexec statements are server-generated quoted GRANT/REVOKE SQL.
	grants = strings.ReplaceAll(grants, " \\gexec", ";")
	for _, statement := range strings.Split(grants, ";") {
		statement = strings.TrimSpace(statement)
		if statement == "" {
			continue
		}
		if strings.HasPrefix(statement, "SELECT format(") {
			var sql string
			if e := owner.Raw(statement).Scan(&sql).Error; e != nil {
				t.Fatal(e)
			}
			exec(owner, sql)
		} else {
			exec(owner, statement)
		}
	}
	address.User = url.UserPassword(app, name)
	runtime := open(address.String())
	runtimeSQL, _ := runtime.DB()
	t.Cleanup(func() { runtimeSQL.Close() })
	if e := runtimeRole(context.Background(), runtime); e != nil {
		t.Fatalf("actual least-privilege grants rejected: %v", e)
	}
	if e := runtimeRole(context.Background(), owner); e == nil {
		t.Fatal("operator credentials accepted")
	}
	for _, grant := range []string{
		"INSERT ON starter_v2_schema_migrations", "UPDATE (checksum) ON starter_v2_schema_migrations",
		"DELETE ON starter_attachment_imports", "UPDATE ON starter_customer_imports",
		"UPDATE (actor) ON starter_identity_audit_events", "DELETE ON starter_audit_events",
		"DELETE ON starter_accounts", "DELETE ON starter_tenants", "DELETE ON starter_oidc_providers",
		"TRUNCATE ON starter_projects", "REFERENCES (id) ON starter_workorders", "TRIGGER ON starter_sessions",
	} {
		t.Run(grant, func(t *testing.T) {
			exec(owner, "GRANT "+grant+` TO "`+app+`"`)
			defer exec(owner, "REVOKE "+grant+` FROM "`+app+`"`)
			if e := runtimeRole(context.Background(), runtime); e == nil {
				t.Fatalf("accepted excess privilege: %s", grant)
			}
		})
	}
	if e := runtimeRole(context.Background(), runtime); e != nil {
		t.Fatal("revoking excess grants did not restore valid runtime")
	}
}
