package runtime

import (
	"context"
	"errors"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/externalauth"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/identity"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/localauth"
	"github.com/gin-gonic/gin"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestGatewayJWTAdapterEncryptsAndRechecksLocalSession(t *testing.T) {
	f := newAdminFixture(t, false)
	local := localauth.New(f.db, f.config.JWT.SigningKey, f.config.JWT.Issuer)
	external, e := externalauth.New(context.Background(), externalauth.Options{DB: f.db, ControlCookies: true})
	if e != nil {
		t.Fatal(e)
	}
	a, e := newGatewayAuthentication(external, local, []byte(strings.Repeat("k", 32)))
	if e != nil {
		t.Fatal(e)
	}
	ctx := identity.WithPrincipal(context.Background(), identity.Principal{Subject: f.subject})
	r := httptest.NewRequest("POST", "https://console.example/launch", nil)
	r.Header.Set("x-token", f.token)
	ref, e := a.Capture(ctx, r)
	if e != nil || ref.Kind != "jwt" || ref.Cipher == "" || strings.Contains(ref.Cipher, f.token) {
		t.Fatal("trusted JWT capture failed")
	}
	p, e := a.Verify(context.Background(), ref)
	if e != nil || p.Subject != f.subject {
		t.Fatal("local reference did not revalidate")
	}
	tampered := ref
	tampered.Reference = strings.Repeat("0", 64)
	if _, e = a.Verify(context.Background(), tampered); e == nil {
		t.Fatal("reference/cipher binding bypassed")
	}
	invalidCookie := r.Clone(ctx)
	invalidCookie.AddCookie(&http.Cookie{Name: "starter_control_session", Value: strings.Repeat("x", 43)})
	if _, e = a.Capture(ctx, invalidCookie); e == nil {
		t.Fatal("invalid OIDC cookie fell back to local JWT")
	}
	forged := identity.WithPrincipal(context.Background(), identity.Principal{Subject: "gva:other-user"})
	if _, e = a.Capture(forged, r); !errors.Is(e, identity.ErrUnauthenticated) {
		t.Fatal("capture accepted another Principal")
	}
	gc, _ := gin.CreateTestContext(httptest.NewRecorder())
	gc.Request = r
	if e = local.Logout(gc); e != nil {
		t.Fatal(e)
	}
	if _, e = a.Verify(context.Background(), ref); !errors.Is(e, identity.ErrUnauthenticated) {
		t.Fatal("gateway bypassed logout blacklist")
	}
}
