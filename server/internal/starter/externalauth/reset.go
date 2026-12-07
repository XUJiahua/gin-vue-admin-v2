package externalauth

import (
	"context"
	"time"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/audit"
	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ResetReport struct {
	Sessions int64  `json:"revokedSessions"`
	Flows    int64  `json:"revokedFlows"`
	AuditID  string `json:"auditId"`
}

// ResetSessions is an offline operator operation, never an HTTP/startup hook.
// Stop all deployment HTTP processes before invoking it: table locks cannot
// fence an already validated OAuth exchange that inserts after this transaction.
// Both profiles are revoked, without changing bindings, accounts or local roles.
func ResetSessions(ctx context.Context, db *gorm.DB, ackStopped bool) (ResetReport, error) {
	if db == nil || !ackStopped {
		return ResetReport{}, ErrInvalid
	}
	report := ResetReport{}
	err := db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		if tx.Dialector.Name() == "postgres" {
			if e := tx.Exec("LOCK TABLE starter_oidc_sessions, starter_oidc_flows IN ACCESS EXCLUSIVE MODE").Error; e != nil {
				return e
			}
		}
		sessions := tx.Where("1=1").Delete(&session{})
		if sessions.Error != nil {
			return sessions.Error
		}
		flows := tx.Where("1=1").Delete(&flow{})
		if flows.Error != nil {
			return flows.Error
		}
		report = ResetReport{Sessions: sessions.RowsAffected, Flows: flows.RowsAffected, AuditID: uuid.NewString()}
		return tx.Create(&audit.Event{ID: report.AuditID, Actor: "operator:starterctl", Action: "identity.sessions.reset", ResourceID: "oidc-sessions", CreatedAt: time.Now().UTC()}).Error
	})
	if err != nil {
		return ResetReport{}, err
	}
	return report, nil
}
