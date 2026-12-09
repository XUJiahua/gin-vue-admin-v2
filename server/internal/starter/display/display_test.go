package display

import (
	"context"
	"testing"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/testutil"
)

func TestOwnersResolveOnlyEnabledTenantMembersByNickname(t *testing.T) {
	db := testutil.Open(t)
	for _, statement := range []string{
		"CREATE TABLE sys_users (id INTEGER PRIMARY KEY, uuid TEXT, username TEXT, nick_name TEXT, enable INTEGER, deleted_at TIMESTAMP)",
		"CREATE TABLE starter_memberships (tenant_id TEXT, subject TEXT, enabled BOOLEAN)",
		"INSERT INTO sys_users VALUES (1,'a','alice-login','Alice',1,NULL),(2,'b','bob-login','',1,NULL),(3,'c','carol-login','Carol',1,NULL),(4,'d','dave-login','Dave',2,NULL),(5,'e','eve-login','Eve',1,NULL),(6,'e','eve-dup','Eve2',1,NULL)",
		"INSERT INTO starter_memberships VALUES ('alpha','gva:a',TRUE),('alpha','gva:b',TRUE),('alpha','gva:c',FALSE),('beta','gva:c',TRUE),('alpha','gva:d',TRUE),('alpha','gva:e',TRUE)",
	} {
		if err := db.Exec(statement).Error; err != nil {
			t.Fatal(err)
		}
	}
	got, err := Owners(context.Background(), db, "alpha", []string{"gva:a", "gva:b", "gva:c", "gva:d", "gva:e", "gva:z", "gva:a"})
	if err != nil {
		t.Fatal(err)
	}
	want := map[string]Owner{
		"gva:a": {Name: "Alice"}, // enabled member
		"gva:b": {Name: ""},      // member without nickname: never the username
		"gva:c": {Former: true},  // revoked here, member elsewhere: no cross-tenant name
		"gva:d": {Former: true},  // disabled account
		"gva:e": {Name: ""},      // ambiguous account rows: no arbitrary name
		"gva:z": {Former: true},  // unknown subject
	}
	if len(got) != len(want) {
		t.Fatal(got)
	}
	for subject, owner := range want {
		if got[subject] != owner {
			t.Fatalf("%s: got %+v want %+v", subject, got[subject], owner)
		}
	}
	// The member page names disabled memberships it already lists; records still show them as former.
	members, err := Members(context.Background(), db, "alpha", []string{"gva:c", "gva:d"})
	if err != nil || members["gva:c"] != (Owner{Name: "Carol"}) || members["gva:d"] != (Owner{Former: true}) {
		t.Fatal(members, err)
	}
	for _, owner := range got {
		if owner.Name == "alice-login" || owner.Name == "bob-login" {
			t.Fatal("username leaked")
		}
	}
}
