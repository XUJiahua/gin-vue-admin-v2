package main

import (
	"strings"
	"testing"
)

func TestCommandOptionsDoNotEchoUntrustedArguments(t *testing.T) {
	for _, args := range [][]string{nil, {"unknown"}, {"run"}, {"register", "-config", "missing"}, {"run", "-secret=do-not-echo"}} {
		e := run(args)
		if e == nil || strings.Contains(e.Error(), "do-not-echo") {
			t.Fatal("invalid command accepted or echoed argument")
		}
	}
}
