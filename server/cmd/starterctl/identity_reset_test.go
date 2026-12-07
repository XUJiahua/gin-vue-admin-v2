package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"

	starterdb "github.com/flipped-aurora/gin-vue-admin/server/internal/starter/dbopen"
	"gorm.io/gorm"
	"gorm.io/gorm/logger"
)

func TestOfflineIdentityResetCommandRequiresStoppedAcknowledgement(t *testing.T) {
	root := t.TempDir()
	path := filepath.Join(root, "identity.sqlite")
	t.Setenv("STARTER_DATABASE_DSN", path)
	oldArgs, oldOut := os.Args, os.Stdout
	t.Cleanup(func() { os.Args = oldArgs; os.Stdout = oldOut })
	report, e := os.Create(filepath.Join(root, "reset-report.json"))
	if e != nil {
		t.Fatal(e)
	}
	defer report.Close()
	os.Stdout = report
	invoke := func(args ...string) error {
		os.Args = append([]string{"starterctl", "identity-sessions-reset", "-driver", "sqlite"}, args...)
		return run()
	}
	os.Args = []string{"starterctl", "install", "-driver", "sqlite"}
	if e = run(); e != nil {
		t.Fatal(e)
	}
	db, e := gorm.Open(starterdb.SQLite(path), &gorm.Config{Logger: logger.Discard})
	if e != nil {
		t.Fatal(e)
	}
	pool, e := db.DB()
	if e != nil {
		t.Fatal(e)
	}
	defer pool.Close()
	if e = db.Exec("INSERT INTO starter_oidc_sessions(token_hash,provider_id,binding_id,binding_generation,access_cipher,expires_at) VALUES(?,?,?,?,?,?)", strings.Repeat("a", 64), "fixture", "fixture", 1, "fixture-cipher", "2099-01-01 00:00:00").Error; e != nil {
		t.Fatal(e)
	}
	if e = db.Exec("INSERT INTO starter_oidc_flows(state_hash,provider_id,nonce,verifier,expires_at) VALUES(?,?,?,?,?)", strings.Repeat("b", 64), "fixture", "fixture-nonce", "fixture-verifier", "2099-01-01 00:00:00").Error; e != nil {
		t.Fatal(e)
	}
	if e = invoke(); e == nil {
		t.Fatal("reset without acknowledgement accepted")
	}
	var count int64
	if e = db.Table("starter_oidc_sessions").Count(&count).Error; e != nil || count != 1 {
		t.Fatal("rejected reset mutated sessions")
	}
	if e = invoke("-ack-stopped"); e != nil {
		t.Fatal(e)
	}
	if e = db.Table("starter_oidc_sessions").Count(&count).Error; e != nil || count != 0 {
		t.Fatal("sessions survived reset")
	}
	if e = db.Table("starter_oidc_flows").Count(&count).Error; e != nil || count != 0 {
		t.Fatal("flows survived reset")
	}
	if _, e = report.Seek(0, 0); e != nil {
		t.Fatal(e)
	}
	var result struct {
		Sessions int64  `json:"revokedSessions"`
		Flows    int64  `json:"revokedFlows"`
		AuditID  string `json:"auditId"`
	}
	if e = json.NewDecoder(report).Decode(&result); e != nil || result.Sessions != 1 || result.Flows != 1 || result.AuditID == "" {
		t.Fatal("invalid structured reset report")
	}
}
