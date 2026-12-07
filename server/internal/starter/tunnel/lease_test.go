package tunnel

import (
	"context"
	"errors"
	"sync/atomic"
	"testing"
	"time"
)

func TestLeaseFailsClosedAfterRevocation(t *testing.T) {
	var calls atomic.Int32
	l, e := NewLease(context.Background(), func(context.Context) error {
		if calls.Add(1) > 1 {
			return errors.New("revoked")
		}
		return nil
	})
	if e != nil {
		t.Fatal(e)
	}
	defer l.Close()
	select {
	case <-l.Context().Done():
		if l.Reason() != "authorization_failed" {
			t.Fatal("finite lease first cause missing")
		}
	case <-time.After(5 * time.Second):
		t.Fatal("revoked lease survived")
	}
}
func TestLeaseDoesNotReviveAfterLateAuthorization(t *testing.T) {
	var calls atomic.Int32
	entered, release := make(chan struct{}), make(chan struct{})
	l, e := NewLease(context.Background(), func(context.Context) error {
		if calls.Add(1) > 1 {
			close(entered)
			<-release
		}
		return nil
	})
	if e != nil {
		t.Fatal(e)
	}
	<-entered
	select {
	case <-l.Context().Done():
	case <-time.After(9 * time.Second):
		t.Fatal("blocked authorization extended lease")
	}
	close(release)
	l.Close()
	if l.Reason() != "lease_expired" {
		t.Fatal("Close/late response replaced first expiry cause")
	}
	if l.Context().Err() == nil {
		t.Fatal("late authorization revived lease")
	}
}
func TestLeaseParentCancellationJoins(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	l, e := NewLease(ctx, func(context.Context) error { return nil })
	if e != nil {
		t.Fatal(e)
	}
	cancel()
	l.Close()
	if l.Reason() != "parent_cancelled" {
		t.Fatal("parent termination cause lost")
	}
	if l.Context().Err() == nil {
		t.Fatal("parent cancellation ignored")
	}
}
