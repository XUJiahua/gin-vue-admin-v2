package tunnel

import (
 "context"
 "testing"
 "time"
)

// A browser imports independent CSS/JS concurrently. The ninth request already
// owns a global request token: it must wait for a short per-edge burst rather
// than permanently fail a module import. Eight forwarding slots stay the limit.
func TestEdgeBurstWaitsWithinExistingGlobalRequestBudget(t *testing.T) {
 m := &Module{root: context.Background(), requests: map[uint64]activeRequest{}, perSite: map[string]int{}}
 app := Application{ID: "app-a", SiteID: "site-a", Version: 1}
 agent := AgentIdentity{AgentID: "agent-a", Generation: 1}
 releases := []func(){}
 defer func(){for _, release := range releases {release()}}()
 for i:=0;i<8;i++ {release,e:=m.watch(context.Background(),app,agent,func(){});if e!=nil {t.Fatal(e)};releases=append(releases,release)}
 type outcome struct {release func();err error}; result:=make(chan outcome,1)
 ctx,cancel:=context.WithTimeout(context.Background(),time.Second);defer cancel()
 go func(){release,e:=m.watch(ctx,app,agent,func(){});result<-outcome{release,e}}()
 select {case got:=<-result:if got.release!=nil {got.release()};t.Fatalf("ninth burst request did not wait: %v",got.err);case <-time.After(30*time.Millisecond):}
 // One saturated edge must not prevent another edge from making progress.
 other:=app;other.SiteID="site-b"
 release,e:=m.watch(context.Background(),other,agent,func(){});if e!=nil {t.Fatal(e)};release()
 releases[0]()
 select {case got:=<-result:if got.err!=nil {t.Fatal(got.err)};got.release();case <-ctx.Done():t.Fatal("freed edge slot not admitted")}
 m.mu.Lock();defer m.mu.Unlock();if m.perSite[app.SiteID]!=7 {t.Fatal("forwarding slot accounting changed")}
}
