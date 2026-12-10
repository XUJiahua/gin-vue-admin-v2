package identitystore

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
)

var ErrCipher = errors.New("identity credential encryption unavailable")

type Vault struct {
	primary string
	keys    map[string]cipher.AEAD
	macKey  []byte
}
type envelope struct {
	Version int    `json:"v"`
	KeyID   string `json:"keyId"`
	Nonce   string `json:"nonce"`
	Cipher  string `json:"cipher"`
}

// Key IDs are non-secret fingerprints, allowing deployments to retain old
// decryption keys during an explicit key rotation without exposing key material.
func KeyID(key []byte) string { h := sha256.Sum256(key); return hex.EncodeToString(h[:8]) }
func NewVault(primary []byte, previous ...[]byte) (*Vault, error) {
	v := &Vault{keys: map[string]cipher.AEAD{}, macKey: append([]byte(nil), primary...)}
	for _, key := range append([][]byte{primary}, previous...) {
		if len(key) != EncryptionKeyBytes {
			return nil, ErrCipher
		}
		block, err := aes.NewCipher(key)
		if err != nil {
			return nil, ErrCipher
		}
		aead, err := cipher.NewGCM(block)
		if err != nil {
			return nil, ErrCipher
		}
		id := KeyID(key)
		v.keys[id] = aead
		if v.primary == "" {
			v.primary = id
		}
	}
	return v, nil
}
func (v *Vault) KeyID() string {
	if v == nil {
		return ""
	}
	return v.primary
}
func aad(purpose, owner, keyID string) []byte {
	b, _ := json.Marshal([]string{"starter-identity/v1", purpose, owner, keyID})
	return b
}
func (v *Vault) Seal(purpose, owner string, plaintext []byte) (string, error) {
	if v == nil || purpose == "" || owner == "" {
		return "", ErrCipher
	}
	aead := v.keys[v.primary]
	nonce := make([]byte, aead.NonceSize())
	if _, err := rand.Read(nonce); err != nil {
		return "", ErrCipher
	}
	ciphertext := aead.Seal(nil, nonce, plaintext, aad(purpose, owner, v.primary))
	raw, err := json.Marshal(envelope{1, v.primary, base64.RawStdEncoding.EncodeToString(nonce), base64.RawStdEncoding.EncodeToString(ciphertext)})
	if err != nil {
		return "", ErrCipher
	}
	return string(raw), nil
}
func (v *Vault) Open(purpose, owner, sealed string) ([]byte, error) {
	if v == nil || purpose == "" || owner == "" || len(sealed) > 4<<20 {
		return nil, ErrCipher
	}
	var e envelope
	if err := json.Unmarshal([]byte(sealed), &e); err != nil || e.Version != 1 {
		return nil, ErrCipher
	}
	aead := v.keys[e.KeyID]
	if aead == nil {
		return nil, ErrCipher
	}
	nonce, err := base64.RawStdEncoding.DecodeString(e.Nonce)
	if err != nil || len(nonce) != aead.NonceSize() {
		return nil, ErrCipher
	}
	data, err := base64.RawStdEncoding.DecodeString(e.Cipher)
	if err != nil {
		return nil, ErrCipher
	}
	plaintext, err := aead.Open(nil, nonce, data, aad(purpose, owner, e.KeyID))
	if err != nil {
		return nil, ErrCipher
	}
	return plaintext, nil
}
func (v *Vault) MAC(purpose string, value []byte) (string, error) {
	if v == nil {
		return "", ErrCipher
	}
	m := hmac.New(sha256.New, v.macKey)
	_, _ = m.Write(aad(purpose, "receipt", v.primary))
	_, _ = m.Write(value)
	return hex.EncodeToString(m.Sum(nil)), nil
}
