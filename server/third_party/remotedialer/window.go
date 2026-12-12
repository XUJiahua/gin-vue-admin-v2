package remotedialer

import (
	"context"
	"encoding/binary"
	"math"
	"sync"
)

type sendWindow struct {
	mu              sync.Mutex
	sent, acked     uint64
	peak, ackEvents uint64
	changed         chan struct{}
	closed          bool
}

func newSendWindow() *sendWindow { return &sendWindow{changed: make(chan struct{})} }
func (w *sendWindow) reserve(ctx context.Context, n int) error {
	if n < 0 || n > MaxDataPayload {
		return ErrFrameLimit
	}
	for {
		w.mu.Lock()
		if w.closed {
			w.mu.Unlock()
			return ErrClosed
		}
		if e := ctx.Err(); e != nil {
			w.mu.Unlock()
			return e
		}
		if w.sent-w.acked+uint64(n) <= ReceiveWindow {
			if w.sent > math.MaxUint64-uint64(n) {
				w.mu.Unlock()
				return ErrCredit
			}
			w.sent += uint64(n)
			if used := w.sent - w.acked; used > w.peak {
				w.peak = used
			}
			w.mu.Unlock()
			return nil
		}
		changed := w.changed
		w.mu.Unlock()
		select {
		case <-ctx.Done():
			return ctx.Err()
		case <-changed:
		}
	}
}
func (w *sendWindow) acknowledge(n uint64) error {
	w.mu.Lock()
	defer w.mu.Unlock()
	// A closed stream is terminal and its ID is never reused. Ignore late ACKs
	// without moving cumulative counters or reviving its discarded credit.
	if w.closed {
		return nil
	}
	if n < w.acked || n > w.sent {
		return ErrCredit
	}
	if n == w.acked {
		return nil
	}
	w.acked = n
	w.ackEvents++
	close(w.changed)
	w.changed = make(chan struct{})
	return nil
}
func (w *sendWindow) close() {
	w.mu.Lock()
	defer w.mu.Unlock()
	if !w.closed {
		w.closed = true
		close(w.changed)
	}
}
func (c *connection) scheduleCredit() {
	if c.ctx.Err() != nil || !c.creditQueued.CompareAndSwap(false, true) {
		return
	}
	e := c.session.conn.TryMessage(c.session.ctx, func() ([]byte, error) {
		consumed := c.consumed.Load()
		c.creditQueued.Store(false)
		if c.ctx.Err() != nil {
			return nil, nil
		}
		// A read between snapshot and flag clear must schedule another cumulative ACK.
		if c.consumed.Load() > consumed {
			c.scheduleCredit()
		}
		payload := make([]byte, 8)
		binary.LittleEndian.PutUint64(payload, consumed)
		return (&message{id: nextid(), connID: c.connID, messageType: WindowAck, bytes: payload}).Bytes(), nil
	})
	if e != nil {
		c.creditQueued.Store(false)
		c.session.conn.Abort()
	}
}
