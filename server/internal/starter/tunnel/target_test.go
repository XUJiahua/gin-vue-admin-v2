package tunnel

import (
	"os"
	"regexp"
	"testing"
)

func TestPublicHostAndUpstreamSNIHaveIndependentTrustedSources(t *testing.T) {
	target, e := ValidateTarget("https://edge.example:8443", "https://internal.example:9443", "https://console.example", []string{"edge.example:8443"})
	if e != nil {
		t.Fatal(e)
	}
	if target.PublicHost() != "edge.example:8443" || target.PublicOrigin() != "https://edge.example:8443" || target.TLSServerName() != "internal.example" {
		t.Fatal("public/TLS authority confused")
	}
	u := target.UpstreamURL()
	u.Host = "attacker.example" // accessor returns a copy
	if target.TLSServerName() != "internal.example" {
		t.Fatal("caller changed approved upstream")
	}
}
func TestTargetRejectsUnapprovedAndAmbiguousOrigins(t *testing.T) {
	for _, public := range []string{"http://edge.example", "https://other.example", "https://edge.example/", "https://edge.example?", "https://edge.example#fragment", "https://edge.example#", "https://user@edge.example", "https://edge.example.", "https://EDGE.example", "https://edge.example:0", "https://edge.example:65536"} {
		if _, e := ValidateTarget(public, "http://internal.example", "https://console.example", []string{"edge.example"}); e == nil {
			t.Fatalf("public origin accepted: %s", public)
		}
	}
	for _, upstream := range []string{"file:///tmp/target", "https://user:secret@internal.example", "http://internal.example/path", "http://internal.example?token=secret", "http://169.254.169.254", "http://[fd00:ec2::254]", "http://100.100.100.200", "http://168.63.129.16"} {
		if _, e := ValidateTarget("https://edge.example", upstream, "https://console.example", []string{"edge.example"}); e == nil {
			t.Fatal("unsafe upstream accepted")
		}
	}
	for _, hosts := range [][]string{{"console.example"}, {"edge.example", "edge.example"}, {"*.example"}} {
		if _, e := ValidateTarget("https://edge.example", "http://internal.example", "https://console.example", hosts); e == nil {
			t.Fatal("conflicting host list accepted")
		}
	}
}

func TestCookiesRequireDistinctHostnamesNotJustPorts(t *testing.T) {
	if _, e := ValidateTarget("https://console.example:8443", "http://internal.example", "https://console.example", []string{"console.example:8443"}); e == nil {
		t.Fatal("same cookie host on another port accepted")
	}
}

// The visible example must satisfy the real server validator without weakening
// its origin-only or SSRF rules. A trailing slash is deliberately not accepted.
func TestRenderedTargetExampleConformsToOriginContract(t *testing.T) {
	source, e := os.ReadFile("../../../../web/src/view/starter/tunnel/RecordEditor.vue")
	if e != nil {
		t.Fatal(e)
	}
	example := regexp.MustCompile(`placeholder="(https?://[^" ]+)"`).FindSubmatch(source)
	if len(example) != 2 {
		t.Fatal("one visible upstream origin example required")
	}
	if _, e = ValidateTarget("https://edge.example", string(example[1]), "https://console.example", []string{"edge.example"}); e != nil {
		t.Fatal("visible example contradicts origin contract")
	}
	if _, e = ValidateTarget("https://edge.example", string(example[1])+"/", "https://console.example", []string{"edge.example"}); e == nil {
		t.Fatal("trailing path guard weakened")
	}
}
