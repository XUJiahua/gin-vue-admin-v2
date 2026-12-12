//go:build unix

package main

import (
	"context"
	"encoding/json"
	"os"
	"os/signal"
	"runtime"
	"sync"
	"syscall"
	"time"
)

type resourceSample struct {
	Status     string `json:"status"`
	At         int64  `json:"at"`
	Goroutines int    `json:"goroutines"`
}

// One coalescing signal and one joined worker, only for the explicit run command.
// Never emits a stack, address, configuration, credential or identity field.
func resourceReporter(parent context.Context, emit func(resourceSample)) func() {
	ctx, cancel := context.WithCancel(parent)
	requests := make(chan os.Signal, 1)
	signal.Notify(requests, syscall.SIGUSR1)
	done := make(chan struct{})
	go func() {
		defer close(done)
		for {
			select {
			case <-ctx.Done():
				return
			case <-requests:
				if ctx.Err() == nil {
					emit(resourceSample{Status: "resources", At: time.Now().UnixMilli(), Goroutines: runtime.NumGoroutine()})
				}
			}
		}
	}()
	var once sync.Once
	return func() { once.Do(func() { signal.Stop(requests); cancel(); <-done }) }
}
func startResourceReporter(ctx context.Context) func() {
	return resourceReporter(ctx, func(sample resourceSample) { _ = json.NewEncoder(os.Stdout).Encode(sample) })
}
