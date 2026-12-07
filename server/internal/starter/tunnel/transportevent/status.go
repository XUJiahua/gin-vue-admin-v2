// Package transportevent exposes only finite classifications, never raw errors,
// target addresses, HTTP headers, cookie values, credentials or payloads.
package transportevent

import (
	"context"
	"crypto/x509"
	"errors"
	"io"
	"net"

	"github.com/gorilla/websocket"
	"github.com/rancher/remotedialer"
)

func Classify(err error) (string, int) {
	if err == nil {
		return "none", 0
	}
	for _, item := range []struct {
		err  error
		code string
	}{
		{remotedialer.ErrStreamLimit, "stream_capacity"}, {remotedialer.ErrQueueLimit, "control_queue_capacity"},
		{remotedialer.ErrFrameLimit, "frame_limit"}, {remotedialer.ErrBufferLimit, "receive_window"},
		{remotedialer.ErrCredit, "window_credit"}, {remotedialer.ErrProtocol, "protocol"},
		{context.Canceled, "cancelled"}, {context.DeadlineExceeded, "deadline"}, {io.EOF, "peer_eof"},
		{net.ErrClosed, "connection_closed"}, {io.ErrClosedPipe, "connection_closed"}, {remotedialer.ErrClosed, "connection_closed"},
	} {
		if errors.Is(err, item.err) {
			return item.code, 0
		}
	}
	var closed *websocket.CloseError
	if errors.As(err, &closed) {
		code := closed.Code
		if code < 1000 || code > 4999 {
			code = 0
		}
		return "websocket_closed", code
	}
	var unknownCA x509.UnknownAuthorityError
	var hostname x509.HostnameError
	if errors.As(err, &unknownCA) || errors.As(err, &hostname) {
		return "tls_verification", 0
	}
	var network net.Error
	if errors.As(err, &network) && network.Timeout() {
		return "io_timeout", 0
	}
	return "transport_unavailable", 0
}
