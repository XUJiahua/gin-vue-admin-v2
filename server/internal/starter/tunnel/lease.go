package tunnel

import (
	"context"
	"errors"
	"sync"
	"time"
)

var ErrLeaseExpired = errors.New("tunnel authorization lease ended")

const leaseWindow = 8 * time.Second // leaves 2 seconds within the contract's 10s ceiling
const renewalPeriod = 2 * time.Second
const authorizationTimeout = 2 * time.Second

// Lease owns cancellation of a stream. Only trusted runtime wiring supplies the
// authorization callback; that callback must perform live session+account+scope
// checks, with no cached IdP result. Late successful checks cannot revive a lease.
type Lease struct {
	ctx      context.Context
	cancel   context.CancelFunc
	mu       sync.Mutex
	deadline time.Time
	ended    bool
	reason   string
	timer    *time.Timer
	done     chan struct{}
}

func NewLease(parent context.Context, authorize func(context.Context) error) (*Lease, error) {
	start := time.Now()
	check, cancel := context.WithTimeout(parent, authorizationTimeout)
	err := authorize(check)
	expired := check.Err()
	cancel()
	if err != nil {
		return nil, err
	}
	if expired != nil {
		return nil, expired
	}
	ctx, stop := context.WithCancel(parent)
	l := &Lease{ctx: ctx, cancel: stop, deadline: start.Add(leaseWindow), done: make(chan struct{})}
	l.timer = time.AfterFunc(time.Until(l.deadline), l.expire)
	go l.renew(authorize)
	return l, nil
}
func (l *Lease) Context() context.Context { return l.ctx }
func (l *Lease) expire() {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.ended {
		return
	}
	// An old timer callback racing a successful Reset must respect the new deadline.
	if delay := time.Until(l.deadline); delay > 0 {
		l.timer.Reset(delay)
		return
	}
	l.endLocked("lease_expired")
}
func (l *Lease) endLocked(reason string) {
	if l.reason == "" {
		l.reason = reason
	}
	l.ended = true
	l.cancel()
	if l.timer != nil {
		l.timer.Stop()
	}
}
func (l *Lease) renew(authorize func(context.Context) error) {
	defer close(l.done)
	ticker := time.NewTicker(renewalPeriod)
	defer ticker.Stop()
	for {
		select {
		case <-l.ctx.Done():
			return
		case <-ticker.C:
		}
		start := time.Now()
		check, cancel := context.WithTimeout(l.ctx, authorizationTimeout)
		err := authorize(check)
		checkErr := check.Err()
		cancel()
		l.mu.Lock()
		if l.ended || l.ctx.Err() != nil || !time.Now().Before(l.deadline) || err != nil || checkErr != nil {
			reason := "authorization_failed"
			if l.ctx.Err() != nil {
				reason = "parent_cancelled"
			} else if !time.Now().Before(l.deadline) {
				reason = "lease_expired"
			} else if checkErr != nil {
				reason = "authorization_deadline"
			}
			l.endLocked(reason)
			l.mu.Unlock()
			return
		}
		l.deadline = start.Add(leaseWindow)
		l.timer.Reset(time.Until(l.deadline))
		l.mu.Unlock()
	}
}
func (l *Lease) Close() {
	l.mu.Lock()
	reason := "closed"
	if l.ctx.Err() != nil && l.reason == "" {
		reason = "parent_cancelled"
	}
	l.endLocked(reason)
	l.mu.Unlock()
	<-l.done
}

// Reason returns only a finite first termination category. It does not expose
// authorization errors or extend a lease; callers may record it after Serve.
func (l *Lease) Reason() string {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.reason != "" {
		return l.reason
	}
	if l.ctx.Err() != nil {
		return "parent_cancelled"
	}
	return "transport_ended"
}
