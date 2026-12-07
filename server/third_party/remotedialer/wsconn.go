package remotedialer

import (
	"context"
	"io"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

type writeJob struct {
	mu           sync.Mutex
	state        int // 0 queued, 1 running, 2 canceled, 3 finished
	kind         int
	data         []byte
	build        func() ([]byte, error)
	ctx          context.Context
	cancel       context.CancelFunc
	stop         func() bool
	callbackDone chan struct{}
	done         chan error
	deadline     time.Time
}
type wsWrapper struct {
	// Preserve the original writer-owned deadline critical section. No reader
	// callback mutates Gorilla's write deadline or performs a network write.
	sync.Mutex
	conn         *websocket.Conn
	queue        chan *writeJob
	closed, done chan struct{}
	closeOnce    sync.Once
	enqueueMu    sync.Mutex
	activeMu     sync.Mutex
	active       *writeJob
	frameMu      sync.Mutex
	frameSeq     uint64
	frameActive  bool
	frameTimer   *time.Timer
	pongMu       sync.Mutex
	pong         [125]byte
	pongLen      int
	pongQueued   bool
}
type wsConn interface {
	Close() error
	Abort()
	NextReader() (int, io.Reader, error)
	WriteControl(int, time.Time, []byte) error
	WriteMessage(int, time.Time, []byte) error
	WriteMessageContext(context.Context, int, time.Time, []byte) error
	TryMessage(context.Context, func() ([]byte, error)) error
}

func newWSConn(conn *websocket.Conn) *wsWrapper {
	w := &wsWrapper{conn: conn, queue: make(chan *writeJob, MaxWriteQueue), closed: make(chan struct{}), done: make(chan struct{})}
	conn.SetReadLimit(MaxFramePayload)
	w.setupDeadline()
	go w.writeLoop()
	if BoundSocket(conn.UnderlyingConn()) != nil {
		w.Abort()
	}
	return w
}
func (w *wsWrapper) newJob(parent context.Context, kind int, deadline time.Time, data []byte, build func() ([]byte, error)) *writeJob {
	maximum := time.Now().Add(WriteTimeout)
	if deadline.IsZero() || deadline.After(maximum) {
		deadline = maximum
	}
	ctx, cancel := context.WithDeadline(parent, deadline)
	j := &writeJob{kind: kind, deadline: deadline, data: data, build: build, ctx: ctx, cancel: cancel, callbackDone: make(chan struct{}), done: make(chan error, 1)}
	j.stop = context.AfterFunc(ctx, func() {
		defer close(j.callbackDone)
		j.mu.Lock()
		if j.state == 0 {
			j.state = 2
			j.data = nil
			j.build = nil
		}
		running := j.state == 1
		j.mu.Unlock()
		if running {
			w.activeMu.Lock()
			if w.active == j {
				w.Abort()
			}
			w.activeMu.Unlock()
		}
	})
	return j
}
func (j *writeJob) finish(err error) {
	j.mu.Lock()
	if j.state == 3 {
		j.mu.Unlock()
		return
	}
	if e := j.ctx.Err(); e != nil {
		err = e
	}
	j.state = 3
	j.data = nil
	j.build = nil
	j.mu.Unlock()
	if j.stop() {
		close(j.callbackDone)
	}
	<-j.callbackDone
	// Publish completion before releasing the internal deadline context.
	// Cancellation used solely for cleanup must not win the caller result.
	j.done <- err
	j.cancel()
}
func (w *wsWrapper) writeLoop() {
	defer close(w.done)
	defer func() {
		for {
			select {
			case j := <-w.queue:
				j.finish(ErrClosed)
			default:
				return
			}
		}
	}()
	for {
		select {
		case <-w.closed:
			return
		case j := <-w.queue:
			select {
			case <-w.closed:
				j.finish(ErrClosed)
				return
			default:
			}
			j.mu.Lock()
			if j.state != 0 || j.ctx.Err() != nil {
				j.mu.Unlock()
				j.finish(j.ctx.Err())
				continue
			}
			j.state = 1
			data, build := j.data, j.build
			j.mu.Unlock()
			w.activeMu.Lock()
			w.active = j
			w.activeMu.Unlock()
			var err error
			if build != nil {
				data, err = build()
			}
			if err == nil {
				err = j.ctx.Err()
			}
			if err == nil && (build == nil || data != nil) {
				w.Lock()
				err = j.ctx.Err()
				if err == nil {
					err = w.conn.SetWriteDeadline(j.deadline)
				}
				if err == nil {
					if j.kind == websocket.BinaryMessage || j.kind == websocket.TextMessage {
						err = w.conn.WriteMessage(j.kind, data)
					} else {
						err = w.conn.WriteControl(j.kind, data, j.deadline)
					}
				}
				w.Unlock()
			}
			w.activeMu.Lock()
			if w.active == j {
				w.active = nil
			}
			w.activeMu.Unlock()
			j.finish(err)
			if err != nil {
				w.Abort()
				return
			}
		}
	}
}
func (w *wsWrapper) enqueue(j *writeJob) error {
	w.enqueueMu.Lock()
	defer w.enqueueMu.Unlock()
	select {
	case <-w.closed:
		return ErrClosed
	default:
	}
	select {
	case w.queue <- j:
		return nil
	default:
		return ErrQueueLimit
	}
}
func (w *wsWrapper) submit(parent context.Context, kind int, deadline time.Time, data []byte) error {
	j := w.newJob(parent, kind, deadline, data, nil)
	if e := w.enqueue(j); e != nil {
		j.finish(e)
		if e == ErrQueueLimit {
			w.Abort()
		}
		return e
	}
	select {
	case e := <-j.done:
		return e
	case <-j.ctx.Done():
		select {
		case e := <-j.done:
			return e
		default:
			return j.ctx.Err()
		}
	case <-w.closed:
		select {
		case e := <-j.done:
			return e
		default:
			if e := j.ctx.Err(); e != nil {
				return e
			}
			return ErrClosed
		}
	}
}
func (w *wsWrapper) WriteMessage(kind int, deadline time.Time, data []byte) error {
	return w.WriteMessageContext(context.Background(), kind, deadline, data)
}
func (w *wsWrapper) WriteMessageContext(ctx context.Context, kind int, deadline time.Time, data []byte) error {
	return w.submit(ctx, kind, deadline, data)
}
func (w *wsWrapper) WriteControl(kind int, deadline time.Time, data []byte) error {
	return w.submit(context.Background(), kind, deadline, data)
}
func (w *wsWrapper) tryJob(kind int, ctx context.Context, build func() ([]byte, error)) error {
	j := w.newJob(ctx, kind, time.Time{}, nil, build)
	if e := w.enqueue(j); e != nil {
		j.finish(e)
		if e == ErrQueueLimit {
			w.Abort()
		}
		return e
	}
	return nil
}
func (w *wsWrapper) TryMessage(ctx context.Context, build func() ([]byte, error)) error {
	return w.tryJob(websocket.BinaryMessage, ctx, func() ([]byte, error) {
		data, e := build()
		if e == nil && len(data) > MaxFramePayload {
			return nil, ErrFrameLimit
		}
		return data, e
	})
}
func (w *wsWrapper) queuePong(payload string) error {
	w.pongMu.Lock()
	w.pongLen = copy(w.pong[:], payload)
	if w.pongQueued {
		w.pongMu.Unlock()
		return nil
	}
	w.pongQueued = true
	w.pongMu.Unlock()
	// RFC6455 permits replying to the most recent Ping when several are pending.
	return w.tryJob(websocket.PongMessage, context.Background(), func() ([]byte, error) {
		w.pongMu.Lock()
		defer w.pongMu.Unlock()
		data := make([]byte, w.pongLen)
		copy(data, w.pong[:w.pongLen])
		w.pongQueued = false
		return data, nil
	})
}
func (w *wsWrapper) Abort() {
	w.closeOnce.Do(func() {
		w.enqueueMu.Lock()
		close(w.closed)
		w.enqueueMu.Unlock()
		w.frameMu.Lock()
		w.frameActive = false
		if w.frameTimer != nil {
			w.frameTimer.Stop()
		}
		w.frameMu.Unlock()
		_ = w.conn.Close()
	})
}
func (w *wsWrapper) Close() error { w.Abort(); <-w.done; return nil }
func (w *wsWrapper) NextReader() (int, io.Reader, error) {
	kind, reader, e := w.conn.NextReader()
	if e != nil {
		w.Abort()
		return kind, nil, e
	}
	w.frameMu.Lock()
	w.frameSeq++
	seq := w.frameSeq
	w.frameActive = true
	if w.frameTimer != nil {
		w.frameTimer.Stop()
	}
	w.frameTimer = time.AfterFunc(FrameTimeout, func() {
		w.frameMu.Lock()
		expired := w.frameActive && w.frameSeq == seq
		if expired {
			w.frameActive = false
		}
		w.frameMu.Unlock()
		if expired {
			w.Abort()
		}
	})
	w.frameMu.Unlock()
	return kind, &frameReader{reader: reader, remaining: MaxFramePayload, finish: func() {
		w.frameMu.Lock()
		if w.frameSeq == seq {
			w.frameActive = false
			if w.frameTimer != nil {
				w.frameTimer.Stop()
			}
		}
		w.frameMu.Unlock()
	}, abort: w.Abort}, nil
}

type frameReader struct {
	reader    io.Reader
	remaining int64
	finish    func()
	abort     func()
}

func (r *frameReader) Read(p []byte) (int, error) {
	if len(p) == 0 {
		return 0, nil
	}
	if int64(len(p)) > r.remaining+1 {
		p = p[:r.remaining+1]
	}
	n, e := r.reader.Read(p)
	if int64(n) > r.remaining {
		r.abort()
		return 0, ErrFrameLimit
	}
	r.remaining -= int64(n)
	if e != nil {
		r.finish()
	}
	return n, e
}
func (w *wsWrapper) setupDeadline() {
	_ = w.conn.SetReadDeadline(time.Now().Add(PingWaitDuration))
	w.conn.SetPingHandler(func(payload string) error {
		if e := w.queuePong(payload); e != nil {
			return e
		}
		return w.conn.SetReadDeadline(time.Now().Add(PingWaitDuration))
	})
	w.conn.SetPongHandler(func(string) error { return w.conn.SetReadDeadline(time.Now().Add(PingWaitDuration)) })
	w.conn.SetCloseHandler(func(code int, _ string) error {
		w.Abort()
		return &websocket.CloseError{Code: code, Text: "tunnel closed"}
	})
}
