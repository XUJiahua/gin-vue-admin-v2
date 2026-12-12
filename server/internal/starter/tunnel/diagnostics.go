package tunnel

import (
	"context"
	"database/sql/driver"
	"errors"
	"time"
)

// Failure-only measurements: no identity, SQL text, parameters or raw errors.
type AuthorizationTimings struct {
	ReferenceMS, VerificationMS, DecisionMS float64
}

type authorizationFailure struct {
	phase, contextState string
	timings             AuthorizationTimings
	cause               error
}

func (e *authorizationFailure) Error() string { return "gateway live authorization failed" }
func (e *authorizationFailure) Unwrap() error { return e.cause }
func authorizationError(ctx context.Context, phase string, timings AuthorizationTimings, cause error) error {
	state := "active"
	if errors.Is(ctx.Err(), context.Canceled) {
		state = "cancelled"
	} else if errors.Is(ctx.Err(), context.DeadlineExceeded) {
		state = "deadline"
	}
	return &authorizationFailure{phase: phase, contextState: state, timings: timings, cause: cause}
}

func milliseconds(start time.Time) float64 {
	return float64(time.Since(start)) / float64(time.Millisecond)
}

func authorizationClass(err error, fallback string) string {
	var failure *authorizationFailure
	if !errors.As(err, &failure) {
		return fallback
	}
	if errors.Is(err, driver.ErrBadConn) {
		return "database_connection"
	}
	var sqlState interface{ SQLState() string }
	if errors.As(err, &sqlState) {
		code := sqlState.SQLState()
		valid := len(code) == 5
		for _, c := range code {
			valid = valid && (c >= '0' && c <= '9' || c >= 'A' && c <= 'Z')
		}
		if valid {
			return "database_" + code
		}
	}
	var classified interface{ GatewayFailureClass() string }
	if errors.As(err, &classified) {
		switch code := classified.GatewayFailureClass(); code {
		case "control_identity_provider", "control_identity_invalid", "control_identity_storage", "control_identity_unavailable":
			if code == "control_identity_provider" {
				detail, _, _ := providerDetails(err)
				return code + "_" + detail
			}
			return code
		}
	}
	return fallback
}

func providerDetails(err error) (string, int, uint32) {
	var detail interface{ GatewayProviderDetails() (string, int, uint32) }
	if !errors.As(err, &detail) {
		return "unavailable", 0, 0
	}
	code, status, protocol := detail.GatewayProviderDetails()
	switch code {
	case "request_configuration", "context_cancelled", "deadline", "peer_eof", "connection_closed", "tls_verification", "http2_stream", "http2_goaway", "network_timeout", "network", "http_status", "invalid_response", "response_eof", "unavailable":
	default:
		code = "unavailable"
	}
	if status < 100 || status > 599 {
		status = 0
	}
	if protocol > 13 {
		protocol = 0
	}
	return code, status, protocol
}

func providerConnection(err error) (string, bool, bool, int32) {
	var detail interface {
		GatewayProviderConnection() (string, bool, bool, int32)
	}
	if !errors.As(err, &detail) {
		return "unknown", false, false, 0
	}
	protocol, reused, idle, count := detail.GatewayProviderConnection()
	switch protocol {
	case "unknown", "cleartext", "alpn_none", "h2", "http/1.1":
	default:
		protocol = "unknown"
	}
	if count < 0 || count > 16 {
		count = 0
	}
	return protocol, reused, idle, count
}
