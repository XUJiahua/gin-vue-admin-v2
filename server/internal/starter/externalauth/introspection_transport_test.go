package externalauth

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/testutil"
)

func TestIntrospectionOwnsVerifiedSingleUseHTTP1Connection(t *testing.T) {
	var issuer string
	var mu sync.Mutex
	peers := map[string]bool{}
	var checks, forwarded atomic.Int32
	entered, exited := make(chan struct{}), make(chan struct{})
	var wrongProtocol, reused bool
	server := httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/.well-known/openid-configuration":
			_ = json.NewEncoder(w).Encode(map[string]any{"issuer": issuer, "authorization_endpoint": issuer + "/authorize", "token_endpoint": issuer + "/token", "jwks_uri": issuer + "/keys", "introspection_endpoint": issuer + "/introspect"})
		case "/ordinary":
			_ = json.NewEncoder(w).Encode(map[string]int{"protocol": r.ProtoMajor})
		case "/introspect":
			checks.Add(1)
			mu.Lock()
			wrongProtocol = wrongProtocol || r.ProtoMajor != 1
			reused = reused || peers[r.RemoteAddr]
			peers[r.RemoteAddr] = true
			mu.Unlock()
			_ = r.ParseForm()
			if r.Form.Get("token") == "cancel" {
				close(entered)
				<-r.Context().Done()
				close(exited)
				return
			}
			expiry := time.Now().Add(time.Minute).Unix()
			if r.Form.Get("token") == "expired" {
				expiry = time.Now().Add(-time.Minute).Unix()
			}
			_ = json.NewEncoder(w).Encode(map[string]any{"active": true, "iss": issuer, "sub": "bound", "client_id": "owned", "aud": []string{"owned"}, "exp": expiry})
		case "/redirect":
			http.Redirect(w, r, "/forwarded", http.StatusTemporaryRedirect)
		case "/forwarded":
			forwarded.Add(1)
		default:
			w.WriteHeader(404)
		}
	}))
	server.EnableHTTP2 = true
	server.StartTLS()
	defer server.Close()
	issuer = server.URL
	original := server.Client()
	original.Timeout = 2 * time.Second
	s, err := New(context.Background(), Options{DB: testutil.Open(t), Providers: []ProviderConfig{{ID: "owned", Issuer: issuer, ClientID: "owned", ClientSecret: "fixture"}}, PublicBaseURL: "https://control.example", SecureCookies: true, EncryptionKey: []byte(strings.Repeat("x", 32)), HTTPClient: original})
	if err != nil {
		t.Fatal("trusted TLS discovery failed")
	}
	p := s.providers["owned"]
	for range 2 {
		if _, err = s.introspect(context.Background(), p, "live", "bound"); err != nil {
			t.Fatal("live check failed")
		}
	}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	done := make(chan error, 1)
	go func() { _, e := s.introspect(ctx, p, "cancel", "bound"); done <- e }()
	select {
	case <-entered:
	case <-time.After(2 * time.Second):
		t.Fatal("cancel check did not reach real server")
	}
	cancel()
	select {
	case e := <-done:
		if !errors.Is(e, ErrUnavailable) {
			t.Fatal("cancellation did not fail closed")
		}
	case <-time.After(2 * time.Second):
		t.Fatal("canceled client did not exit")
	}
	select {
	case <-exited:
	case <-time.After(2 * time.Second):
		t.Fatal("canceled owned connection did not close")
	}
	if _, err = s.introspect(context.Background(), p, "live", "bound"); err != nil {
		t.Fatal("independent live check failed after cancellation")
	}
	if _, err = s.introspect(context.Background(), p, "expired", "bound"); !errors.Is(err, ErrUnauthenticated) {
		t.Fatal("expired result accepted")
	}
	redirected := *p
	redirected.introspectionURL = issuer + "/redirect"
	if _, err = s.introspect(context.Background(), &redirected, "live", "bound"); !errors.Is(err, ErrUnavailable) || forwarded.Load() != 0 {
		t.Fatal("introspection redirected credentials")
	}
	if checks.Load() != 5 {
		t.Fatal("live request skipped or replayed")
	}
	mu.Lock()
	bad, reusedConn := wrongProtocol, reused
	mu.Unlock()
	if bad || reusedConn {
		t.Fatal("introspection shared an H2 or reused connection")
	}
	// Derivation must not mutate the provider's ordinary discovery/token client.
	res, err := original.Get(issuer + "/ordinary")
	if err != nil {
		t.Fatal("ordinary TLS client changed")
	}
	defer res.Body.Close()
	var ordinary struct{ Protocol int }
	if json.NewDecoder(res.Body).Decode(&ordinary) != nil || ordinary.Protocol != 2 {
		t.Fatal("ordinary H2 client was changed")
	}
	// No relaxation of the ordinary CA verification path.
	untrusted := *http.DefaultClient
	untrusted.Timeout = time.Second
	res, err = untrusted.Get(issuer + "/ordinary")
	if err == nil {
		io.Copy(io.Discard, res.Body)
		res.Body.Close()
		t.Fatal("untrusted CA accepted")
	}
}
