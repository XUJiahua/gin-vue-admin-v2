package externalauth

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net"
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
	s, err := New(context.Background(), Options{ControlCookies: true, DB: testutil.Open(t), Providers: []ProviderConfig{{ID: "owned", Issuer: issuer, ClientID: "owned", ClientSecret: "fixture"}}, PublicBaseURL: "https://control.example", SecureCookies: true, EncryptionKey: []byte(strings.Repeat("x", 32)), HTTPClient: original})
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
	untrusted, err := isolatedIntrospectionClient(&http.Client{Timeout: time.Second})
	if err != nil {
		t.Fatal("standard untrusted transport could not be derived")
	}
	before := checks.Load()
	_, err = (&Service{introspectionClient: untrusted}).introspect(context.Background(), p, "live", "bound")
	if !errors.Is(err, ErrUnavailable) || AvailabilityDetails(err).Class != "tls_verification" || checks.Load() != before {
		t.Fatal("derived introspection did not reject wrong CA before business handler")
	}
	res, err = untrusted.Get(issuer + "/ordinary")
	if err == nil {
		io.Copy(io.Discard, res.Body)
		res.Body.Close()
		t.Fatal("untrusted CA accepted")
	}
}

// A trusted adapter may supply a custom transport for standard OIDC. Tunnel's
// finite connection profile must not impose its restrictions on disabled mode.
type ordinaryOIDCTransport struct{ base http.RoundTripper }

func (t ordinaryOIDCTransport) RoundTrip(r *http.Request) (*http.Response, error) {
	return t.base.RoundTrip(r)
}

func TestIntrospectionConnectionProfileIsControlOnly(t *testing.T) {
	f := newIDP(t)
	ordinary := &http.Client{Transport: ordinaryOIDCTransport{base: http.DefaultTransport}, Timeout: time.Second}
	opts := Options{DB: testutil.Open(t), Providers: []ProviderConfig{f.config("owned")}, PublicBaseURL: "http://127.0.0.1:18080", EncryptionKey: []byte(strings.Repeat("x", 32)), HTTPClient: ordinary}
	standard, err := New(context.Background(), opts)
	if err != nil {
		t.Fatal("standard OIDC rejected its existing custom transport")
	}
	if standard.introspectionClient != standard.client || standard.client.Transport != ordinary.Transport {
		t.Fatal("disabled tunnel changed standard introspection transport")
	}
	opts.ControlCookies = true
	if _, err = New(context.Background(), opts); err == nil {
		t.Fatal("control profile accepted a transport it cannot isolate")
	}
	tlsDial := http.DefaultTransport.(*http.Transport).Clone()
	tlsDial.DialTLSContext = func(context.Context, string, string) (net.Conn, error) { return nil, errors.New("not called") }
	if _, err = isolatedIntrospectionClient(&http.Client{Transport: tlsDial}); err == nil {
		t.Fatal("custom TLS dialer bypassed ALPN profile")
	}
}
