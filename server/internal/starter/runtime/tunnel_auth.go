package runtime

import (
	"context"
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"net/http"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/externalauth"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/identity"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/localauth"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/tunnel"
)

// gatewayAuthentication is the trusted cross-host boundary. Business services
// receive opaque session references, never HTTP claims or unvalidated subjects.
type gatewayAuthentication struct {
	external *externalauth.Service
	local    *localauth.Service
	cipher   cipher.AEAD
}

type gatewayVerificationFailure struct {
	cause    error
	class    string
	provider externalauth.AvailabilityDiagnostic
}

func (e *gatewayVerificationFailure) Error() string {
	return "gateway control identity validation failed"
}
func (e *gatewayVerificationFailure) Unwrap() error               { return e.cause }
func (e *gatewayVerificationFailure) GatewayFailureClass() string { return e.class }
func (e *gatewayVerificationFailure) GatewayProviderDetails() (string, int, uint32) {
	return e.provider.Class, e.provider.HTTPStatus, e.provider.ProtocolCode
}
func (e *gatewayVerificationFailure) GatewayProviderConnection() (string, bool, bool, int32) {
	return e.provider.HTTPProtocol, e.provider.ConnectionReused, e.provider.ConnectionWasIdle, e.provider.Connections
}

func newGatewayAuthentication(external *externalauth.Service, local *localauth.Service, key []byte) (*gatewayAuthentication, error) {
	if len(key) != 32 {
		return nil, tunnel.ErrInvalid
	}
	block, e := aes.NewCipher(key)
	if e != nil {
		return nil, e
	}
	aead, e := cipher.NewGCM(block)
	if e != nil {
		return nil, e
	}
	return &gatewayAuthentication{external: external, local: local, cipher: aead}, nil
}
func localReference(raw string) string {
	h := sha256.Sum256([]byte("starter-tunnel-local/1\x00" + raw))
	return hex.EncodeToString(h[:])
}
func (a *gatewayAuthentication) Capture(ctx context.Context, r *http.Request) (tunnel.SessionReference, error) {
	principal, e := identity.FromContext(ctx)
	if e != nil {
		return tunnel.SessionReference{}, e
	}
	if a.external.HasSession(r) {
		handle, e := a.external.CaptureControlSession(ctx, r)
		if e != nil {
			return tunnel.SessionReference{}, e
		}
		if handle.Principal.Subject != principal.Subject {
			return tunnel.SessionReference{}, identity.ErrUnauthenticated
		}
		return tunnel.SessionReference{Kind: "oidc", Reference: handle.Hash, ExpiresAt: handle.ExpiresAt}, nil
	}
	raw := r.Header.Get("x-token")
	if raw == "" || len(raw) > 8192 {
		return tunnel.SessionReference{}, identity.ErrUnauthenticated
	}
	verified, e := a.local.Authenticate(ctx, raw)
	if e != nil {
		return tunnel.SessionReference{}, e
	}
	if verified.Subject != principal.Subject {
		return tunnel.SessionReference{}, identity.ErrUnauthenticated
	}
	claims, e := a.local.Parse(raw)
	if e != nil {
		return tunnel.SessionReference{}, e
	}
	ref := localReference(raw)
	nonce := make([]byte, a.cipher.NonceSize())
	if _, e = rand.Read(nonce); e != nil {
		return tunnel.SessionReference{}, tunnel.ErrInvalid
	}
	encrypted := a.cipher.Seal(nonce, nonce, []byte(raw), []byte("starter-tunnel-auth/1\x00"+ref))
	return tunnel.SessionReference{Kind: "jwt", Reference: ref, Cipher: base64.RawURLEncoding.EncodeToString(encrypted), ExpiresAt: claims.ExpiresAt.Time.UTC()}, nil
}
func (a *gatewayAuthentication) Verify(ctx context.Context, ref tunnel.SessionReference) (identity.Principal, error) {
	switch ref.Kind {
	case "oidc":
		if ref.Cipher != "" {
			return identity.Principal{}, identity.ErrUnauthenticated
		}
		principal, err := a.external.AuthenticateControlHandle(ctx, ref.Reference)
		if err != nil {
			class := "control_identity_storage"
			var detail externalauth.AvailabilityDiagnostic
			if errors.Is(err, externalauth.ErrUnavailable) {
				class = "control_identity_provider"
				detail = externalauth.AvailabilityDetails(err)
			} else if errors.Is(err, identity.ErrUnauthenticated) {
				class = "control_identity_invalid"
			}
			return principal, &gatewayVerificationFailure{cause: err, class: class, provider: detail}
		}
		return principal, nil
	case "jwt":
		if len(ref.Cipher) > 16384 {
			return identity.Principal{}, identity.ErrUnauthenticated
		}
		encrypted, e := base64.RawURLEncoding.DecodeString(ref.Cipher)
		if e != nil || len(encrypted) < a.cipher.NonceSize() {
			return identity.Principal{}, identity.ErrUnauthenticated
		}
		nonce := encrypted[:a.cipher.NonceSize()]
		raw, e := a.cipher.Open(nil, nonce, encrypted[a.cipher.NonceSize():], []byte("starter-tunnel-auth/1\x00"+ref.Reference))
		if e != nil || subtle.ConstantTimeCompare([]byte(localReference(string(raw))), []byte(ref.Reference)) != 1 {
			return identity.Principal{}, identity.ErrUnauthenticated
		}
		claims, e := a.local.Parse(string(raw))
		if e != nil || !claims.ExpiresAt.Time.Equal(ref.ExpiresAt) {
			return identity.Principal{}, identity.ErrUnauthenticated
		}
		return a.local.Authenticate(ctx, string(raw))
	default:
		return identity.Principal{}, identity.ErrUnauthenticated
	}
}
