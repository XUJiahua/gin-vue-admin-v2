package identitystore

import (
	"crypto/sha256"
	"encoding/json"
	"strings"
	"testing"
)

func TestVaultOwnerPurposeTamperRotationAndRandomNonce(t *testing.T) {
	if EncryptionKeyBytes != sha256.Size {
		t.Fatal("vault requires AES-256 key material")
	}
	old := []byte(strings.Repeat("o", EncryptionKeyBytes))
	next := []byte(strings.Repeat("n", EncryptionKeyBytes))
	v, e := NewVault(old)
	if e != nil {
		t.Fatal(e)
	}
	one, e := v.Seal("provider-secret", "provider-issuer", []byte("never-log-this-secret"))
	if e != nil {
		t.Fatal(e)
	}
	two, e := v.Seal("provider-secret", "provider-issuer", []byte("never-log-this-secret"))
	if e != nil {
		t.Fatal(e)
	}
	if one == two || strings.Contains(one, "never-log-this-secret") {
		t.Fatal("nonce/plaintext exposure")
	}
	for _, pair := range [][2]string{{"oidc-access", "provider-issuer"}, {"provider-secret", "other-provider"}} {
		if _, e := v.Open(pair[0], pair[1], one); e == nil {
			t.Fatal("cipher accepted outside AAD ownership")
		}
	}
	var envelope map[string]any
	if e := json.Unmarshal([]byte(one), &envelope); e != nil {
		t.Fatal(e)
	}
	cipher := envelope["cipher"].(string)
	if cipher[0] == 'A' {
		cipher = "B" + cipher[1:]
	} else {
		cipher = "A" + cipher[1:]
	}
	envelope["cipher"] = cipher
	raw, _ := json.Marshal(envelope)
	if _, e := v.Open("provider-secret", "provider-issuer", string(raw)); e == nil {
		t.Fatal("tampered ciphertext accepted")
	}
	rotated, e := NewVault(next, old)
	if e != nil {
		t.Fatal(e)
	}
	plain, e := rotated.Open("provider-secret", "provider-issuer", one)
	if e != nil || string(plain) != "never-log-this-secret" {
		t.Fatal("rotation lost old key")
	}
	fresh, e := NewVault(next)
	if e != nil {
		t.Fatal(e)
	}
	if _, e := fresh.Open("provider-secret", "provider-issuer", one); e == nil {
		t.Fatal("unknown key accepted")
	}
}
