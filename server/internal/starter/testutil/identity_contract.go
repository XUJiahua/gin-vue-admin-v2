package testutil

import (
	"encoding/json"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"
)

// RetiredCommands reads the reviewed rejection inventory, rather than keeping
// obsolete operator command literals in the current test fixtures.
func RetiredCommands(t *testing.T) []string {
	t.Helper()
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("test source location unavailable")
	}
	raw, e := os.ReadFile(filepath.Join(filepath.Dir(file), "../../../../docs/starter/identity-design.md"))
	if e != nil {
		t.Fatal(e)
	}
	_, block, ok := strings.Cut(string(raw), "<!-- starter-retired-identifiers -->")
	if !ok {
		t.Fatal("missing reviewed retirement contract")
	}
	_, block, ok = strings.Cut(block, "```json")
	if !ok {
		t.Fatal("missing retirement JSON")
	}
	block, _, ok = strings.Cut(block, "```")
	if !ok {
		t.Fatal("incomplete retirement JSON")
	}
	var value struct {
		RetiredCommands []string `json:"retiredCommands"`
	}
	if e = json.Unmarshal([]byte(block), &value); e != nil {
		t.Fatal(e)
	}
	if len(value.RetiredCommands) == 0 {
		t.Fatal("empty retired command assertions")
	}
	return value.RetiredCommands
}
