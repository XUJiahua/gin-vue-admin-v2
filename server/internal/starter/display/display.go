// Package display resolves record owners to tenant-scoped display names for presentation.
// It never returns usernames, email addresses or identifiers of non-members, and its output
// never participates in identity or authorization. Callers pass only subjects that appear on
// rows the caller is already authorized to read.
package display

import (
	"context"
	"strings"

	"gorm.io/gorm"
)

// Owner is the presentation of one record owner inside one tenant.
// Former is true when the subject is no longer an enabled member of the tenant; Name is then empty.
type Owner struct {
	Name   string `json:"name"`
	Former bool   `json:"former"`
}

// maxSubjects bounds one lookup to a list page; larger inputs are resolved as former members.
const maxSubjects = 100

// Owners maps each subject to its display within tenant. Only enabled members of that tenant
// with a live local account resolve to a name; an empty nickname stays empty (callers show a
// neutral placeholder) and never falls back to the username.
func Owners(ctx context.Context, db *gorm.DB, tenant string, subjects []string) (map[string]Owner, error) {
	return resolve(ctx, db, tenant, subjects, true)
}

// Members resolves names for any membership row of tenant, enabled or not, for the member
// management page that already lists those rows; it still requires a live local account.
func Members(ctx context.Context, db *gorm.DB, tenant string, subjects []string) (map[string]Owner, error) {
	return resolve(ctx, db, tenant, subjects, false)
}

func resolve(ctx context.Context, db *gorm.DB, tenant string, subjects []string, enabledOnly bool) (map[string]Owner, error) {
	out := map[string]Owner{}
	unique := []string{}
	seen := map[string]bool{}
	for _, subject := range subjects {
		if !seen[subject] {
			seen[subject] = true
			unique = append(unique, subject)
			out[subject] = Owner{Former: true}
		}
	}
	if len(unique) == 0 || len(unique) > maxSubjects {
		return out, nil
	}
	var rows []struct {
		Subject  string
		NickName string
	}
	query := db.WithContext(ctx).Table("starter_tenant_members m").
		Select("'gva:' || m.account_id AS subject, a.display_name AS nick_name").
		Joins("JOIN starter_accounts a ON a.id=m.account_id AND a.enabled=TRUE AND a.deleted_at IS NULL").
		Where("m.tenant_id = ? AND 'gva:' || m.account_id IN ?", tenant, unique)
	if enabledOnly {
		query = query.Where("m.enabled = ?", true)
	}
	err := query.Scan(&rows).Error
	if err != nil {
		return nil, err
	}
	// A subject matching more than one live account is ambiguous: keep it a member without a name.
	count := map[string]int{}
	for _, row := range rows {
		count[row.Subject]++
	}
	for _, row := range rows {
		name := strings.TrimSpace(row.NickName)
		if count[row.Subject] > 1 {
			name = ""
		}
		out[row.Subject] = Owner{Name: name}
	}
	return out, nil
}
