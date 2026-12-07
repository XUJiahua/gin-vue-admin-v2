package externalauth

import (
	"crypto/tls"
	"fmt"
	"net/http"
)

// Each live introspection owns its connection. Canceling another request cannot
// terminate a shared HTTP/2 connection or leave a stale idle connection for it.
// Discovery, key retrieval and code exchange keep their original transport.
func isolatedIntrospectionClient(client *http.Client) (*http.Client, error) {
	transport := client.Transport
	if transport == nil {
		transport = http.DefaultTransport
	}
	base, ok := transport.(*http.Transport)
	if !ok || base == nil || base.DialTLS != nil || base.DialTLSContext != nil {
		return nil, fmt.Errorf("OIDC introspection requires a standard verified TLS transport")
	}
	derived := base.Clone()
	derived.DisableKeepAlives = true
	derived.ForceAttemptHTTP2 = false
	derived.Protocols = new(http.Protocols)
	derived.Protocols.SetHTTP1(true)
	derived.TLSNextProto = map[string]func(string, *tls.Conn) http.RoundTripper{}
	if derived.TLSClientConfig == nil {
		derived.TLSClientConfig = &tls.Config{}
	}
	// Clone preserves RootCAs, ServerName, client certificates and verification.
	derived.TLSClientConfig.NextProtos = []string{"http/1.1"}
	result := *client
	result.Transport = derived
	return &result, nil
}
