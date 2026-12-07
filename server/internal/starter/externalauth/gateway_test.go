package externalauth

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestControlGatewayHandleRetainsLiveIntrospectionAndLogout(t *testing.T) {
	s, f, db, uid := setupAuth(t)
	ctx := context.Background()
	standard := login(t, s, f)
	if _, e := s.CaptureControlSession(ctx, requestWithCookie(standard)); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("inactive control reference accepted")
	}
	s.controlCookies = true
	cookie := login(t, s, f)
	handle, e := s.CaptureControlSession(ctx, requestWithCookie(cookie))
	if e != nil || len(handle.Hash) != 64 || !handle.ExpiresAt.After(time.Now()) {
		t.Fatal("control reference capture failed")
	}
	p, e := s.AuthenticateControlHandle(ctx, handle.Hash)
	if e != nil || p.Subject != "gva:"+uid {
		t.Fatal("reference did not validate exact local binding")
	}
	f.active = false
	if _, e = s.AuthenticateControlHandle(ctx, handle.Hash); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("reference bypassed fresh introspection")
	}
	f.active = true
	if e = db.Table("sys_users").Where("uuid = ?", uid).Update("enable", 2).Error; e != nil {
		t.Fatal(e)
	}
	if _, e = s.AuthenticateControlHandle(ctx, handle.Hash); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("reference bypassed disabled account")
	}
	if e = db.Table("sys_users").Where("uuid = ?", uid).Update("enable", 1).Error; e != nil {
		t.Fatal(e)
	}
	if e = s.Logout(ctx, requestWithCookie(cookie)); e != nil {
		t.Fatal(e)
	}
	if _, e = s.AuthenticateControlHandle(ctx, handle.Hash); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("logged-out reference accepted")
	}
}
