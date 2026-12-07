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
		case "control_identity_provider", "control_identity_invalid", "control_identity_storage":
			return code
		}
	}
	return fallback
}
