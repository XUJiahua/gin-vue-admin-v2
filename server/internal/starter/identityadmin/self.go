package identityadmin

import (
	"context"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/access"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/identity"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/identitystore"
	"time"
)

type SelfView struct {
	AuthenticationMode      string                           `json:"authenticationMode"`
	AllowLocalPasswordLogin bool                             `json:"allowLocalPasswordLogin"`
	Account                 identitystore.Account            `json:"account"`
	Username                *string                          `json:"username"`
	Authentication          string                           `json:"authentication"`
	Identities              []identitystore.ExternalIdentity `json:"identities"`
	ExternalSession         *ExternalSessionView             `json:"externalSession,omitempty"`
}

// Presentation only: never return token material, hashes or encrypted tokens.
type ExternalSessionView struct {
	CheckMode        string    `json:"checkMode"`
	RenewalAvailable bool      `json:"renewalAvailable"`
	ExpiresAt        time.Time `json:"expiresAt"`
}

func (s *Service) Self(ctx context.Context) (SelfView, error) {
	var out SelfView
	id, e := accountID(ctx)
	if e != nil {
		return out, e
	}
	var a identitystore.Account
	if e := s.db.WithContext(ctx).Table("starter_accounts a").Select("a.*,"+emailUnverifiedSQL+" AS email_unverified").Where("a.id=? AND a.enabled=TRUE AND a.deleted_at IS NULL", id).Take(&a).Error; e != nil {
		return out, identity.ErrUnauthenticated
	}
	out.Account = a
	out.AuthenticationMode = "local"
	if s.externalLogin {
		out.AuthenticationMode = "mixed"
	}
	if !s.localProvision {
		out.AuthenticationMode = "oidc"
	}
	out.AllowLocalPasswordLogin = s.localLogin
	out.Authentication = identity.Authentication(ctx).Kind
	if out.Authentication == "oidc" {
		var row identitystore.Session
		if e := s.db.WithContext(ctx).Select("oidc_check_mode, refresh_cipher, expires_at").Where("token_hash=? AND account_id=? AND kind='oidc'", identity.Authentication(ctx).SessionHash, id).Take(&row).Error; e != nil {
			return out, identity.ErrUnauthenticated
		}
		if row.OIDCCheckMode != nil {
			out.ExternalSession = &ExternalSessionView{CheckMode: *row.OIDCCheckMode, RenewalAvailable: row.RefreshCipher != nil && *row.RefreshCipher != "", ExpiresAt: row.ExpiresAt}
		}
	}
	var credentials []identitystore.PasswordCredential
	if e := s.db.WithContext(ctx).Where("account_id=?", id).Find(&credentials).Error; e != nil {
		return out, e
	}
	if len(credentials) == 1 {
		out.Username = credentials[0].Username
	}
	out.Identities, e = s.Identities(ctx, id, true)
	return out, e
}
func (s *Service) PlatformRoles(ctx context.Context) ([]identitystore.Role, error) {
	out := []identitystore.Role{}
	if _, e := s.require(ctx, s.db, "", "platform.assignments.read"); e != nil {
		return out, e
	}
	var rows []identitystore.Role
	if e := s.db.WithContext(ctx).Where("kind='platform'").Order("id").Find(&rows).Error; e != nil {
		return out, e
	}
	for _, row := range rows {
		r, e := s.role(s.db, "", row.ID)
		if e != nil {
			return nil, e
		}
		out = append(out, r)
	}
	return out, nil
}

type AuditView struct {
	ID         string    `json:"id"`
	TenantID   *string   `json:"tenantId"`
	Actor      string    `json:"actor"`
	AuthMethod string    `json:"authMethod"`
	Action     string    `json:"action"`
	ResourceID string    `json:"resourceId"`
	Source     string    `json:"source"`
	Reason     string    `json:"reason"`
	BeforeJSON string    `json:"before"`
	AfterJSON  string    `json:"after"`
	RequestID  string    `json:"requestId"`
	TraceID    string    `json:"traceId"`
	SpanID     string    `json:"spanId"`
	CreatedAt  time.Time `json:"createdAt"`
}

func (s *Service) AuditEvents(ctx context.Context, tenant, resource string, limit, offset int) ([]AuditView, error) {
	out := []AuditView{}
	if !validPage(limit, offset) || !text(resource, 0, 200) || tenant != "" && !access.ValidTenant(tenant) {
		return out, access.ErrInvalid
	}
	key := "audit.read"
	if tenant == "" {
		key = "platform.audit.read"
	}
	if _, e := s.require(ctx, s.db, tenant, key); e != nil {
		return out, e
	}
	q := s.db.WithContext(ctx).Table("starter_identity_audit_events").Where("tenant_id IS NULL OR source = ?", "platform")
	if tenant != "" {
		events := s.db.WithContext(ctx).Raw(`SELECT id,tenant_id,actor,auth_method,action,resource_id,source,reason,before_json,after_json,request_id,trace_id,span_id,created_at FROM starter_identity_audit_events WHERE tenant_id=?
        UNION ALL SELECT id,tenant_id,actor,'' AS auth_method,action,resource_id,'business' AS source,'' AS reason,'' AS before_json,'' AS after_json,request_id,trace_id,span_id,created_at FROM starter_audit_events WHERE tenant_id=?`, tenant, tenant)
		q = s.db.WithContext(ctx).Table("(?) AS events", events)
	}
	if resource != "" {
		q = q.Where("resource_id=?", resource)
	}
	e := q.Order("created_at DESC,id DESC").Limit(limit).Offset(offset).Scan(&out).Error
	return out, e
}
