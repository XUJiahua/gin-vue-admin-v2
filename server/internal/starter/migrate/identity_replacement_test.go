package migrate

import (
	"context"
	"crypto/sha256"
	"fmt"
	"io/fs"
	"strings"
	"testing"
	"time"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/testutil"
	"gorm.io/gorm"
)

func beforeIdentity(t *testing.T) *gorm.DB {
	t.Helper()
	db := testutil.Open(t)
	if err := supported(db); err != nil {
		t.Fatal(err)
	}
	if err := db.Exec("CREATE TABLE starter_v2_schema_migrations (version VARCHAR(100) PRIMARY KEY, checksum VARCHAR(64) NOT NULL, applied_at TIMESTAMP NOT NULL)").Error; err != nil {
		t.Fatal(err)
	}
	names, err := fs.Glob(source, "sql/*.sql")
	if err != nil {
		t.Fatal(err)
	}
	names = append([]string{"sql/v2/0001_accounts_" + db.Dialector.Name() + ".sql"}, names...)
	for _, n := range names {
		if n == "sql/0012_identity_tenancy.sql" {
			break
		}
		if n == "sql/0004_platform_admin.sql" {
			continue
		}
		data, err := source.ReadFile(n)
		if err != nil {
			t.Fatal(err)
		}
		for _, q := range strings.Split(string(data), ";") {
			if strings.TrimSpace(q) != "" {
				if err := db.Exec(q).Error; err != nil {
					t.Fatalf("%s: %v", n, err)
				}
			}
		}
		if err := db.Table("starter_v2_schema_migrations").Create(&entry{Version: n, Checksum: fmt.Sprintf("%x", sha256.Sum256(data)), AppliedAt: time.Now().UTC()}).Error; err != nil {
			t.Fatal(err)
		}
	}
	return db
}

func TestIdentityReplacementFreshCatalogAndSlug(t *testing.T) {
	db := testutil.Open(t)
	if err := Install(context.Background(), db); err != nil {
		t.Fatal(err)
	}
	if err := Check(context.Background(), db); err != nil {
		t.Fatal(err)
	}
	for _, table := range []string{"sys_users", "jwt_blacklists", "starter_memberships", "starter_access_profiles", "starter_identity_bindings"} {
		if db.Migrator().HasTable(table) {
			t.Fatalf("obsolete table %s", table)
		}
	}
	for _, id := range []string{"alpha", "Alpha_2", "0", strings.Repeat("a", 100)} {
		if err := db.Exec("INSERT INTO starter_tenants (id,display_name,created_at,updated_at) VALUES (?,?,?,?)", id, id, time.Now(), time.Now()).Error; err != nil {
			t.Fatalf("valid slug %q: %v", id, err)
		}
	}
	for _, id := range []string{"", "_alpha", "-alpha", "x/y", "x.y", "a b", "星河", "a\x00b", strings.Repeat("a", 101)} {
		if err := db.Exec("INSERT INTO starter_tenants (id,display_name,created_at,updated_at) VALUES (?,?,?,?)", id, "invalid", time.Now(), time.Now()).Error; err == nil {
			t.Fatalf("invalid slug accepted %q", id)
		}
	}
}

func TestIdentityReplacementRejectsNonemptyWithoutDropping(t *testing.T) {
	for _, table := range []string{"sys_users", "starter_access_namespaces", "starter_projects"} {
		t.Run(table, func(t *testing.T) {
			db := beforeIdentity(t)
			var err error
			switch table {
			case "sys_users":
				err = db.Exec("INSERT INTO sys_users (uuid,username,password,nick_name,enable,created_at,updated_at) VALUES ('test-id','test-user','hash','Test',1,?,?)", time.Now(), time.Now()).Error
			case "starter_access_namespaces":
				err = db.Exec("INSERT INTO starter_access_namespaces (id,kind,tenant_id) VALUES ('platform','platform','')").Error
			case "starter_projects":
				err = db.Exec("INSERT INTO starter_projects (id,tenant_id,owner_id,title,created_at,updated_at) VALUES ('p','alpha','gva:old','Owned record',?,?)", time.Now(), time.Now()).Error
			}
			if err != nil {
				t.Fatal(err)
			}
			if err = Apply(context.Background(), db); err == nil || !strings.Contains(err.Error(), "requires empty") {
				t.Fatalf("expected refusal, got %v", err)
			}
			if !db.Migrator().HasTable("sys_users") || db.Migrator().HasTable("starter_accounts") {
				t.Fatal("partial replacement after refusal")
			}
			var n int64
			if err = db.Table(table).Count(&n).Error; err != nil || n != 1 {
				t.Fatalf("old data changed: %d %v", n, err)
			}
		})
	}
}

func TestIdentityReplacementEmptyUpgradePreservesLedger(t *testing.T) {
	db := beforeIdentity(t)
	var before []entry
	if err := db.Table("starter_v2_schema_migrations").Order("version").Find(&before).Error; err != nil {
		t.Fatal(err)
	}
	if err := Apply(context.Background(), db); err != nil {
		t.Fatal(err)
	}
	if err := Check(context.Background(), db); err != nil {
		t.Fatal(err)
	}
	for _, old := range before {
		var row entry
		if err := db.Table("starter_v2_schema_migrations").Where("version=?", old.Version).Take(&row).Error; err != nil || row.Checksum != old.Checksum {
			t.Fatalf("ledger rewritten %s: %v", old.Version, err)
		}
	}
}

// A deparsed PostgreSQL predicate contains text casts. Catalog checks must accept
// that equivalent shape while rejecting an index whose added branch no longer
// enforces uniqueness for every tenant role.
func TestIdentityRoleNameIndexRejectsWeakenedPredicate(t *testing.T) {
	db := testutil.Open(t)
	if err := Install(context.Background(), db); err != nil {
		t.Fatal(err)
	}
	for _, definition := range []string{
		"CREATE INDEX starter_roles_tenant_name ON starter_roles(tenant_id,canonical_name) WHERE kind='tenant'",
		"CREATE UNIQUE INDEX starter_roles_tenant_name ON starter_roles(tenant_id,canonical_name) WHERE kind='tenant' AND enabled=TRUE",
	} {
		if err := db.Exec("DROP INDEX starter_roles_tenant_name").Error; err != nil {
			t.Fatal(err)
		}
		if err := db.Exec(definition).Error; err != nil {
			t.Fatal(err)
		}
		if err := Check(context.Background(), db); err == nil {
			t.Fatal("weakened role name uniqueness accepted")
		}
	}
}
