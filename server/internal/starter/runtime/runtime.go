// Package runtime composes the independent Starter HTTP application.
package runtime

import (
	"context"
	"crypto/x509"
	"encoding/base64"
	"fmt"
	"github.com/flipped-aurora/gin-vue-admin/server/config"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/externalauth"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/localauth"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/migrate"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/modules"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/routecontract"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/runtimehttp"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/tunnel"
	"github.com/flipped-aurora/gin-vue-admin/server/internal/starter/webui"
	"github.com/gin-gonic/gin"
	"go.uber.org/zap"
	"gorm.io/gorm"
	"io"
	"net"
	"net/http"
	"os"
	"time"
)

type Runtime struct {
	DB       *gorm.DB
	Config   config.Server
	Log      *zap.Logger
	Local    *localauth.Service
	Tunnel   *tunnel.Module
	External *externalauth.Service
}

// New preserves the original engine-only API for the base product. Enabled
// tunnel deployments must own its outer handler and shutdown lifecycle.
func New(db *gorm.DB, cfg config.Server, log *zap.Logger) (*gin.Engine, error) {
	if cfg.Starter.Tunnel.Enabled {
		return nil, fmt.Errorf("enabled tunnel requires lifecycle-aware NewApplication")
	}
	app, e := NewApplication(db, cfg, log)
	if e != nil {
		return nil, e
	}
	return app.Engine, nil
}

type Application struct {
	Engine  *gin.Engine
	Handler http.Handler
	module  *tunnel.Module
}

func (a *Application) ConfigureServer(server *http.Server) {
	if a.module == nil {
		return
	}
	previous := server.ConnContext
	server.ConnContext = func(ctx context.Context, conn net.Conn) context.Context {
		if previous != nil {
			ctx = previous(ctx, conn)
		}
		return tunnel.ConnectionContext(ctx, conn)
	}
}
func (a *Application) Drain() {
	if a.module != nil {
		a.module.Drain()
	}
}
func (a *Application) Close(ctx context.Context) error {
	if a.module != nil {
		return a.module.Close(ctx)
	}
	return nil
}

