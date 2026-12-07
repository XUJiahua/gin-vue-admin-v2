package edge

import (
	"bytes"
	"context"
	"crypto/tls"
	"crypto/x509"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/httpinput"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/tunnel/transportevent"
	"github.com/gorilla/websocket"
)

var ErrAgentConfig = errors.New("invalid edge configuration")
var ErrEnrollment = errors.New("edge enrollment failed; rotate registration material before retrying a lost response")

type Config struct {
	ControlURL     string `json:"controlURL"`
	CAFile         string `json:"caFile"`
	CredentialFile string `json:"credentialFile"`
	Rules          []Rule `json:"rules"`
}
type Credential struct {
	AgentID    string `json:"agentId"`
	Generation int64  `json:"generation"`
	Secret     string `json:"secret"`
}
type Registration struct {
	TenantID   string    `json:"tenantId"`
	SiteID     string    `json:"siteId"`
	AgentID    string    `json:"agentId"`
	Generation int64     `json:"generation"`
	Version    int64     `json:"version"`
	Token      string    `json:"token"`
	ExpiresAt  time.Time `json:"expiresAt"`
}

func LoadConfig(path string) (Config, error) {
	var cfg Config
	b, e := readLimited(path, 32768)
	if e != nil || len(b) > 32768 {
		return cfg, ErrAgentConfig
	}
	if httpinput.Decode(b, &cfg) != nil {
		return cfg, ErrAgentConfig
	}
	if _, _, e = cfg.validate(); e != nil {
		return Config{}, e
	}
	return cfg, nil
}
func (cfg Config) validate() (*url.URL, *Policy, error) {
	u, e := url.Parse(cfg.ControlURL)
	if e != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil || u.Path != "" || u.RawQuery != "" || u.ForceQuery || u.Fragment != "" || strings.Contains(cfg.ControlURL, "#") || !filepath.IsAbs(cfg.CredentialFile) {
		return nil, nil, ErrAgentConfig
	}
	policy, e := NewPolicy(cfg.Rules, nil)
	if e != nil {
		return nil, nil, ErrAgentConfig
	}
	return u, policy, nil
}
func roots(file string) (*x509.CertPool, error) {
	if file == "" {
		return nil, nil
	}
	b, e := readLimited(file, 1<<20)
	if e != nil || len(b) > 1<<20 {
		return nil, ErrAgentConfig
	}
	pool := x509.NewCertPool()
	if !pool.AppendCertsFromPEM(b) {
		return nil, ErrAgentConfig
	}
	return pool, nil
}
func privateRead(path string, limit int) ([]byte, error) {
	st, e := os.Lstat(path)
	if e != nil || !st.Mode().IsRegular() || st.Mode().Perm()&0077 != 0 || st.Size() > int64(limit) {
		return nil, ErrAgentConfig
	}
	b, e := readLimited(path, limit)
	if e != nil || len(b) > limit {
		return nil, ErrAgentConfig
	}
	return b, nil
}
func validOpaque(s string) bool {
	if len(s) != 43 {
		return false
	}
	for _, c := range s {
		if !(c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || c == '-' || c == '_') {
			return false
		}
	}
	return true
}

// Register never retries. Losing its one-time response requires human rotation.
// The caller must provision a private directory; existing credentials are never overwritten.
func Register(ctx context.Context, cfg Config, materialPath string) error {
	u, _, e := cfg.validate()
	if e != nil {
		return e
	}
	pool, e := roots(cfg.CAFile)
	if e != nil {
		return e
	}
	b, e := privateRead(materialPath, 8192)
	if e != nil {
		return e
	}
	var material Registration
	if httpinput.Decode(b, &material) != nil || !validOpaque(material.Token) || material.TenantID == "" || material.SiteID == "" || material.AgentID == "" || material.Generation < 1 || !material.ExpiresAt.After(time.Now()) {
		return ErrAgentConfig
	}
	// Reserve the output before consuming the enrollment. Failure before the
	// HTTP request removes this empty reservation; failures after it require rotation.
	parent, e := os.Lstat(filepath.Dir(cfg.CredentialFile))
	if e != nil || !parent.IsDir() || parent.Mode().Perm()&0077 != 0 {
		return ErrAgentConfig
	}
	out, e := os.OpenFile(cfg.CredentialFile, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0600)
	if e != nil {
		return ErrAgentConfig
	}
	keep := false
	defer func() {
		out.Close()
		if !keep {
			os.Remove(cfg.CredentialFile)
		}
	}()
	requestBody, e := json.Marshal(struct {
		TenantID string `json:"tenantId"`
		SiteID   string `json:"siteId"`
		AgentID  string `json:"agentId"`
		Token    string `json:"token"`
	}{material.TenantID, material.SiteID, material.AgentID, material.Token})
	if e != nil {
		return ErrAgentConfig
	}
	u.Path = "/api/starter/tunnel/agent/enroll"
	req, e := http.NewRequestWithContext(ctx, "POST", u.String(), bytes.NewReader(requestBody))
	if e != nil {
		return ErrAgentConfig
	}
	req.Header.Set("Content-Type", "application/json")
	transport := &http.Transport{Proxy: nil, TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS12, RootCAs: pool}, DisableKeepAlives: true}
	defer transport.CloseIdleConnections()
	client := &http.Client{Transport: transport, Timeout: 10 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
	response, e := client.Do(req)
	if e != nil {
		return ErrEnrollment
	}
	defer response.Body.Close()
	if response.StatusCode != 200 {
		return ErrEnrollment
	}
	raw, e := io.ReadAll(io.LimitReader(response.Body, 8193))
	if e != nil || len(raw) > 8192 {
		return ErrEnrollment
	}
	var credential Credential
	if httpinput.Decode(raw, &credential) != nil || credential.AgentID != material.AgentID || credential.Generation != material.Generation || !validOpaque(credential.Secret) {
		return ErrEnrollment
	}
	encoded, e := json.Marshal(credential)
	if e != nil {
		return ErrEnrollment
	}
	if _, e = out.Write(encoded); e != nil {
		return ErrEnrollment
	}
	if e = out.Sync(); e != nil {
		return ErrEnrollment
	}
	if e = out.Close(); e != nil {
		return ErrEnrollment
	}
	keep = true
	return nil
}

