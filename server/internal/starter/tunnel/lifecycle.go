package tunnel

import (
	"errors"
	"sync"
)

var ErrCapacity = errors.New("tunnel device capacity reached")
var ErrDraining = errors.New("tunnel is draining")

type deviceConnection struct {
	generation int64
	sequence   uint64
	close      func()
}

// Connections owns upgraded sockets independently of http.Server.Shutdown.
// No identity is created here: callers must authenticate device credentials
// and load the tenant/site/device/generation binding before attaching a socket.
type Connections struct {
	mu       sync.Mutex
	draining bool
	next     uint64
	devices  map[string]deviceConnection
}

func NewConnections() *Connections { return &Connections{devices: map[string]deviceConnection{}} }
func (c *Connections) Ready() bool { c.mu.Lock(); defer c.mu.Unlock(); return !c.draining }

// Attach refuses duplicates; reconnect must wait for the old socket to leave.
// The returned cleanup compares a connection sequence as well as generation.
func (c *Connections) Attach(deviceID string, generation int64, closeSocket func()) (func(), error) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.draining {
		return nil, ErrDraining
	}
	if deviceID == "" || generation < 1 || closeSocket == nil {
		return nil, errors.New("invalid device connection")
	}
	if _, exists := c.devices[deviceID]; exists || len(c.devices) >= 2 {
		return nil, ErrCapacity
	}
	c.next++
	seq := c.next
	c.devices[deviceID] = deviceConnection{generation, seq, closeSocket}
	return func() {
		c.mu.Lock()
		defer c.mu.Unlock()
		if current, ok := c.devices[deviceID]; ok && current.sequence == seq && current.generation == generation {
			delete(c.devices, deviceID)
		}
	}, nil
}

// Revoke is called after the credential transaction commits. Network teardown
// is deliberately not described as atomic with the database mutation.
func (c *Connections) Revoke(deviceID string, generation int64) {
	c.mu.Lock()
	current, ok := c.devices[deviceID]
	if ok && current.generation == generation {
		delete(c.devices, deviceID)
	} else {
		ok = false
	}
	c.mu.Unlock()
	if ok {
		current.close()
	}
}
func (c *Connections) Drain() {
	c.mu.Lock()
	c.draining = true
	sockets := make([]deviceConnection, 0, len(c.devices))
	for _, v := range c.devices {
		sockets = append(sockets, v)
	}
	c.devices = map[string]deviceConnection{}
	c.mu.Unlock()
	for _, socket := range sockets {
		socket.close()
	}
}
func (c *Connections) Close() { c.Drain() }
