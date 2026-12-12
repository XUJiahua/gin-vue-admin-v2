package main

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestAdvancedCheckIsOfflineAndRejectsWholeSetConflicts(t *testing.T) {
	t.Setenv("STARTER_DATABASE_DSN", "")
	path := "../../../contracts/advanced/tunnel.json"
	var output bytes.Buffer
	if err := checkAdvanced([]string{"-manifest", path}, &output); err != nil || !strings.Contains(output.String(), `"status":"valid"`) {
		t.Fatal("compiled declaration must pass without DB or secret", err)
	}
	for _, args := range [][]string{nil, {"-manifest", path, "-manifest", path}, {"-manifest", path, "extra"}} {
		if checkAdvanced(args, &output) == nil {
			t.Fatal("ambiguous set accepted")
		}
	}
	raw, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	bad := filepath.Join(t.TempDir(), "bad.json")
	if err = os.WriteFile(bad, bytes.Replace(raw, []byte(`"leaseSeconds": 10`), []byte(`"leaseSeconds": 11`), 1), 0600); err != nil {
		t.Fatal(err)
	}
	if checkAdvanced([]string{"-manifest", bad}, &output) == nil {
		t.Fatal("unreviewed budget accepted")
	}
}
