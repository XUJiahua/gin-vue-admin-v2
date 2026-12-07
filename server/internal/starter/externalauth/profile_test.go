package externalauth

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestFiniteControlCookieAndFlowProfiles(t *testing.T) {
	for _, secure := range []bool{false, true} {
		standard := &Service{secure: secure}
		control := &Service{secure: secure, controlCookies: true}
		prefix := ""
		if secure {
			prefix = "__Host-"
		}
		if standard.sessionName() != prefix+"starter_session" || standard.flowName() != prefix+"starter_oidc_flow" {
			t.Fatal("default profile changed")
		}
		if control.sessionName() != prefix+"starter_control_session" || control.flowName() != prefix+"starter_control_oidc_flow" {
			t.Fatal("control flow/session not isolated")
		}
		if standard.profileDigest("opaque") != digest("opaque") || control.profileDigest("opaque") == standard.profileDigest("opaque") {
			t.Fatal("profile hash domain failed")
		}
		for _, name := range []string{standard.sessionName(), control.sessionName()} {
			r := httptest.NewRequest("GET", "https://control.example", nil)
			r.AddCookie(&http.Cookie{Name: name, Value: "invalid"})
			if !standard.HasSession(r) || !control.HasSession(r) {
				t.Fatal("inactive external cookie would fall back to local auth")
			}
		}
	}
}
func TestControlProfileCannotAcceptRenamedStandardSessionOrFlow(t *testing.T) {
	s, f, _, _ := setupAuth(t)
	standard := login(t, s, f)
	state, code, flowCookie := startCode(t, s, f, "keycloak")
	s.controlCookies = true
	renamed := *standard
	renamed.Name = s.sessionName()
	if _, e := s.Authenticate(context.Background(), requestWithCookie(&renamed)); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("renamed standard session accepted")
	}
	if _, e := s.callback(context.Background(), "keycloak", state, code, flowCookie.Value); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("renamed standard flow accepted")
	}
	control := login(t, s, f)
	if control.Name != s.sessionName() {
		t.Fatal("wrong control cookie")
	}
	if _, e := s.Authenticate(context.Background(), requestWithCookie(control)); e != nil {
		t.Fatal("control login failed")
	}
	s.controlCookies = false
	renamedControl := *control
	renamedControl.Name = s.sessionName()
	if _, e := s.Authenticate(context.Background(), requestWithCookie(&renamedControl)); !errors.Is(e, ErrUnauthenticated) {
		t.Fatal("renamed control session accepted")
	}
}
