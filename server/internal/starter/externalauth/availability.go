package externalauth

import (
	"context"
	"crypto/tls"
	"crypto/x509"
	"errors"
	"io"
	"net"
	"net/http/httptrace"
	"reflect"
	"sync/atomic"

	"golang.org/x/net/http2"
)

// AvailabilityDiagnostic contains no endpoint, token, headers, response body or
// peer-provided error/debug text. Failure stays ErrUnavailable, never fallback.
type AvailabilityDiagnostic struct {
	Class                               string
	HTTPStatus                          int
	ProtocolCode                        uint32
	HTTPProtocol                        string
	ConnectionReused, ConnectionWasIdle bool
	Connections                         int32
}
type availabilityFailure struct{ detail AvailabilityDiagnostic }

type availabilityTrace struct {
	reused, idle          atomic.Bool
	protocol, connections atomic.Int32
}

func (t *availabilityTrace) clientTrace() *httptrace.ClientTrace {
	return &httptrace.ClientTrace{GotConn: func(info httptrace.GotConnInfo) {
		t.connections.Add(1)
		t.reused.Store(info.Reused)
		t.idle.Store(info.WasIdle)
		protocol := int32(0)
		if _, ok := info.Conn.(*net.TCPConn); ok {
			protocol = 1
		}
		if secure, ok := info.Conn.(interface{ ConnectionState() tls.ConnectionState }); ok {
			protocol = 2 // Actual TLS ALPN absent, not an inferred protocol.
			switch secure.ConnectionState().NegotiatedProtocol {
			case "h2":
				protocol = 3
			case "http/1.1":
				protocol = 4
			}
		}
		t.protocol.Store(protocol)
	}}
}
func (t *availabilityTrace) unavailable(ctx context.Context, stage string, status int, cause error) error {
	err := providerUnavailable(ctx, stage, status, cause).(*availabilityFailure)
	err.detail.ConnectionReused, err.detail.ConnectionWasIdle = t.reused.Load(), t.idle.Load()
	err.detail.Connections = t.connections.Load()
	if err.detail.Connections > 16 {
		err.detail.Connections = 16
	}
	err.detail.HTTPProtocol = "unknown"
	switch t.protocol.Load() {
	case 1:
		err.detail.HTTPProtocol = "cleartext"
	case 2:
		err.detail.HTTPProtocol = "alpn_none"
	case 3:
		err.detail.HTTPProtocol = "h2"
	case 4:
		err.detail.HTTPProtocol = "http/1.1"
	}
	return err
}

func (*availabilityFailure) Error() string { return "identity provider unavailable" }
func (*availabilityFailure) Unwrap() error { return ErrUnavailable }
func AvailabilityDetails(err error) AvailabilityDiagnostic {
	var failure *availabilityFailure
	if errors.As(err, &failure) {
		return failure.detail
	}
	return AvailabilityDiagnostic{Class: "unavailable"}
}

func providerUnavailable(ctx context.Context, stage string, status int, cause error) error {
	d := AvailabilityDiagnostic{Class: stage, HTTPStatus: status}
	if status < 100 || status > 599 {
		d.HTTPStatus = 0
	}
	if stage == "network" {
		d.Class, d.ProtocolCode = availabilityNetworkClass(ctx, cause)
	} else if stage == "invalid_response" && (errors.Is(cause, io.EOF) || errors.Is(cause, io.ErrUnexpectedEOF)) {
		d.Class = "response_eof"
	}
	return &availabilityFailure{detail: d} // Do not retain a raw URL/error/body.
}

func availabilityNetworkClass(ctx context.Context, err error) (string, uint32) {
	switch {
	case errors.Is(ctx.Err(), context.Canceled), errors.Is(err, context.Canceled):
		return "context_cancelled", 0
	case errors.Is(ctx.Err(), context.DeadlineExceeded), errors.Is(err, context.DeadlineExceeded):
		return "deadline", 0
	case errors.Is(err, io.EOF), errors.Is(err, io.ErrUnexpectedEOF):
		return "peer_eof", 0
	case errors.Is(err, net.ErrClosed):
		return "connection_closed", 0
	}
	var ca x509.UnknownAuthorityError
	var hostname x509.HostnameError
	if errors.As(err, &ca) || errors.As(err, &hostname) {
		return "tls_verification", 0
	}
	var stream http2.StreamError
	if errors.As(err, &stream) {
		code := uint32(stream.Code)
		if code > 13 {
			code = 0
		}
		return "http2_stream", code
	}
	// Go1.27's bundled GoAwayError is internal and has no As bridge. Inspect only
	// its exact standard type and numeric ErrCode; never read DebugData or Error.
	for e, depth := err, 0; e != nil && depth < 8; e, depth = errors.Unwrap(e), depth+1 {
		v := reflect.ValueOf(e)
		if v.Kind() == reflect.Pointer {
			v = v.Elem()
		}
		if !v.IsValid() || v.Kind() != reflect.Struct {
			continue
		}
		t := v.Type()
		if t.Name() == "GoAwayError" && (t.PkgPath() == "net/http/internal/http2" || t.PkgPath() == "golang.org/x/net/http2") {
			code := v.FieldByName("ErrCode")
			if code.IsValid() && code.Kind() == reflect.Uint32 && code.Uint() <= 13 {
				return "http2_goaway", uint32(code.Uint())
			}
			return "http2_goaway", 0
		}
	}
	var network net.Error
	if errors.As(err, &network) && network.Timeout() {
		return "network_timeout", 0
	}
	return "network", 0
}
