package externalauth

import (
	"context"
	"errors"
	"testing"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/testfixture"
)

func TestOfflineResetRevokesBothProfilesSessionsAndFlows(t *testing.T) {
	s, f, db, _ := setupAuth(t)
	ctx := context.Background()
	standard := login(t, s, f)
	state, code, flowCookie := startCode(t, s, f, "keycloak")
	s.controlCookies = true
	control := login(t, s, f)
	controlState, controlCode, controlFlow := startCode(t, s, f, "keycloak")
	if _, e := ResetSessions(ctx, db, false); !errors.Is(e, ErrInvalid) {
		t.Fatal("missing stopped acknowledgement accepted")
	}
	report, e := ResetSessions(ctx, db, true)
	if e != nil {
		t.Fatal(e)
	}
	if report.Sessions != 2 || report.Flows != 2 || report.AuditID == "" {
		t.Fatal("incomplete reset report")
	}
	if _, e = s.Authenticate(ctx, requestWithCookie(control)); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("control session survived")
	}
	if _, e = s.callback(ctx, "keycloak", controlState, controlCode, controlFlow.Value); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("control flow survived")
	}
	s.controlCookies = false
	if _, e = s.Authenticate(ctx, requestWithCookie(standard)); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("standard session revived after profile switch")
	}
	if _, e = s.callback(ctx, "keycloak", state, code, flowCookie.Value); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("standard flow revived")
	}
	fresh := login(t, s, f)
	if _, e = s.Authenticate(ctx, requestWithCookie(fresh)); e != nil {
		t.Fatal("reset changed binding/account authorization")
	}
	var count int64
	if e = db.Table("starter_audit_events").Where("id=? AND action=?", report.AuditID, "identity.sessions.reset").Count(&count).Error; e != nil || count != 1 {
		t.Fatal("reset audit missing")
	}
}
func TestOfflineResetAuditFailureRollsBackSessionsAndFlows(t *testing.T) {
	s, f, db, _ := setupAuth(t)
	cookie := login(t, s, f)
	state, _, _ := startCode(t, s, f, "keycloak")
	if e := testfixture.FailAuditWrites(db); e != nil {
		t.Fatal(e)
	}
	report, e := ResetSessions(context.Background(), db, true)
	if e == nil || report.AuditID != "" {
		t.Fatal("unaudited reset accepted")
	}
	if _, e = s.Authenticate(context.Background(), requestWithCookie(cookie)); e != nil {
		t.Fatal("session reset did not roll back")
	}
	// The pending flow must remain; inspect it without consuming it.
	var count int64
	if e = db.Table("starter_oidc_flows").Where("state_hash=?", s.profileDigest(state)).Count(&count).Error; e != nil || count != 1 {
		t.Fatal("flow reset did not roll back")
	}
}
