package externalauth

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"

	"golang.org/x/net/http2"
)

func TestIntrospectionAvailabilityRetainsOnlyFiniteCause(t *testing.T) {
	var mode atomic.Value
	mode.Store("status")
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch mode.Load().(string) {
		case "status":
			w.WriteHeader(503)
			w.Write([]byte("never-report-response-secret"))
		case "response":
			w.Write([]byte(`{"active":`))
		case "closed":
			conn, _, err := w.(http.Hijacker).Hijack()
			if err == nil {
				conn.Close()
			}
		}
	}))
	defer server.Close()
	client, err := isolatedIntrospectionClient(server.Client())
	if err != nil {
		t.Fatal(err)
	}
	s := &Service{introspectionClient: client}
	p := &provider{introspectionURL: server.URL, config: ProviderConfig{ClientID: "owned", ClientSecret: "never-report-client-secret"}}
	for _, row := range []struct {
		mode, class string
		status      int
	}{{"status", "http_status", 503}, {"response", "response_eof", 200}, {"closed", "peer_eof", 0}} {
		mode.Store(row.mode)
		_, err := s.introspect(context.Background(), p, "never-report-access-token", "bound-subject")
		detail := AvailabilityDetails(err)
		if !errors.Is(err, ErrUnavailable) || detail.Class != row.class || detail.HTTPStatus != row.status || strings.Contains(err.Error(), "never-report") {
			t.Fatal("finite introspection cause or fail-closed identity lost", detail)
		}
		if detail.Connections < 1 || detail.HTTPProtocol != "cleartext" {
			t.Fatal("actual finite connection observation missing")
		}
	}
	ctx, cancel := context.WithCancel(context.Background())
	cancel()
	_, err := s.introspect(ctx, p, "never-report-access-token", "bound-subject")
	if !errors.Is(err, ErrUnavailable) || AvailabilityDetails(err).Class != "context_cancelled" {
		t.Fatal("caller cancellation category lost")
	}
	for _, err := range []error{http2.StreamError{Code: http2.ErrCodeCancel, Cause: errors.New("never-report-stream-detail")}, http2.GoAwayError{ErrCode: http2.ErrCodeEnhanceYourCalm, DebugData: "never-report-debug"}} {
		failure := providerUnavailable(context.Background(), "network", 0, err)
		detail := AvailabilityDetails(failure)
		if !strings.HasPrefix(detail.Class, "http2_") || detail.ProtocolCode == 0 || strings.Contains(failure.Error(), "never-report") {
			t.Fatal("HTTP2 numeric diagnosis leaked or was lost")
		}
	}
}
