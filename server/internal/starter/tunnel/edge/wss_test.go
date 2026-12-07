package edge

import (
	"context"
	"crypto/tls"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/gorilla/websocket"
	"github.com/rancher/remotedialer"
)

// This test uses actual TLS/WSS, remotedialer framing and a real TCP target.
// It is protocol evidence only; Docker isolation and Starter identity are separate.
func TestRealWSSHTTPAndCancellation(t *testing.T) {
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" || r.URL.RawQuery != "a=1" {
			w.WriteHeader(400)
			return
		}
		w.Header().Set("X-Upstream", "present")
		w.WriteHeader(201)
		io.Copy(w, r.Body)
	}))
	defer upstream.Close()
	hostport := strings.TrimPrefix(upstream.URL, "http://")
	host, port, _ := net.SplitHostPort(hostport)
	n, _ := strconv.Atoi(port)
	policy, e := NewPolicy([]Rule{{host + "/32", host, []int{n}}}, nil)
	if e != nil {
		t.Fatal(e)
	}
	broker := remotedialer.New(func(r *http.Request) (string, bool, error) {
		return "test-device-generation-1", r.Header.Get("Authorization") == "Bearer test-only-device", nil
	}, func(w http.ResponseWriter, _ *http.Request, code int, _ error) { w.WriteHeader(code) })
	control := httptest.NewTLSServer(broker)
	defer control.Close()
	trusted := control.Client().Transport.(*http.Transport).TLSClientConfig.Clone()
	dialer := &websocket.Dialer{TLSClientConfig: trusted, HandshakeTimeout: 2 * time.Second}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	done := make(chan error, 1)
	go func() {
		done <- connectTunnel(ctx, "wss"+strings.TrimPrefix(control.URL, "https"), http.Header{"Authorization": []string{"Bearer test-only-device"}}, dialer, policy.DialContext, func() {})
	}()
	deadline := time.Now().Add(3 * time.Second)
	for !broker.HasSession("test-device-generation-1") {
		if time.Now().After(deadline) {
			t.Fatal("device did not come online")
		}
		time.Sleep(time.Millisecond)
	}
	transport := &http.Transport{DialContext: broker.Dialer("test-device-generation-1"), DisableKeepAlives: true}
	defer transport.CloseIdleConnections()
	client := &http.Client{Transport: transport, Timeout: 3 * time.Second}
	res, e := client.Post(upstream.URL+"/?a=1", "text/plain", strings.NewReader("upload-through-wss"))
	if e != nil {
		t.Fatal("tunnel HTTP failed")
	}
	b, e := io.ReadAll(res.Body)
	res.Body.Close()
	if e != nil || res.StatusCode != 201 || res.Header.Get("X-Upstream") != "present" || string(b) != "upload-through-wss" {
		t.Fatal("HTTP semantics lost")
	}
	cancel()
	select {
	case <-done:
	case <-time.After(3 * time.Second):
		t.Fatal("device shutdown leaked")
	}
	// A wrong CA fails the TLS handshake; no InsecureSkipVerify path is used.
	bad := &websocket.Dialer{TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS12}, HandshakeTimeout: time.Second}
	if c, _, e := bad.Dial("wss"+strings.TrimPrefix(control.URL, "https"), nil); e == nil {
		c.Close()
		t.Fatal("untrusted controller certificate accepted")
	}
}
