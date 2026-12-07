//go:build unix

package main

import (
	"context"
	"os"
	"syscall"
	"testing"
	"time"
)

func TestResourceReporterUsesRealSignalAndJoins(t *testing.T) {
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	samples := make(chan resourceSample, 1)
	stop := resourceReporter(ctx, func(sample resourceSample) { samples <- sample })
	defer stop()
	before := time.Now().UnixMilli()
	if err := syscall.Kill(os.Getpid(), syscall.SIGUSR1); err != nil {
		t.Fatal("owned resource signal failed")
	}
	select {
	case sample := <-samples:
		if sample.Status != "resources" || sample.At < before || sample.Goroutines < 1 {
			t.Fatal("finite actual resource sample missing")
		}
	case <-time.After(time.Second):
		t.Fatal("real signal not observed")
	}
	cancel()
	done := make(chan struct{})
	go func() { stop(); stop(); close(done) }()
	select {
	case <-done:
	case <-time.After(time.Second):
		t.Fatal("resource worker failed to join")
	}
}
