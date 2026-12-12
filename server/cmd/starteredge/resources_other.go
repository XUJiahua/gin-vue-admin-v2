//go:build !unix

package main

import "context"

// Resource signal observation is available only on the verified Unix command.
func startResourceReporter(context.Context) func() { return func() {} }
