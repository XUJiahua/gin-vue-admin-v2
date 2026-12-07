// starteredge is the standalone optional tunnel agent. It needs no control DB.
package main

import (
	"context"
	"encoding/json"
	"errors"
	"flag"
	"fmt"
	"io"
	"os"
	"os/signal"
	"syscall"

	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/tunnel/edge"
)

var revision = "development"

func run(args []string) error {
	if len(args) == 1 && args[0] == "version" {
		return json.NewEncoder(os.Stdout).Encode(map[string]string{"command": "starteredge", "revision": revision, "protocol": "starter-tunnel/1"})
	}
	if len(args) == 0 || (args[0] != "run" && args[0] != "register") {
		return errors.New("usage: starteredge run|register -config /absolute/edge.json [-enrollment-file /private/enrollment.json]; starteredge version")
	}
	mode := args[0]
	fs := flag.NewFlagSet("starteredge", flag.ContinueOnError)
	fs.SetOutput(io.Discard)
	path := fs.String("config", "", "configuration path")
	material := fs.String("enrollment-file", "", "private one-time enrollment material")
	if e := fs.Parse(args[1:]); e != nil {
		return errors.New("invalid edge command options")
	}
	if *path == "" || fs.NArg() != 0 || mode == "register" && *material == "" || mode == "run" && *material != "" {
		return errors.New("invalid edge command options")
	}
	cfg, e := edge.LoadConfig(*path)
	if e != nil {
		return e
	}
	ctx, cancel := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer cancel()
	if mode == "register" {
		if e = edge.Register(ctx, cfg, *material); e != nil {
			return e
		}
		return json.NewEncoder(os.Stdout).Encode(map[string]string{"status": "registered", "credential": "stored privately"})
	}
	stopResources := startResourceReporter(ctx)
	defer stopResources()
	return edge.RunObserved(ctx, cfg, func(event edge.StatusEvent) { _ = json.NewEncoder(os.Stdout).Encode(event) })
}
func main() {
	if e := run(os.Args[1:]); e != nil {
		fmt.Fprintln(os.Stderr, e.Error())
		os.Exit(1)
	}
}
