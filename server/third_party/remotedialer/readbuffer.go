package remotedialer

import (
	"errors"
	"fmt"
	"io"
	"os"
	"sync"
	"time"
)

// Unlike the original soft Pause threshold, storage is fixed and never grows.
const MaxBuffer = ReceiveWindow

type readBuffer struct {
	id, readCount, offerCount int64
	cond                      sync.Cond
	deadline                  time.Time
	data                      []byte
	head, used                int
	err                       error
}

func newReadBuffer(id int64, _ *backPressure) *readBuffer {
	return &readBuffer{id: id, data: make([]byte, ReceiveWindow), cond: sync.Cond{L: &sync.Mutex{}}}
}
func (r *readBuffer) Status() string {
	r.cond.L.Lock()
	defer r.cond.L.Unlock()
	return fmt.Sprintf("%d/%d", r.readCount, r.offerCount)
}
func readDataFrame(reader io.Reader) ([]byte, error) {
	var scratch [MaxDataPayload + 1]byte
	n, e := io.ReadFull(reader, scratch[:])
	if e == nil {
		return nil, ErrFrameLimit
	}
	if !errors.Is(e, io.EOF) && !errors.Is(e, io.ErrUnexpectedEOF) {
		return nil, e
	}
	if n == 0 {
		return nil, ErrProtocol
	}
	return scratch[:n], nil
}
func (r *readBuffer) Offer(reader io.Reader) error {
	// Complete a bounded frame before holding the ring mutex. No network writes,
	// application waits or silent truncation happen in the shared receive loop.
	payload, e := readDataFrame(reader)
	if e != nil {
		return e
	}
	r.cond.L.Lock()
	defer r.cond.L.Unlock()
	if r.err != nil {
		return r.err
	}
	if len(payload) > len(r.data)-r.used {
		return ErrBufferLimit
	}
	tail := (r.head + r.used) % len(r.data)
	first := copy(r.data[tail:], payload)
	copy(r.data, payload[first:])
	r.used += len(payload)
	r.offerCount += int64(len(payload))
	r.cond.Broadcast()
	return nil
}
func (r *readBuffer) Read(p []byte) (int, error) {
	if len(p) == 0 {
		return 0, nil
	}
	r.cond.L.Lock()
	defer r.cond.L.Unlock()
	for {
		if !r.deadline.IsZero() && !time.Now().Before(r.deadline) {
			return 0, os.ErrDeadlineExceeded
		}
		if r.used > 0 {
			n := len(p)
			if n > r.used {
				n = r.used
			}
			first := copy(p[:n], r.data[r.head:])
			if first > n {
				first = n
			}
			if first < n {
				copy(p[first:n], r.data[:n-first])
			}
			r.head = (r.head + n) % len(r.data)
			r.used -= n
			r.readCount += int64(n)
			if r.used == 0 && r.err != nil {
				r.data = nil
			}
			return n, nil
		}
		if r.err != nil {
			return 0, r.err
		}
		var timer *time.Timer
		if !r.deadline.IsZero() {
			timer = time.AfterFunc(time.Until(r.deadline), func() { r.cond.L.Lock(); r.cond.Broadcast(); r.cond.L.Unlock() })
		}
		r.cond.Wait()
		if timer != nil {
			timer.Stop()
		}
	}
}
func (r *readBuffer) SetReadDeadline(t time.Time) {
	r.cond.L.Lock()
	r.deadline = t
	r.cond.Broadcast()
	r.cond.L.Unlock()
}
func (r *readBuffer) Close(err error) error {
	if err == nil {
		err = io.ErrClosedPipe
	}
	r.cond.L.Lock()
	defer r.cond.L.Unlock()
	if r.err == nil || errors.Is(r.err, io.EOF) && !errors.Is(err, io.EOF) {
		r.err = err
	}
	// Graceful peer EOF must not drop valid DATA already delivered. Cancellation
	// and errors deliberately discard it so an expired stream cannot resume.
	if !errors.Is(r.err, io.EOF) {
		r.used = 0
		r.head = 0
		r.data = nil
	} else if r.used == 0 {
		r.data = nil
	}
	r.cond.Broadcast()
	return nil
}
