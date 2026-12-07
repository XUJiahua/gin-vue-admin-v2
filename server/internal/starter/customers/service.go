// Package customers is a private tenant/owner-scoped business module.
package customers

import (
	"context"
	"errors"
	authz "github.com/flipped-aurora/gin-vue-admin/server/internal/starter/access"
	starteraudit "github.com/flipped-aurora/gin-vue-admin/server/internal/starter/audit"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/identity"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/projects"
	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
	"gorm.io/gorm/logger"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

var ErrForbidden = authz.ErrForbidden
var ErrNotFound = errors.New("customer not found")
var ErrInvalid = errors.New("invalid customer request")
var ErrConflict = errors.New("customer changed; refresh and retry")

type Record struct {
	ID        string     `json:"id" gorm:"primaryKey"`
	TenantID  string     `json:"tenantId"`
	OwnerID   string     `json:"ownerId"`
	Name      string     `json:"name"`
	Phone     string     `json:"phone"`
	Version   int64      `json:"version"`
	CreatedAt time.Time  `json:"createdAt"`
	UpdatedAt time.Time  `json:"updatedAt"`
	DeletedAt *time.Time `json:"-"`
}

func (Record) TableName() string { return "starter_customers" }

type Service struct{ db *gorm.DB }

func New(db *gorm.DB) *Service {
	return &Service{db: db.Session(&gorm.Session{Logger: logger.Discard})}
}
func validID(id string) bool {
	u, e := uuid.Parse(id)
	return e == nil && u != uuid.Nil && u.String() == id
}
func ValidSubject(subject string) bool {
	return strings.HasPrefix(subject, "gva:") && validID(strings.TrimPrefix(subject, "gva:"))
}
func validText(s string, min, max int) bool {
	if !utf8.ValidString(s) || s != strings.TrimSpace(s) || utf8.RuneCountInString(s) < min || utf8.RuneCountInString(s) > max {
		return false
	}
	for _, r := range s {
		if unicode.IsControl(r) {
			return false
		}
	}
	return true
}
func ValidData(name, phone string) bool { return validText(name, 1, 200) && validText(phone, 0, 64) }

type FieldError struct{ Field string }

func (e *FieldError) Error() string { return "invalid customer field" }
func (e *FieldError) Unwrap() error { return ErrInvalid }
func validateData(name, phone string) error {
	if !validText(name, 1, 200) {
		return &FieldError{Field: "name"}
	}
	if !validText(phone, 0, 64) {
		return &FieldError{Field: "phone"}
	}
	return nil
}
func membership(ctx context.Context, db *gorm.DB, tenant, subject string) (projects.Membership, error) {
	var m projects.Membership
	if !projects.ValidTenant(tenant) {
		return m, ErrInvalid
	}
	if !ValidSubject(subject) {
		return m, identity.ErrUnauthenticated
	}
	var count int64
	if e := db.WithContext(ctx).Table("sys_users").Where("uuid=? AND enable=1 AND deleted_at IS NULL", strings.TrimPrefix(subject, "gva:")).Count(&count).Error; e != nil {
		return m, e
	}
	if count != 1 {
		return m, identity.ErrUnauthenticated
	}
	e := db.WithContext(ctx).Where("tenant_id=? AND subject=?", tenant, subject).Take(&m).Error
	if errors.Is(e, gorm.ErrRecordNotFound) {
		return m, ErrForbidden
	}
	return m, e
}

// ValidateOwner is used only by the offline import; it never grants membership.
func ValidateOwner(ctx context.Context, db *gorm.DB, tenant, subject string) error {
	m, e := membership(ctx, db, tenant, subject)
	if e != nil {
		return e
	}
	if m.ReadScope != "own" && m.ReadScope != "tenant" {
		return ErrForbidden
	}
	return nil
}
func access(ctx context.Context, db *gorm.DB, tenant, action string) (identity.Principal, authz.Decision, error) {
	keys := []string{"customers." + action}
	if action == "update" || action == "delete" {
		keys = []string{"customers.read", "customers." + action}
	}
	decision, err := authz.NewGuard(db, authz.CRUDSpec("customers")).AuthorizeAll(ctx, tenant, keys)
	if errors.Is(err, authz.ErrInvalid) {
		err = ErrInvalid
	}
	return decision.Principal(), decision, err
}
func scoped(db *gorm.DB, tenant string, p identity.Principal, decision authz.Decision) *gorm.DB {
	return decision.Constrain(db).Where("deleted_at IS NULL")
}
func Audit(tx *gorm.DB, tenant, actor, action, id string) error {
	return tx.Create(&starteraudit.Event{ID: uuid.NewString(), TenantID: tenant, Actor: actor, Action: action, ResourceID: id, CreatedAt: time.Now().UTC()}).Error
}

// Query selects only within the single authorized read Decision.
type Query struct {
	Limit, Offset      int
	Q, Sort, Direction string
}
type PageMeta struct {
	Limit   int  `json:"limit"`
	Offset  int  `json:"offset"`
	HasMore bool `json:"hasMore"`
}

func (s *Service) List(ctx context.Context, tenant string, limit, offset int) ([]Record, error) {
	rows, _, err := s.Query(ctx, tenant, Query{Limit: limit, Offset: offset})
	return rows, err
}
func (s *Service) Query(ctx context.Context, tenant string, q Query) ([]Record, PageMeta, error) {
	p, scope, err := access(ctx, s.db, tenant, "read")
	meta := PageMeta{Limit: q.Limit, Offset: q.Offset}
	if err != nil {
		return nil, meta, err
	}
	columns := map[string]string{"id": "id", "name": "name", "createdAt": "created_at", "updatedAt": "updated_at"}
	if q.Sort == "" {
		q.Sort = "id"
	}
	if q.Direction == "" {
		q.Direction = "asc"
	}
	column, ok := columns[q.Sort]
	if !ok || (q.Direction != "asc" && q.Direction != "desc") || q.Limit < 1 || q.Limit > 100 || q.Offset < 0 || q.Offset > 100000 || !validText(q.Q, 0, 100) {
		return nil, meta, ErrInvalid
	}
	query := scoped(s.db.WithContext(ctx), tenant, p, scope)
	if q.Q != "" {
		// Escape SQL LIKE metacharacters so q is a literal substring.
		escaped := strings.NewReplacer("!", "!!", "%", "!%", "_", "!_").Replace(q.Q)
		query = query.Where("name LIKE ? ESCAPE '!'", "%"+escaped+"%")
	}
	query = query.Order(clause.OrderByColumn{Column: clause.Column{Name: column}, Desc: q.Direction == "desc"})
	if column != "id" {
		query = query.Order(clause.OrderByColumn{Column: clause.Column{Name: "id"}, Desc: q.Direction == "desc"})
	}
	rows := []Record{}
	err = query.Limit(q.Limit + 1).Offset(q.Offset).Find(&rows).Error
	if len(rows) > q.Limit {
		meta.HasMore = true
		rows = rows[:q.Limit]
	}
	return rows, meta, err
}
func (s *Service) Get(ctx context.Context, tenant, id string) (Record, error) {
	p, scope, e := access(ctx, s.db, tenant, "read")
	if e != nil {
		return Record{}, e
	}
	if !validID(id) {
		return Record{}, ErrInvalid
	}
	var row Record
	e = scoped(s.db.WithContext(ctx), tenant, p, scope).Where("id=?", id).Take(&row).Error
	if errors.Is(e, gorm.ErrRecordNotFound) {
		e = ErrNotFound
	}
	return row, e
}
func (s *Service) Create(ctx context.Context, tenant, name, phone string) (Record, error) {
	var row Record
	e := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		p, _, e := access(ctx, tx, tenant, "create")
		if e != nil {
			return e
		}
		if e = validateData(name, phone); e != nil {
			return e
		}
		now := time.Now().UTC()
		row = Record{ID: uuid.NewString(), TenantID: tenant, OwnerID: p.Subject, Name: name, Phone: phone, Version: 1, CreatedAt: now, UpdatedAt: now}
		if e = tx.Create(&row).Error; e != nil {
			return e
		}
		return Audit(tx, tenant, p.Subject, "customer.create", row.ID)
	})
	return row, e
}
func (s *Service) Update(ctx context.Context, tenant, id, name, phone string, version int64) (Record, error) {
	return s.change(ctx, tenant, id, name, phone, version, false)
}
func (s *Service) Delete(ctx context.Context, tenant, id string, version int64) (Record, error) {
	return s.change(ctx, tenant, id, "", "", version, true)
}
func (s *Service) change(ctx context.Context, tenant, id, name, phone string, version int64, remove bool) (Record, error) {
	var row Record
	e := s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		actionKey := "update"
		if remove {
			actionKey = "delete"
		}
		p, scope, e := access(ctx, tx, tenant, actionKey)
		if e != nil {
			return e
		}
		if !validID(id) || version < 1 {
			return ErrInvalid
		}
		if !remove {
			if e = validateData(name, phone); e != nil {
				return e
			}
		}
		e = scoped(tx, tenant, p, scope).Clauses(clause.Locking{Strength: "UPDATE"}).Where("id=?", id).Take(&row).Error
		if errors.Is(e, gorm.ErrRecordNotFound) {
			return ErrNotFound
		}
		if e != nil {
			return e
		}
		if row.Version != version {
			return ErrConflict
		}
		now := time.Now().UTC()
		changes := map[string]any{"version": version + 1, "updated_at": now}
		action := "customer.update"
		if remove {
			changes["deleted_at"] = now
			row.DeletedAt = &now
			action = "customer.delete"
		} else {
			changes["name"] = name
			changes["phone"] = phone
			row.Name = name
			row.Phone = phone
		}
		result := scope.Constrain(tx).Model(&Record{}).Where("id=? AND tenant_id=? AND version=? AND deleted_at IS NULL", id, tenant, version).Updates(changes)
		if result.Error != nil {
			return result.Error
		}
		if result.RowsAffected != 1 {
			return ErrConflict
		}
		row.Version++
		row.UpdatedAt = now
		return Audit(tx, tenant, p.Subject, action, id)
	})
	return row, e
}
