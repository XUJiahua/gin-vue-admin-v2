package buildmeta

import (
	"github.com/gin-gonic/gin"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestPreviewOptInAndBounds(t *testing.T) {
	gin.SetMode(gin.TestMode)
	router := gin.New()
	if err := Register(router, ""); err != nil {
		t.Fatal(err)
	}
	request := httptest.NewRequest("GET", "/__starter/preview", nil)
	w := httptest.NewRecorder()
	router.ServeHTTP(w, request)
	if w.Code != 404 {
		t.Fatal("default must be absent")
	}
	if err := Register(gin.New(), "untrusted"); err == nil {
		t.Fatal("invalid identity accepted")
	}
	BuildID = "11111111-1111-1111-1111-111111111111"
	SourceHash = strings.Repeat("a", 64)
	Revision = strings.Repeat("b", 40)
	AssetManifestHash = strings.Repeat("c", 64)
	defer func() { BuildID = ""; SourceHash = ""; Revision = ""; AssetManifestHash = "" }()
	router = gin.New()
	if err := Register(router, "22222222-2222-2222-2222-222222222222"); err != nil {
		t.Fatal(err)
	}
	w = httptest.NewRecorder()
	router.ServeHTTP(w, request)
	if w.Code != 200 || w.Header().Get("Cache-Control") != "no-store" || strings.Contains(w.Body.String(), "path") || !strings.Contains(w.Body.String(), SourceHash) {
		t.Fatal(w.Body.String())
	}
}
