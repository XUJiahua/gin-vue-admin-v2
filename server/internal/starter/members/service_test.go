package members

import (
	"context"
	"errors"
	authz "github.com/flipped-aurora/gin-vue-admin/server/internal/starter/access"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/identity"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/migrate"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/testfixture"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/testutil"
	"github.com/google/uuid"
	"testing"
	"time"
)

func TestManagerProvisioningIsExplicitAndAtomic(t *testing.T) {
	db := testutil.Open(t)
	ctx := context.Background()
	if err := migrate.Install(ctx, db); err != nil {
		t.Fatal(err)
	}
	if _, err := testfixture.Bootstrap(ctx, db, authz.CoreCatalog(), "alpha", nil, nil); err != nil {
		t.Fatal(err)
	}
	id := uuid.NewString()
	subject := "gva:" + id
	if err := SetManager(ctx, db, "alpha", subject, true); err == nil {
		t.Fatal("missing account accepted")
	}
	if err := db.Exec("INSERT INTO sys_users (uuid,username,password,nick_name,enable,created_at,updated_at) VALUES (?,'tested-user','fixture','Fixture',2,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)", id).Error; err != nil {
		t.Fatal(err)
	}
	if err := SetManager(ctx, db, "alpha", subject, true); err == nil {
		t.Fatal("disabled account accepted")
	}
	if err := db.Exec("UPDATE sys_users SET enable=1 WHERE username='tested-user'").Error; err != nil {
		t.Fatal(err)
	}
	if err := SetManager(ctx, db, "alpha", subject, true); err == nil {
		t.Fatal("manager accepted non-member")
	}
	if err := authz.New(db, authz.CoreCatalog()).OperatorMember(ctx, "alpha", subject, "own", "none"); err != nil {
		t.Fatal(err)
	}
	if err := SetManager(ctx, db, "alpha", subject, true); err != nil {
		t.Fatal(err)
	}
	var row Manager
	if err := db.Where("subject=?", subject).Take(&row).Error; err != nil || !row.Enabled || row.Version != 1 {
		t.Fatal("manager grant not persisted", err)
	}
	var count int64
	if err := db.Table("starter_access_bindings").Where("subject=?", subject).Count(&count).Error; err != nil || count != 0 {
		t.Fatal("manager grant assigned business role", err)
	}
	if err := db.Exec("UPDATE sys_users SET deleted_at=? WHERE username='tested-user'", time.Now()).Error; err != nil {
		t.Fatal(err)
	}
	if err := SetManager(ctx, db, "alpha", subject, false); err != nil {
		t.Fatal("revocation blocked by deleted account", err)
	}
	if err := db.Exec("UPDATE sys_users SET deleted_at=NULL WHERE username='tested-user'").Error; err != nil {
		t.Fatal(err)
	}
	if err := testfixture.FailAuditWrites(db); err != nil {
		t.Fatal(err)
	}
	if err := SetManager(ctx, db, "alpha", subject, true); err == nil {
		t.Fatal("manager grant ignored audit failure")
	}
	if err := db.Where("subject=?", subject).Take(&row).Error; err != nil || row.Enabled || row.Version != 2 {
		t.Fatal("failed manager grant committed", err)
	}
}

func TestManagerCannotRevokeOwnMembershipAndListShowsDisplayNames(t *testing.T) {
	db := testutil.Open(t)
	ctx := context.Background()
	if err := migrate.Install(ctx, db); err != nil {
		t.Fatal(err)
	}
	ids := []string{uuid.NewString(), uuid.NewString()}
	for i, id := range ids {
		if err := db.Exec("INSERT INTO sys_users (uuid,username,password,nick_name,enable,created_at,updated_at) VALUES (?,?,'fixture',?,1,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)", id, "login-"+id, []string{"Ann", ""}[i]).Error; err != nil {
			t.Fatal(err)
		}
	}
	subjects := []string{"gva:" + ids[0], "gva:" + ids[1]}
	members := []authz.MemberInput{{Subject: subjects[0], Enabled: true, ReadScope: "own", WriteScope: "own"}, {Subject: subjects[1], Enabled: true, ReadScope: "own", WriteScope: "own"}}
	fixture, err := testfixture.Bootstrap(ctx, db, authz.CoreCatalog(), "alpha", members, subjects)
	if err != nil {
		t.Fatal(err)
	}
	service := New(db, authz.CoreCatalog())
	// The fixture administrator holds members.manage; it lists, revokes peers, and cannot revoke itself.
	self := identity.WithPrincipal(ctx, identity.Principal{Subject: fixture.AdminSubject})
	subjects = append(subjects, fixture.AdminSubject)
	rows, err := service.List(self, "alpha", 20, 0)
	if err != nil {
		t.Fatal(err)
	}
	// Bootstrap also seeds a fixture operator member; check the two named accounts.
	bySubject := map[string]Member{}
	for _, row := range rows {
		bySubject[row.Subject] = row
		if row.Self != (row.Subject == fixture.AdminSubject) {
			t.Fatalf("self flag %+v", row)
		}
	}
	if bySubject[subjects[0]].DisplayName != "Ann" || bySubject[subjects[1]].DisplayName != "" {
		t.Fatal("display names", bySubject)
	}
	if _, err := service.Revoke(self, "alpha", fixture.AdminSubject, bySubject[fixture.AdminSubject].Version, true); !errors.Is(err, ErrForbidden) {
		t.Fatal("self revoke accepted", err)
	}
	if _, err := service.Update(self, "alpha", fixture.AdminSubject, Values{ReadScope: "none", WriteScope: "none", Enabled: false, AckSharedPolicy: true}, bySubject[fixture.AdminSubject].Version); !errors.Is(err, ErrForbidden) {
		t.Fatal("self disable through update accepted", err)
	}
	// The role-administration API reaches the same writeMember guard.
	n := authz.Space{}
	if err := db.Where("id=?", authz.Namespace("alpha")).Take(&n).Error; err != nil {
		t.Fatal(err)
	}
	direct := authz.Mutation{Kind: "member", ExpectedRevision: n.Revision, Member: &authz.MemberInput{Subject: fixture.AdminSubject, ReadScope: "none", WriteScope: "none", Enabled: false, Version: bySubject[fixture.AdminSubject].Version}}
	if _, err := authz.New(db, authz.CoreCatalog()).Mutate(self, "alpha", direct, false); !errors.Is(err, ErrForbidden) {
		t.Fatal("self disable through access mutation accepted", err)
	}
	peer := bySubject[subjects[1]].Record
	if _, err := service.Revoke(self, "alpha", subjects[1], peer.Version, true); err != nil {
		t.Fatal("peer revoke rejected", err)
	}
}
