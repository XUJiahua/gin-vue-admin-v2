package tunnel

import (
	"crypto/sha256"
	"encoding/binary"

	"gorm.io/gorm"
)

const quotaLockFunction = "pg_catalog.pg_advisory_xact_lock(integer,integer)"

// Lock order: owner quota -> site -> application -> ticket. Advisory hash
// collisions only serialize extra owners, never grant access or widen limits.
// SQLite transactions serialize writers; a competing write conflict fails closed.
func lockOwnerQuota(tx *gorm.DB, owner string) error {
	if tx.Dialector.Name() != "postgres" {
		return nil
	}
	h := sha256.Sum256([]byte("starter-tunnel-owner/1\x00" + owner))
	key := int32(binary.BigEndian.Uint32(h[:4]))
	return tx.Exec("SELECT pg_catalog.pg_advisory_xact_lock(?,?)", int32(0x54554e31), key).Error
}
