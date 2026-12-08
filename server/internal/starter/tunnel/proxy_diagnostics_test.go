package tunnel

import (
	"context"
	"encoding/json"
	"errors"
	"net"
	"net/http"
	"net/http/httptest"
	"reflect"
	"strings"
	"testing"
)

// Pure state fixture: no cancellation, timers, sockets or workers are started.
type diagnosticStateContext struct {
	context.Context
	err error
}

func (c *diagnosticStateContext) Err() error { return c.err }

func TestPrivateProxyDiagnosticActualFailureKeepsHTTPUnchanged(t *testing.T) {
	const ownedID = "e681f6cd-b825-4abe-95bf-6ac46992c654"
	const canary = "untrusted-raw-error-and-header-value"
	target, err := ValidateTarget("https://edge.example", "http://private.example", "https://console.example", []string{"edge.example"})
	if err != nil {
		t.Fatal(err)
	}
	var original *httptest.ResponseRecorder
	for _, enabled := range []bool{false, true} {
		var events []ModuleEvent
		m := &Module{root: context.Background()}
		if enabled {
			m.options.Observe = func(event ModuleEvent) { events = append(events, event) }
		}
		observe := m.proxyFailureObserver(ownedID, context.Background(), &Lease{ctx: context.Background()})
		if !enabled && observe != nil {
			t.Fatal("disabled observer allocated a failure callback")
		}
		proxy, err := newApplicationProxy(target, func(context.Context, string, string) (net.Conn, error) {
			return nil, errors.New(canary) // immediate local failure, no network dial
		}, nil, observe)
		if err != nil {
			t.Fatal(err)
		}
		r := httptest.NewRequest("GET", "https://edge.example/private-target", nil)
		r.Header.Set("X-Starter-Tunnel-Request-ID", canary)
		w := httptest.NewRecorder()
		proxy.ServeHTTP(w, r)
		if w.Code != http.StatusServiceUnavailable || w.Header().Get("X-Starter-Tunnel-Error") != "proxy_transport_unavailable" {
			t.Fatal("original proxy failure response changed")
		}
		if !enabled {
			original = w
			if len(events) != 0 {
				t.Fatal("disabled observation emitted an event")
			}
			continue
		}
		if w.Code != original.Code || !reflect.DeepEqual(w.Header(), original.Header()) || w.Body.String() != original.Body.String() {
			t.Fatal("observation changed HTTP output")
		}
		if len(events) != 1 {
			t.Fatal("actual failed proxy did not emit exactly one event")
		}
		e := events[0]
		if e.Kind != "gateway_proxy_failed" || e.Reason != "transport_failure" || e.RequestID != ownedID || e.ProxyErrorClass != "transport_unavailable" || e.RequestContextState != "active" || e.RootContextState != "active" || e.LeaseState != "active" || e.LeaseReason != "unknown" || e.At.IsZero() {
			t.Fatal("failure event fields lost or invented a termination cause")
		}
		encoded, _ := json.Marshal(e)
		for _, forbidden := range []string{canary, "private.example", "private-target", "transport_ended"} {
			if strings.Contains(string(encoded)+w.Body.String(), forbidden) {
				t.Fatal("private or unbounded detail entered the event/response")
			}
		}
		if e.AgentID != "" || e.Generation != 0 || e.Connection != 0 || w.Header().Get("X-Starter-Tunnel-Lease-Reason") != "" {
			t.Fatal("proxy event added identity or public diagnosis")
		}
		proxy.ServeHTTP(httptest.NewRecorder(), httptest.NewRequest("GET", "https://unlisted.example/", nil))
		if len(events) != 1 {
			t.Fatal("pre-proxy rejection emitted a proxy failure event")
		}
	}
}

func TestPrivateProxyDiagnosticSnapshotsFailureTime(t *testing.T) {
	request := &diagnosticStateContext{Context: context.Background()}
	root := &diagnosticStateContext{Context: context.Background()}
	lease := &Lease{ctx: context.Background()}
	var event ModuleEvent
	m := &Module{root: root, options: ModuleOptions{Observe: func(e ModuleEvent) { event = e }}}
	observe := m.proxyFailureObserver("owned-correlation", request, lease)
	request.err = context.DeadlineExceeded
	root.err = context.Canceled
	lease.reason = "authorization_deadline"
	observe("deadline")
	if event.RequestContextState != "deadline" || event.RootContextState != "cancelled" || event.LeaseState != "ended" || event.LeaseReason != "authorization_deadline" {
		t.Fatal("observer used construction-time state or guessed cancellation owner")
	}
}

func TestPrivateProxyDiagnosticFiniteClassesAndStates(t *testing.T) {
	for _, code := range []string{"stream_capacity", "control_queue_capacity", "frame_limit", "receive_window", "window_credit", "protocol", "cancelled", "deadline", "peer_eof", "connection_closed", "websocket_closed", "tls_verification", "io_timeout", "transport_unavailable"} {
		if proxyDiagnosticClass(code) != code {
			t.Fatal("known finite transport classification lost")
		}
	}
	for _, code := range []string{"", "none", "untrusted-error-text", "https://private.example/"} {
		if proxyDiagnosticClass(code) != "unknown" {
			t.Fatal("unbounded classification accepted")
		}
	}
	for _, row := range []struct {
		err  error
		want string
	}{{nil, "active"}, {context.Canceled, "cancelled"}, {context.DeadlineExceeded, "deadline"}, {errors.New("untrusted-error-text"), "unknown"}} {
		if diagnosticContextState(&diagnosticStateContext{Context: context.Background(), err: row.err}) != row.want {
			t.Fatal("context state not finite")
		}
	}
	if diagnosticContextState(nil) != "unknown" {
		t.Fatal("missing context inferred active")
	}
	for _, reason := range []string{"lease_expired", "authorization_failed", "authorization_deadline", "parent_cancelled", "resource_changed", "closed"} {
		state, got := diagnosticLeaseSnapshot(&Lease{ctx: context.Background(), reason: reason})
		if state != "ended" || got != reason {
			t.Fatal("finite lease snapshot changed")
		}
	}
	for _, reason := range []string{"", "untrusted-error-text"} {
		state, got := diagnosticLeaseSnapshot(&Lease{ctx: context.Background(), reason: reason})
		if reason == "" && (state != "active" || got != "unknown") || reason != "" && (state != "unknown" || got != "unknown") {
			t.Fatal("active/unknown lease became a termination claim")
		}
	}
	if state, reason := diagnosticLeaseSnapshot(nil); state != "unknown" || reason != "unknown" {
		t.Fatal("missing lease inferred ended")
	}
}
