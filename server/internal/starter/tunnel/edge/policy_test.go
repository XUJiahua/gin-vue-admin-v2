package edge

import (
	"context"
	"net"
	"net/netip"
	"strconv"
	"testing"
)

func TestPolicyBoundsAndPinning(t *testing.T) {
	l, e := net.Listen("tcp", "127.0.0.1:0")
	if e != nil {
		t.Fatal(e)
	}
	defer l.Close()
	_, port, _ := net.SplitHostPort(l.Addr().String())
	n, _ := strconv.Atoi(port)
	p, e := NewPolicy([]Rule{{"127.0.0.1/32", "service.internal", []int{n}}}, nil)
	if e != nil {
		t.Fatal(e)
	}
	p.resolve = func(context.Context, string, string) ([]netip.Addr, error) {
		return []netip.Addr{netip.MustParseAddr("127.0.0.1")}, nil
	}
	c, e := p.DialContext(context.Background(), "tcp", net.JoinHostPort("service.internal", port))
	if e != nil {
		t.Fatal(e)
	}
	c.Close()
	if _, e = p.DialContext(context.Background(), "tcp", net.JoinHostPort("other.internal", port)); e == nil {
		t.Fatal("host bypass")
	}
	if _, e = p.DialContext(context.Background(), "udp", l.Addr().String()); e == nil {
		t.Fatal("protocol bypass")
	}
	p.resolve = func(context.Context, string, string) ([]netip.Addr, error) {
		return []netip.Addr{netip.MustParseAddr("127.0.0.1"), netip.MustParseAddr("169.254.169.254")}, nil
	}
	if _, e = p.DialContext(context.Background(), "tcp", net.JoinHostPort("service.internal", port)); e == nil {
		t.Fatal("mixed DNS answer accepted")
	}
}
func TestRemotePolicyOnlyTightens(t *testing.T) {
	remote, _ := NewPolicy([]Rule{{"10.0.0.0/24", "", []int{443}}}, nil)
	local, _ := NewPolicy([]Rule{{"10.0.0.0/8", "", []int{80, 443}}}, remote)
	for _, v := range []struct {
		ip, port string
		ok       bool
	}{{"10.0.0.1", "443", true}, {"10.0.1.1", "443", false}, {"10.0.0.1", "80", false}, {"169.254.169.254", "443", false}, {"100.100.100.200", "443", false}} {
		if local.allowed("target", v.port, netip.MustParseAddr(v.ip)) != v.ok {
			t.Fatalf("unexpected allow for %s", v.ip)
		}
	}
}

func TestMetadataDeniedEvenByBroadLocalRules(t *testing.T) {
	p, e := NewPolicy([]Rule{{"0.0.0.0/0", "", []int{80}}, {"::/0", "", []int{80}}}, nil)
	if e != nil {
		t.Fatal(e)
	}
	for _, s := range []string{"169.254.169.254", "100.100.100.200", "fd00:ec2::254", "168.63.129.16", "::ffff:169.254.169.254"} {
		if p.allowed("metadata", "80", netip.MustParseAddr(s)) {
			t.Fatalf("metadata address allowed: %s", s)
		}
	}
}
