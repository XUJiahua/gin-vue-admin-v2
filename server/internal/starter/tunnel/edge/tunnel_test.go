// Adapted from tunnel-mvp commit 405d6e542a67555f04196eacc0b1cab51480a813.
package edge

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/tunnel/transportevent"
	"github.com/gorilla/websocket"
	"github.com/rancher/remotedialer"
)

func TestTunnelImmediateCancellationAfterHandshake(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		c, err := (&websocket.Upgrader{}).Upgrade(w, r, http.Header{remotedialer.ProtocolHeader: []string{remotedialer.ProtocolVersion}})
		if err != nil {
			return
		}
		defer c.Close()
		for {
			if _, _, err := c.ReadMessage(); err != nil {
				return
			}
		}
	}))
	defer server.Close()
	for range 100 {
		ctx, cancel := context.WithCancel(context.Background())
		err := connectTunnel(ctx, "ws"+strings.TrimPrefix(server.URL, "http"), nil, websocket.DefaultDialer, nil, cancel)
		cancel()
		if err != nil {
			t.Fatal(err)
		}
	}
}

// Deliberately allow the canceled Serve path to close its socket before the
// owner selects its result. A completed owned stop is still normal shutdown.
func TestTunnelCancellationAfterPeerObservedSocketClose(t *testing.T) {
	closed := make(chan struct{}, 1)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		c, err := (&websocket.Upgrader{}).Upgrade(w, r, http.Header{remotedialer.ProtocolHeader: []string{remotedialer.ProtocolVersion}})
		if err != nil {
			return
		}
		defer c.Close()
		for {
			if _, _, err := c.ReadMessage(); err != nil {
				closed <- struct{}{}
				return
			}
		}
	}))
	defer server.Close()
	for range 20 {
		ctx, cancel := context.WithCancel(context.Background())
		err := connectTunnel(ctx, "ws"+strings.TrimPrefix(server.URL, "http"), nil, websocket.DefaultDialer, nil, func() {
			cancel()
			select {
			case <-closed:
			case <-time.After(time.Second):
				t.Error("peer did not observe canceled owned socket close")
			}
		})
		cancel()
		if err != nil {
			class, code := transportevent.Classify(err)
			t.Fatalf("intentional completed shutdown returned class=%s closeCode=%d", class, code)
		}
	}
}
