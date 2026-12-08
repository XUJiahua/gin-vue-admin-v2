package tunnel

import (
	"context"
	"crypto/x509"
	"encoding/json"
	"encoding/pem"
	"io"
	"net"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/tunnel/edge"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/tunnel/transportevent"
	"github.com/rancher/remotedialer"
)

func TestStandaloneAgentRegistersPrivatelyAndUsesRealWSS(t *testing.T) {
	f := setupService(t)
	site := createSite(t, f, f.alice, "alpha")
	agent := createAgent(t, f, f.alice, site)
	material, e := f.s.RotateAgent(f.alice, "alpha", agent.ID, 1)
	if e != nil {
		t.Fatal(e)
	}
	target := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != "POST" {
			t.Error("wrong forwarded method")
		}
		io.Copy(w, r.Body)
	}))
	defer target.Close()
	_, portText, e := net.SplitHostPort(target.Listener.Addr().String())
	if e != nil {
		t.Fatal(e)
	}
	port, e := strconv.Atoi(portText)
	if e != nil {
		t.Fatal(e)
	}
	var enrollmentCalls atomic.Int32
	broker := remotedialer.New(func(r *http.Request) (string, bool, error) {
		secret, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
		if !ok {
			return "", false, nil
		}
		machine, e := f.s.AuthenticateAgent(r.Context(), secret)
		if e != nil {
			return "", false, nil
		}
		return machine.AgentID, true, nil
	}, func(w http.ResponseWriter, r *http.Request, status int, e error) { w.WriteHeader(status) })
	control := httptest.NewTLSServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/api/starter/tunnel/agent/enroll":
			enrollmentCalls.Add(1)
			var body struct{ TenantID, SiteID, AgentID, Token string }
			if json.NewDecoder(io.LimitReader(r.Body, 8192)).Decode(&body) != nil {
				w.WriteHeader(400)
				return
			}
			credential, e := f.s.RegisterAgent(r.Context(), body.TenantID, body.SiteID, body.AgentID, body.Token)
			if e != nil {
				w.WriteHeader(401)
				return
			}
			json.NewEncoder(w).Encode(credential)
		case "/api/starter/tunnel/agent/connect":
			broker.ServeHTTP(w, r)
		default:
			w.WriteHeader(404)
		}
	}))
	defer control.Close()
	private := t.TempDir()
	if e = os.Chmod(private, 0700); e != nil {
		t.Fatal(e)
	}
	cert, e := x509.ParseCertificate(control.TLS.Certificates[0].Certificate[0])
	if e != nil {
		t.Fatal(e)
	}
	caPath := filepath.Join(private, "ca.pem")
	if e = os.WriteFile(caPath, pem.EncodeToMemory(&pem.Block{Type: "CERTIFICATE", Bytes: cert.Raw}), 0600); e != nil {
		t.Fatal(e)
	}
	materialPath := filepath.Join(private, "enrollment.json")
	raw, e := json.Marshal(material)
	if e != nil {
		t.Fatal(e)
	}
	if e = os.WriteFile(materialPath, raw, 0600); e != nil {
		t.Fatal(e)
	}
	cfg := edge.Config{ControlURL: control.URL, CAFile: caPath, CredentialFile: filepath.Join(private, "credential.json"), Rules: []edge.Rule{{CIDR: "127.0.0.1/32", Host: "127.0.0.1", Ports: []int{port}}}}
	if e = edge.Register(context.Background(), cfg, materialPath); e != nil {
		t.Fatal("real HTTPS registration failed")
	}
	stat, e := os.Stat(cfg.CredentialFile)
	if e != nil || stat.Mode().Perm() != 0600 {
		t.Fatal("device credential not private")
	}
	if e = edge.Register(context.Background(), cfg, materialPath); e == nil || enrollmentCalls.Load() != 1 {
		t.Fatal("existing private credential was overwritten or enrollment retried")
	}
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	connected := make(chan struct{})
	disconnected := make(chan edge.StatusEvent, 1)
	done := make(chan error, 1)
	var once sync.Once
	go func() {
		done <- edge.RunObserved(ctx, cfg, func(event edge.StatusEvent) {
			if event.Status == "connected" {
				once.Do(func() { close(connected) })
			}
			if event.Status == "disconnected" {
				select {
				case disconnected <- event:
				default:
				}
			}
		})
	}()
	select {
	case <-connected:
	case <-time.After(5 * time.Second):
		t.Fatal("standalone WSS did not connect")
	}
	transport := &http.Transport{DisableKeepAlives: true, DialContext: broker.Dialer(agent.ID)}
	defer transport.CloseIdleConnections()
	client := &http.Client{Transport: transport, Timeout: 5 * time.Second}
	res, e := client.Post(target.URL+"/echo?kept=1", "application/octet-stream", strings.NewReader("through-real-agent"))
	if e != nil {
		class, code := transportevent.Classify(e)
		t.Logf("finite_standalone_request class=%s closeCode=%d contextActive=%t sessionPresent=%t", class, code, ctx.Err() == nil, broker.HasSession(agent.ID))
		select {
		case event := <-disconnected:
			t.Logf("finite_standalone_peer class=%s closeCode=%d httpStatus=%d", event.Code, event.CloseCode, event.HTTPStatus)
		default:
		}
		t.Fatal("approved target request failed")
	}
	reply, e := io.ReadAll(res.Body)
	res.Body.Close()
	if e != nil || string(reply) != "through-real-agent" {
		t.Fatal("real agent changed body")
	}
	denied, e := client.Get("http://127.0.0.1:1/denied")
	if denied != nil {
		denied.Body.Close()
	}
	if e == nil {
		t.Fatal("local port policy bypassed")
	}
	cancel()
	select {
	case e = <-done:
		if e != nil {
			t.Fatal("agent cancellation failed")
		}
	case <-time.After(2 * time.Second):
		t.Fatal("agent did not join tunnel shutdown")
	}
}
