package tunnel

import (
	"bufio"
	"context"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"
)

// A browser imports independent CSS/JS concurrently. The ninth request already
// owns a global request token: it must wait for a short per-edge burst rather
// than permanently fail a module import. Eight forwarding slots stay the limit.
func TestEdgeBurstWaitsWithinExistingGlobalRequestBudget(t *testing.T) {
	m := &Module{root: context.Background(), requests: map[uint64]activeRequest{}, perSite: map[string]int{}}
	app := Application{ID: "app-a", SiteID: "site-a", Version: 1}
	agent := AgentIdentity{AgentID: "agent-a", Generation: 1}
	releases := []func(){}
	defer func() {
		for _, release := range releases {
			release()
		}
	}()
	for i := 0; i < 8; i++ {
		release, e := m.watch(context.Background(), app, agent, func() {})
		if e != nil {
			t.Fatal(e)
		}
		releases = append(releases, release)
	}
	type outcome struct {
		release func()
		err     error
	}
	result := make(chan outcome, 1)
	ctx, cancel := context.WithTimeout(context.Background(), time.Second)
	defer cancel()
	go func() { release, e := m.watch(ctx, app, agent, func() {}); result <- outcome{release, e} }()
	select {
	case got := <-result:
		if got.release != nil {
			got.release()
		}
		t.Fatalf("ninth burst request did not wait: %v", got.err)
	case <-time.After(30 * time.Millisecond):
	}
	// One saturated edge must not prevent another edge from making progress.
	other := app
	other.SiteID = "site-b"
	release, e := m.watch(context.Background(), other, agent, func() {})
	if e != nil {
		t.Fatal(e)
	}
	release()
	releases[0]()
	select {
	case got := <-result:
		if got.err != nil {
			t.Fatal(got.err)
		}
		got.release()
	case <-ctx.Done():
		t.Fatal("freed edge slot not admitted")
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	if m.perSite[app.SiteID] != 7 {
		t.Fatal("forwarding slot accounting changed")
	}
}

func TestEdgeAdmissionCancellationTimeoutAndDrainReleaseWaiters(t *testing.T) {
	for _, kind := range []string{"cancel", "timeout", "drain"} {
		t.Run(kind, func(t *testing.T) {
			root, drain := context.WithCancel(context.Background())
			defer drain()
			m := &Module{root: root, requests: map[uint64]activeRequest{}, perSite: map[string]int{}}
			app := Application{ID: "app", SiteID: "site", Version: 1}
			agent := AgentIdentity{AgentID: "agent", Generation: 1}
			releases := []func(){}
			defer func() {
				for _, r := range releases {
					r()
				}
			}()
			for i := 0; i < 8; i++ {
				r, e := m.watch(root, app, agent, func() {})
				if e != nil {
					t.Fatal(e)
				}
				releases = append(releases, r)
			}
			ctx, cancel := context.WithCancel(context.Background())
			defer cancel()
			done := make(chan error, 1)
			go func() {
				r, e := m.watch(ctx, app, agent, func() {})
				if r != nil {
					r()
				}
				done <- e
			}()
			// Wait for the actual channel registration, not merely goroutine creation.
			until := time.After(time.Second)
			for {
				m.mu.Lock()
				waiting := m.capacityChanged != nil
				m.mu.Unlock()
				if waiting {
					break
				}
				select {
				case <-until:
					t.Fatal("not waiting")
				default:
				}
				time.Sleep(time.Millisecond)
			}
			switch kind {
			case "cancel":
				cancel()
			case "drain":
				drain()
			}
			select {
			case e := <-done:
				if e == nil {
					t.Fatal("cancelled/expired waiter admitted")
				}
			case <-time.After(3 * time.Second):
				t.Fatal("waiter not released")
			}
			m.mu.Lock()
			if len(m.requests) != 8 || m.perSite["site"] != 8 {
				t.Error("waiter consumed or leaked forwarding credit")
			}
			m.mu.Unlock()
		})
	}
}

func waitPending(t *testing.T, m *Module, want int) {
	t.Helper()
	deadline := time.Now().Add(time.Second)
	for len(m.pending) != want {
		if time.Now().After(deadline) {
			t.Fatalf("pending=%d want=%d", len(m.pending), want)
		}
		time.Sleep(time.Millisecond)
	}
}
func TestGlobalAdmissionWaitingRoomIsFiniteAndCancellationReleasesExactlyOne(t *testing.T) {
	m := &Module{streams: make(chan struct{}, 16), pending: make(chan struct{}, 16)}
	for i := 0; i < 16; i++ {
		m.streams <- struct{}{}
	}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	results := make(chan error, 16)
	for i := 0; i < 16; i++ {
		go func() {
			release, e := m.acquireGateway(ctx)
			if release != nil {
				release()
				release()
			}
			results <- e
		}()
	}
	waitPending(t, m, 16)
	start := time.Now()
	if release, e := m.acquireGateway(context.Background()); e != ErrCapacity || release != nil {
		t.Fatal("17th waiting request admitted")
	}
	if time.Since(start) > 100*time.Millisecond {
		t.Fatal("full room did not reject immediately")
	}
	cancel()
	for i := 0; i < 16; i++ {
		select {
		case e := <-results:
			if e == nil {
				t.Fatal("cancelled waiter admitted")
			}
		case <-time.After(time.Second):
			t.Fatal("waiter leaked")
		}
	}
	if len(m.pending) != 0 || len(m.streams) != 16 {
		t.Fatal("cancellation changed another request's global credit")
	}
	<-m.streams
	release, e := m.acquireGateway(context.Background())
	if e != nil {
		t.Fatal(e)
	}
	release()
	release()
	if len(m.streams) != 15 {
		t.Fatal("release was not unique")
	}
}
func TestAdmissionPhasesShareAbsoluteDeadline(t *testing.T) {
	m := &Module{root: context.Background(), streams: make(chan struct{}, 16), pending: make(chan struct{}, 16), requests: map[uint64]activeRequest{}, perSite: map[string]int{"site": 8}}
	for i := 0; i < 16; i++ {
		m.streams <- struct{}{}
	}
	start := time.Now()
	ctx, cancel := context.WithDeadline(context.Background(), start.Add(150*time.Millisecond))
	defer cancel()
	done := make(chan error, 1)
	go func() {
		release, e := m.acquireGateway(ctx)
		if e == nil {
			_, e = m.watch(ctx, Application{ID: "app", SiteID: "site"}, AgentIdentity{}, func() {})
			release() // Publish completion only after this caller releases its credit.
		}
		done <- e
	}()
	waitPending(t, m, 1)
	// Spend part of the same absolute deadline at the global stage.
	time.Sleep(80 * time.Millisecond)
	<-m.streams
	select {
	case e := <-done:
		if e == nil {
			t.Fatal("expired admission passed")
		}
	case <-time.After(250 * time.Millisecond):
		t.Fatal("per-edge wait received a second deadline")
	}
	if time.Since(start) > 300*time.Millisecond || len(m.pending) != 0 || len(m.streams) != 15 {
		t.Fatal("shared deadline/credit violated")
	}
}
func TestRejectedSlowBodiesDoNotImplicitlyDrainOrSurviveModuleClose(t *testing.T) {
	for _, end := range []string{"timeout", "drain"} {
		t.Run(end, func(t *testing.T) {
			root, cancel := context.WithCancel(context.Background())
			defer cancel()
			m := &Module{root: root, cancel: cancel, devices: NewConnections(), streams: make(chan struct{}, 16), pending: make(chan struct{}, 16), closed: make(chan struct{})}
			for i := 0; i < 16; i++ {
				m.streams <- struct{}{}
			}
			closed := make(chan struct{}, 32)
			server := httptest.NewUnstartedServer(http.HandlerFunc(m.gateway))
			server.Config.ConnContext = ConnectionContext
			server.Config.ReadTimeout = 30 * time.Second
			server.Config.ConnState = func(_ net.Conn, state http.ConnState) {
				if state == http.StateClosed {
					closed <- struct{}{}
				}
			}
			server.Start()
			defer server.Close()
			conns := []net.Conn{}
			defer func() {
				for _, c := range conns {
					c.Close()
				}
			}()
			connect := func() net.Conn {
				c, e := net.Dial("tcp", server.Listener.Addr().String())
				if e != nil {
					t.Fatal(e)
				}
				conns = append(conns, c)
				c.SetDeadline(time.Now().Add(4 * time.Second))
				_, e = fmt.Fprint(c, "POST /upload HTTP/1.1\r\nHost: edge.test\r\nContent-Length: 1048576\r\n\r\nx")
				if e != nil {
					t.Fatal(e)
				}
				return c
			}
			for i := 0; i < 16; i++ {
				connect()
			}
			waitPending(t, m, 16)
			// No more body bytes are ever sent. An implicit body-drain would block.
			overflow := connect()
			overflow.SetReadDeadline(time.Now().Add(time.Second))
			response, e := http.ReadResponse(bufio.NewReader(overflow), nil)
			if e != nil {
				t.Fatal(e)
			}
			if response.StatusCode != 429 {
				t.Fatal("overflow not rejected")
			}
			if _, e = io.ReadAll(response.Body); e != nil {
				t.Fatal("rejected reply did not finish", e)
			}
			response.Body.Close()
			select {
			case <-closed:
			case <-time.After(time.Second):
				t.Fatal("overflow body kept an uncounted connection alive")
			}
			if end == "drain" {
				m.Drain()
			}
			ctx, stop := context.WithTimeout(context.Background(), 3*time.Second)
			defer stop()
			if end == "timeout" {
				until := time.Now().Add(3 * time.Second)
				for len(m.pending) != 0 {
					if time.Now().After(until) {
						t.Fatal("admission timeout did not end queued handlers")
					}
					time.Sleep(time.Millisecond)
				}
			}
			if e := m.Close(ctx); e != nil {
				t.Fatal("admitted waiting handlers did not join", e)
			}
			for i := 0; i < 16; i++ {
				select {
				case <-closed:
				case <-ctx.Done():
					t.Fatal("queued slow body survived Close")
				}
			}
			if len(m.pending) != 0 || len(m.streams) != 16 {
				t.Fatal("slow body leaked a waiting slot or another request's credit")
			}
		})
	}
}

func TestProxyEarlyRejectAndDialFailureCloseSlowBodyWithoutDrain(t *testing.T) {
	for _, kind := range []string{"origin", "oversize", "dial-failure"} {
		t.Run(kind, func(t *testing.T) {
			target, e := ValidateTarget("https://edge.test", "http://approved.internal:8080", "https://control.test", []string{"edge.test"})
			if e != nil {
				t.Fatal(e)
			}
			var dials atomic.Int64
			proxy, e := newApplicationProxy(target, func(context.Context, string, string) (net.Conn, error) { dials.Add(1); return nil, ErrTarget }, nil, nil)
			if e != nil {
				t.Fatal(e)
			}
			closed := make(chan struct{}, 1)
			server := httptest.NewUnstartedServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { defer ownGatewayBody(w, r)(); proxy.ServeHTTP(w, r) }))
			server.Config.ConnContext = ConnectionContext
			server.Config.ConnState = func(_ net.Conn, state http.ConnState) {
				if state == http.StateClosed {
					closed <- struct{}{}
				}
			}
			server.Start()
			defer server.Close()
			conn, e := net.Dial("tcp", server.Listener.Addr().String())
			if e != nil {
				t.Fatal(e)
			}
			defer conn.Close()
			conn.SetDeadline(time.Now().Add(time.Second))
			origin := "https://edge.test"
			size := 1 << 20
			expected := 503
			if kind == "origin" {
				origin = "https://foreign.invalid"
				expected = 403
			}
			if kind == "oversize" {
				size = 33 << 20
				expected = 413
			}
			fmt.Fprintf(conn, "POST /upload HTTP/1.1\r\nHost: edge.test\r\nOrigin: %s\r\nContent-Length: %d\r\n\r\nx", origin, size)
			response, e := http.ReadResponse(bufio.NewReader(conn), nil)
			if e != nil {
				t.Fatal(e)
			}
			if response.StatusCode != expected {
				t.Fatalf("status %d want %d", response.StatusCode, expected)
			}
			if _, e = io.ReadAll(response.Body); e != nil {
				t.Fatal(e)
			}
			response.Body.Close()
			select {
			case <-closed:
			case <-time.After(time.Second):
				t.Fatal("proxy rejection drained an unread slow body")
			}
			want := int64(0)
			if kind == "dial-failure" {
				want = 1
			}
			if dials.Load() != want {
				t.Fatal("rejected body was forwarded/replayed")
			}
		})
	}
}
