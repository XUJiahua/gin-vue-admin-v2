package tunnel

import (
	"context"
	"net/http"
	"sync"
	"time"
)

const admissionWindow = 2 * time.Second
const pendingRequestLimit = 16

// acquireGateway uses the caller's existing HTTP goroutine. The waiting room
// neither reads a body nor starts authentication/transport workers. This limits
// admitted/waiting requests, not the listener's total TCP connections.
func (m *Module) acquireGateway(ctx context.Context) (func(), error) {
	release := func() func() { var once sync.Once; return func() { once.Do(func() { <-m.streams }) } }
	select {
	case m.streams <- struct{}{}:
		if ctx.Err() != nil {
			<-m.streams
			return nil, ctx.Err()
		}
		return release(), nil
	default:
	}
	select {
	case m.pending <- struct{}{}:
		defer func() { <-m.pending }()
	default:
		return nil, ErrCapacity
	}
	select {
	case m.streams <- struct{}{}:
		if ctx.Err() != nil {
			<-m.streams
			return nil, ctx.Err()
		}
		return release(), nil
	case <-ctx.Done():
		return nil, ctx.Err()
	}
}

// net/http normally drains a small unread body when closing it. A malicious
// client can otherwise leave a rejected handler blocked after module accounting
// ends. Expire reads without consuming bytes; the owning server closes the reply
// connection. ResponseController scopes this to the stream where supported.
func rejectUnreadBody(w http.ResponseWriter, r *http.Request) {
	if r.Body == nil || r.Body == http.NoBody {
		return
	}
	r.Close = true
	if http.NewResponseController(w).SetReadDeadline(time.Now()) != nil {
		if conn, ok := r.Context().Value(connectionKey{}).(interface{ SetReadDeadline(time.Time) error }); ok {
			conn.SetReadDeadline(time.Now())
		}
	}
}
