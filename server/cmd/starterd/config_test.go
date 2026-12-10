package main

import (
	"encoding/base64"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/identitystore"
	"strings"
	"testing"
)

func TestProductionConfigFailsClosed(t *testing.T) {
	base := map[string]string{"STARTER_PUBLIC_URL": "https://starter.example", "STARTER_DATABASE_DSN": "postgres://app:private@db.example/starter?sslmode=verify-full", "STARTER_JWT_KEY": strings.Repeat("j", 40), "STARTER_OBSERVE_TOKEN": strings.Repeat("o", 40)}
	read := func(over map[string]string) error {
		env := func(k string) string {
			if v, ok := over[k]; ok {
				return v
			}
			return base[k]
		}
		r, e := readConfig(env)
		if e == nil {
			if !r.Server.Starter.HeaderOnly || !r.Server.System.DisableAutoMigrate {
				t.Fatal("unsafe profile")
			}
		}
		return e
	}
	if e := read(nil); e != nil {
		t.Fatal(e)
	}
	for _, override := range []map[string]string{
		{"STARTER_PUBLIC_URL": "http://starter.example"}, {"STARTER_DATABASE_DSN": "postgres://app:private@db.example/starter?sslmode=require"}, {"STARTER_DATABASE_DSN": "postgres://app:private@db.example/starter?sslmode=verify-full&host=127.0.0.1"}, {"STARTER_DATABASE_DSN": "postgres://app:private@db.example/starter?sslmode=verify-full&sslmode=disable"}, {"STARTER_OBSERVE_TOKEN": "short"}, {"STARTER_AUTH_MODE": "unsupported"}, {"STARTER_ALLOW_LOCAL_PASSWORD_LOGIN": "no"}, {"STARTER_LOOPBACK_TEST": "1"}, {"STARTER_TRUSTED_PROXIES": "*"}, {"STARTER_PUBLIC_URL": "https://user:secret@starter.example"}, {"STARTER_PUBLIC_URL": "https://starter.example/"},
	} {
		if e := read(override); e == nil {
			t.Fatalf("accepted unsafe configuration: %v", override)
		} else if strings.Contains(e.Error(), "private") || strings.Contains(e.Error(), strings.Repeat("j", 40)) {
			t.Fatal("secret in validation error")
		}
	}
	if e := read(map[string]string{"STARTER_LOOPBACK_TEST": "1", "STARTER_LISTEN": "127.0.0.1:8080", "STARTER_PUBLIC_URL": "http://127.0.0.1:8080", "STARTER_DATABASE_DSN": "postgres://app:private@127.0.0.1/starter?sslmode=disable"}); e != nil {
		t.Fatal(e)
	}
}

func TestProductionOIDCRequiresExplicitDistinctKeysBeforeDatabase(t *testing.T) {
	base := map[string]string{"STARTER_PUBLIC_URL": "https://starter.example", "STARTER_DATABASE_DSN": "postgres://app:private@db.example/starter?sslmode=verify-full", "STARTER_OBSERVE_TOKEN": strings.Repeat("o", 40), "STARTER_AUTH_MODE": "mixed"}
	read := func() error { _, e := readConfig(func(k string) string { return base[k] }); return e }
	if e := read(); e == nil || !strings.Contains(e.Error(), "STARTER_PROVIDER_SECRET_KEY") {
		t.Fatal("missing provider key must have a clear error")
	}
	base["STARTER_PROVIDER_SECRET_KEY"] = base64.StdEncoding.EncodeToString([]byte(strings.Repeat("p", identitystore.EncryptionKeyBytes)))
	if e := read(); e == nil || !strings.Contains(e.Error(), "STARTER_SESSION_KEY") {
		t.Fatal("missing session key must have a clear error")
	}
	base["STARTER_SESSION_KEY"] = base["STARTER_PROVIDER_SECRET_KEY"]
	if e := read(); e == nil || !strings.Contains(e.Error(), "must differ") {
		t.Fatal("equal keys accepted")
	}
	base["STARTER_SESSION_KEY"] = base64.StdEncoding.EncodeToString([]byte(strings.Repeat("s", identitystore.EncryptionKeyBytes)))
	if e := read(); e != nil {
		t.Fatal(e)
	}
}
