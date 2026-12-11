package access

import "errors"

// Reason refines a sentinel error (ErrInvalid, ErrConflict, ...) with a stable,
// public reason code so clients can show actionable text. The code is the only
// detail returned to callers; it must never carry identifiers, input or secrets.
type Reason struct {
	Code string
	Err  error
}

func (r *Reason) Error() string { return r.Err.Error() + ": " + r.Code }
func (r *Reason) Unwrap() error { return r.Err }

// Because tags base with a reason code; errors.Is(err, base) still holds.
func Because(code string, base error) error { return &Reason{Code: code, Err: base} }

// ReasonCode returns the first reason code in err's chain, or "".
func ReasonCode(err error) string {
	var r *Reason
	if errors.As(err, &r) {
		return r.Code
	}
	return ""
}
