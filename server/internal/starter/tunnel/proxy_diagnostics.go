package tunnel

import (
	"context"
	"errors"
	"time"
)

func diagnosticContextState(ctx context.Context) string {
	if ctx == nil {
		return "unknown"
	}
	switch err := ctx.Err(); {
	case err == nil:
		return "active"
	case errors.Is(err, context.Canceled):
		return "cancelled"
	case errors.Is(err, context.DeadlineExceeded):
		return "deadline"
	default:
		return "unknown"
	}
}

func proxyDiagnosticClass(code string) string {
	switch code {
	case "stream_capacity", "control_queue_capacity", "frame_limit", "receive_window", "window_credit", "protocol", "cancelled", "deadline", "peer_eof", "connection_closed", "websocket_closed", "tls_verification", "io_timeout", "transport_unavailable":
		return code
	default:
		return "unknown"
	}
}

func diagnosticLeaseSnapshot(lease *Lease) (state, reason string) {
	if lease == nil {
		return "unknown", "unknown"
	}
	switch reason = lease.Reason(); reason {
	case "transport_ended":
		// Reason uses this fallback while the lease is still active. A proxy
		// failure is not evidence that the lease has ended or caused it.
		return "active", "unknown"
	case "lease_expired", "authorization_failed", "authorization_deadline", "parent_cancelled", "resource_changed", "closed":
		return "ended", reason
	default:
		return "unknown", "unknown"
	}
}

// Only gateway supplies requestID (its own generated correlation), not a header
// or upstream. The proxy passes a finite class, never the original error.
func (m *Module) proxyFailureObserver(requestID string, request context.Context, lease *Lease) func(string) {
	if m.options.Observe == nil {
		return nil
	}
	return func(code string) {
		state, reason := diagnosticLeaseSnapshot(lease)
		m.options.Observe(ModuleEvent{
			At:                  time.Now().UTC(),
			Kind:                "gateway_proxy_failed",
			Reason:              "transport_failure",
			RequestID:           requestID,
			ProxyErrorClass:     proxyDiagnosticClass(code),
			RequestContextState: diagnosticContextState(request),
			RootContextState:    diagnosticContextState(m.root),
			LeaseState:          state,
			LeaseReason:         reason,
		})
	}
}
