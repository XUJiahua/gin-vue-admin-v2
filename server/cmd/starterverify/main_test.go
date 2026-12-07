package main

import (
	"os"
	"path/filepath"
	"testing"
)

func TestEnvironmentLogsFreshAndUnsafeParents(t *testing.T) {
	home := t.TempDir()
	if err := os.Chmod(home, 0700); err != nil {
		t.Fatal(err)
	}
	first, err := environmentLogs(home)
	if err != nil {
		t.Fatal(err)
	}
	second, err := environmentLogs(home)
	if err != nil || first == second {
		t.Fatalf("new private run required: %v", err)
	}
	for _, path := range []string{filepath.Join(home, "runs"), first, second} {
		info, err := os.Lstat(path)
		if err != nil || info.Mode().Perm() != 0700 {
			t.Fatalf("private mode: %v", err)
		}
	}
	runs := filepath.Join(home, "runs")
	if err := os.Chmod(runs, 0755); err != nil {
		t.Fatal(err)
	}
	if _, err := environmentLogs(home); err == nil {
		t.Fatal("unsafe runs accepted")
	}
	if info, _ := os.Stat(runs); info.Mode().Perm() != 0755 {
		t.Fatal("unsafe state was repaired")
	}
	linked := t.TempDir()
	if err := os.Chmod(linked, 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(home, filepath.Join(linked, "runs")); err != nil {
		t.Fatal(err)
	}
	if _, err := environmentLogs(linked); err == nil {
		t.Fatal("symlink accepted")
	}
}

func TestEnvironmentLogsRejectsSymlinkAncestor(t *testing.T) {
	parent := t.TempDir()
	if err := os.Chmod(parent, 0700); err != nil {
		t.Fatal(err)
	}
	target := filepath.Join(parent, "target")
	if err := os.Mkdir(target, 0700); err != nil {
		t.Fatal(err)
	}
	home := filepath.Join(target, "home")
	if err := os.Mkdir(home, 0700); err != nil {
		t.Fatal(err)
	}
	if err := os.Symlink(target, filepath.Join(parent, "alias")); err != nil {
		t.Fatal(err)
	}
	if _, err := environmentLogs(filepath.Join(parent, "alias", "home")); err == nil {
		t.Fatal("symlink ancestor accepted")
	}
}