// Run opens only outbound WSS and approved local TCP targets. Logs are fixed
// status strings; request errors and credentials never enter the event callback.
type StatusEvent struct {
	At         time.Time `json:"at"`
	Status     string    `json:"status"`
	Code       string    `json:"code"`
	Attempt    uint64    `json:"attempt"`
	Generation int64     `json:"generation"`
	CloseCode  int       `json:"closeCode,omitempty"`
	HTTPStatus int       `json:"httpStatus,omitempty"`
}

// Run retains the fixed-status callback API used by protocol callers.
func Run(ctx context.Context, cfg Config, event func(string)) error {
	return RunObserved(ctx, cfg, func(e StatusEvent) {
		if event != nil && (e.Status == "connected" || e.Status == "disconnected") {
			event(e.Status)
		}
	})
}

// RunObserved adds a timestamp and finite close class on the same caller, without
// another worker, socket, raw error log or protocol change.
func RunObserved(ctx context.Context, cfg Config, event func(StatusEvent)) error {
	u, policy, e := cfg.validate()
	if e != nil {
		return e
	}
	pool, e := roots(cfg.CAFile)
	if e != nil {
		return e
	}
	b, e := privateRead(cfg.CredentialFile, 4096)
	if e != nil {
		return e
	}
	var credential Credential
	if httpinput.Decode(b, &credential) != nil || credential.AgentID == "" || credential.Generation < 1 || !validOpaque(credential.Secret) {
		return ErrAgentConfig
	}
	if event == nil {
		event = func(StatusEvent) {}
	}
	u.Scheme = "wss"
	u.Path = "/api/starter/tunnel/agent/connect"
	dialer := &websocket.Dialer{Proxy: nil, TLSClientConfig: &tls.Config{MinVersion: tls.VersionTLS12, RootCAs: pool}, HandshakeTimeout: 5 * time.Second, ReadBufferSize: 4096, WriteBufferSize: 4096}
	retry := time.Second
	var attempt uint64
	emit := func(status string, err error) {
		code, closeCode := transportevent.Classify(err)
		statusCode := 0
		var handshake *handshakeFailure
		if errors.As(err, &handshake) {
			code = "handshake_rejected"
			if handshake.status >= 100 && handshake.status <= 599 {
				statusCode = handshake.status
			}
		}
		event(StatusEvent{At: time.Now().UTC(), Status: status, Code: code, Attempt: attempt, Generation: credential.Generation, CloseCode: closeCode, HTTPStatus: statusCode})
	}
	for ctx.Err() == nil {
		attempt++
		connected := false
		e = connectTunnel(ctx, u.String(), http.Header{"Authorization": []string{"Bearer " + credential.Secret}}, dialer, policy.DialContext, func() { connected = true; emit("connected", nil) })
		if ctx.Err() != nil {
			emit("stopped", ctx.Err())
			return nil
		}
		emit("disconnected", e)
		if connected {
			retry = time.Second
		} else {
			retry *= 2
			if retry > 30*time.Second {
				retry = 30 * time.Second
			}
		}
		timer := time.NewTimer(retry)
		select {
		case <-ctx.Done():
			if !timer.Stop() {
				<-timer.C
			}
			return nil
		case <-timer.C:
		}
	}
	return nil
}

func readLimited(path string, limit int) ([]byte, error) {
	f, e := os.Open(path)
	if e != nil {
		return nil, ErrAgentConfig
	}
	defer f.Close()
	b, e := io.ReadAll(io.LimitReader(f, int64(limit)+1))
	if e != nil || len(b) > limit {
		return nil, ErrAgentConfig
	}
	return b, nil
}
