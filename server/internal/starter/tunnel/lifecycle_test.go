package tunnel

import (
	"net"
	"testing"
	"time"
)

func TestLifecycleClosesActualConnectionsAndPreservesNewGeneration(t *testing.T) {
	c := NewConnections()
	if !c.Ready() {
		t.Fatal("not ready")
	}
	old, peer := net.Pipe()
	defer peer.Close()
	remove, e := c.Attach("device", 1, func() { old.Close() })
	if e != nil {
		t.Fatal(e)
	}
	c.Revoke("device", 1)
	peer.SetReadDeadline(time.Now().Add(time.Second))
	if _, e = peer.Read(make([]byte, 1)); e == nil {
		t.Fatal("old socket alive")
	}
	newer, newPeer := net.Pipe()
	defer newPeer.Close()
	_, e = c.Attach("device", 2, func() { newer.Close() })
	if e != nil {
		t.Fatal(e)
	}
	remove()
	c.Revoke("device", 1) // late old cleanup/revocation cannot kill generation 2
	if _, e = c.Attach("device", 2, func() {}); e == nil {
		t.Fatal("new generation was removed by old cleanup")
	}
	c.Drain()
	if c.Ready() {
		t.Fatal("draining still ready")
	}
	newPeer.SetReadDeadline(time.Now().Add(time.Second))
	if _, e = newPeer.Read(make([]byte, 1)); e == nil {
		t.Fatal("new socket survived drain")
	}
	if _, e = c.Attach("other", 1, func() {}); e != ErrDraining {
		t.Fatal("accepted after drain")
	}
	c.Close()
}
func TestDeviceCapacity(t *testing.T) {
	c := NewConnections()
	defer c.Close()
	for _, id := range []string{"one", "two"} {
		if _, e := c.Attach(id, 1, func() {}); e != nil {
			t.Fatal(e)
		}
	}
	if _, e := c.Attach("three", 1, func() {}); e != ErrCapacity {
		t.Fatal("capacity bypass")
	}
}
