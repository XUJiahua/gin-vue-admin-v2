package tunnel

import (
	"context"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/routecontract"
	"github.com/gin-gonic/gin"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestManagementHTTPRejectsHintsAnonymousAndMachineSecrets(t *testing.T) {
	f := setupService(t)
	routes := Routes(f.s, HTTPOptions{})
	if e := routecontract.Validate(routes); e != nil {
		t.Fatal(e)
	}
	engine := gin.New()
	routecontract.Register(engine.Group("/api/starter"), routes)
	request := httptest.NewRequest("POST", "/api/starter/tenants/alpha/tunnel/sites", strings.NewReader(`{"title":"Site","enabled":true}`))
	response := httptest.NewRecorder()
	engine.ServeHTTP(response, request)
	if response.Code != 401 {
		t.Fatal("anonymous management accepted")
	}
	authenticated := gin.New()
	authenticated.Use(func(c *gin.Context) { c.Request = c.Request.WithContext(f.alice); c.Next() })
	routecontract.Register(authenticated.Group("/api/starter"), routes)
	for _, body := range []string{`{"title":"Site","enabled":true,"tenantId":"beta"}`, `{"title":"Site","enabled":true,"ownerId":"forged"}`, `{"title":"Site","title":"duplicate"}`, `{"title":"Site"} {}`} {
		r := httptest.NewRequest("POST", "/api/starter/tenants/alpha/tunnel/sites", strings.NewReader(body))
		w := httptest.NewRecorder()
		authenticated.ServeHTTP(w, r)
		if w.Code != 400 {
			t.Fatal("forged/ambiguous DTO accepted")
		}
	}
	machine := httptest.NewRequest(http.MethodGet, "/api/starter/tenants/alpha/tunnel/sites", nil)
	machine.Header.Set("Authorization", "Bearer fake-machine-secret")
	machine.Header.Set("X-Principal", "gva:forged")
	w := httptest.NewRecorder()
	engine.ServeHTTP(w, machine)
	if w.Code != 401 {
		t.Fatal("machine hints entered management")
	}
	_, e := f.s.ListSites(context.Background(), "alpha", 10, 0)
	if e == nil {
		t.Fatal("missing authenticated route widened service")
	}
}
