package remotedialer

import (
	"context"
	"errors"
	"io"
	"net"
	"sync"
	"sync/atomic"
	"time"

	"github.com/rancher/remotedialer/metrics"
	"github.com/sirupsen/logrus"
)

type connection struct {
	pipeDone      chan struct{}
	ctx           context.Context
	cancel        context.CancelFunc
	writeMu       sync.Mutex
	window        *sendWindow
	consumed      atomic.Uint64
	creditQueued  atomic.Bool
	err           error
	errMu         sync.Mutex
	writeDeadline time.Time
	deadlineMu    sync.Mutex
	backPressure  *backPressure
	buffer        *readBuffer
	addr          addr
	session       *Session
	connID        int64
}

func newConnection(connID int64, session *Session, proto, address string) *connection {
	ctx, cancel := context.WithCancel(session.ctx)
	c := &connection{pipeDone: make(chan struct{}), ctx: ctx, cancel: cancel, window: newSendWindow(),
		addr: addr{
			proto:   proto,
			address: address,
		},
		connID:  connID,
		session: session,
	}
	c.backPressure = newBackPressure(c)
	c.buffer = newReadBuffer(connID, c.backPressure)
	metrics.IncSMTotalAddConnectionsForWS(session.clientKey, proto, address)
	return c
}

func (c *connection) tunnelClose(err error) { c.doTunnelClose(err); c.writeErr(err) }
func (c *connection) doTunnelClose(err error) {
	if err == nil {
		err = io.ErrClosedPipe
	}
	c.errMu.Lock()
	first := c.err == nil
	if first || errors.Is(c.err, io.EOF) && !errors.Is(err, io.EOF) {
		c.err = err
	}
	c.errMu.Unlock()
	if first {
		metrics.IncSMTotalRemoveConnectionsForWS(c.session.clientKey, c.addr.Network(), c.addr.String())
	}
	c.cancel()
	c.window.close()
	c.buffer.Close(err)
	c.backPressure.Close()
}
func (c *connection) OnData(r io.Reader) error {
	if PrintTunnelData {
		defer func() {
			logrus.Debugf("ONDATA  [%d] %s", c.connID, c.buffer.Status())
		}()
	}
	return c.buffer.Offer(r)
}

func (c *connection) Close() error {
	prior := c.Err()
	removed := c.session.removeConnectionIfSame(c.connID, c)
	c.doTunnelClose(io.ErrClosedPipe)
	if removed && prior == nil {
		c.writeErr(io.ErrClosedPipe)
	}
	return nil
}
func (c *connection) Read(b []byte) (int, error) {
	n, err := c.buffer.Read(b)
	if n > 0 {
		c.consumed.Add(uint64(n))
		c.scheduleCredit()
	}
	metrics.AddSMTotalReceiveBytesOnWS(c.session.clientKey, float64(n))
	return n, err
}
func (c *connection) Write(b []byte) (int, error) {
	c.writeMu.Lock()
	defer c.writeMu.Unlock()
	if err := c.Err(); err != nil {
		return 0, errors.Join(io.ErrClosedPipe, err)
	}
	ctx := c.ctx
	cancel := func() {}
	deadline := c.GetWriteDeadline()
	if !deadline.IsZero() {
		ctx, cancel = context.WithDeadline(ctx, deadline)
	}
	defer cancel()
	total := 0
	for len(b) > 0 {
		n := len(b)
		if n > MaxDataPayload {
			n = MaxDataPayload
		}
		if e := c.window.reserve(ctx, n); e != nil {
			return total, e
		}
		msg := newMessage(c.connID, b[:n])
		if e := c.session.writeData(ctx, deadline, msg); e != nil {
			c.Close()
			return total, e
		}
		metrics.AddSMTotalTransmitBytesOnWS(c.session.clientKey, float64(n+len(msg.header(0))))
		total += n
		b = b[n:]
	}
	return total, nil
}
func (c *connection) OnPause() {
	c.backPressure.OnPause()
}

func (c *connection) OnResume() {
	c.backPressure.OnResume()
}

func (c *connection) Pause() {
	msg := newPause(c.connID)
	_ = c.session.tryControl(msg)
}

func (c *connection) Resume() {
	msg := newResume(c.connID)
	_ = c.session.tryControl(msg)
}

func (c *connection) writeErr(err error) {
	if err == nil {
		return
	}
	msg := newErrorMessage(c.connID, err)
	metrics.AddSMTotalTransmitErrorBytesOnWS(c.session.clientKey, float64(len(msg.bytes)+len(msg.header(0))))
	if e := c.session.tryControl(msg); e != nil {
		c.session.conn.Abort()
	}
}
func (c *connection) LocalAddr() net.Addr {
	return c.addr
}

func (c *connection) RemoteAddr() net.Addr {
	return c.addr
}

func (c *connection) SetDeadline(t time.Time) error {
	if err := c.SetReadDeadline(t); err != nil {
		return err
	}
	return c.SetWriteDeadline(t)
}

func (c *connection) SetReadDeadline(t time.Time) error {
	c.buffer.SetReadDeadline(t)
	return nil
}

func (c *connection) SetWriteDeadline(t time.Time) error {
	c.deadlineMu.Lock()
	defer c.deadlineMu.Unlock()
	c.writeDeadline = t
	return nil
}

func (c *connection) GetWriteDeadline() time.Time {
	c.deadlineMu.Lock()
	defer c.deadlineMu.Unlock()
	return c.writeDeadline
}

func (c *connection) Err() error {
	c.errMu.Lock()
	defer c.errMu.Unlock()
	return c.err
}

type addr struct {
	proto   string
	address string
}

func (a addr) Network() string {
	return a.proto
}

func (a addr) String() string {
	return a.address
}
