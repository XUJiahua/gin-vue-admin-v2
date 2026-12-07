package transportevent

import (
	"context"
	"errors"
	"fmt"
	"github.com/gorilla/websocket"
	"github.com/rancher/remotedialer"
	"strings"
	"testing"
)

func TestFiniteCauseNeverEchoesPeerOrCredentialText(t *testing.T) {
	for _, item := range []struct {
		err   error
		code  string
		close int
	}{
		{fmt.Errorf("private-token/target: %w", remotedialer.ErrStreamLimit), "stream_capacity", 0},
		{errors.New("password=secret https://private.invalid/token"), "transport_unavailable", 0},
		{&websocket.CloseError{Code: 1006, Text: "credential=must-not-log"}, "websocket_closed", 1006},
		{context.DeadlineExceeded, "deadline", 0},
	} {
		code, close := Classify(item.err)
		if code != item.code || close != item.close || strings.Contains(code, "private") || strings.Contains(code, "secret") {
			t.Fatal("unsafe or incorrect finite classification")
		}
	}
}
