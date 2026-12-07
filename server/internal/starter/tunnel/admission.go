package tunnel

import (
	"context"
	"io"
	"net/http"
	"sync"
	"sync/atomic"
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

// net/http normally drains a small unread body on Close. Track EOF through
// proxy/MaxBytesReader wrappers and expire reads BEFORE any early Close, including
// Transport's asynchronous Close. No body bytes are cached or read speculatively.
type gatewayRequestBody struct {
	io.ReadCloser
	eof   atomic.Bool
	once  sync.Once
	err   error
	abort func()
}

func (b *gatewayRequestBody) Read(p []byte) (int, error) {
	n, e := b.ReadCloser.Read(p)
	if e == io.EOF {
		b.eof.Store(true)
	}
	return n, e
}
func (b *gatewayRequestBody) Close() error {
	b.once.Do(func() {
		if !b.eof.Load() {
			b.abort()
		}
		b.err = b.ReadCloser.Close()
	})
	return b.err
}
func ownGatewayBody(w http.ResponseWriter, r *http.Request) func() {
	if r.Body == nil || r.Body == http.NoBody {
		return func() {}
	}
	abort := func() {
		if http.NewResponseController(w).SetReadDeadline(time.Now()) != nil {
			if conn, ok := r.Context().Value(connectionKey{}).(interface{ SetReadDeadline(time.Time) error }); ok {
				conn.SetReadDeadline(time.Now())
			}
		}
	}
	body := &gatewayRequestBody{ReadCloser: r.Body, abort: abort}
	r.Body = body
	return func() {
		// Only this handler mutates Request.Close. Transport callbacks expire reads,
		// but never race the server on request metadata. Close joins the owned body.
		if !body.eof.Load() {
			r.Close = true
		}
		body.Close()
	}
}
