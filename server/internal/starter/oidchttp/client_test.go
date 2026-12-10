package oidchttp

import (
	"context"
	"errors"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"net/netip"
	"strconv"
	"strings"
	"testing"
)

func TestTargetPolicy(t *testing.T) {
	p := Policy{}
	for _, raw := range []string{"http://127.0.0.1", "https://127.0.0.1", "https://[::1]", "https://[::ffff:127.0.0.1]", "https://169.254.169.254", "https://10.1.2.3", "https://192.168.1.1", "https://100.64.0.1", "https://user:pass@127.0.0.1", "https://127.0.0.1:8443", "file:///etc/passwd"} {
		if err := p.CheckURL(context.Background(), raw); err == nil {
			t.Fatalf("unsafe target accepted: %s", raw)
		}
	}
	for _, ip := range []string{"127.0.0.1", "::1", "::ffff:127.0.0.1", "169.254.1.1", "10.1.1.1", "fd00::1", "fe80::1", "2001:db8::1"} {
		if !blocked(netip.MustParseAddr(ip).Unmap()) {
			t.Fatalf("special IP accepted %s", ip)
		}
	}
	if blocked(netip.MustParseAddr("8.8.8.8")) {
		t.Fatal("public address classified as private")
	}
	allowed := Policy{AllowedHTTPSPorts: []int{8443}, AllowedPrivateTargets: []PrivateTarget{{Host: "127.0.0.1", Port: 8443, CIDRs: []string{"127.0.0.1/32"}}}}
	if err := allowed.CheckURL(context.Background(), "https://127.0.0.1:8443/realm"); err != nil {
		t.Fatal(err)
	}
	if err := allowed.CheckURL(context.Background(), "https://127.0.0.2:8443"); err == nil {
		t.Fatal("whitelist expanded to other address")
	}
	if err := allowed.CheckURL(context.Background(), "http://127.0.0.1:8443"); err == nil {
		t.Fatal("whitelist bypassed HTTPS")
	}
}
func TestProtectedSocketAndProxyPolicy(t *testing.T) {
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	defer listener.Close()
	port := listener.Addr().(*net.TCPAddr).Port
	tr := protectedTransport(target{host: "127.0.0.1", port: port, scheme: "https"})
	defer tr.CloseIdleConnections()
	if tr.Proxy != nil {
		t.Fatal("environment proxy enabled")
	}
	// Bypass the URL pre-check deliberately: the library must ALSO reject the
	// resolved socket, including a resolver changing to loopback after discovery.
	conn, err := tr.DialContext(context.Background(), "tcp", listener.Addr().String())
	if err == nil {
		conn.Close()
		t.Fatal("actual socket to blocked IP was allowed")
	}
	if tr.TLSClientConfig.InsecureSkipVerify {
		t.Fatal("TLS verification disabled")
	}
}
func TestNoRedirectNoProxyAndResponseBound(t *testing.T) {
	redirected := 0
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/redirect":
			w.Header().Set("Location", "/target")
			w.WriteHeader(302)
		case "/target":
			redirected++
			w.Write([]byte("target"))
		case "/large":
			w.Header().Set("Content-Length", strconv.Itoa(int(maxResponse+1)))
			w.WriteHeader(200)
		default:
			w.Write([]byte("ok"))
		}
	}))
	defer server.Close()
	client, err := New(Policy{Development: true})
	if err != nil {
		t.Fatal(err)
	}
	defer client.CloseIdleConnections()
	t.Setenv("HTTP_PROXY", "http://127.0.0.1:1")
	t.Setenv("HTTPS_PROXY", "http://127.0.0.1:1")
	response, err := client.Get(server.URL + "/redirect")
	if err != nil {
		t.Fatal(err)
	}
	response.Body.Close()
	if response.StatusCode != 302 || redirected != 0 {
		t.Fatal("followed redirect")
	}
	response, err = client.Get(server.URL)
	if err != nil {
		t.Fatal(err)
	}
	body, err := io.ReadAll(response.Body)
	response.Body.Close()
	if err != nil || string(body) != "ok" {
		t.Fatal("environment proxy or HTTP failure", err)
	}
	if _, err = client.Get(server.URL + "/large"); !errors.Is(err, ErrResponse) {
		t.Fatalf("large response accepted: %v", err)
	}
	bounded := &boundedBody{ReadCloser: io.NopCloser(strings.NewReader(strings.Repeat("x", int(maxResponse+1)))), remaining: maxResponse}
	if _, err = io.ReadAll(bounded); !errors.Is(err, ErrResponse) {
		t.Fatal("unknown-length response exceeded bound", err)
	}
}
func TestProductionTLSVerification(t *testing.T) {
	s := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) }))
	defer s.Close()
	u := strings.TrimPrefix(s.URL, "https://")
	host, portText, _ := net.SplitHostPort(u)
	port, _ := strconv.Atoi(portText)
	client, err := New(Policy{AllowedHTTPSPorts: []int{port}, AllowedPrivateTargets: []PrivateTarget{{Host: host, Port: port, CIDRs: []string{"127.0.0.1/32"}}}})
	if err != nil {
		t.Fatal(err)
	}
	defer client.CloseIdleConnections()
	if response, err := client.Get(s.URL); err == nil {
		response.Body.Close()
		t.Fatal("untrusted TLS certificate accepted")
	}
}
