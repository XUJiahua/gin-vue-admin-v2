//go:build linux

package remotedialer

import (
	"net"
	"net/http"
	"strings"
	"syscall"
	"testing"
)

func TestStarterLinuxEffectiveOwnedSocketBuffers(t *testing.T) {
	_, server, dialer := testBroker(t)
	ws, response, e := dialer.Dial("wss"+strings.TrimPrefix(server.URL, "https"), http.Header{ProtocolHeader: []string{ProtocolVersion}})
	if e != nil {
		t.Fatal("TLS socket fixture failed")
	}
	response.Body.Close()
	wrapper := newWSConn(ws)
	defer wrapper.Close()
	conn := ws.UnderlyingConn()
	for depth := 0; depth < 8; depth++ {
		if _, ok := conn.(*net.TCPConn); ok {
			break
		}
		inner, ok := conn.(interface{ NetConn() net.Conn })
		if !ok {
			t.Fatal("unowned socket wrapper")
		}
		conn = inner.NetConn()
	}
	tcp, ok := conn.(*net.TCPConn)
	if !ok {
		t.Fatal("not TCP")
	}
	raw, e := tcp.SyscallConn()
	if e != nil {
		t.Fatal(e)
	}
	var receive, send int
	var optionError error
	if e = raw.Control(func(fd uintptr) {
		receive, optionError = syscall.GetsockoptInt(int(fd), syscall.SOL_SOCKET, syscall.SO_RCVBUF)
		if optionError == nil {
			send, optionError = syscall.GetsockoptInt(int(fd), syscall.SOL_SOCKET, syscall.SO_SNDBUF)
		}
	}); e != nil || optionError != nil {
		t.Fatal("socket accounting unavailable")
	}
	if receive != 64<<10 || send != 16<<10 {
		t.Fatal("effective Linux kernel buffer differs from reserved budget")
	}
	t.Logf("requestedReceiveBytes=%d requestedSendBytes=%d effectiveReceiveBytes=%d effectiveSendBytes=%d", 32<<10, 8<<10, receive, send)
}