func NewApplication(db *gorm.DB, cfg config.Server, log *zap.Logger) (*Application, error) {
	if cfg.Starter.Tunnel.Enabled {
		if !cfg.Starter.Projects || cfg.System.RouterPrefix != "/api" || len(cfg.Starter.OIDC.Providers) == 0 || cfg.Starter.OIDC.PublicBaseURL != cfg.Starter.Tunnel.ConsoleURL+"/api" {
			return nil, fmt.Errorf("tunnel requires projects, /api and matching control OIDC public base")
		}
		if e := tunnel.ValidateTopology(cfg.Starter.Tunnel.ConsoleURL, cfg.Starter.Tunnel.ApplicationHosts); e != nil {
			return nil, e
		}
		if e := tunnel.CheckSchema(context.Background(), db); e != nil {
			return nil, e
		}
	}

	if err := migrate.Check(context.Background(), db); err != nil {
		return nil, err
	}
	r := &Runtime{DB: db, Config: cfg, Log: log, Local: localauth.New(db, cfg.JWT.SigningKey, cfg.JWT.Issuer)}
	r.Local.ReadCookies = !cfg.Starter.HeaderOnly
	var gatewayKey []byte
	var roots *x509.CertPool
	if cfg.Starter.Tunnel.Enabled {
		var e error
		gatewayKey, e = base64.StdEncoding.DecodeString(os.Getenv("STARTER_TUNNEL_SESSION_KEY"))
		if e != nil || len(gatewayKey) != 32 {
			return nil, fmt.Errorf("tunnel session key must contain base64 of32 bytes")
		}
		if cfg.Starter.Tunnel.UpstreamCAFile != "" {
			f, e := os.Open(cfg.Starter.Tunnel.UpstreamCAFile)
			if e != nil {
				return nil, fmt.Errorf("tunnel upstream CA unavailable")
			}
			data, e := io.ReadAll(io.LimitReader(f, 1048577))
			f.Close()
			roots = x509.NewCertPool()
			if e != nil || len(data) > 1048576 || !roots.AppendCertsFromPEM(data) {
				return nil, fmt.Errorf("invalid tunnel upstream CA")
			}
		}
	}
	auth, e := r.starterOIDC()
	if e != nil {
		return nil, fmt.Errorf("starter OIDC initialization failed")
	}
	r.External = auth
	if cfg.Starter.Tunnel.Enabled {
		boundary, e := newGatewayAuthentication(auth, r.Local, gatewayKey)
		if e != nil {
			return nil, e
		}
		r.Tunnel, e = tunnel.NewModule(context.Background(), db, tunnel.ModuleOptions{Observe: func(event tunnel.ModuleEvent) {
			if log != nil {
				log.Info("tunnel_event", zap.Time("at", event.At), zap.String("kind", event.Kind), zap.String("reason", event.Reason), zap.String("agent_id", event.AgentID), zap.Int64("generation", event.Generation), zap.Uint64("connection", event.Connection), zap.String("request_id", event.RequestID), zap.String("proxy_error_class", event.ProxyErrorClass), zap.String("request_context", event.RequestContextState), zap.String("root_context", event.RootContextState), zap.String("lease_state", event.LeaseState), zap.String("lease_reason", event.LeaseReason), zap.String("transport_operation", event.TransportOperation), zap.String("session_context", event.SessionContextState), zap.String("stream_context", event.StreamContextState), zap.String("connection_error_class", event.ConnectionErrorClass), zap.String("authorization_context", event.ContextState), zap.Float64("reference_ms", event.Authorization.ReferenceMS), zap.Float64("verification_ms", event.Authorization.VerificationMS), zap.Float64("decision_ms", event.Authorization.DecisionMS), zap.Int("provider_status", event.ProviderStatus), zap.Uint32("provider_protocol_code", event.ProviderProtocolCode), zap.String("provider_protocol", event.ProviderProtocol), zap.Bool("provider_reused", event.ProviderReused), zap.Bool("provider_idle", event.ProviderIdle), zap.Int32("provider_connections", event.ProviderConnections))
			}
		}, ConsoleURL: cfg.Starter.Tunnel.ConsoleURL, ApplicationHosts: cfg.Starter.Tunnel.ApplicationHosts, UpstreamRoots: roots, Capture: boundary.Capture, Verify: boundary.Verify})
		if e != nil {
			return nil, e
		}
	}
	success := false
	defer func() {
		if !success && r.Tunnel != nil {
			ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
			defer cancel()
			r.Tunnel.Close(ctx)
		}
	}()
	engine := gin.New()
	engine.NoRoute(func(c *gin.Context) { c.AbortWithStatus(404) })
	if err := engine.SetTrustedProxies(cfg.Starter.TrustedProxies); err != nil {
		return nil, err
	}
	engine.Use(gin.CustomRecoveryWithWriter(io.Discard, func(c *gin.Context, _ any) { c.AbortWithStatusJSON(500, gin.H{"code": 500, "msg": "request failed"}) }))
	var observer *runtimehttp.Observer
	if cfg.Starter.Operations {
		var err error
		observer, err = runtimehttp.New(os.Getenv(cfg.Starter.ObserveTokenEnv), log)
		if err != nil {
			return nil, err
		}
		engine.Use(observer.Middleware())
	}
	routes, err := modules.Routes(db, cfg.Starter.Modules)
	if err != nil {
		return nil, err
	}
	if r.Tunnel != nil {
		routes = append(routes, r.Tunnel.ManagementRoutes()...)
		if e := routecontract.Validate(routes); e != nil {
			return nil, e
		}
	}
	public := engine.Group(cfg.System.RouterPrefix)
	public.GET("/health", func(c *gin.Context) { c.JSON(http.StatusOK, "ok") })
	cp := cfg.Captcha
	r.Local.Register(public.Group("/base"), localauth.CaptchaConfig{Threshold: cp.OpenCaptcha, TTLSeconds: cp.OpenCaptchaTimeOut, Length: cp.KeyLong, Width: cp.ImgWidth, Height: cp.ImgHeight})
	r.registerStarter(engine, routes)
	if err := routecontract.CheckRegistered(engine, cfg.System.RouterPrefix+"/starter", routes); err != nil {
		return nil, err
	}
	if observer != nil {
		observer.Register(engine, r.starterReady)
	}
	if cfg.Starter.WebUI {
		static, err := webui.Routes()
		if err != nil {
			return nil, err
		}
		webui.Register(engine, static)
	}
	app := &Application{Engine: engine, Handler: engine, module: r.Tunnel}
	if r.Tunnel != nil {
		handler, e := r.Tunnel.Handler(engine)
		if e != nil {
			return nil, e
		}
		app.Handler = handler
	}
	success = true
	return app, nil
}
