# 009 execution ledger

Status: IN PROGRESS; no overall acceptance yet.

## M0 initial checks (baseline HEAD 867f41b2029b1178b19e9296257160c415921213)

- `git rev-parse HEAD`: exit 0, exact baseline.
- `git diff --stat 867f41b2029b1178b19e9296257160c415921213..HEAD`: exit 0, empty.
- `git status --short`: exit 0, only untracked contract.
- `git branch --show-current`: exit 0, feat/starter-tunnel-module.
- `git fetch origin main`: exit 0; origin/main remains exact baseline.
- Source `git rev-parse HEAD`: exit 0, exact 405d6e542a67555f04196eacc0b1cab51480a813.
- `go version`: exit 0, default 1.25.7 (unsuitable); `node --version`: exit 0, v24.22.0.
- `df -h . /dev/shm`: exit 0, root ~9.6 GiB available; guard not modified.
- Read repository rules, required Starter docs and source OIDC/dependency docs.
- Initial permissions/catalog.go lookup failed (file absent); use actual access catalog instead.
- Contract reviewed against full task message: baseline/source/scope/32 AC/stages/resources match.
- Operator supplied dedicated resources via parent message; runtime/toolchain checks pending.

## Independent acceptance status

- TN01: NOT VERIFIED.
- TN02: NOT VERIFIED.
- TN03: NOT VERIFIED.
- TN04: NOT VERIFIED.
- TN05: NOT VERIFIED.
- TN06: NOT VERIFIED.
- TN07: NOT VERIFIED.
- TN08: NOT VERIFIED.
- TN09: NOT VERIFIED.
- TN10: NOT VERIFIED.
- TN11: NOT VERIFIED.
- TN12: NOT VERIFIED.
- TN13: NOT VERIFIED.
- TN14: NOT VERIFIED.
- TN15: NOT VERIFIED.
- TN16: NOT VERIFIED.
- TN17: NOT VERIFIED.
- TN18: NOT VERIFIED.
- TN19: NOT VERIFIED.
- TN20: NOT VERIFIED.
- TN21: NOT VERIFIED.
- TN22: NOT VERIFIED.
- TN23: NOT VERIFIED.
- TN24: NOT VERIFIED.
- TN25: NOT VERIFIED.
- TN26: NOT VERIFIED.
- TN27: NOT VERIFIED.
- TN28: NOT VERIFIED.
- TN29: NOT VERIFIED.
- TN30: NOT VERIFIED.
- TN31: NOT VERIFIED.
- TN32: NOT VERIFIED.

## Evidence rules

All entries identify tested source. Dirty protocol experiments are separate from
committed acceptance. No skipped PG, fake IdP, loopback topology, screenshot,
or previous build result substitutes for the required dedicated real tests.
No CI runs, PR, build artifacts or cleanup actions yet.

## M0 toolchain follow-up

- Toolchain declarations commit b9b1d39b, no Go test pass claim.
- `node --check scripts/preview-setup.mjs`: exit 0.
- `git diff --check` before toolchain commit: exit 0.
- Official module-proxy metadata investigation: exit 0; exact directives in DECISIONS.
- Official Go1.27.2 bootstrap uses task modcache/cache/tmp, session 83384; still downloading.
- Parent superseded its own Go1.26.10 attempt; evidence remains private in state.
- `node --test scripts/preview.test.mjs`: exit 0, 36/36, no skips. Tested b9b1d39b
  with dirty advanced/edge files not read by this suite; this is runner unit evidence only.
- Original remotedialer copy: 23/23 file SHA256 identical to source. See versioned
  contracts/advanced/remotedialer-provenance.json. Not protocol evidence.
- New advanced/edge/WSS/lease Go tests have NOT RUN yet. No SSO/network isolation evidence.

## M0 transport foundation checkpoint — NOT ACCEPTED

- Official direct Go1.27.2 archive attempt: curl exit 28 after 118811 ms,
  1019517 of 70590635 bytes. Private toolchains/attempt2.json records URLs, HTTP,
  partial size/hash and installed=false. Partial archive retained; not unpacked.
- Module zip attempt was superseded using exact pidfd identity and exit 130.
  It was not a compiler/test failure.
- Official SHA metadata retrieval is pending; no archive verification claimed.
- `python3 scripts/verify-tunnel-provenance.py`: exit 0, 23 exact files.
- `git diff --cached --check`: exit 2, only preserved original third-party
  LICENSE line178 blank EOF. This intentional upstream byte is not removed;
  it is included in the exact source SHA receipt. Other source diff check is separate.
- Go tests, Go baseline/race/vet, real WSS, dual Keycloak, Docker isolation and
  all integrated acceptance gates have NOT RUN; toolchain download is an environment failure.
- No database migration, container/network/Dataset, runtime route or worker was
  started by this checkpoint. No PR/CI/Ready/merge/deploy action.
- Parent notified of exact environment failure and requested dedicated toolchain
  download handling. All TN01–TN32 remain NOT VERIFIED.

## Fixed foundation Source 395662595c41054bd8eab9b4f6f2a3f5e75d83f9

- `node --test scripts/preview.test.mjs`: exit 0, 36/36, no skip, rerun on this
  exact clean HEAD (session77055); unit evidence only, no product Build.
- `python3 scripts/verify-tunnel-provenance.py`: exit 0, 23/23 SHA verification.
- `git status --short`: exit 0, clean at the time of these checks.
- `git diff --check HEAD^ HEAD -- . ':!server/third_party/remotedialer'`: exit 0.
- Source proxy/Starter Origin protocol comparison completed; incompatible source
  rewrite identified and adaptation recorded in DECISIONS.
- Subsequent documentation-only checkpoint does not relabel these source results.

## Further M0 investigation

- Official Go release JSON retrieval completed exit0: target version/platform
  size70590635 and SHA256ecbadb99091a3f46e31f5f934b068b1864eafa7995211b39eaddf76996045fe5.
  Private toolchains/go1.27.2-official-release.json retains metadata source.
- Independent official dl.google.com `.sha256` retrieval: curl exit0; same
  expected hash. Partial archive remains incomplete, not verified or installed.
- Parent now owns archive retrieval. Worker has no archive/modulezip download running.
- Read-only lookup runtime/oidc.go and startup wildcard were absent; corrected to
  actual runtime/starter_oidc.go and cmd/starterd/config.go using rg (exit0).
- Added explicit metadata IPv6/cloud-wire deny cases to the local ACL. Go tests
  still NOT RUN pending operator toolchain. Source runtime remains unmodified.

## Go1.27.2 initial verified packages — Source 55eba84f

- Operator toolchain `go version`: exit0, go1.27.2 linux/amd64.
- Broad `go mod tidy` attempt intentionally superseded by exact task PID1460896
  pidfd SIGINT; session43726 exit130, no source mutation. Slow official module
  retrieval deferred to operator file proxy; Go checksum/sumdb stay enabled.
- `go test -race -count=1 ./internal/starter/advanced ./internal/starter/tunnel`:
  session38453 exit0, advanced1.017s and tunnel11.020s. Clean Source55eba84f.
  This covers finite declarations, strict JSON, target validation, lease failures/late
  replies, real net.Pipe lifecycle/generation/capacity. No edge WSS package in this command.
- `python3 scripts/verify-tunnel-provenance.py` on same HEAD: exit0.
- Edge/nested remotedialer, baseline/PG/OIDC/isolation and all product gates pending.
- Parent accelerates official modules in a separate file GOPROXY; Worker is not
  prepopulating that proxy or performing parallel zip downloads.
- Dual-Starter cookie naming collision investigated using actual session.go and
  source auth.go/proxy.go; required runtime profile difference recorded.

## Public Host/Origin and private SNI protocol implementation

Added an unregistered internal proxy handler and real TLS upstream tests; it
separates fixed upstream TLS name from configured public HTTP Host, preserves
public Origin, drops forwarded/identity/control credentials and reserved
control/gateway session+flow cookies, preserves edge session+flow cookies,
and strips response Cookie Domain/blocks reserved Set-Cookie. Transports are
per request with keepalive disabled, request-context socket closure and no
environment proxy. This is not a running gateway or trusted session adapter.
The new test commit must be tested before any protocol pass claim.

## Source439ec8bf protocol race result

`go test -race -count=1 ./internal/starter/advanced ./internal/starter/tunnel`
session97802 exit0, advanced1.051s/tunnel11.455s. Real private-CA TLS HTTP
upstream confirms public Host/Origin and private SNI, wrong certificate rejection,
reserved session/flow filtering and edge cookie preservation. No WSS/SSO/isolation
or runtime assembly coverage is inferred.

Control profile checkpoint adds trusted finite Options.ControlCookies, fixed
session+flow names and profile-domain hashes, inactive-cookie cleanup and
recognized inactive external credentials that deny local fallback. Existing
standard names/hashes stay compatible; newly reserved inactive names deliberately
reject authentication instead of acting as ignored hints. Fake-IdP profile tests
are authored but NOT RUN. Offline reset command/test is the next required step
before profile switching is operationally supported; no startup deletes.

## Source c291b3bd nested transport verification

- With official task file GOPROXY and unchanged sumdb/checksums:
  nested `go mod download`: exit0; `go test -race -count=1 ./...`: session26542
  exit0, remotedialer1.124s, metrics has no test files. Source transport receipt
  remains exactly 23/23; root reset implementation edits were not read by nested tests.
- Nested `go vet ./...` launched session22863, result pending at this entry.
- WSS edge/root MVS and full Starter gates remain pending.
- Offline profile reset command/service/actual CLI and transactional tests authored,
  not yet run. Deployment switching instructions added in tunnel.md as draft.

## First real WSS result and finalized graph

- Original slow official fallback edge attempt session94733 superseded by exact
  pidfd identity PID1551029, exit130; private worker-edge-attempt1.json retained.
- Source05bafd14 + Go-generated dirty dependency files: `go test -mod=mod -race
  -count=1 ./internal/starter/tunnel/edge` session36624 exit0, edge1.199s.
  Real TLS/WSS broker/Agent/HTTP POST-body-query-status-header/cancellation and
  wrong-CA test; not real isolated LAN, business identity, Keycloak or long WS/SSE.
- Nested `go vet ./...` session22863 exit0. Preserved source SHA unchanged.
- Root `go mod tidy` session93564 exit0, generated dependency graph/checksums.
  Used task file proxy plus goproxy.cn plus official fallback; default Go signed
  sumdb remained enabled. No metadata/directive/checksum edits to bypass failure.
- This next dependency commit becomes the fixed source for repeat edge+baseline
  Go/race/auth/reset tests. Previous dirty experiment does not certify that HEAD.

## Full fixed Go/PG baseline Source25e6cfbfd5ae4f2e9800dd008f1300400f2e042d

Command: `go test -race -count=1 ./internal/starter/... ./cmd/starterctl
./cmd/starterd ./cmd/starterdev`; session71219 exit0, 104.12 seconds.
Task Go1.27.2/private caches; dedicated race DSN read privately into environment.
39 package results including packages with no test files; no failed tests.
Includes real WSS protocol, PG Guard/snapshot tests, fake-IdP profile/session/flow
rename rejection, reset both profiles/new login/audit rollback, actual offline
CLI and existing Starter suites. No Keycloak/browser/LAN/production acceptance
or full verify claimed. Private evidence:
`worker-go-evidence/baseline-25e6cfbfd5ae-1796654523/summary.json`, raw hash
`1e376c4bd05815cd89212bec67550ee2c4ed13b208bc2a4b0af0598c89dc6844`.

## Read-only verification interface investigation

- fresh-application --help exit0: --out. fresh-runtime --help exit0: --fixture,
  optional --pg-container/--pg-port/--web-port. evolution --help exit0:
  optional --target-commit. dependencies --help exit0: --report-dir required.
- delivery script DOES NOT implement --help. Attempt without preview home exit1
  at import; attempt with task preview env exit1 at missing release manifest.
  The latter created its private empty report directory, no Dataset/network or
  container allocation (main reads artifact before linked/allocate). Retained;
  these failures are not delivery product results. Use actual source env
  STARTER_RELEASE_DIR with a fixed artifact when running later.
- Corrected absent testutil/database.go lookup to actual testutil/db.go; it
  creates/drops per-test PG schemas using the dedicated DSN, no shared Dataset.
- No 005 bridge implementation was written. Parent's narrowly scoped exception
  for existing 005 host-network baseline paths is recorded in DECISIONS. New
  tunnel isolation remains bridge/internal and is still NOT VERIFIED.

## Contract exception checkpoint

Parent's only concurrent edit was plans/009-starter-tunnel-module.md, adding the
limited existing-005 host-network exception; reviewed and included. Contract
SHA256 `8c7281e2c9e211d4d1f1835981c4ea065acaf487913c35579683e459e829b450`; old source/contract evidence retained.
M1 schema/permission refinement recorded before business implementation.
No 005 network code or new tunnel host-network switch was added.

## M1 schema checkpoint (tests pending at commit)

Added append-only six-table schema, models, finite permissions, optional read-only
schema/grant/index checks, explicit optional PG grants and real constraint tests.
All pre-existing migration SQL compared byte-for-byte with baseline867f41b: unchanged.
No runtime enablement, migration execution in HTTP/startup, automatic seeds or
production resource action. Next fixed-head commands run tunnel+migrate with
both dedicated PostgreSQL and disposable SQLite. Full M1 CRUD is still pending.

## 0671 schema result and subsequent review fix (not yet tested)

Source0671b9aae713dd76feeb29057b3c194329715abb:
- tunnel+migrate race on dedicated PostgreSQL exit0/13.71s; private
  schema-postgres-0671b9aae713-1796655177, raw SHA
  51e490ee0c2bae73ed2757dc74a2f14cc8220cb9956e5d6a70b30981dd0443fc.
- same command SQLite exit0/13.07s; schema-sqlite-0671b9aae713-1796655190,
  raw SHA6529d15d16213adcac27601bd74ded7098b5edce66d067138bac5373b870db5d.
These results do not certify the subsequent stricter catalog/DML implementation.
Parent review fix and independent minimum-grants runner/tests are now authored,
not yet executed. Startup still does not mutate tables or expand default grants.
Remote postgres:17 registry manifest inspection exit0 returned pinned digest97fb...;
no dedicated grants container/network has been created yet at this checkpoint.

## Source82980464 strict shape results and independent fixture failure

- tunnel+migrate race PostgreSQL exit0/14.74s, raw3bb8df546321c9c4ff7e293853ff3945e9659e7ade3739c595fa040b95483b68;
  SQLite exit0/15.65s raw958776d0b704bbc99e644cd3b9404a8b4c215796e16056dab71f9fc2a6aa1ec2.
  Both explicitly skip new TestPostgresRequiredDMLGrants, requiring its independent fixture.
- Independent grants script session43128 exit1 in IMAGE phase: pinned97fb registry
  verified, docker pull180s timeout, testExit=null. Original cleanup container
  intent probe marked failed because Docker emitted lowercase `error: no such
  object`; network not-created. Original failure not overwritten.
- Follow-up exact nonce selectors both exit1/exact absence true, and recorded
  commands prove no network-create/docker-run executed. Private cleanup-followup.json
  under grants-829804641506-1796655983827916493 records no resources created.
- Parent supplied official existing PG17.12 receipt; three copied public raw
  JSON SHA match index58b1ad/child9d4105/config41d7a9. Script image/intent/source
  fixes now require a fresh fixed-source run. No repeated97fb pull.
- M0 readbuffer hard-budget incompatibility reported and parent approved a
  bounded patch. No threshold changed and no buffer/capacity acceptance claimed.

## Minimum grants attempt2 — Sourcee79349b9

Runner exit1 before Go, testExit=null. Official58b remote index and frozen
child/config/13 RootFS/8 public config fields matched; reused exact image, no
pull. Actual owned Docker internal bridge returned Ports5432=null while the
container was running; TypeError occurred before host readiness/Go. This is
a fixture-network failure, not a grants test result. Exact container
8b5f631c98d3a4776009cf046fb9541bab020c81c3c15ccdc442362df8ac940c
and network13257cc9a0ea215da323c84f4a9e20c935dfcb37c2a0fb987a140fb19c89ece6
were both removed in finally. Raw failure retained under
grants-e79349b9-1796656684038808288. Fix only this PG unit fixture to an owned
bounded ordinary bridge with actual loopback publishing; it remains separate
from TN08 edge isolation. Explicit port-shape checks replace accidental TypeError.
No host-network fallback or race DB reuse.

## Source744d0b18627ed3bf4283d55f4e5a4dc88476b5ae real minimum-role proof

Independent grants runner session6273 exit0; Go testExit0, eight real-role
subcases pass with no skip: exact minimum allowed, missing INSERT/UPDATE on
resources and DELETE on each ephemeral family rejected, read-only rejected,
resource physical DELETE absent, preflight did not write data. PG server170012,
remote58b index/child/config and13RootFS identity verified; exact existing pin
used without pull. Evidence `grants-744d0b18-1796656896430856253`, rawSHA
94fe96b543d4405113a2b3f7da165bc1cddfacf48929b182ce983021835948d3. Exact owned container01904be05e1f820397b243d07b847baff8c0b5333df133b4c885e39100469e60
and network205df68868f8fc13f0f5e3a63206d19ec608f0d8ea1e739886c161647dafbf6d
removed in finally. This is minimum CheckSchema preflight proof, not full
production runtime startup/restore or TN08 topology.

Bounded transport design is separately frozen BEFORE any wire/credit edits in
009-BOUNDED-TRANSPORT.md, including exact original hashes,1MiB allocation, fixed
queues/workers/version and required real tests. Implementation/hash-after/results
remain pending. Original23 transport files still unmodified at this checkpoint.

## Bounded transport implementation checkpoint — NOT TESTED

Implemented only the separately frozen profile: fixed ring/window/frame/control
bounds, one32-slot writer with deadline ownership, nonblocking/coalesced controls,
5s frame watchdog, fixed protocol handshake,8-stream admission, scoped callback
join and cancellation. Added real WSS/large-stream/deadline/cancel tests, retaining
original1000 heartbeat/data and32MiB raw deadline workload with cleanup additions.
Root edge handshake/ACL socket bounds are adapted. No full transport/runtime
capacity, WSS regression or new protocol success is claimed before Go execution.

Original23 source receipt remains immutable:13 files unchanged,10 explicitly
patched,5 new patch files. New before/after/reason overlay is separate. LICENSE,
README, original PATCHES, go.mod and go.sum stay byte-identical.
`python3 scripts/verify-tunnel-provenance.py` exit0 verifies that exact tree and
reports counts honestly; gofmt/diff syntax checks exit0. Next fixed-source
command is nested `go test -race -count=1 ./...` then root edge tests; failures
and uncovered windows remain separate. M1 business CRUD/API/UI still pending.

## Bounded nested attempt1 Source72d948f9

`go test -json -race -count=1 -timeout=180s ./...` exit1/0.19s, compile
only: retained parseAddress still needs errors import. No tests executed.
Private bounded-nested-72d948f9ec50-1796659525419348655, rawSHA
3734535fb2a19b8682bff4e51b58bf5f18529987e44b1abe7ef9c8c09a52c64b.
Restore that import and update only session.go overlay after hash; source
baseline/metadata and all original race assertions unchanged. New fixed run
required, no protocol/latency/capacity result claimed.

## Bounded nested attempt2 Source939b8865 and minimized writer repro

Nested race exit1/13.17s: six failed cases, fifteen passed test/subcases; no
reported race warning. Private bounded-nested-939b886510ae-1796659593244891560,
rawSHA d546375a02712ced0ba3b2d2eea38fcd04b9b37c04a70dbd5cdfa00801bd9c6b.
The two-case writer regression command, -race -count=10 -timeout=60s, failed
all20 executions at the same source (writer-repro-939b886510ae-1796659745638778639,
rawSHA263751ae0aac07d8335abf6344e13bc011c46a00db3181386dda23c96c46b8c8).
Success completion canceled its internal context before publishing the result;
submit could report context canceled for a completed write. Publish first and
prefer an available completed result on cleanup signals. No limit/deadline or
original test assertion changed. Fixed-source regression pending. Ring deadline
assertion mismatch remains a separate diagnosis; other failures not presumed fixed.

## Writer fix Source6fbcf9a7 exact regression

The identical two-case -race -count=10 command exit0/4.25s, all20 executions
passed. Private writer-regression-6fbcf9a7fa02-1796659921763768556, rawSHA
43d899255090a5fdf410ba5a9f00252be764934f1b16311c717c18eb7dd9bba5.
Separate ring test assertion now checks os.ErrDeadlineExceeded, the existing
net.Conn-compatible deadline sentinel returned by the production read buffer;
no production timeout changed. Full nested tests at the next source remain pending.

## Source6784afa3 nested race and socket diagnosis

Nested command -race -count=1 -timeout=180s ./... exit1/90.16s; only
TestStarterSlowStreamOtherStreamAnd32MiBStreamingUpload failed80s deadline;
20 other test/subcases pass. rawSHA
f498fbdbecd63fda11efe9971ebe37f3ea5bb20ebec5f74fa58b9d342d28a00c,
private bounded-nested-6784afa3fd4c-1796659956293494624. Not a transport pass.
Pure private direct TLS/TCP experiment (no product mux) reproduced8KiB kernel
window throughput:1MiB failed12s at983040 receive bytes. Asymmetric receive32KiB,
send8KiB sent and received1MiB/42ms, experimentSHA
0ac61f5170011c4fe0181ae06ff84fe6afac4a0b3a3ad624d9549525f2f69262,
state/socket-throughput-proof-asymmetric.json. This evidence only diagnoses socket
allocation. Recorded redistribution within unchanged1MiB budget before code edit;
no sysctl/test timeout/global memory/latency threshold changes.

## Bounded transport fixed Source583fce64

Nested race -count=1 -timeout=180s ./... exit0/15.42s;21 passed test/subcases,
no skips. Legal32MiB upload7.34s,1211 cumulative acknowledgements,
peakWindow131072/ring131072 bytes. RawSHA
86227e3b4aef193ac8315c6892ee3b0f5c9b559ce5d3e6b4a83873c6770df494,
private bounded-nested-583fce64df30-1796660192126914104. Nested vet exit0/0.27s.
Root advanced+tunnel/... PG race exit0/14.22s, rawSHA
e199d3b5c176b1b0e8ec0099d7e25d6b172d2efa7783477613bba501ae38e70a,
bounded-root-583fce64df30-1796660225392112150. Dedicated minimum-grants test
explicitly skipped here; its older independent744d proof is not relabeled.
Source was clean/unchanged for all three commands. Linux buffers actually
64KiB receive/16KiB send; no unverified cross-platform accounting claimed.
This is finite transport proof, not Keycloak/TN08/whole-runtime capacity acceptance.

## M1 business service implementation checkpoint — pending tests

Added finite site/agent/application services, one authorization Decision for all
required keys and parent+child scopes before pagination, server-assigned owner/
tenant, immutable ancestry, parent-first locks, versions, soft delete and shared
transaction audit. Site delete rejects surviving children. Approved agent creation
is separate from credential issuance; versioned rotate invalidates old generation
and issues one120s hashed enrollment. Machine registration consumes exactly once,
creates a distinct hashed credential and audit atomically; DB binding is authoritative.
Postcommit callbacks carry old generation/version and are not called on rollback.
Tests now cover real disposable storage scope/dependencies/revocation/versions/
audit rollback and machine binding/replay/rotation. No HTTP/runtime/SSO/UI yet.

## Service PG attempt1 Sourced388eb9d

Go -race tunnel package exit1/16.45s: only expiry fixture failed; all other
service scope/permissions/version/audit/replay/rotation cases pass. RawSHA
286e145a05d156f8f7805271fa70e08922bf427c3fb2a376fad029384c0bf664,
service-pg-d388eb9dea30-1796660418616934468. Fixture wrote local+08 wall time
into a timestamp-without-timezone column; production writes and expiry queries
already use UTC. Correct the expired fixture to UTC and explicitly check the
persisted timestamp is in the past before registration. Add disabled site and
agent registration negatives. No production expiry check/TTL changed. Fresh fixed
source verification required; not counted as whole service pass.

## Source7c7b0063 PG service pass; response snapshot review finding

Same tunnel PG race command exit0/17.95s, rawSHA
27648b8ebc0708715d5fea47ab1fb57c7bcf840d099fcfc61eccb5a543132d88,
service-pg-7c7b0063d291-1796660473898231202; dedicated minimum-role skip explicit.
Parent then identified postcommit Get in three Update methods creates a second
Decision/read and can return403 after committed success or another writer's row.
This source pass does not cover that contract violation. Add a real SQL barrier
regression for all three methods before fixing it: after commit, a joined
competing worker changes the title/version and revokes read; return must remain
this transaction's row and exactly one SELECT a.live snapshot. Red run pending.

## Mutation response regression red Source69c3c312

Actual SQL/barrier regression -race exit1/3.28s; sites/agents/applications all
failed the transaction-response invariant. rawSHA
39ffc73e712f81ef38e277d1da1efd5fb389e6f14d36198ad8185b9b1d298a54,
service-response-red-69c3c312425d-1796660557048778953. Fix each final-row read
inside mutate's transaction using its existing Decision; postcommit is only the
old-version/generation callback. No response Get/second AuthorizeAll remains.
Same red-capable regression and complete PG/SQLite package reruns pending.

## Update response fixed Source468402d1

Complete tunnel PG race exit0/19.29s rawSHA
3253f67a1b71be2cbb745b85127fd96076bb9740a87c0f1508bfaa1be0d8a8bf;
SQLite race exit0/23.39s rawSHA
d22c7a4bab2a4aa677f57b1871c2cb4eed7f6cf4858594a7fe783806c52678cb.
Both include all three real SQL response barriers and single snapshot assertions,
source clean/unchanged. Independent minimum grants skipped explicitly in these.

## Gateway storage and trusted OIDC reference checkpoint — pending tests

Added30s single-use entry tickets and15min gateway sessions capped by original
human session expiry, exact host/user/app/version binding, distinct hash domains,
transactional consume+session+audit, per-request connect/read/parent Decision.
Internal OIDC control reference adapter repeats live binding/account/introspection
and sees logout/deletion; standard profile cannot issue control references.
It does not accept a subject hint as authentication. Tests cover storage replay,
wrong owner/host, version change, independent connect/probe, expiry and audit
rollback, plus fake-IdP live checks. Real runtime integration/Keycloak/network
long-stream withdrawal remain pending; no anonymous gateway route registered yet.

## Gateway storage/reference Source8664fcf5 PG race

TunneI+externalauth race exit0/20.47s, rawSHA
9420fc2afa2d0f86d929473b8a3e31b8d46f3364ef6c05c5d418009a0c9741f6,
gateway-store-pg-8664fcf5b3a5-1796660780945375794; source clean/unchanged.
Independent minimum role still skipped. Fake IdP handle tests passed, no real
Keycloak/network revocation acceptance inferred.

## Standalone edge command checkpoint — pending tests

Added starteredge register/run/version and a bounded strict JSON configuration.
It uses normal CA/SNI (optional private CA file), outbound-only HTTPS/WSS,
local CIDR/port/host DNS pinning and a private0600 no-overwrite credential file.
Registration never retries a lost response; human rotation is required. No
control DB/server/UI dependency is installed at the edge. Reconnect emits only
fixed status codes; raw HTTP/WS error strings/credentials are not logged.
Added real HTTPS service registration + real WSS/approved TCP request/denied
port test and signal-context shutdown. This is loopback protocol evidence only,
not TN08 isolation or two-endpoint Keycloak; execution pending at fixed source.

## Standalone edge Source76af99bd

TunneI/...+starteredge PG race exit0/20.61s, rawSHA
4e2f8608acc84cd44efdc442e00d49272af6db712b1692f54abea9fcf0160077,
standalone-edge-pg-76af99bd8bdf-1796661002470678659; source clean/unchanged.
Real approved service enrollment/HTTPS/private credential/WSS/POST/ACL denial/
cancellation passed. Library command wiring only, not separate process/network
isolation/Keycloak. Dedicated minimum case still explicitly skipped.

Management routes now use strict DTOs (Launch body only version), authenticated
finite tenant routecontract, fixed sanitized errors/no-store. Gateway JWT adapter
uses AES-GCM domain binding and independently verifies live account/blacklist;
invalid external cookie never falls back. These new adapters remain untested.
Parent found owner quota race across sites; decision recorded before fix; no
claim of enforced16/64 until actual PG double-site barrier passes.

## Management/JWT adapters Source628aa758

TunneI/...+runtime PG race exit0/55.46s, rawSHA
d830a0dac993878aea0b5143861773f478281e496c8f3a6209c69fa0c0b161aa,
management-adapters-pg-628aa758a216-1796661324966975519; source clean/unchanged.
Strict DTO/anonymous/machine-hint negatives and JWT encrypted-reference/live
logout/no-invalid-cookie-fallback passed, alongside existing runtime cases.
No enabled-module runtime wiring/Keycloak/isolation claim. Dedicated grants skip.
Added separate PG two-site quota barrier before fix: independent worker pools
and base monitor, joined workers, exact owner count; require actual advisory-lock
wait and exactly one success/one capacity rejection at16/64. Red run pending.

## Cross-site quota red Source88e3aaa1

Independent PG two-site barrier -race exit1/3.85s: pending16 and active64 both
failed; rawSHA da7a39e79101c54baa12e0fe613a4124845c3ff9e05edcd2fe02aba049f91be4,
quota-red-pg-88e3aaa11628-1796661405529219120. Fix uses reserved TUN1 two-int
transaction advisory lock before any site/app/ticket lock, keyed by authenticated
owner. Optional startup checks exact function EXECUTE read-only; optional grants
list only that function, no resource DELETE/default grants expansion. Dedicated
minimum fixture adds one real missing-function case, restoring PUBLIC state in
its own disposable cluster. PG barrier and fresh minimum run pending.

## Cross-site quota fixed Sourcef3dd9a65

PG double-site/two-worker barrier race exit0/4.94s, actual backend advisory-lock
wait observed and exactly one admit/one capacity rejection for pending16/active64.
rawSHA57642696af47893752a397269e9d4a203981799f524f63037b83aff3cc3f5271,
quota-green-pg-f3dd9a65dc80-1796661458284516606; source clean/unchanged.
Fresh independent minimum runner/test exit0, original8+new function EXECUTE case
all pass, PG170012; rawSHA
e3ac970e4b1db694f4c191d26b50fe1a20eea4dcef5d6a31927811d40ab52029,
grants-f3dd9a65dc80-1796661488273586363. Remote official index58b verified again,
13rootfs/8config exact identity. Exact owned container
bfab1e0b4d399c628758e55dd07cb3b9aba0e5768435377dde11845ce241ae70 and network
7e9270410faeede16169caadb947d61a2f09a473b7e6504a973efcf77706e379 removed.
Independent minimum only, not whole delivery/runtime/restore.

## Runtime lifecycle implementation checkpoint — not yet compiled/tested

Added optional trusted config, lifecycle-aware NewApplication/outer Host dispatch,
fixed control cookies when enabled, finite machine paths and tenant management
routes, per-request human+machine leases,2 device/16 request/8 site admission,
owned frontend socket cancellation and callback joins, Ready/Drain/Close and
starterd lifecycle wiring. Default New engine API remains for disabled base.
Header/Host/Origin choose no Principal/target/SNI; only runtime adapter can make
SessionReference. Revalidation freezes initial target and version; persistent
changes cancel only matching old version/generation. Enabled validates topology,
secrets and offline grants before IdP/module initialization. No worker starts in
constructor. None of this checkpoint is a claimed enabled runtime/SSO pass yet.

## Runtime assembly Source4059a445

PG race tunnel/...+routecontract+runtime+starterd+starteredge exit0/57.79s,
rawSHA a45ec55596a85c7f70b4afba4103c04d238cfd68565fc52e583b4a7b3ed80bf4,
runtime-assembly-pg-4059a4452006-1796662104621600057; source clean/unchanged.
Default disabled actual startup with every tunnel table removed and invalid unused
tunnel secret passed; no machine/gateway entry appeared. Missing/conflicting
enabled topology and engine-only misuse rejected before IdP initialization.
No real enabled gateway test existed in that run, so no enabled HTTP/stream claim.
Added next real module protocol test: normal private CA frontend HTTPS, actual
approved registration/WSS and tunneled HTTP/WS/SSE,35s streaming beyond default
business deadline, real DB connect revocation and owned Close. Its human identity
verifier is an explicitly trusted fixture, not real Keycloak/TN08; pending run.

Module test first attempt Source893512a2 exit1/0.25s at compile (unused strings
import), no test execution. rawSHA
003d29fc4a6673b60ad6d711200c20691a9cfaf8e7daabb855ae8bd6e417e69f.
Remove only that import before fixed-source rerun; no runtime result inferred.

## Real module protocol Source48f3e0b2

Gateway specialty PG race exit0/40.77s, rawSHA
1756167aae98afcdab1535115f37caf2404a90a0f1ca506eebcaba7f4ede1c31,
module-gateway-pg-48f3e0b2d8b6-1796662331285560112; clean/unchanged.
Normal frontend CA, real registration+WSS+HTTP; WS344 echoes and SSE36.01s;
actual PG connect revoke stopped both in940ms and new request403; Drain/Close
and retained site passed. Identity is trusted fixture, topology loopback: no
real Keycloak/TN08/whole-process global capacity claim. Source893 compile failure
remains separate. New claimed-write cancellation red barrier and bounded worker
join correction design recorded before any production patch. Red run pending.

## Claimed cancellation red Source9cc4648c

Real WS writer barrier -race exit1/1.62s, rawSHA
7bed9afdea9d1ae6661c455f0b9e95251856c670307ab79d23217bcb5bc935a0,
claimed-cancel-red-9cc4648c620f-1796663212385992369. Canceling a claimed job
before any frame call aborted the shared WS. Implement explicit queued/claimed/
socket-writing/canceled/finished states; queued/claimed stream cancellation
skips without Abort. Already-started frames own immutable bytes and the minimum
parent/explicit/5s actual socket deadline; failed framing aborts the session.
Terminal windows ignore late ACKs without inventing refunds/reusing IDs. Control
queue overflow/hard undelivered control timeout remain explicit session failures.
No wire/version/limits changed. Fixed-source full nested race/vet required.

## Scoped writer fix Sourcec6a83127

Full nested race exit0/15.49s, rawSHA
fd036b054c19340623698eb3f1335c3ce037dcea985c7d3539eb3e7460c0ae97,
scoped-writer-nested-c6a831278610-1796663379265564560; clean/unchanged.
New claimed barrier, old deadline/heartbeat,32MiB/window/sibling cases all pass.
Added a distinct real TCP emitted-prefix barrier: cancel after partial frame,
reuse caller bytes, finish intact frame then sibling. Added target actual socket
Close held callback proving Session.Close cannot return before all pipes/callbacks.
The latter is expected red before bounded worker tracking/join implementation.

## Actual frame/callback barrier Sourcea65c8d6e

Two-case nested race exit1/1.69s. Actual emitted TCP frame prefix cancellation,
caller buffer reuse, intact completion then sibling passed. Session.Close with a
held actual target Close callback failed (returned prematurely). rawSHA
0388bc0a72e54f2aa8293d8e93de36a416f7b6d8d089641978ce2e6ea4d4b577,
frame-and-join-red-a65c8d6e79d3-1796663547274788307. Implement admitted worker
WaitGroup under admission lock, done after full pipe/socket callback cleanup,
and conn.ctx dial cancellation. Join root abort callback stop=false with shared
once owner, never from itself. Frame watchdog admission is closed-gated; WS Close
joins all started watchdogs while Abort remains nonjoining for callback use.
No wire/dependency/budget changes. Full nested tests/vet fresh-source pending.

## Joined session fix Source6d59653b

Full nested race exit0/15.85s, rawSHA
86ae0ffe0bca7cc5afdd02daa97f789a71f231bc6c442ddcb67bb1f03b9cf4ad,
joined-session-nested-6d59653b3629-1796663891487128057; source clean/unchanged.
Real held target callback now keeps Session.Close waiting; actual emitted-prefix
frame/caller-byte reuse/sibling test passes; old heartbeat/deadline/32MiB/ACL/
slow-reader regressions remain passed. Add explicit pending-dial context join and
real target EOF racing eight Closes, plus terminal ACK/no-credit-revival checks.
Proxy explicitly caps response headers64KiB and disables automatic gzip changes;
no unbounded Go default response-header allowance or changed source encodings.
Fresh nested race/vet and root module regression pending at next source.

## Complete cancellation regressions Source502548ad

Full nested race exit0/15.77s; all26 test/subcases passed, including pending
cancel/real EOF+eight Close, partial emitted frame integrity, sibling progress,
terminal credit counters and actual target callback joins. rawSHA
370ff7bc768b4a09d415e1de4cb9ff391be5b11d78e833ab68d7ab1404f18c4f,
cancellation-nested-502548adbee8-1796664342049748978. Nested vet exit0/0.24s.
Same-source root tunnel/...+starteredge PG race exit0/59.58s, rawSHA
051ebf6e7dec348b28bc44064d2fd15ab56b8185116f30911ccf8f30ab25ee4e,
cancellation-module-root-502548adbee8-1796664684331338898; minimum skip explicit.
All sources clean/unchanged. No Keycloak/TN08/global RSS claim.
Patch documentation now reflects actual32/8KiB socket requests and cancellation
states/joins. Added target-watch registration fence, explicit oversize-before-dial
check, gzip preservation regression and probe correlation reuse. OIDC capture
returns its already-authenticated Principal for exact context match, avoiding an
extra introspection; gateway use still revalidates handle every request/renewal.
These follow-up changes require a fresh fixed-source run.

## HTTP fences Sourcea51247d9

TunneI/...+externalauth+runtime PG race exit0/60.51s, rawSHA
4a71c404083e2ec3ea4332363ce8ab7d1a61fbe371644dcdc1449a78da59fdf9,
http-fences-pg-a51247d94898-1796665174716856121; source clean/unchanged.
Declared oversize-before-dial and untouched gzip response tests passed, plus
real module streams/withdrawal and current identity/parent/version suites.
Independent minimum-role skip remains explicit. Not a real Keycloak/TN08 pass.

M4 API adds site-filtered child lists before pagination and a read-only finite
agent online status independent of target probe. Added real foreign-parent scope
negatives. Navigation read action is only an alias depending on sites.read; no
new tunnel.read permission or implicit connect/manage grant. This keeps the
existing frontend descriptor entry contract unchanged. Fresh execution pending.
Modern-web-guidance search first timed out45s, offline cache absent; command-local
official npm direct retry succeeded. Read guides form-factor-adaptation/dialog/
forms/accessibility; UI uses44px+ controls,320px wrapping, labels/focus and native
read-only material dialog, with inline editors to retain existing app navigation.
No UI source or visual success is claimed at this API checkpoint.

Detail API first run Source75e12d6c exit1/3.78s: Gin registration rejected GET
/sites/:siteID children against existing GET/sites/:id wildcard name; test panic
prevented later selected cases from running. rawSHA
0521d10e984bf14f6fa93c0f4064fe6c89f3bb6968c1666671d3436b5a191ec6.
Use the existing :id name in GET child paths and handlers; POST creation keeps
its consistent :siteID method tree. URL shape/scopes unchanged; rerun required.

Detail API Source02744ee6 selected PG race exit0/5.20s, all3 selected cases pass;
rawSHA ada4f2382108b850fe8ea6edbec0a1df75d34c800d0eb88f18414612ccb73611,
detail-api-pg-02744ee689bd-1796666139651940885; source clean/unchanged. Prior75e
registration failure retained. Added atomic offline gateway reference reset to
the existing acknowledged identity reset command, with audit rollback and retained
device tests; no runtime startup deletion. New fixed-source verification pending.
Keycloak exact public pin identity proof is download/metadata only, not a product
SSO result; no new Docker containers/networks have yet been created for M3.

## Offline reset Sourceaf2b218b and initial management UI

Selected PG race command (tunnel+starterctl, two offline reset cases) exit0/5.74s;
rawSHA 9d997ec8b892d0fc489083377b40fb302d36fbf0b8d440aa622059b3e7793311,
offline-reset-pg-af2b218bdbef-1796666245774103139; source clean/unchanged.
This proves the acknowledged offline reset composition and rollback/retained-device
behavior, not a live Keycloak flow. Keycloak public raw index/child/config are
committed; exact local index RootFS/config matched, no pull/retag or old realm used.

Add finite tunnel descriptor/API and Chinese management list/detail, inline
versioned editors, independent credential/connect/probe controls, single-display
material dialog and separate connection/target diagnostics. Inputs survive write
errors; tenant/view changes clear sensitive material. No frontend build/browser/
visual success is claimed before fresh execution. No 008 bilingual claim.

## UI Sourcef3d3fe92 static verification

Private-store frozen install exit0/8.41s, Node24.22.0 lint:starter exit0/2.53s,
test:state exit0/0.66s, production Vue build exit0/5.06s. All source clean/unchanged.
Vue rawSHA1883bc1723052ce47ed6ee6063fd0faa5008bea14a05f437be8050247e60c50b,
worker-node-evidence/vue-build-f3d3fe926877-1796666754151036731. This is not
browser/visual/Keycloak/TN08 evidence. Release/advanced-check/installer finite
compatibility updates need their own fixed-source execution next.

## Advanced/release Sourcea750ebc5

CLI/advanced/modulecontract/generator PG race exit0/8.37s (rawSHA
7f8d028eb0ef703a00b826dfc0e7292898e7cbd1b16863b3ff295fab550f5624).
Preview runner first invoked from web by Worker wrapper: exit1/5.48s due wrong
relative cwd, rawSHA0942249f03232a89def2bd89f922d63d5983668738b827d3d231d2f5ccbffbd0.
Correct root invocation exit0/9.93s, rawSHA
a14f9fea32ff98ae95e433a5861818653e050c532621dc27cc9a7e67241f3ae1.
Installer structural test exit1/1.30s, rawSHA
78403ed3b052b2b4a041cca241400ac30c6423e6caddaa51067028a3254993bd:
refreshed fixture exposed old catalog anchor no longer matches reviewed tunnel
Spec addition. Update only that finite anchor in installer and evolution adapter;
retain exact hashes/file scope/refusal checks. New-source rerun needed.

## Release Source4ff21c78

Installer structural exit0/0.72s, rawSHA
37917ea86b574c3305dc242726b00aa98dc45de4d3ef1b3bdd0bf3bbab6a69e6.
Production frozen release build exit0/46.23s, clean/unchanged, rawSHA
3ae3c7a7f41930bd02d79d743d98f064c0ef284c3a1cec6d667255991433665b.
Build6d6ffedc-c869-498d-b12c-870d4989b791, SourceHash
8b87c589611e0c266eef0617b3ef700689b6cf69a452a3c35a0fdcc2d4165d92,
starterd SHA71bcc075337899c6ebb3fad82f6b39699f476c4c4aa2e29a7073da1a917314e3.
Real starteredge version/advanced-check and release SHA256SUMS ran inside build.
Not yet a running preview/SSO/TN08 result. Task registry was empty; changed only
its default owner/slots under existing registry.lock, before/after private proof
worker-registry-owner.json, no prior instance or resource borrowed. M3 topology
design and official browser metadata frozen before adapter implementation.

M3 adapter foundation adds only a source-built acceptance fixture (TLS front,
transport-only target, finite owned-IP probe and disposable CA) and finite image
identity verifier. No topology allocation or login success yet; verify on the next
fixed source before runtime wiring. All production business auth remains in Starter.

M3 fixture Sourcead471be3 Go build exit0/6.14s (empty compiler log SHAe3b0c442...).
Finite image verifier exit1/7.77s, rawSHA
6aa34456be99df6099940276deaa35a3bf1d974c16a58669cde60b62a099d337:
Docker reports official library/postgres in familiar-name form postgres@digest.
Independent read-only diagnosis matched all13 RootFS/8config/platform fields.
Accept only that exact official alias for postgres, keep remote digest chain and
local full RootFS/config validation; no arbitrary repository alias. Object config
comparison is semantic (key order irrelevant), ordered arrays remain exact.

Finite public image verification Sourcee12fcafc exit0/15.08s, clean/unchanged;
rawSHA e3051fdcf9eb0154dfe2480935a79799db4e0f838b8c44ab12f4429fd3ae7ed4.
All3 remote immutable chains and local exact config/RootFS matched; no pull used.
New finite topology adapter now records network/container intents before creation,
rechecks full ownership, rejects hostnet/NET_ADMIN/IPv6 drift, creates independent
PG schemas/roles/bindings and exact Keycloak clients, and builds all3 production
Starter processes plus standalone Agent processes. No real execution or SSO
acceptance is claimed until fresh fixed-source run. First up also requires the
new source-built acceptance fixture in the release; historical artifacts remain
readable but cannot silently substitute for this topology.

Before first topology run, strengthen retirement to revalidate exact realm/client
UUIDs with the task's real administrative identity. A crashed browser uses a fresh
64MiB no-listener Node client on the same owned bridge, removed in its own finally;
no host network/IdP relay. Stopped IdP retirement requires exact saved live proof
and start/finish timestamps. Runtime secrets/original realm are retained only in
private700 evidence with600 files; public retirement metadata contains no values.

## First actual topology Sourcefb04c506

Frozen release exit0/18.05s rawSHA525698577f4e28c497fa0ac6f24a89cd163945a0b2c1d53567304650dbce853b;
preview runner regression exit0/10.28s rawSHA74f665e4a0eea82c73d5fd93a0f9684725dbd8f324246f7c4bd4cfe206f3de9b.
Real up exit1/51.77s, rawSHA8b8fbe49ce6acad7460115787239b261426ba5c08dc95b32fbca8949e6eae7c8,
worker-task-evidence/topology-first-up-fb04c5067411-1796668294521497759.
Instance5a106248-1f43-4ac1-86f1-d54ea206bf05 reached browser-setup; all3 own PG
install/minimal grants/account binding/local role seeds completed. Browser apt
failed against an unrelated inherited proxy; Keycloak log independently rejected
--https-host. No login/edge/TN08 claim. Exact5containers+7networks finally removed,
registry destroyed; original logs/private realm retained under the instance.
Apply explicit empty container proxy environment, baseline signed apt direct flags,
supported Keycloak bind option, and ordinary public publication bridge; new Source
requires full fresh allocation. No previous realm/service/cache reused.

## Second actual topology Sourceeb3f97ab

Release exit0/15.88s rawSHAdcc29983616947ec2a1b553abe9380691bb846ec5e3fa2a5461a4858b36007e2;
runner regression exit0/9.89s rawSHAdb34368756e65606eb62957f8e803a2a5439b7819dbfc93b0e94505a8aa001e2.
Real fresh up exit1/61.35s rawSHA3e8fede1db1335b95fc267aa7758367fef50799eb9070ffbf2122c38c0654b7a,
worker-task-evidence/topology-second-up-eb3f97ab9ab0-1796668570939281833.
Instancea976474c-c4cc-4471-b3af-6b18d8305cce reached browser setup; signed apt/NSS
preparation advanced past prior proxy error, then setpriv bounding-set drop failed
EPERM because its setup-only SETPCAP capability was absent. Add SETPCAP only for
the preparatory root process so it can drop the complete bounding set before
Chrome user1000/no-new-privileges; actual caps still need runtime verification.
All5containers+7networks exact finally removed, original logs retained. No actual
OIDC login/TN08 success. Add per-command private exit/hash journal and mount a
private artifact directory at identical browser/host paths for real downloads.

## Third actual topology Source010462db

Release exit0/15.78s rawSHA2f47714d483cf95a7f19f5cfa0bf182b6e18b5a9aa9205e06ef178619b5bd926.
Fresh up exit1/113.85s, rawSHAdc230266b2a6d65e4904342501c2d7be1ab5653879c085cb8ca2a4892ca6ce7c,
worker-task-evidence/topology-third-up-010462db67b9-1796668814575529809.
Instancef1b9b9f6-5583-42e6-bc72-e12b9ff8f949: browser ran with actual UID1000 and
all capabilities0/Nnp1; real namespace probes isolated CDP to its own loopback
(200) while own public NIC refused. Private structured proof browser-cdp-third-
diagnosis.json. Source clean/unchanged; no login/TN08 claim. All5containers+7networks
finally removed, registry destroyed. Add finite CDP metadata/WS shim and explicit
nonroot runtime exec. Preserve command journal in private retirement evidence.

## Fourth topology Source62e68b1a: startup only, security disqualified

Release exit0/17.23s rawSHA65cf92342c7ee3bd8bee1c198950034dbdc0e8bdbd434f094b833015c4621f64.
Fresh up naturally exit0/153.71s rawSHAba4439ba1bb3ba20bb6aaa9abd6337def186f334684ee97643385563aa652eb8;
Build6ea44546-336c-4ff1-b42d-5a616d5edf1f, starterd
SHA66ecb7c9f1f4d28d7c53412e881b0c3cfba13c7b9be8db6a8c870d78a3b3adaf.
It reached processes-ready and checked real realm/client IDs and control Build,
but browser Docker Mounts confirmed the overbroad shared private fixture bind.
No human login, device registration, SSO/TN08/TN10 or capacity acceptance claimed.
Worker initially told parent SIGINT had been sent before inspecting return; actual
PID match count0/signalSent=false. Corrected immediately: up had already returned
and retained the preview. Private proof worker-fourth-topology-stop.json records
no signal. No unrelated process was signaled.

Per parent, original hook/source retained until exact destroy completed:
instancef5a7e92e-9b30-448d-ad33-41f5b677715f /
allocationfeb27f8a-aee2-4156-b79d-a3aa16da48cd, destroy exit0/12.45s,
rawSHAdf8c9b121c640b2f11dc028f9912be553237c5ca654cd3ee1c702516692d8535.
15CID+7NID individually removed, registry destroyed, clean/unchanged source.
235 private command receipts retained, SHA
8cc77fc7ca1b68e4760605f6597666c7d0526803e2bd208a9f0e0116df899439.
Read-only exact-label post-query exit0 found zero remaining containers/networks;
proof worker-fourth-retirement-proof-1796669530872979850. Daemon die-event query
exit0 returned zero records; all15 PID1 exit codes remain unknown and child exit
codes were not captured. Container removal proves containment ended, not individual
graceful exits. Future hook must record before/after State and process shutdown
results before removal. Parent's minimum-mount and actual-preflight/negative
requirements are now the blocking condition for next SSO/isolation attempt; keep
implementing the correction autonomously and generate entirely fresh material.

## Material validator Source6c736441

Pure finite provenance tests exit0/0.51s; rawSHA
03d73f8cc1869c000ce583c517da7eb58687d78742cf1a63cbf06753927433e0,
component-mount-provenance-6c736441cfc8-1796669958420931691; source clean/unchanged.
These are unit-only, not actual Docker Mounts/SSO/isolation evidence.
Follow-up wiring replaces shared binds with per-component directories and minimal
binary mounts, independent7 CA/leaf groups (signers operator-only), typed secret
sources, create-before-start actual Mounts guard, private fingerprint negatives
using never-started Docker containers, and host-only owned-NIC TLS IdP operator.
Source stdin probe mode avoids adding arbitrary diagnostic files to component
directories. Cleanup now records actual PID1 before/after state and keeps private
command/provenance originals. Fresh fixed-source verification is pending; no new
allocation or old credential reuse has occurred since the62 retirement.

## Compartment topology and real browser Source343a8dc9e096

Pure mount tests exit0/.57s raw1dc144d477dd8b8833cce789cb791559fc5047bee2befb580264151a9b181f18;
fixture Go build0/.75s; runner regression0/9.34s raw4c5f5c8fadee3055a1e2411d6872331a05c2618e927b205d224d6a17deca40b3.
Release0/15.51s raw9c71e808b826cfbea16645fe480aecb30cd5d0c3db2a9c9c76da73561c1b6592.
Build5311884b-10b2-4202-815e-5dae0ceb3ee7, sourceHash
aa37fc6dc359ea3ad0797994ce4685b12784e387604c26f0e00faa861691bbe7,
starterd SHA39a30aa3f1bbd8b9e86f0fe7766fa15b5840f20050d1c30ca2e23eb003f9ae57.
Fresh up0/139.61s rawa03e4931ffa8624367112acbb40383f8a752e943c7b68266e78e50026052b2e6.
Instance4be47e77-41d2-4960-9c44-9f75c188a76c/allocation945b2a87-4693-4403-b8f1-b577703f32d1.
All15 actual component Mounts/config origins checked before PID1 and again before
login;5 actual never-started Docker counterexamples rejected and precisely removed.
Entirely fresh realm/3 databases/credentials; no old shared material reused.

Real controller Keycloak browser login passed. Actual UI created2sites/2agents/4apps,
downloaded one-time enrollment and standalone starteredge registered/connected both
WSS agents. Private ui-edge-seed-343a8dc9e096-1796672502372 passed. Prior selector
failures retained; gen2 unused download was explicitly rotated togen3 for A,
not blindly replayed. Dialog contents/DOM/screenshots/downloads remain private.
Controller screenshots currently only empty1440; not responsive visual acceptance.

Actual interface reachability probe exit0/4.44s raw
666ce145df6cae7715504ecabab14e048d2716e72fe536acabe210f0b7c218d5:
public browser/control cannot reach either edge's Starter/TLS/echo/PG on any
configured NIC/port; Agents reach own targets/control/IdP, fail cross-edge and
public browser; edge Starter egress8080 refused. Inventory includes interfaces,
IPv4/IPv6 and all task network identities. This is network evidence only.

Real edgeA independent Keycloak client/public callback and distinct local subject
succeeded, but business UI failed: asset module preloads got429 under per-edge8
immediate rejection. Request observer initially missed redirect-only Keycloak
navigation; its failed attempt remains separate. Corrected request observer
then reproduced blank UI (exit1/32.51s raw
ee35a7618b9686fbb9fd777c776ea84fada577bb6fa68830ddbb7584abbe2bb0).
No edge business/TN19/full SSO/capacity success claimed. Diagnosing fixed-budget
burst admission next; live old343 preview remains source-labelled until retired.

## Burst regression red Source8eae16d4

Exact race regression TestEdgeBurstWaitsWithinExistingGlobalRequestBudget exit1/3.06s,
rawSHA8fd252f30db6f39adf6c27ae4e6269a77a6cf9df8d2f092282c2effc20247e09.
Source clean/unchanged; current immediate ninth request rejection reproduced.
Follow-up keeps16 global tokens/8 edge forwarding slots; wait shares request
context/root, bounded2s, wakeup broadcast has no worker, release idempotent.
Cancellation/timeout/drain and independent edge progress have separate assertions.

## Burst gate focused green Sourceb3f44f52

Race TestEdge(Burst|Admission) exit0/6.04s raw
b7117ac9922ec1d9a13e6cbc21d99a0d737ce332f9a5d3d257a59f94d8ad53ae,
source clean/unchanged. This is focused slot/cancel/timeout/drain evidence only;
actual two-edge cold page bootstrap and p95 budgets remain pending. Follow-up
also rejects an already expired wait before slot acquisition, including a wakeup
racing the timer; existing post-watch version/generation/session fence stays.

Real UI download close cleared token but returned focus to body in Source343.
The rotation callback showed native dialog while its invoker was still disabled
by busy. Show only after operation finally clears busy plus Vue nextTick, keeping
native focus restoration (no custom trap/close-focus handler). Apply the retrieved
dialog guide's backdrop overscroll containment; actual keyboard regression is
pending new Build, not inferred from source.

## Fixed-source Source80b3cff1 results and design correction

Go tunnel/edge/runtime PG race exit0/63.51s, raw
b8b411cf6ef19910d6db34ec7474b4e0cc3e45cc6abd163ec5a271ca1ca2d738.
Minimum-role DML-specific case was skipped in this ordinary race command; it
requires its independent fixture and is not claimed here. lint:starter exit0/2.36s
raw318c3cba0aa7e9b32a821b197d41efeaca172382f687109e270956210f9417aa.
An initial nonexistent `pnpm lint` attempt exit254 is retained; no test failure
was hidden by correcting the command to the actual package script.
Release exit0/16.45s raw95e2b00bbdbd1fdbb53a15fe88c89a8499dc3d3480bc605a906965b81aba6473;
Build9fd3f083-a280-4a7a-afc0-beac95068c25, SourceHash
8456e62076749fdcebf8a832ba921ec41b99cbbf5995cb716c027a61cc03af42,
artifact27b1266c1c1514efa4977b561d23eb83be3d140edb84e6f202d8bca015239d23.
Fresh up0/141.99s raw61149854c272664841e47207c8c295d07f3a2e17e14873b81dd6a98b93bc5a23;
instance7c6f4363-88eb-4f8d-8ebf-6adcd690c9f9/allocationea7ff203-a39d-4194-81f5-0acfdf645aef.
Actual UI two-edge creation/registration/WSS and closed dialog cleared+native
focus restored both pass, exit0/5.9s raw
10a35d9700b713ef0fe2e97ab35204246d1d6c6303d724b860c3fdca6d4f18b9.
Two-edge cold bootstrap with WS/SSE still FAILED exit1/46.64s raw
303739fdc622db4be9b95410cc257f83850e1e271d27871b36263cdb1c1dd826:
aggregate global16 immediate rejection returns429 for module JS/CSS; no business
success. Initial401 me/capabilities before edge login are expected independent
edge authentication, not the asset regression. Existing live counters observed
245/100 and204/82 WS/SSE with no close/error before test teardown; this does not
replace full35s/revocation acceptance. Parent explicitly chose bounded admission
revision above and appended contract before implementation. No budget lifted.

Fresh actual all-interface isolation exit0/4.49s raw
92cae12eabc5482263e78a443c75a379c34c4f56f389f16fc852d9d791ad8666.
Corrected visual selector run exit0/4.63s raw
7d90aff1e8889438c08c0009315b6ad866327b6baa914b0932856df4bd5c9103;
8 ordinary list/detail screenshots at1440/1280/390/320, no horizontal overflow,
module visible controls>=44px, material closed/cleared. Private index
worker-browser-evidence/visual-80b3cff14e00-1796673559743/summary.json. Actual images
viewed at1440list/1280detail/390list/320detail. These are app-scroll top viewports,
not full-content/readonly/keyboard acceptance; parent independently reviewing.
Wrong refresh label automation failure retained separately (no product write).

Previous343 preview precise destroy0/12.1s raw
c7d224c93e2e8de61b3b8aabf33af87fd19f97369ab50c4dd7e1e49148ad1cb6:
15normalCID+5negativeCID+7NID removed/exactly-absent; exact label postqueries
both exit0/zero survivors. All15 PID1 after states captured: Keycloak143, others0,
noOOM. Child exit codes remain separate from PID1. Private worker-343-exact-
postcleanup.json and descriptor preserve identities/results. Main readonly fetch
exit0 still867f41b2029b1178b19e9296257160c415921213; no drift/integration.

## Finite pre-admission focused race Sourceff652146

Admission+advanced focused command exit0/9.96s, raw
28b090286a836d5a1e11176e0cc73969ec158dab68a30d02c537992bc81ccf23,
source clean/unchanged, no skips. Includes16 pending saturation/17th rejection,
unique release/cancel, shared global+edge absolute deadline, real raw TCP slow
bodies on timeout/Drain and actual connection closure/module Close join. Compiled
declaration rejects missing/17 pending and4000ms stacked wait. These are focused
protocol tests, not new cold browser/capacity acceptance. Add real WSS/PG regression:
eight held target streams, ninth authenticated old-version request waiting,
postcommit app change before watcher registration, fence denies before target
write, then a fresh ticket/version resumes normal long-stream testing.

## Post-admission real WSS/PG fence Source0e3cebd0

Tunnel/edge/advanced/starterctl PG race exit0/68.02s, raw
e3cc707b52c5ca8274acfcca5b02101661674375aba00ce2ce26231e926f35e3.
Source clean/unchanged; minimum-role DML case separately skipped as expected for
ordinary race DSN. Actual eight held WSS target streams + ninth waiting old
application version denied before target write after postcommit change; a fresh
version ticket resumed WS/SSE35s, live role revocation stopped in933ms. This is
trusted-fixture loopback protocol evidence, not real Keycloak/TN08/capacity.

Next source integrates the real private scripts into finite `tunnel` suite using
existing Environment.prepareRun/closeRun, source checkout, artifact/browser-source
pinning, per-case fresh Dataset, unchanged case identity checks and finally
cleanup. First case covers real UI enrollment/2WSS agents, all-interface network
matrix and simultaneous cold two-edge OIDC/business with existing WS/SSE and legal
32MiB upload. No old suite denominator changed; this new case is not the complete
32AC suite. Raw process/browser material stays private/encrypted; common public
result carries private log SHA/size/category only, never copies raw tunnel logs.

## Formal suite wiring Sourcee22dc60e

Preview runner+mount units exit0/9.66s raw
97f5bb4ba31d005d514872a3a47abbe77749296800f954d0946d7deb61d9e0bb;
UI lint:starter exit0/2.43s raw
318c3cba0aa7e9b32a821b197d41efeaca172382f687109e270956210f9417aa,
clean/unchanged. No actual new suite execution claimed yet. Follow-up closes an
additional slow-body path found by inspection: proxy Origin/oversize rejection or
Transport dial failure can return before reading body. A tracked no-cache body
expires reads before early Close, joins its underlying Close, and preserves EOF
for successful normal uploads. Real raw TCP cases cover those three failures,
including zero dials on Origin/oversize and one nonreplayed failed dial.

## First formal suite Source8df3f3b8: environment failure only

`node scripts/test-e2e.mjs --suite tunnel --source 8df3f3b83d9420012364aa154057d0136fecad2d`
exit1/38.24s; empty wrapper stdout SHAe3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855.
Run7d4ddfbe-9c28-4b7f-9982-5544375788bf retains environment-failure.json/log.
Docker sixth network create: all predefined address pools fully subnetted.
Instance60b3d65f-5fe3-4638-8b11-064687ca627d/allocation7323c19d... had0components:
5network IDs exactly removed and sixth attempted name exactly absent; registry
destroyed. No browser/login/acceptance test executed and no production failure
claimed. Old80 preview retained for parent's independent UI inspection. Read-only
Docker IPAM+host route preflight exit0 finds fixed10.203.0.0/16 nonoverlapping.
Finite explicit subnet selection documented above; actual new source remains to
run. Source8df slow-body complete focused race exit0/11.4s raw
3945530f70aed6897f485efe8aa17654809050797257bcf75c982480ca52fb3e,
clean/unchanged. No skip in this focused command.

## Finite subnet focused checks Source5b824132

Runner/mount/subnet unit command exit0/9.63s raw
c4530937e6494976139ef48be8022182663996c5d98e1d153ae810cfed2fa2ec;
frontend lint0/2.4s raw318c3cba0aa7e9b32a821b197d41efeaca172382f687109e270956210f9417aa.
Actual read-only /proc/net/route parser probe then exit1: interface-name regex
incorrectly rejected Docker's `br-...` names. This is a fixture parser failure,
not product traffic. Remove unnecessary interface-name restriction (names are
not used as paths or commands); add hyphenated-interface regression and include
subnet units in required tunnel CI. New-source actual parser/suite rerun pending.

## Second formal suite Source8e4fda34: genuine dual business progress, case failed

Actual host route parser0/.06s raw39e182e1ac159ed9a8f8708e1b6deaefd0d13a8ede0bb617b0ca0cff12cfaca5;
subnet units0/.15s raw419087980da2d82f8c0d086eb703ff57c2ed0f2cfdf9d1c619a7db0bb9b5af00.
Formal suite exit1/232.22s rawadf937d925c9b44407d9ee80013f0355dcbcd8d187243e6a00c97802f2151518;
run a4621578-570a-445c-8950-dd28e2ec4629, case5a8fe03a3184b72f755e-8c19f9baa67c7b662aa5,
raw49583eb2a8133c348e4b8082d1c1d7325e18e57040d0a8a5781c94a2722d5441.
Buildf47f2fe8-da59-4e77-98bd-2063114d95b1/artifact
b2d5cc7bdbd95b0e5916f3a3dfea6f88dc4561e5b884a8703d4a28dd08c2d40c,
SourceHash6891ed1ae7156420af48fcc3ec7f090871f799d3e474ee26c7a40d6fb75ba049.
Full15 component minimum mounts+5negatives/7explicit subnets,2registered realWSS,
all-interface isolation, simultaneous independent dual OIDC clients/callbacks/
subjects, both edge UI project writes+standard cookies, and32MiB uploaded exact
SHA/length succeeded. No moduleJS/CSS429. A WS/SSE35.508s/263echoes/142events
no close/error passed. Case failed on B's duration: test waited35.5s from A only,
so later-started B had not reached35s. Record every stream's metrics before its
assertion and wait from the shortest elapsed duration. No duration threshold cut.

Optional preview-version component explicitly fetches /__starter/preview with
credentials:omit; actual gateway correctly401 rejects that anonymous probe. Do
not open a bypass. New observer records this exact401 only when actual request
cookie absence is observed, separate from expected pre-edge-login me/capabilities
401 and from business/asset failures. No arbitrary401 ignored. Case remains failed
until fresh source reruns. Finally cleanup succeeded; old80 preview untouched.

Private extra readonly/UI observation used artifact Source80/Build9fd while driver
HEAD8e (not relabelled): corrected schema+loaded-child tests exit0/14.42s raw
e7e0be54d7e4d9565d1234bff7d875865bfe4e9f2a868fdc4e32e9662dfc0a6d.
Reader detail/forbidden writes/connect/probe; manager independent forbiddenconnect;
nomember/operator403 all passed. 4ordinary readonly-bottom screenshots/hash index
worker-browser-evidence/role-readonly-80b3cff14e00-1796674809437/summary.json.
Actual320 image viewed, final buttons above preserved copyright. Prior wrong
probe DTO400 and early child UI-count assertion failures retained, not product
failures. Add this role matrix and positive control-connect/edge-business403 as a
SECOND independent fresh-Dataset suite case, preserving first identity/denominator.

## Source245b7545 formal2-case result and minimum startup race

Runner+subnet+mount units0/9.68s raw
d9bf703b11b15a63ec91d1c712dc18624f5e79ce930475e318a8e7929342586e;
lint0/2.43s raw318c3cba0aa7e9b32a821b197d41efeaca172382f687109e270956210f9417aa.
Formal2-case whole exit1/416.36s raw
ba935a4e83ee9c922b394f6eaf118a806ca68426eb7b6fb14aa67eef56157405,
run9abbc9fc-c4fe-4f6f-9c68-36a3a5793e34, Build1e436afd-1645-4fda-89a1-6d573da15455.
First existing case5a8fe03a3184b72f755e-8c19f9baa67c7b662aa5 PASSED, cleanup success,
rawd912e87c532d1f19ae0b5f6032135a022a5c02bb1fddb209c3113597fd9dc961:
A39.506s/299WS/158SSE, B35.512s/258WS/142SSE, no close/error; both independent
Keycloak/public callbacks/business UI, legal32MiB exact upload and all-NIC isolation.
Only cookie-absent optional metadata401 and pre-edge-login me/capabilities401 are
explicit expected observations. No anonymous metadata bypass. This case is not32AC.

Second fresh case5a8fe03a3184b72f755e-3f5ec210b63199db4378 FAILED, cleanup success,
rawdbf7dbf308636d83fc60af911dbe8c01a835d53811f7b4ee7b2219709f118f86.
Reader/manager/foreignowner/nomember/operator role boundaries passed. Connector
control launch and edge local me200 succeeded, but edge projects expected403
was503 and several assets503. AgentA reports connected/disconnected/connected,
B stayed connected. Existing control WSS log shows peer EOF at20:30:11Z, close
time overlapping those requests; it does not expose Agent's first cause. Do not
retry/relabel403 or infer proven root cause. Need finite close-code/lease/watchdog/
transport observations and a triggering regression before the smallest fix.
Parent independently read both results; early80 UI remains a separate review.

Independent minimum fixture Source245 exit1/13.65s raw
79fba5e577b4d0704123f6d222400f35bf9f690fa68ff3228723ca69447b8eaa;
minimum-current-245b75456347 summary testExit=null/failedPhase postgres. The image's
temporary init Unix server satisfied pg_isready, Docker's listener accepted TCP,
then Unix psql lost the socket during final postmaster handover. No Go case ran.
Exact CIDb73042d61b4562fc1ee734fdc7a147c06445948a6018dd183f997daeffa41145
and NID2817c2e4d638d7539560d2cb27f904bbf2003717770a93c58fcef721d0c154c1
both removed. Replace readiness with authenticated final TCP SQL verifying
current_user/current_database/version before Go. Fresh source/result still needed.

Source245 provenance gate0/.04s raw
3fb21f4f6005ddb40b029b43678607347c9896e83944f0abc197ea6501a338f5.
Modern guidance focus search0/1.51s raw5c7fc81af730eac03376d6d3f7bca298549fc12698f44658d12c4b8ff3aee079;
forms/accessibility retrieve0/1.27s raw37c7ddf440e327264acff9d834893fb9b5e14568de108786c34f533fd726bff4.
They guide upcoming local editor focus/label/navigation corrections requested by
parent's early Source80 review; no final review or UI acceptance claim yet.

## Parent early UI REVISE (artifact80, not final review)

Parent review state/parent-ui-80b3cff1/EARLY-REVIEW.json SHA
cf2eb3345570fff495627b10b95f572468f0b559c5a208e64ea7781bc9ca316e:
double input focus ring, editor BODY focus, missing canonical tenant causing duplicate
list tab, invalid trailing-slash target placeholder, and detail accessible name
missing visible label. Local fixes documented in DECISIONS and implemented; actual
new Source/browser/forced-colors/keyboard/nav checks pending. Add a real-validator
regression reading the displayed target example; do not loosen origin rules.
Parent closed new contexts without saving data or opening material. Old80 evidence
and parent's readonly helper timeout remain their own classifications.

## Early UI static proof and final-TCP minimum Sourcebe716665

lint0/2.42s raw318c3cba0aa7e9b32a821b197d41efeaca172382f687109e270956210f9417aa.
Actual displayed example + unchanged origin guards race0/4.37s raw
e20842417a452266f96ef76f049de9cc419121e400450f04d27e0e6d17fdc3a3.
New independent minimum TCP fixture exit0/16.04s raw
c12980e21bc68194b18dafcc722bef67df1d5b487e60294c972206892fe24ac3,
minimum-final-tcp-be7166657dbb; inspect its own summary for case counts/CID/NID.
This succeeds only that Source; no new browser/visual pass claimed for UI fixes.

Read-only245 failed-case timeline: edge-a completed local me200 at20:30:11Z;
controller shared WSS peer EOF at20:30:11Z and a new connection20:30:12Z. Edge log
contains no500/503 business status before that EOF; definitive per-request origin
and first close cause were not captured. Old AgentA JSON has no timestamp/code.
Add finite typed status/lease first reason/proxy error tag/daemon timestamps and
retain the original failure. No transport fix inferred or budget changed yet.

## Source6124b7e8 diagnosis regression result

Tunnel/edge/runtime PG race exit1/68.67s raw
31d817e7db33b074fe8dd5099cd8f694beca308e6b876457b302c2ec98392b85:
all selected packages/cases passed except TestAdmissionPhasesShareAbsoluteDeadline.
That test failed its credit assertion at0.15s, not its deadline limit. Inspection
found its test goroutine sent done before deferred release executed, so the
observer could read the still-owned slot. Publish completion after explicit
release; keep identical150ms shared deadline/300ms check and production limits.
Do not rerun without recording this failure, and do not claim whole command green.

The Agent handshake event now carries only bounded HTTP status, independent of
untrusted reason phrases; no raw errors/headers enter normal logs. This separates
old revoked-credential handshake rejection from WS peer close/transport errors.
Final-TCP minimum Sourcebe716 inspected: PG170012,9minimum subcases pass plus
parent aggregate, testExit0, go rawSHA
dceb9113c44460274439f3ae2ebe5a7e4cdf36cce16f9480a4177760fc3167a1;
CIDd655bbe3b0524bc21c09a1375ea3f0923eaeef6a7b4ea6b7714d134db1488e39
and NIDd8742a39a06ed8d15252410ec6f1328536385704dde3f84812cadf787d79d05b
both removed. Only that source's minimum proof, not final current-head acceptance.

## Source3e80a9ae focused evidence and new UI case

Focused admission/typed-agent protocol race exit0/5.35s raw
7399f8a962f2bce637ec54ee2653e7533c271cbd7192cb35e415028626b2ddbf,
clean/unchanged. This fixes test completion ordering only; the genuine245 AgentA
503/reconnect remains unresolved until a new real case records its finite cause.
Add current-generation/enabled/deleted/site state and last verified local identity
to the private structured case report, excluding credential hash/value. Timestamped
Agent/controller logs + per-response gateway tag/correlation remain required.

Append independent third fresh-Dataset UI case, explicitly fault-injected-live:
canonical tenant/detail/back with page2 state and no duplicate tab, initial input
focus, draft/focus through live background refresh, Cancel focus, one input ring
at4 widths/forced-colors, and server-valid target example. CDP response-stage abort
occurs only AFTER an actual rotate HTTP200, discards material response (never
reads/displays it), requires locked writes and refresh+explicit NEW rotation.
No request retry or material screenshot. Ordinary screenshots require closed/
cleared material and carry Source/Build/hash/category; only their fixed prefix is
allowed in the public CI artifact. This new case is not yet run or passed.

Sourceb081 lint0/2.43s raw318c3cba0aa7e9b32a821b197d41efeaca172382f687109e270956210f9417aa;
preview/mount/subnet unit0/9.86s raw2080fa537bc70b97260e5a075d0052f5b0240628b6993ca61b98464769a915ff.
Read-only CSS inspection finds shared starter-application.scss:71 still adds an
inner input outline. Suppress only that inner outline when the same focused
component wrapper supplies the explicit high-contrast outline; unsupported :has
continues to use the inner fallback. No shared styles changed. Browser proof is
still pending, and the original245 connection failure is not fixed by diagnostics.

## Source35751ee9 fixed three-case evidence

Full immutable-source run4569de1f-19e6-4c3d-8d5e-3feb851b390a exit1/597.59s,
raw1945c41ed503fcdf8e8ebdf4e22fe635966ae956c027b40e47c8709ecf6460a3,
clean/unchanged. All share Build8d7849bc-b5f8-4ce0-ba96-64712c03379f,
artifactf524064705eb3b74140104169b4b48268fce5a36eda3f711a9c5dcfe9bb91a1a:
- original cold dual-edge/Keycloak/business/upload/35s WS/SSE case passed,
  cleanup success, raw0ebd4d4c74e8aba379842caae58497b30b7fb77fb79ba651827020ee5656ac2a;
- independent permission/connector case passed, cleanup success,
  raw7365e3e9b700f42b21cf812c1f8a6a38c8ec6734d7b0e2117251358c33b0f335.
  AgentA/B attempt1/generation2 throughout test, only stopped/cancelled in finally.
  Edge connector me200 and business read/write403; no proxy503 this time. The245
  intermittent disconnect remains UNRESOLVED, not fixed by diagnosis or one green;
- new independent UI case failed, cleanup success,
  raw73cc6c08d686b5a0b3c79a2c9419aee61ac798b793b02fd56bdbaf6eacc0a10c.
  Canonical tenant/page2/detail/back/no duplicate tab and initial editor focus
  passed. Draft survived background refresh but focus became BODY at helper190.
  Context refresh temporarily makes available=false; form inert defocuses it.
  Remove only this module editor's inert: save remains disabled and both submit
  and parent mutation still check live available/permission. Draft editing is
  local state; confirmed permission changes still invalidate the view. Strengthen
  browser regression by holding the actual refresh request, checking focus and
  disabled save while pending, then allowing the real backend response. Forced
  colors/screenshots and lost registration response were not reached, not passed.

Other357 fixed evidence: full Starter PG race0/85.15s raw
804de402f8c1465bbeb4bad4c1be7298e85f152b245bdd9e4a4290b9d12fd97c;
selected tunnel/runtime race0/65.73s rawa45bac93e6ce663d2a929e6e9e79e4ff11fcac4a310dbec2761ae73adcdd56d5;
nested race0/14.77s rawad7d1066066813d283fe7406078eba8b53d2874d72109ed41bb7e3f9cdfd18e7,
vet0; advanced+CLI race0/8.52s raw2f176d97d366c1e9f617bb6441462d3814b48462685e6bf5cfbad5ca6d866b88;
lint0, provenance0. Independent minimum PG170012/testExit0/9subcases pass,
go rawefdc2a663e3d4eea1f817f2c30fab81e342efc185bba24ea16e0368c7374ef4d,
CID707bc1bc5eae87aa840488039a0292ed66bc5102a7c12d5db7e340805be412a9
and NIDee0cf321e8556e5c6873ca8e732691f5657d3b67d101892105cca1720a29854a removed.
First short-SHA suite call was rejected before resources (exit1/0.09s); first PG
command additionally listed nonexistent internal/starter/edge (exit1/65.35s),
raw d97cbd41e4038c5a618a616efc8ccc2b52e678d5832e9886f0823399e5014744;
corrected command includes tunnel/edge via tunnel/... and is recorded separately.

Retired exact old80 preview with its verified frozen80 source/original Environment
hook, instance7c6f4363-88eb-4f8d-8ebf-6adcd690c9f9,
allocationea7ff203-a39d-4194-81f5-0acfdf645aef, exit0/11.78s,
raw130e22af02e5564f3988dac55a08bc0d779db5f1282a691db7370581630ba632.
Original logs/process retirements/resource cleanup remain in its descriptor;
PID1 states are actual observations, not inferred child/graceful exit claims.

## Source935dc688 UI harness failure and live preview

Explicit UI case run13fc6e68-d978-4b7a-8273-915c248466e6 exit1/194.25s,
rawc39a0b508c4962f89a2cd9806e82ab2828b13fd555dc5c58f4e2052f012d26a6,
case rawaab22451c9d2906e2758c2a6b60363120e994dd6e796e014f198f14c8f63fd26,
cleanup success. Playwright routing reports `Route is already handled` from the
awaited held handler; no final browser report was written. This is a failed
harness attempt, not a new product focus verdict. Replace delayed page.route
handler with one finite CDP Fetch pause/explicit continue, joined disable/detach
in finally, so teardown cannot race an unresolved route handler or mask primary
assertions. Add real pointer click + Enter while caps is pending, observe zero
mutation requests through successful refresh, retain draft/focus and restore save.
No backend authorization or product implementation changed in this correction.

935 preview startup exit0/148.99s, rawca384fe675a59fd16c4c1b418759f72d1ec0c13bd83590816da9bc8f53abb241,
Buildba4703e0-fb3d-423e-9ffd-383dbca94c5e, independent from formal case.
Its release edge binary hashc779682e4ebf13ac2341f5317a59463385c0a7f380899340c1ccf40930158d25
matches manifest and actual version935dc6880b154c2e9825ccf643aee55492fae705;
Go1.27.2/Node24.22.0/pnpm10.34.8. Actual edge version and advanced-check exit0.
The latter has the legacy completion line after JSON; two private evidence
parsers incorrectly assumed pure JSON/JSONL and failed, then the explicit
JSONDecoder+exact legacy-tail parser passed. Preserve these harness failures.
No full acceptance claimed; live preview and valid binary/declaration are separate.

935 first explicit UI launch used an incorrect manually copied full ref, exit1
before allocation, rawf23eed50a034f483c83aabc5b0b8982990b7713b8047a3314d0c5db4f46ab447;
correct immutable source came from git rev-parse. Do not reconstruct full hashes.

## Source935 artifact/helper666 new independent reds

Preview instance36feaacb-9f6d-4920-a865-bc537e4cbcc4,
allocationc7b22ef0-0a1d-4d1e-a6d7-f073ad670caa, Source935dc688,
Buildba4703e0, artifact3209bfd790e297bff217393c77729f5ed290aba25423aa56cef019f6be41e99a;
helper666 private diagnostic exit1/27.75s raw
3f24770a0837bfd8685aefd37a74ba68297f77f236d71d22179036acb90b6e76.
Six GET cancellations/wave+two-edge WS/SSE: first3 progress200, wave3 progress503
at1796678086754, gateway_transport_unavailable; both original streams still
progressed, no Agent disconnect. Exact read-only log capture exit0/0.35s raw
604e7433528b3f19fc9acaf6d261f069f2aacf4a4ca29d329e910d3e1dbeb425,
private/diagnosis-1796678187559/summary.json: Aconnected21:14:38.350Z,
Bconnected21:14:41.289Z, attempt1/gen2, no disconnect/lease end. Distinct new red.
UI canonical navigation passes; real caps pending disables save but focusBODY
fails helper199. Shared ancestor inert makes935 product correction incomplete.
Parent confirms the finite layout exception documented in DECISIONS, docs first.
No forced-color/ordinary screenshot or lost-response pass yet; preview retained.
Old80 exact cleanup inspected:15runtime containers+7networks removed;5negative
containers removed-never-started and exact absence verified. All PID1s stopped,
IdP143, other14 PID1exit0, no OOM. No inferred child or graceful-exit claim.

Source360f2e11 implements only the documented finite layout exception plus
direct form submit regression; not browser-verified yet. Before the next fixed
artifact, add only finite gateway rejection-stage/correlation evidence to locate
the new canceled-GET progress503: lifecycle, socket, admissions, live auth/fence,
version/generation or proxy construction. Existing HTTP statuses and auth timing
are unchanged; reserve and strip upstream imitation of stage/correlation headers,
and log only finite reason+generated request ID. No transport/IdP fix is inferred,
no third-party file, worker, budget or retries change. Original245 and new935 red
remain independently unresolved until evidence identifies each cause.

Extend the same independent UI case with real confirmed tenant change, an
independent operator Keycloak context applying audited role preview+PATCH (remove
only Alice application update), actual fingerprint refresh removing the draft,
forced original API403, audited restoration without draft revival, and explicit
test-only expiry of that bound user's one real BFF DB session followed by login
redirect/API401. No external token/cookie is read and no identity fallback added.
The expiry is fault-injected-live SQL in the exact fixture PG, not a production
session-reset acknowledgement while HTTP is running. Existing EnrollmentDialog
available watcher/clearing remains unchanged. Results are still pending.

## Sourceb153 actual evidence and recovery409

UI explicit case exit1/362.77s (180s case timeout), cleanup success,
raw3d69bf41362a713f61a710051362cc2f24f77d6b6faa3e3f4d37f3de72b581ae,
case rawffb0aed4046f23f6b065eabe0fdffd600da180a3f935191943362715cd765cdf.
Eight ordinary normal/forced-color focus PNGs at1440/1280/390/320 exist with
pre-capture focus/single-ring/overflow assertions, material closed/cleared. Index
state/worker-browser-evidence/b153-ordinary-index.json SHA
da21de4081dcd3ffdd9aedde940704787335021dd2bc2a5e6abce54460ec468f.
Worker viewed normal1440/320; parent independently verified8hashes and viewed
normal/forced1440/320: double focus resolved in those images, not whole UI pass.
Controller log78d7b103be431c00480502130cdd8ff2416ec0fd9ea9749d85ce42f7598343b3
shows seed rotations200, lost response mutation200, then explicit new rotate409.
Capabilities became ready before local fresh agent row loaded, enabling an old
version. Do not retry or change409. Require both not-loading and a successful
current snapshot for local controls/original handlers. Failed reload keeps that
snapshot invalid, even after loading=false. Header refresh remains usable.
Stale/unmounted editor submit returns without mutation; draft text/focus stays.
New real regression holds agent list after caps ready and proves physical/synthetic
click sends no rotate until fresh version arrives, then one explicit new rotation.
Also revoke only this fixture app role's existing SELECT on agents to produce a
real local500 while caps stays valid, require writes/old credential action locked,
and restore exactly SELECT in finally. No resource DELETE grants expanded.
Browser waits now capped10s per phase with sanitized progress receipts; total180s
and every product deadline remain unchanged. Role/expiry steps were not reached.

b153 targeted PG race0/49.93s raw2d3775742e355e11a77cb30184fa4d4171eee7b21d1e04139d8e59b106f89fac;
lint0/2.78s. Incorrect state script name exit254 retained (raw519d361a...);
actual package.json test:state exit0/0.65s raw8fde9a210089332c692036a1f363e1368446d73c9f8b69992aa55979f1188e8f.
935 original frozen-hook retirement0/12.86s raw6f927150ac5173c07475c0d53849d57d77dfc2473798a4db0200b4c964d0297b,
15runtime CID+7NID removed; actual IdP PID1exit143, other14exit0.

New b153 preview instance4041cbc6-1bc2-40e5-8c03-30c541704cf0/allocation
3438a075-659b-4ca8-87d8-8298918fa9de, Build7cb0d1b5-43a8-4800-8690-6429d4ce9116,
sourceHashd272a95fa125a7d400ec722c6a307b71d5cbe36e393fbc395e7c962761eb99c9,
artifact5b77f20b8c0ef01b538f4326d712c27e5ae89334843435945cc4c37e742e1c07,
startup0/146.24s raw5d0a07b9d0448ac0592041eb73489083f7b27d6e9be98e66bd7d188f20f4a8a3.
Its independent cancel diagnostic exit1/16.9s rawe8de3b21fa43dd126e9fa18adaba42adeb050cf5273feee4c4d709385a62bc1c:
first non-canceled progress503 wave1 at1796678830772, requestID
4db9add2-eadf-475d-a9b3-a299151ee907, stage initial_authorization. No edge Dial,
credit or target proxy had started. This stage still contains gateway DB reference,
trusted Verify (local DB+IdP), and Decision DB checks; do not assume Keycloak.
Split finite substages/error classes/context state/elapsed next, no live-check cache.
Original245 WSS disconnect remains a separate unresolved red.

After UI recovery fix8ed4b2d9, add the documented finite failure-only substage
diagnosis. Real DB regression exercises reference rejection before Verify,
Verify failure, and actual live connect permission withdrawal rejected by the Decision.
Hostile error SQLState/category text is rejected rather than echoed. Runtime
preserves original error identity, labels only known provider/identity/storage
classes. Original live checks/timing/statuses and source remotedialer unchanged.
New real UI/diagnostic runs are required; no root cause fix is claimed yet.

## Source2dd20aac actual UI and provider boundary

Formal UI run9f0e76aa-8163-4fbf-86f9-eb6e4628496a exit1/196.86s,
rawdd0b6e674dac5307628e7511880dcbad3dcedb91c03d7d22e11fbb140c07af16,
case221edbf16e3be59274446b097d3680799a89c8711acc927a05771e807182beaf,
cleanup success. Structured steps pass canonical navigation, explicit focus,
real pending-caps pointer/Enter/dispatched-submit zero writes,8ordinary focus
screens, Cancel, target example, pending local version zero credential requests,
fresh row then explicit successful new rotation after committed lost response.
The next actual SELECT failure returns503, while the test incorrectly expected500.
http.go send's existing storage contract is503; preserve failure and correct the
oracle to assert global unavailable/inert+write lock, not success. Do not count
this as independent local-snapshot proof: client503 itself locks the context.

Separate real502 proof uses only the case's exact controller: hold its two child
requests after successful site read; inspect identity; docker stop10s, verify
actual PID1exit0; restart the same owned container with original /tmp/start-app
gate closed and actual NIC intact (assert gate absent), causing real front502
connection refusal. In finally restore its original gate. Require actual readyz,
me/caps200 with same identity/fingerprint, global refresh control enabled/no inert,
but local stale snapshot still locked/no writes until an explicit real reload.
No mock store/status or URL/backend override, no new host mode/port/service;
existing10s browser/stop bounds and180s total stay. Restore grant/controller in
finally; record intermediate PID1 states separately from final resource cleanup.
Role/expiry still pending; not reached in this Source's formal attempt.

2dd PG diagnostic/lease/proxy race0/18.69s rawfef2b94e274f66518a1cd20b40b8e00fbda7104a2d5522a9bd4e832e831415fa;
lint0/2.86s. b153 exact frozen-hook retire0/13.04s raw
2d2172c33594ca0af655ca9c619ecf3d5fd2624aa2a140cd80d9d5852224e5ae,
15runtime CID+7NID removed, actual IdP PID1exit143/other14exit0, no OOM.

2dd fresh preview startup0/146.67s raw211f0f43415f7e50d1e9ea3e9cd1675ad8b040eca44e89654b1ac4fcfe6de1b9,
instance8322c4ef-118a-4a2e-9564-ac926470fffe/allocation9d50abe5-e20c-471c-8fc0-4eedd8382be2,
Buildee13efc5-3178-40f8-a338-92dfba67c0fc,
sourceHash63a09d5ba39fe617270ac77209a7ddea930f2de755efb358b42c24cade07a073,
artifact0df355c845b37227fbaf93d3b79a0f156598cc1d0ed23c8fdd2283f3d556f301.
Private cancel diagnostic exit1/17.85s raw862adb368f0476135ab85236e0a6ebf686dd608545a1f809651580433521d61d:
first progress503 wave0, requestID321252b0-ad25-473b-82e6-ee15e214e596,
at1796679837226, initial_authorization.control_session/control_identity_provider.
Actual log: ctx active, reference0.490948ms, verification22.477264ms, decision0.
Known provider availability error proves introspection boundary in THIS run,
not HTTP/network/parse cause yet. A/B attempt1/gen2 throughout, no disconnect.
Original logs captured read-only0/raw1c49ef529e15357fc00b3d1d1b6cd0b7f8e64b79155d06ab588f73b785bb353a,
private diagnosis-1796679940418/summary.json. Parent now owns a read context on
this preview; DO NOT retire it until parent explicitly closes that context.
Further formal/fresh diagnostic allocations remain separate.245 disconnect open.

Add only the finite availability details justified by that real22.48ms provider
failure. Original ErrUnavailable identity and HTTP503 remain, with fixed Error
and no raw cause retained. Actual HTTP unit cases exercise503, truncated200,
closed connection, cancellation and bounded HTTP2 numeric error codes; the older
full fake-IdP login/live-binding outage regression also checks its real status.
These are protocol/privacy unit proofs, not Keycloak acceptance. The next fresh
formal cancellation case must capture a real underlying class before any fix.
Parent now has a read context on8322c4ef; retain it until explicitly closed.

Parent subsequently reports both8322c4ef contexts finally closed, no readers.
Independent UI attempt2 at state/parent-ui-2dd20aac/attempt2/result.json:9checks,
0business writes/material openings; initial focus/single wrapper, Cancel,
tenant/detail/back/single list tab,390/320 bottom44px hit/no overflow, real reader
local binding/detail and no write/connect/probe/credential controls. Parent's
attempt1 readiness-harness failure remains separate. These subchecks do not close
formal UI case/forced APIs/503/245/capacity/full acceptance.

Append fourth independent live cancellation case, preserving original3 titles/
identities. Six GETs/wave,20maximum, explicit browser abort; stop at first error
BEFORE abort or on the separate uncanceled progress request, retain correlation/
stage/class. Require200, then both existing WS/SSE each35s. No business write,
retry, overload relaxation or complete criterion inferred from socket online.

## Sourced2babf99 fixed protocol and UI attempts

PG externalauth/tunnel/runtime race0/70.38s raw26e4116433c85930f68c7246c000b99f5eaee2da6ad2844957225a7c5b332577;
lint0/2.83s. Fourth live case run d53dd1a3-1594-48bf-bb58-16089eff478e,
Build3193618f-5455-4374-b194-27999bccdd14, exit1/198.59s,
raw d3aa85325a9070ab9e909d37f4fc4623b9ab4c41ad70bd78b027e3468e6fa872,
caseed0e811c54f12b630e4e96f0a010b1424516978a029c077dcda854d2e65e76a2,
cleanup success. Wave0 progress200, wave1 independent progress503,
requestID3c08eafa-4368-4ba4-b4a8-010f2c02a860 at1796680538672,
initial_authorization.control_session/control_identity_provider_peer_eof.
Actual context active, reference0.449255ms/verification37.626341ms/decision0,
provider_status0/protocol_code0: provider HTTP exchange returned EOF before a
response, not a DB/Decision or tunnel target error. A/B attempt1/gen2 until
finally stopped/cancelled. Controller original log0e55523f88fdd76d12db544984bce958212499f0c7951d342e482fca0e3a4eda.
This is not the cause of the original245 WSS disconnect; that remains open.
Parent identified a coverage gap: old pending reject handler unconditionally
called any rejection cancelled. Preserve this Source's result and no broader
claim about pre-abort rejects. Next fixed test records signal.aborted+finite
errorName; only explicitly aborted AbortError is expected, everything else fails.
An actually absent owned browser-loopback port9224 plus credential-omitting fetch
exercises the shared classification before abort (no foreign service/network).

Same fixed artifact explicit UI run6a176125-a259-471b-ac57-21614e0c323c,
exit1/183.64s raw00f2a7e598dbe619cd6c2d81d3ac9cd40cdcb50bc6e3c3f2d575f22257e7241c,
casefad0e5637aff6782a37cf9adc7881d4de81cd616ee8442ff8340f38d05d5cd2c,
cleanup success. All earlier focus/version/lost-response steps and actual503
global lock pass; actual front child502 pair produced, then healthy me/caps read
too early after controller restart and got non-JSON front502. Source inspection
of task-installed Playwright1.61.1 coreBundle.js23502 shows sync predicate truthy
checks; an async false Promise is truthy before resolution. Actual blank owned
context experiment (no network/login/writes) returned false in102ms instead of
1000ms timeout, exit0 rawe259154d729727f183c48bc3465f6d583e4c2aa72759906a7a171b06574e5488.
Replace the async waitForFunction with explicit awaited health fetch polling in
the SAME10s bound, status first before JSON; no store change/business retry or
deadline relaxation. Role/expiry not reached, no full UI/case pass claimed.

Add the documented failure-only httptrace snapshot to resolve whether the
independent provider EOF actually used a reused/idle/HTTP2 connection. No fix or
extra request is made. Real HTTP unit checks require actual cleartext connection
observation, not inferred cache/reuse. Header/body/token/URL/peer address and TLS
identity material are never retained by diagnosis; protocol/category are finite.
Keep explicit health loop itself finite after its10s absolute bound, even if the
outer Promise race expires. New fixed browser/race evidence is required.

Fix the earlier actual935 release CLI finding: advanced-check and the new offline
identity-sessions-reset should follow existing structured commands and omit the
legacy `starter operation completed` trailer. Only those two new commands change;
offline checks remain DB/secret-free. Verify actual next release stdout with one
strict JSON decoder, not the prior explicit legacy-tail workaround. No stopped
acknowledgement is bypassed or faked to test identity reset on a live deployment.

The cancellation oracle's final verdict now retains ALL bounded reject records
(signal state/finite name/phase/time) and applies the SAME expectedAbort predicate
to the controlled rejection and every wave. No unconditional cancellation path
remains. A separate owned local document is the browser shim's intentionally
denied HTTP421 entry (no debugger metadata), avoiding mixed-content/private-net
permission ambiguity on the business origin. Own probe proves loopback9224 is
unbound; credential-omitting actual fetch must reject BEFORE explicit abort.
Unexpected resolution/cleanup-time abort fails the oracle, not passes silently.
Original three case identities remain unchanged. New fixed evidence pending.

### Source6fbfb380 fixed cancellation observation and release checks

PG externalauth/tunnel/runtime/starterctl race exit0/69.84s, raw SHA256
e851863cf61844eaaec784599f4fd6f5875b0675f948d08450973d133ab19605;
lint exit0. Clean source and unchanged HEAD recorded. Formal cancellation case
run51167fcb-2a45-4ad7-83c2-450516e9f792 failed, cleanup success; runner exit1/198.84s,
raw6b68d7bc631152cf93fd41e18aef591561998cd9bcbe2b1a8dfcbec7fb6f6b31.
Build69aec18e-e88f-477f-8eb8-82b6b8387dc5; case raw
ce4a69a92dcc6df8d49a2eb5b1e5f4f2be67d66eea98eff5315a52b49ae79fc3.
Failure request480c79f1-ae49-4e9d-8210-e4500cdf5b13 is non-canceled provider
peer EOF on reused idle H2 connection; controller private raw SHA256
54b05f2e0dc92f35b39fdf654c54f5d14b4f65d22dce83df8f3f6d081a31b6cd.
No product fix claimed;245 disconnect remains unknown/separate.

Same artifact UI run15aee1c5-1f42-47e3-a7b2-5d49f45cf8ca failed, cleanup success,
runner exit1/193.15s, raw5d218edab9b9f5e2df13427dc96eb16f7568fdf216106a9bfd523eea6b598f68.
Passed prior focus8screens, held caps zero-write, lost response/fresh row, real503
global lock and real front502 local snapshot lock; stopped at confirmed tenant
transition. Role/expiry and whole UI not passed. Keep original failure privately.

Actual release starteredge version/hash and strict JSON advanced-check exit0;
identity-sessions-reset without stopped acknowledgement exit1 as required, no
live reset invoked. Proof state/worker-release-evidence/6fb-strict-1796681532698748104/summary.json;
Agent SHA256fbd41daf1cbc84eab7f8b8e6475bb18d2a6675337d34ea264648371593901ce5,
ctl SHA256f5eebdf3cf7e8075c36b0e5099d47791b3bc99b7de198133368c15dd8a0b0aa8.

Add a real TLS/H2-capable regression before transport correction: use actual
Service.New discovery, five live/expired/canceled introspections, joined canceled
server context, exact request count, no redirects, and unchanged ordinary H2/CA
policy. It must reject H2/reuse on the introspection seam; red run follows.

Real TLS regression Source346f43258700223f3c8e8738185696929cec79d7
exit1/2.13s: exact assertion introspection shared an H2 or reused connection.
Raw SHA256d86b887e0f1db58929888304fc5679976c6ba06646474e093d63cd0f261505ea.
Cancellation completed and independent live check reached its assertion; no
compile/environment failure substituted for the intended red seam. Implement
the finite derived client next; original fresh Keycloak reproduction still red.

2833b0fc initially applies isolation to all OIDC clients (not tested/deployed).
Before any validation, correct it to trusted control profile only as parent's
explicit scope clarification; record this intermediate source, do not call it a
passed product change. The red346 test predates profile selection and exercises
the same TLS connection ownership seam; subsequent fixed test opts into control.

### e456 bounded connection experiment and full UI case

Sourcee456693fd6b88ee30117f5b6daea165d7cddaf46, Build94741885-da51-4e18-8133-51a763ffa00e.
Fresh case4 runb921e027-e841-4787-b344-e9f55ab2c73f passed/cleanup success,
runner exit0/238.23s raw4899d02d66c032cf2718754ed682642d04b1f536ce5cc101682a9afb3154a650,
case raw5206ceb2a69aa926521401cfd2f75701b69c03d20a72d36c2a0a3804574b0df9.
Controlled pre-abort rejection plus20waves/six explicit aborts each and all
independent progress200; both WS/SSE stayed active39485.7ms/35511.8ms. This
supports independent-connection mitigation; H1 versus reuse effects unseparated,
not proof of H2 protocol bug or historical245 WSS first cause. No repeated runs
until green: this is the first fixed-profile fresh attempt. Budgets unchanged.

Independent fresh UI run18843ca9-fd56-4248-8be6-1f03ba3b3da1 same artifact passed,
cleanup success, runner exit0/198.68s raw2a384dcdeed866abe76a9119e5624f84006f2dc7aec61883c3b857c7f13320fc,
case raw9471548d457235cfb446a44382c36080d1a16432fdd47b0a7f9fcc0f3902d897.
All focus/8width-color screens/caps zero-write/local freshness/503global/502local
checks plus confirmed tenant transition, actual audited role-fingerprint change
and original write403, restoration without draft revival, own BFF session expiry
exactly1/API401 passed. Whole4case suite remains to run at later fixed Source.

Same e456 PG combined race exit1/67.63s: externalauth TEST build failed
availability_test.go55 no new variables on := after helper introduced outer err.
Rawfbd5a40b5686c40f6d018d82dd77a5ea0dbb4e45e615ce0bbf96a0c6f5b9d461.
Other packages pass does not make this command green. Correct only assignment;
add requested actual derived-client wrong-CA introspection rejection/no handler
arrival, preserving original H2 compatibility/count/cancel proof. Lint exit0.
Readonly fetch origin/main still867f41b2029b1178b19e9296257160c415921213, no drift.

4490a79a1592ce1d5dccddc3997d9d7a1f823e8c targeted introspection race exit0/3.52s,
raw87e5f7840f559a657ccef1542ed136f60f81fcfd84f729b2a413831e3a0a3b1a.
Combined PG externalauth/tunnel/runtime/starterctl race exit0/67.68s, raw
629ba574c027b4728e8be7ff0d07a042e757df895b9bfb4bd6a75645acdcbe7f; clean/unchanged.
Independent minimum-grant test explicitly skipped, not claimed PG minimum proof.
Full4case started from exact4490 immutable source checkout; results pending and
will remain solely assigned to4490 even if implementation HEAD advances.
A test-e2e --help attempt returned structured Unknown option (--help unsupported)
before allocation; no product/test success inferred. ParseArgs source gives
finite suite/source/artifact/target/case options; no guessed extra flags used.

155f1f7bd7fa130790a63e936dc5db1c2c304b86 resource observer/advanced/runtimehttp
race exit0/2.61s, raw a3f673baac63b63f92e00fd6b26497d0b76e32bccd6ed9549e83a3ac11af2214.
Only instrumentation seam, no capacity acceptance.

b91c4e7f5f0fbd7834c43a56d7efd822b00fc8f6 fresh role case run6a715911-474a-4c5a-9259-93f28f123ee2
Build2da24f9c-179a-4bb6-b256-4f17457e16b4 passed/cleanup success; runner0/250.06s
raw2cb3d43f5570f9c5a7ec4fe68768655c661166b73458bdff344b130af1e020cb,
case dec0e50b7a14562d7ccf56c3e9b0945862954a45de140b6d3347d34474105fa6.
Each original stream>=35s before audited connect-role removal. A WS703/SSE647ms,
B WS592/SSE522ms, new403; audited restore yields new200, no original stream revival.
Implementation HEAD advanced while this immutable owned test checkout ran;
result belongs solely to b91, never to later HEAD. Other six modes unverified.

4490 full4case run6628dafa-f7f5-4e27-aee3-deff9990e16e/Buildb01d2b20-bd1b-4b22-a506-3d4528ff57b1
cold case failed/cleanup success, raw48bf17fa1c25a5054fca7c153a4909c863ab48fc8cc748072ee7d3ba78a55c13.
Login control initially visible on each edge, later concurrent click timed out10s;
recorded HTTP events only pre-auth401, Agents both attempt1/gen2 without disconnect
until finally. No URL/page snapshot was recorded, error-context contains test
source only, so exact page state remains unknown. No cause inferred from absence
of an HTTP error. Add finite origin/route/visibility/focus/button-count/navigation
observations for next fixed cold reproduction; no raw URL/query/DOM, retry or
timeout increase. Keep this distinct from245 disconnect/provider EOF. The same
4490 permission case passed/cleanup success (raw029f43ba7c1da8de6e53ca9109c6078e0d45f0bdba603ff693ad096f8f93ce39);
remaining cases still run naturally, not a whole-suite green.

c65533f865cd3e557acd90b299226cdd8f344f0c finite measurement fixture builds and
resource/advanced/runtimehttp race exit0/2.03s, raw
6a3a23794bdaca840ab8638ae3c33dd8f6ae64fb17ee41b35afa44e4c3b9d094.
Actual TCP receiver queries SO_RCVBUF after setting requested16KiB; record Linux
effective bytes, do not assume requested equals actual. This is build/unit
evidence only; new capacity case has not passed. Public CI evidence whitelist
adds only finite per-sample latency/resource JSON, never cookie/config/raw trace.
The suite now has original4 +7 fresh revocation modes +1 independent capacity
case, each independently accounted;180s/retries0 remains.

### Independent red cases and exact old preview retirement

b91 membership case run ca573eed-0777-41f8-9453-5979e484bb19/Build2da24f9c failed,
cleanup success, case6bc919e2062d81ff63a82530cd996d4c52958f701f634c2f51f87af920a401d9,
runner1/233.72 rawdc414c8c2b9f75d9e2dfffd8d2e8e395cff1f329eea6601a268d7094fd5d7ed2.
Actual invalid input400 occurred before member mutation; both35s baselines pass,
no membership revoke conclusion. Correct helper to canonical audited Revoke.

c655 cold diagnosis runb8b08957-8286-4e1f-86cf-21384ab12746/Buildbb5ebba7-a3b5-470c-997f-61ebabd58735
failed/cleanup success; case9c928f9a8a8e27d1c223cd56f2626c24b3a69126f25d40396ecb036c89c53655,
runner1/244.6 rawfc17eeb04274e223ba2a9eece28c4fe5984250dcd8d52b2f9ea79b257cec1af1.
Both pages finite login route, initially complete/visible/focused/button1; after
upload starts ordinary DOM evaluate unavailable even before click. Both click
actions time out10s. No unexpected HTTP or Agent disconnect. Browser PID1 OOM
false/actual exit0, not evidence all child renderers healthy. Add failure-only
serialized foreground probe and private-cgroup counters/tmp free facts; retain
original failure (no retry login); do not infer first cause yet.

Source2dd old preview exact instance8322c4ef-118a-4a2e-9564-ac926470fffe /
allocation9d50abe5-e20c-471c-8fc0-4eedd8382be2 retired with original frozen
verifyFrozen then original Environment hook. Actual runner0/12.69s raw
35fa3001cd903cbcb640864758752556ddcadf4ec7ba10977b81b637bfdae40f.
15 runtime containers +7 networks removed,5 old negative never-started containers
already removed and exact absence rechecked. Actual PID1 exit14x0/IdP143; noOOM.
Not a new product/SSO test; no graceful child exit inferred. No parent readers.

7b8 capacity release build0/19.34s rawea9cc5311b9be0c9c4ba98fea98d9616868e953683cb8ccea8af53bcf44c2a26,
lint0; capacity NOT RUN. Oracle corrections (bounded target lifecycle by fresh
allocation ID, actual phase counter deltas and post-cancel target end) precede
first formal capacity test; old artifact preserved as unmeasured intermediate.

44cdbebe7968a02ff368e9ecf708ee4af9658d28 cold failure-focus attempt run6d99a75c
Build27c47f59-ea31-4838-9831-64741389de30 failed/cleanup success,
runner1/222.7 raw756fdaf04211145b61bd5d7e253aec91580a1fb6156145f31bb2603682f4b9d0,
case6f9f65d0e6ce9ae4f5dfca45dd7e49b22baf2c00b6c97ba4b7c2f0aa19d967be;
clean/unchanged. Browser cgroup pressure/focus facts in DECISIONS, no root cause
claim or deadline change. All runtime resources cleaned by exact allocation hook.

b91 actual Keycloak Alice disable case run3f69214d-0185-4ec8-84bd-923b35ed9ee9,
Build2da24f9c passed/cleanup success; casefd410b26d265b390513b7797ba43372f6825ce1967d4a08868f7cb0edbf32714,
runner0/219.88 rawd0989667f293dee0777f2c8d776887d69bf800c71954545fc6cf27a6725ba87a.
A WS614/SSE552ms, B WS613/SSE615ms, all new401. Frozen product/browser Sourceb91,
execution worktree7b8 later advanced/dirty during separate implementation; not
44 evidence or same-current-HEAD full gate.

4490 complete original4 run6628dafa exit1/831.35s, raw
760ddf771d341d040ced5116fe9b3d9c2ac505bf25701c4416a47bc27a2a7943:
cold failed, permission/UI/cancellation passed; all4 cleanup success.
UI rawde3a6cee0e319c2a4dcfcc178a3cdb1f54f58fe0a75b90dfcbe2fe327fb6dfa4,
cancellation rawa3bd5378824d3be6cfad8e2aba36c592da52c0eb745627d8f8cd1196bbea63da.
This run's immutable Source remains4490 although implementation HEAD advanced.

The bounded browser producer explicitly sets highWaterMark1 chunk and records
actual generatedBytes alongside received33554432/digest/protocol. Each pull
enqueues at most64KiB, never fills whole body in start. No HTTP1 fallback, CORS
change, redirect exception or retry; same browser1GiB/product budgets remain.
New comparison not run yet; successful result can only establish this streamed
load is observable/completes under these budgets, not isolate Chromium cause.

### 935 streaming comparison passed; first capacity remains failed

Source935c1bc6878e8f7cf25a8a2bda620ac21fa6a1ca, Build229e0f6a-e9a8-4d41-822d-ea2d8e341129,
artifact83de9972f9133397f2b5a7c914da8f67d7313dea71f0f72d4af9dddc5fad336d.
Cold runab145635-695f-466d-8384-9e38c2d3d4e4 passed/cleanup success, runner0/234.71s
rawea0ee97119103005c22b707106da3d6c752dac198e89aa23a6bcb460c4191ff6;
case68f4fc5557adf07627e12350c7acdce148371a5f49a3fba920644f31bf423774.
Generated/received33554432, original zero digest, actualh2; both independent
SSO/business UIs and A WS/SSE39518.4ms/B35512.7ms pass. Same1GiB browser cgroup
peak577249280/max events0/OOM0. Only establishes this streaming workload is
observable/completes at same budget; no single-cause Chromium/root245 conclusion.
Provenance0/raw3fb21f4f6005ddb40b029b43678607347c9896e83944f0abc197ea6501a338f5;
finite mount/subnet units0/raw33b8152ed662a38caa2fd16bcf71d12c280b06ad64010cef1000d3999a48d852.

First capacity run443b1f7b-4fa9-4dda-975b-ab0f63847517 same935 artifact failed,
cleanup success. Runner1/191.7s raw042a04192b6bd54e711683cb7a6feb2b97e70091edf38dd9de2c6b6e92e26e8d;
case46310313552705596565e2f4cc391b3523032c36967a080fc26261b1e77f7eec.
Latency200+20 each: directp95 0.520692ms/gateway91.5ms/added90.979308ms, actual
status/bytes/protocol/digest recorded. Only17 resource samples (RSS/HWM94261248,
observedGo70), not a full60s capacity result. Slow CLI exit1 and lifecycle always
unknown; original CLI error text generic, so no retrospective HTTP status claim.
Static source shows slowClient validated ProbeID but URL omitted capacityRun;
echo /large rejects missing ID before recording lifecycle. Correct that wiring
and add finite mode/phase/status/read-count failure diagnostics, retaining all
budgets and the complete red result. No capacity threshold tuning or retry.

### dc0c02ae offline reset unit/PG evidence; recovery still pending

Actual PG targeted race exit0/4.17s, no skip, clean/unchanged, raw
d0153fc45ca5e8103fbda4101bdfac6239538162ce06f1a3aa24bd5908a6e802.
SQLite targeted race exit0/8.84s raw45a29093069c4079e8dfbb8737aaf6e04b678c4f39c5567462eea52d38786b43.
These prove transaction/counter/CLI boundaries, not whole dump/restore or TN30.
Corrected fresh membership case runner0/235.77s, raw
31fd32da81f4d55a3a6e5c0f9f2423467e9ab32e1fd091fafa70bca2c4d3ceb2;
formal result/cleanup and stream times to be indexed separately. Old b91 invalid
400 helper remains failed. Four new explicit logout/expiry/database/provider
cases started against frozen dc0 artifact58c41393, not yet results.

4132 capacity full result passed/cleanup success, source4132e93e86893f9efe7b171b936cc9fea9abc3af,
Build442e0eee-7697-42b3-881d-1628c09523a3/artifact4e0264e405939489d5cf4494f71faed297a4f218069f31d3b5a954abd77b7b72.
Runner0/264.28s raw0d7435f357db88e036d0ff4aa0b5996b4dead892d2a839117422a26f286a38bd;
case5364187027f5fd0937f9347010ba6dc6d3470c67932dd68baea0937eb6bde6b1.
200+20 samples each: directp95 .201717/gateway90.3999998569/added90.1982828569ms.
83 resource samples, conservative summed lifetime HWM94347264 and observedGo175;
not continuous worker high-water proof by sampling alone. Actual slow target
1796685336765..1796685396822/1076378 bytes/request_cancelled,14 lifecycle
observations incl11 periodic, both-edge WS/SSE progress. Exact capacity/Drain
and cleanup remain distinct. Implementation head advanced while its immutable
source ran, so not dc0 or final-source acceptance.

### Recovery fixture first real attempt retained

8a006000 release39c0c1c5-192f-4276-b1e9-cba7320e95e1 build0/15.81s,
rawa83abb08ede670d27b0a10e92dce847128a7239ab42530ef8344d6e531658e00.
Dedicated two-PG drill testExit1/runner1, cleanup both independent allocations
success and source worktree removed. Oracle failed before backup at gateway
cookie construction: test called ConsumeEntry with background context despite
its required trusted Principal. Correct the fixture to use its already verified
human context; production authorization unchanged. Raw attempt retained under
oracles/tunnel-restore-7e8a3dc8-1adc-44d2-a0ab-83c082ad5f80;
runner raw58244b02c86b5041f1507ae791e2994f6c08f299545104752a20b71d7a098857.
This is an executed failing oracle, not successful pg_dump/restore.
Earlier b0 compile import-cycle failure rawc1ba80001f070d11d8122ac342186242a376c5ac7b683785e91c847e4a4cdf0f
was corrected by actual starterd subprocess JWT checks; 8a compile exit0/3.54s
explicitly skipped dedicated test absent context (raw5372deac4963b12bd46651ce74b28360d15b5dff9d93dcf662812fccae8a0a25).

fa92 second dedicated recovery test executed and failed at inventory before dump:
fixture used an arbitrary minimum30, but current committed migrations define28
public business/identity tables plus the ledger29. Replace the arbitrary count
with explicit presence of ALL29 required stores, then still enumerate/hash EVERY
public table (including additions). Product schema and acceptance scope unchanged.
Both independent allocations exact cleanup success; retain private attempt
tunnel-restore-e03eb9a0-2c11-4602-812c-34ec8e793b59. Distinguish an executed
Go failure from environment preparation in the new summary status.
A reconnect runner was accidentally given an incomplete/incorrect Source string;
strict source validation rejected before any case/allocation (exit1/0.09s,
rawfc46f8f3815cea6c652afcd67a4b1e1486deb285f2a5b0745ad2435aab008003).
Corrected invocation obtains exact full HEAD from git rev-parse and selects only
the separate reconnect case. No product pass claimed by either failure.

### 83bf dedicated whole PostgreSQL recovery passed

Source83bf1eecae31d5ba864b765411bff5256bd2420d/Build9db86244-18eb-426f-a109-cc65af7d53c3,
artifacta1a38d6f72999b368ae7c546338b2a67af112f27bfd92f25fbded3bc46fb56cb.
Dedicated oracle9a26430d-e53b-48f3-b239-548503d02e51 testExit0, both exact
independent Dataset allocations cleanup success, source checkout removed.
Runner0/54.79s raw1e2184e3e059a646b1a86d3c38689f7be60c92cb5be5ae0d07f742bb6e232b2b;
Go raw9481f6ff310017404b2dfe6a99d5776b53956e96fd1eb14bed49c5e03c3ce79a;
structured recovery74bc4e03504f002546a6e3fcd00a636c2b56f93cf7c091500e525a6b8fb77f3e.
29 whole stores exact before/after digests, real pg_dump/pg_restore, actual
release CLI reset,10 old trust forms rejected, independent approved4 withdrawals
reapplied, topology retained/new approved HTTPS registration+WSS+HTTP200 pass.
Actual release starterd old JWT before/stale restore200, rotated key old401/new200,
default-off machine404 and joined SIGTERM exit0. Controlled signed IdP only;
real Keycloak/isolation remain separate. Execution HEAD unchanged but docs/CI
were edited during its immutable checkout run; sourceStillClean=false is honest,
not a new HEAD/full gate. Add actual process metadata/binary hash check on top
of loadArtifact hash/checkout validation in the next fixed-source run.

add7 reconnect first case run42a6ea2a-5e15-4c2b-a3d2-b57756056d23 failed,
cleanup success, Buildaca60a47-aa8d-4132-98ba-8ae18606ea5b,
raw5d9a5eb51d2f2a1e367aaeaafb8b531f3694e58b90d1c42c5bf2cd206ce32e28.
Actual initial WSS, one POST/no replay, NIC isolation and restored GET passed;
then Agent readiness timed out. Fixture root cause: Docker restarts recreate
its /tmp tmpfs, losing the existing startup gate marker. The fixed shell stayed
waiting; not an Agent reconnection product failure. Explicitly release the SAME
owned finite gate after restart, with /proc PID1 argv checks before/after proving
the actual release binary ran. No readiness/security deadline increase.
New recovery metadata check also needs its explicit existing instance ID to
register buildmeta; add this identity from the owned descriptor, not user input.

Parent independently identified a recovery summary indexing collision: the
original artifact.source field was overwritten by the database role named
source. Original83 summary is retained unchanged; manifest+binary cross-check
provides its Git provenance. New summary uses artifactSource/sourceCommit/
sourceHash and sourceDataset/targetDataset. New reconnect case additionally
proves a currently valid machine credential cannot enter human API and captures
actual per-stream rotation/revoke stop times within the unchanged10s deadline.
No historical result is relabelled to this source.

afd8 reconnect runf50abb9f-fa56-4062-a1af-97b6ff5174e3 failed/cleanup success,
Builddcb29dc4-fddb-414a-b734-ec744526d56f/raw674aa17a675bc146f82504c5c76c6d70bb69f0153c3cde7803b2d86b63be0de4.
Actual NIC isolation/restore, Agent and controller restarts, distinct-target reads,
no write replay and credential rotation stopping existing WS/SSE passed. Later
registration-negative oracle got404: helper used nonexistent /agent/register,
where actual independent CLI/source use /agent/enroll. Correct only the fixture
URL and retain strict401 expectation for wrong parent/replay. Product unchanged.

The broad milestone verify started directly against the changing implementation
worktree8cc and ended after HEAD advanced; it is NOT fixed-Source gate evidence.
It exited1/335.38s raw88b58f6d6bedf83748dfe99b809f67359d11e74e444b083902da567793cf3d97.
Its internally frozen frontend-integration Sourceafd8 run3a790982 failed two
original cases (320px200% and leaving-confirmed-action), cleanup success, raw
02243bfbb8a14a384065d5c2bdd9d955bd9c360b9538ec5c28e41776a6eb8e01.
Private trace extraction yields only finite fields: /src/utils/page.js and two
nprogress resources at2026-12-08T00:07:27.791Z; /src/App.vue, pinia/directive
and Vite env resources at00:08:06.627Z failed net::ERR_NETWORK_CHANGED/status-1.
No me/capabilities requests or project DOM were reached in those failed pages.
This coincided with our separately running network-mutating tunnel fixtures;
that is an interference hypothesis, not proof of a project UI regression or a
particular Docker event cause. Do not change product/deadlines/retry. Run a
bounded same-afd8 frontend-integration control after ALL task network mutations
finish, then use dedicated frozen checkouts for future full verification.
Existing original identities/denominator stay intact; the raw failures remain.

4b reconnect attempt006bd80b-8b0d-441d-8b46-e0486ea4bea1 failed in environment
preparation: owned browser readiness timeout,0 executed cases. Runner1/274.12s,
raw empty SHAe3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855;
environment failure raw53024525d70dc20467b6a0bb5f9d85e8410a79d3956a766d6e18331b779cb669.
Exact instanced7df57fc-cc79-45be-b8dc-0d23c9819009/allocation59054e77-cf58-497b-8110-129e3d744c30
destroyed; own registry active[] after cleanup. Browser raw log had0bytes, so no
unsupported claim of an apt/DNS/Chrome root cause. Add finite setup phase
markers; no deadline increase. All network mutations paused for same-afd8
full frontend control, which runs independently.
Frozen4b dependency gate exit0/3.08s, clean/unchanged/source checkout removed,
raw065efa6f3127202c1e0c4bc936be30b48f26d699ad569eb574ea6d1f39ea3c6f;
production0 findings, full1 moderate/0high/0critical, no exceptions. Not final
HEAD dependency acceptance.

Same-afd8 frontend-integration quiescent control run
c769f4da-75be-4a2d-a36b-19ab8bde917f passed27/27/cleanup success,
raw4b8dbf049439ab86d9e43722a81803adc633f38e2be6dad96ddb52018f288272;
runner0/71.39s raw23c0d9f3a7c8618012203293a5a423dc51b13363af0e69eeab38271fd3dc5c26.
No product/case/timeout/retry change. Supports quiescent serialization; does not
prove which Docker event caused original NET_CHANGED. Both reds retained.
Read-only origin fetch exit0/1.76s rawa3172753a21b3015fb480f4ae3c33e3cef9f62ecfa29538cb5633c9f3d8b7f8d,
origin/main remains867f41b2029b1178b19e9296257160c415921213; no integration.
Current independent32 evidence requirements are indexed in009-ACCEPTANCE.md;
M0 NOT VERIFIED entries remain their historical initial state. Final same-Source
M5/CI/independent review remain outstanding.

Frozen b2dd complete PG race exit0/93.52s with explicit task race DSN,
rawbf780e8a0ad22b133cab35643e20ebcb591c5eb8c5397b8d990db445d5e6d24a;
nested remotedialer race+vet0/16.64s raw4ef0d8b17aaad6161ae47ac7d40440cdcf527719d08a3a08310c61ba0786e61f.
PG snapshot mutant0/6.13s, baseline passed and exact split-snapshot mutant
rejected; report SHA21ccd024a8d891f9f2b9894d66281516be8d4c7ec8d9353c56f9136b7d6d96e6,
baselinef2d7cd304e863e5ab855d7cde7cb1f775d608b85eb7b45f83d5b3e78634df8fd,
mutant79bde3c43da9b459e1bff323d0d44f9491b42399c4b9e531033b1dcfefbafe2e.
Generated complete replay/28+14+three policy mutants exit0/203.98s,
raw6b3a48cc7c1d6604e6b406e68d1030dc1c7d3f33672033ee5a81a7a23398796a.
Each frozen checkout clean/HEAD unchanged and removed; implementation advanced
to7674 while generated ran, not a7674 pass. Go1.27.2/Node24.22.0/pnpm10.34.8
actually recorded. Final candidate still needs same-Source convergence.

Read provided operator APT READY and manifest and recomputed both hashes exactly
as recorded in DECISIONS; source-owned adoption follows docs-first. Operator
positive/negative offline tests remain parent's dependency proofs, not this
Worker's product tests. No edits to operator bundle or other-task caches.

619ca6c9 public APT import exit0/1.33s raw58819fda26d795ee013e3c1b45217f24563e11aa03c990a695562f6cafed0677; units exit0/9.13s raw6323844aee29b090f7c4405d310e4188152c7a54fb3b05377f7d77bba6c5eccf. Real offline install proof exit0/10.72s raw1169ae2658ccaf42b14c6baae7370a055dec5c2bc905135602f0027fdb297d41; positive1691ms, tamper shell968ms/package DB unchanged, both exact containers removed. Negative shell originally accepted any verifier nonzero; tighten to explicit verifier exit1 in next Source.
Official-fetch path prepare-0de46c30-67d9-4713-9072-3cb33dbbf8df records prepared/verified eight public files and extractor08dbab7e1c19bc176bb6284ba9ec889a1b426fb0f431c5c141dd91bd912a62d5 removed. Initial outer shell did not preserve isolated Node exit; this is recorded phase evidence, not an asserted command exit.
619 reconnect rune326f531-537b-482f-a5dc-b31f1a515f09 exited1/95.59s before inventory/cases: exact loopback publication mismatch on internal browser-setup. Buildd4bf1305-21ba-42ef-be43-5f5240aaa25a completed; no reconnect/SSO pass. Exact instance6a1bc506-0f30-425d-a55f-9aabfa3cdd28/allocation7eafc2d7-6b82-401e-8c1c-7a60ca32987e destroyed. Preserve original failure raw SHA6674f56544a97873561ca8291545f7149bdde2ef975c67d1be48f22c85fe8ac7.

a207 real source-owned offline install/tamper proof exit0/8.20s rawfc14dba30a2e1a0828fba939eee13194acb5eb04fb4be6c00c5728f5e47e1c7c, clean/unchanged. Revalidation of the independently official-fetched eight-file cache (no new downloads) exit0/0.81s raw9978311e8c0e5542dad0d4a0e0ece6b1246af119aa37034dccbf1fff5daf17bf. These do not substitute for reconnect or baseline delivery.

41d branch push exit0/8.97s raw6f7b36c6d7541b2eb0977eaa412aa7fbf8661122b2a48e5238f9262349b8d66f; Draft PR26 opened main867 at head41d, no Ready/approval/merge. push47961112967 and PR47961322754 remain uncancelled. Both preview-manager/strict-tls/delivery jobs failed and cleanup failed; no full CI pass. Observed push preview-manager147124271399 contains exact Docker missing immutable PG familiar-name response. Root cause classification and finite repair are in DECISIONS; other job roots are not inferred from a common docker1 summary. Branch protection read via connector403 fallback gh API exit0, required starter-gate/app15368 and enforce_admins true; rulesets API returned[].
New image regression's initial dirty-source unit run exited1 because test fixture accidentally supplied literal backslash-n rather than Docker stdout newline; corrected test data, retaining this failure as a harness error, not product evidence. Original full41d verify continues in its unchanged frozen checkout; pending private M5 queue will stop on the changed implementation source before starting further stages.

41d complete frozen verify exit0/682.18s, raw20a697b381714c1f5a022e073c74a75cd9dd39dd5b3d737e0a4a6f391b3b3722, explicitPG/clean/unchanged/source checkout removed; implementation advanced a351, not a351 pass. Old queued41d M5 stopped exit2 at source fence before any additional stages. a351 targeted image/mount/subnet/publicAPT units exit0/9.84s rawcf6aa1350ee1e23dccec6b68b39b81a95f50659d1e20aa2b009f28a229a8757e.
a351 new immutable Build5d4a9535-b19d-451a-8c3d-d40e5878f6e0 whole restore oracle0944149f-b6cb-468d-a2b9-6065985fc53b passed/testExit0, case8.3s, raw059cd26f847a41a22ac9f9207000d220d077aaaa0fd8d52b1f3830b24b0c84a4; both allocation cleanup and sourceCleanup success. Runner0/54.40s raw29f1b470d15026b0e96214e05fc2574bcdf35460b5e655c26411a1b991d04afc. a351 push exit0/4.62s raw27d003b9dd32adcd450e48d3416db33067d98e525cbfeb883d3e632b61408064. CI41d restore first failure remains independently unresolved; diagnostic design above precedes code.

557 registration diagnostic command typo omitted go test: exit2/.01s/0tests rawa5ceac0cd0461963b0021dc894ef028d9193816b706802cb5d4c5a5317a18177. Corrected actual race ran exit1/16.01s raw8bb27bec56318a748fbde45e26b7c25a2c105c18a8b8d60e87e159d52505e4ab: eight real registration variants passed, invalid_material negative failed its secrecy oracle because its literal nonsecret word invalid matched invalid_configuration. Restrict private-string checks to real secret-length markers; keep this failed attempt, no product failure inference. Dedicated whole-PG case skipped in ordinary targeted race as expected, not a restore pass.
Actual pending-intent cleanup red557 exit1/.10s raw6d142fd205a754bbcbb83ca070b00694a81517f6b3c0ad2e55195da7fba6aa6f: private intent fixture53891b51-e182-4bea-a4da-07348b1aff94, no container creation attempted; destroyDataset rejected the daemon exact name absence. No running resource touched. Preserve descriptor/result; next implementation must make that precise no-resource phase cleanable.

8869 new intent proof initially had JS0755 strict-mode syntax error; that syntax check failed before runtime (the surrounding multi-command shell ended with commit success, not a successful check). Corrected to0o755 in1d354d6d and independently reran. Source1d exact pending-intent proof exit0/.81s raw63f3377be0c9fa0f3d103a2a75b7499c4125372f9f34f4cac35c38df0946cf93: 12 actual fresh daemon-absence/descriptor/data cases plus7 exact-response negatives; zero Docker resource creation/mutations, own proof files cleaned/summary retained. This closes the observed no-ID cleanup red without accepting unknown objects.
Source1d registration/externalauth race exit0/14.12s raw430cc800210dabe28afdd160547c3cd5d73e47b9f192eb51abf7d45a7a64e237, clean/unchanged; all nine registration variants passed, dedicated whole-PG case explicitly skipped, not claimed as restore evidence. Final observation also bounds HTTP status to100..599/unknown0; source-owned intent summary joins the existing CI ordinary evidence whitelist.
a351 frozen M5 delivery exited0/108.63s runner raw867c19e4aa0e0d9f5b590b640a43185a7fcf88c1e6e5d36958a31c4cbc998aa5; original strict-TLS full suite exited0/589.47s runner raw25d363ac394bc8e8a5fdcf890828e34344dcbcfd3aff1a03f5ed3a5325d19ada. Private queue stopped at next stage on changed implementation Source; neither pass transfers to1d/newcandidate.

6782 build/replay/restore/intent/APT/minimum commands passed in isolated frozen checkouts, detailed summaries in state/candidate-m5-6782. Build96b7105e-9c0e-4da9-a0a8-03c573a74f3c/sourceHashe27c6b0c454d8d08ad502c52f1ef2539a799b89268707a2e0dbf0941abaec201, restore6332beab testExit0/raw35f7f773b6ffab670694cc246ed29e88e36031846ba59627ad0f6592b85a09ae/doublecleanup+sourceCleanup success. Full13 run0041b5a8-d86c-481c-85bc-c8af405c9200 then failed environment preparation before any case: exit1/7.27s, error ENOENT state/source/contracts/advanced/postgres17/index.json, private failure SHA741e3715e786dac56c2a7a7fbdb4062776705aece060b70efdec5dbd081bbc7e. Empty case denominator; no13 acceptance. Independent delivery continues naturally; queue will stop at the next Source fence after this scoped fix. Parent informed immediately of the0case classification.

fdb dirty-source follow-up finite-source/mount tests actual exit0 (14 tests including nested cases), but this local syntax/unit check is not fixed-Source full13 evidence. Commit the finite preflight and run new fixed-source commands/flat-artifact topology. No assertion was relaxed to accept a sibling source directory or unknown files.

b162 fixed-Source combined unit command exit1/10.01s raw35abe978676b80189462a02308da28d7602cec45ad6e4de87c6bfb4c03828693. New source-mode guard correctly rejected synthetic mount fixture helpers: private runner umask077 made writeFile(mode0644) create0600, while fixture manifest declared0644. The earlier direct dirty check ran under a different umask and passed; do not transfer it. Explicitly chmod only these public source helper fixture files to the manifest mode before validation, matching the existing real checkoutSource mode-restoration contract. Do not weaken the source-mode guard or change any private credential/config mode.

Actual725 push exit0/5.36s raw8b79b117cd5d6a0a4f11827bec132c645189c2e0f58d7dc9cf8da653337e6cf5; push47966797828/PR47966806285 pending. Actual API a351 push47963171322/PR47963180582 in_progress;6782 push47965414252/PR47965420463 completed/cancelled, zero jobs earlier, not pass. No cancel command invoked; group-level pending replacement documented above. Add Source to concurrency identity, no changes to required gate/job/timeout/denominators.725 local queue remains waiting for the previously frozen6782 strict suite; it will stop at Source fence before starting resources after this CI-only commit.

aaa actual push exit0/3.80s rawe7416e1e2746e392981540b701cb19796225985573bc822942580b750a3a6a7b; new local regression has not run because4ab full13 remains frozen/active. aaa push47969289035/PR47969298801 whole-restore steps both success; tunnel steps both later failed during topology setup. Parent verified private evidence/integrity and removed temporary plaintext, key not shared. Runtime numeric-owner profile and finite backend diagnosis are recorded before implementation above.

4ab actual flat-artifact full13 completed: run06b3f9cb-c168-4ae6-a4d5-2609fc2173b1, Source4ab5328989bc413155874a2e25c86eecd97e85eb/Build8debf67f-a959-4ef7-a90f-dbdedcb07dac; all13 individual results passed/cleanup success. Frozen runner exit0/2910.23s raw78fec64cdb00ec7736f08cf3e4b35a6a2897034ff894faa44637a2ba62a7680d. Queue then correctly stopped at next Source fence; remaining M5 not executed for4ab by this queue. These are old-Source positives, not new runtime-identity or final acceptance evidence.
Runtime owner implementation follows prior DECISIONS: finite OS-derived user/tmpfs/exec/drop profiles, IdP nonroot GID0 only, actual Config.User plus numeric file/data identity preflight, bounded64 post-start PID1 numeric observations fenced by owned CID/PID/StartedAt, separate browser root setup/nonroot ready proof. No additional process/worker. Original topology/material owner/hash/mode/compartment guards retained. Backend test adds one-slot finite peer/agent/HTTP error classification only; no retry, deadline, transport or third-party change. Syntax/format checks completed; actual targeted tests pending the new fixed commit, do not claim runtime observed identities yet.

e513 actual fixed-source units exit0/9.76s/raw3cc52062050a87f68714fe5d395e9324783741263fc095632c85cf4d3fbac0f1; externalauth+edge race exit0/17.55s/rawf48dfd7d83ab2ab5d56e0666538af463925b8f6c8d2a4174c77ee29079224bc5; each clean/unchanged/sourceCleanup removed. Source push exit0/6.85s/raw0505ee15236fd0c070421029728415926f3de7a52c4bf0c1020b07641ada7ebc. New bounded20 WSS/race attempts exit0/4.14s: no reproduction, historical CI root remains unknown. Private-directory regression exit0/18.46s; no dedicated whole-PG claim from that ordinary test command. Queue source fence will stop after its current immutable stage for the finite browser started-sample correction, not mutate its artifact.

614 cold case failed/cleanup success with raw1b5805402280978e62331ae503583466ac180ea5c582896d15c4ba3465c23b39. Actual AgentB finite protocol disconnect while A stayed connected; no root cause yet. Ranked predictions and true concurrent-Dial/WSS barrier design recorded before touching the overlay. Frozen614 remaining cases continue naturally; new experiments wait until the full13 ends. Do not rerun only to choose a green outcome or merge this cause with old245/backend.

614 immutable full13 finished naturally:12passed/1coldfailed,13cleanup success; outer runner exit1/3004.20s then queue Source fence2. New7f9d experiments only then executed serially. Real CONNECT-order20/race exit1/2.09s/raw4bf8ca1d5cea22f71cdd90244a2bf0e1bbd7303599e58d0c0bd168b564bb96c4:20/20 actual WSS IDs[2,4,3], peerProtocol=true and rootContextActive=true. Both legal concurrent callers use original Dial, so this establishes a sender-order defect, not a manufactured invalid peer. Intentional-cancel5/race exit1/2.10s/rawb4a3e5bc1ebee5224bee6530ef11865d5cd038819ad10baf5753724645075760:5/5 controlled socket-close cases returned connection_closed after intended cancellation; original100-iteration case retained. Failure checkouts clean/unchanged and retained. Standalone20/race exit0/20.80s/rawf7a13cf0b04cc6bde1aae707a42d57cbd2521e5984f15a607d3126ade00f5ad9/cleanup removed:did not reproduce its distinct CI HTTP failure. Old ec gated exit2/0Go on exact Source fence. First private gating-script syntax error occurred before Go/resource actions and its original script is retained in task state.

Parent decrypted PR614 evidence independently:13/13 cases failed first material-close blank-input assertion before any starteredge registration; actual token-like strings were suppressed and never copied to Worker output. This differs from local cold protocol failure. Native HTML close removes open/focuses invoker synchronously but queues close event later (WHATWG interactive-elements close steps13). Existing close button directly called dialog.close and only @close cleared the Vue material, leaving a genuine scheduling window. Modern-web-guidance search and full dialog/platform-controls-dismiss-dialog/html retrieved with task npm cache; native cancel/close/focus semantics remain, no keydown trap or unrelated overlay changes. Plan a real Vue/ElementPlus component fixture with synthetic noncredential material, immediate same-task close/input assertions plus Esc/cancel/unmount/context changes and no material screenshots/logs. This component-only regression must not claim SSO/permission/isolation or replace the original13. Any owned close repair clears reactive material, native sensitive DOM value and pending Blob URL before native close; native cancel clears before default close, unmount/context watchers do the same. Retain fallback close event for external closure and prevent a stale queued close event clearing a new open generation. No sleep/retry or deleted blank assertion.

Real material component red9206 exit1/12.44s/raw3a07d51fff0706aa3f6ccc96adc4caa27575c792a8a70bbadb8dd529dc7e9ac1; strengthened boolean-only observation redcaa91a69a378d797171377e55719fc11c9d8cad2 exit1/11.99s/raw936c6a638533eaf22618f21647e762d980c763ac386949f1e1d50213148d3216. Actual SFC+Vue/ElementPlus, public root-installed system Chrome156.0.8078.79, fresh owned profile/server:11of12 component checks failed, late-copy guard passed. Button same-task observed open=false/blank=false/clearEvents0/modalPausedtrue/hiddenActionsIgnoredfalse; exposed close and unmount cleared model but retained native value; context changes still open synchronously; stale close event wiped newly reopened value; Blob remained live after close. No real credential/DOM/screenshot was recorded, only booleans/counters. Browser exited and fixture server closed; failure checkout retained clean/unchanged. These are component-layer evidence, not pinned149/SSO/isolation or final13.
Small product repair now clears reactive references and exposed owned native input synchronously before native close/unmount, cancels/revokes its single owned Blob URL, clears on native cancel before default dismissal, flushes context guards synchronously and ignores old queued close events when a new dialog is open. Keep native focus/ESC behavior (no custom keydown trap or preventDefault), current markup/layout and original blank-input assertion. Element Plus publicly documents exposed input element; no node_modules implementation was read. Clipboard/files deliberately requested by the user remain external ownership; do not claim physical JS string/clipboard/file erasure.

d532 component green attempt remained red:exit1/12.88s/raw1a7acd72aa35237ce70535fcd0739a5caded2b7828d435201fb7f530c0adb943. Eleven component checks passed, same-task reopen failed with open=true/modalPaused=true/clearEvents1 but blank=true. New queued-close guard preserved the current dialog; batched close/show with an equal model value left the explicitly erased native input empty. Give each show a new input display-generation key so even equal-value new displays mount a fresh native input. Keep immediate erasure and all old assertions, no sleep. Browser/server cleanup succeeded; lint did not run because the component command failed first.

a037 exact same system156 component rerun:all12 checks passed/browser exited/server closed, but combined command exit1/15.43s/rawd9d1567b5a7bbbf923901a0cf96ed6d851319f4adb0f42eb59f74ac3c01465b0 because ESLint rejected4 redundant global declarations (the configured browser globals already exist). Do not call the command green. Remove only those declarations; no lint-rule override. Add the independent component command to frontend CI and complete verify after the normal Playwright installation prerequisite, without changing original13 or baseline denominators. Documentation labels synthetic state, no APIs/auth/isolation claim and actual browser version.

f5 exact component+lint combined command exit0/14.92s/raw40a46e60978fd95d62915234aad28f0b0a6932f8cc8527ef9440ef1ba3da5adc, all12 component checks/browser exited/server closed/clean+unchanged/sourceCleanup removed (systemChrome156 component-only). f5 root tunnel/...+externalauth+starteredge race, then nested race/vet and exact source receipt command exit0/98.80s/raw4b3d5693aca1d5320cda938ee81cc614f7b4818b7391eea8c06291575d657892, clean+unchanged/sourceCleanup removed. Includes active-root peer/protocol error negatives; ordinary no-DSN PG skips remain separate. These do not replace new-source artifact/13/complete M5.

Independent official Playwright browser install environment attempt stopped only after exact pidfd/argv-cwd/private-cache identity checks:597.67s/exit1/raw1ce182313d373a7d9f039b92951f16c9631de12cf5c2caeb3d8500e196648988; code HEAD advanced during this environment-only attempt, not a product result. Earlier4.27MiB was an fd-size observation, not final bytes; no timeout/complete archive was proved. Partial snapshot was not captured; SDK-exit temporary is absent. Raw/proof retained, no manual global file removal. Do not infer a full temporary path from its basename. Operator superseded this slow transfer with a separate neverstarted network-none exact public browser-image export; worker does not write operator tool/cache or run another download.
Operator proof SHA2f49427f24c19ace6cb049ce119e705d7131fb893b39a4ad6449404ebfbf53ff; manifest6244e600c388d4584c81af6b3c6f49384ca0ca96ed2bf71ac6d011de0cff48bd. Worker independently verified303 files/396335288 bytes/modes/allSHA/exact inventory/private root, executable2d18db9d8608b052b6a552ee00ec1e830f93692e928b65ecc67d693bd33fe801. Public tool is149.0.7827.55 from the same reviewed official image; original container cleanup removed-never-started, no old task/cache/service or host trust changes. Use existing PLAYWRIGHT_CHROMIUM_EXECUTABLE task-local tool option for native component/baseline commands; formal tunnel topology still launches its original pinned image. Operator initial tail-absence assertion exit1 and corrected exact absence/full recheck exit0 remain distinct environmental history.

Latest read-only fetch found maina11b8f8c02fdd50be93b2b35e789a72e34faf85e with13 documentation files73+/61-, no runtime/SQL/dependency/CI changes, merge-base867 unchanged. Parent separately computed merge-tree exit0/no conflicts without integrating. Retain fixed implementation baseline867 and this task's explicit branding scope; do not silently integrate or borrow new-main evidence. Final PR/report must name both original baseline and observed documentation-only drift.

577 immutable flat-artifact full13 run262b5a8d-968c-4ee0-9622-7294894d3cef completed13passed/13cleanup success, runner exit0/2970.78s; M5 queue then stopped at Source fence2, later stages not executed. No transfer to4ef/newSource.
4ef publication20/race actual exit1/19.05s/raw87dc6a30441e76a5cb902114f2fe66aade375ffcbb559db68890c233193c9ebf, clean/unchanged/failure checkout retained. All20 observed connected=true/barrierHeld=true/registryAbsent=true/rootActive=true and actual lookupMissing=true/targetRequests0. This proves the fixture readiness gap; implement only the previously specified single absolute5s connected+broker publication wait, rejecting disconnect before ready. No POST replay or Agent lifetime deadline.
4ef finite privacy command actual exit1/1.90s/raw12a8d3b0733b29e5d8398b72b48b71b4fb94d376dd393f8803ec8365db1de137: peer-close WSS canary test passed/leak=false, legacy child flag test failed/enabled=true. The existing wsWrapper close handler discards peer text, matching this negative. Flag activation is not payload output. Next finite child probe uses real accepted WSS error-control text at explicitly selected Debug level and reports only booleans; no raw buffer/text/error. Do not claim ordinary Info-level leak, raw DATA leak, or any old CI root cause from this probe.

e615 publication variant20/race exit0/20.51s/rawdfc7e3d506264d94f59ad509ee7c7334f879d6b7897adfab1c3816e41ffa8bca, clean/unchanged/checkout removed. The regex's second alternative named a nonexistent original test, so this command proves only the new publication variant; rerun the actual original TestStandaloneAgentRegistersPrivatelyAndUsesRealWSS beside it on next fixedSource. No claim both ran. New finite child test separates actual DATA text from bounded error-control text under explicitly selected Debug level; no raw logger output is returned.

825 finite wire child command exit1/3.05s/rawb4b7775da92e39f0e0bf249ef9e63a18d5ccd3ec48f7c1846e2570fe6ee42cd9, clean/unchanged/failure checkout retained. Actual flag=true/debugSelected=true/DATAtext=false/errorControlText=false: no text leak observed in that stimulus. Local newErrorMessage intentionally sanitizes arbitrary outgoing errors via errorPayload, so that probe never placed its canary on the wire. Refine only peer test construction to a valid bounded incoming Error frame carrying synthetic arbitrary text; retain real decoder/limits/logger/WSS. Do not remove or weaken the existing sanitizer. The first failed command remains flag-only evidence, not a leak.

95f incoming peer child race actual exit1/1.98s/raw78d74a87386fd3866aa8e7c2362344913c50ba8a626f34164000e7a904aab622, clean/unchanged/failure retained. Actual flag=true/debugSelected=true/dataText=false/errorControlText=true. This is Debug-level error-control text exposure given the explicit level and legacy environment, not default Info/raw DATA exposure. Next minimal fix removes the legacy environment init; original server.go raw entries are not asserted as a runtime leak and remain.

d8d417f9304d4c21579e98831f1926cd52e20c52 actual combined command exit0/54.81s/raw0ec3813590b9053e3650c96bd777075bccbd07abe77a23792323e7979da2f140, clean/unchanged/checkout removed. JSON verdict inventory confirms original TestStandaloneAgentRegistersPrivatelyAndUsesRealWSS20passes and TestStandaloneAgentWaitsForRealControllerPublication20passes, then full nested race/vet+exact receipt. Privacy close test passed; separate flag child and actual wire child each passed, latter flag=false/debugSelected=true/dataText=false/errorControlText=false. Ordinary no-DSN PG skip remains separate. This establishes the fixture fix and limited env-autoactivation repair, not historical CI causal identity or final M5 acceptance.
577 both CI events completed:push47986451504 has16success/postgres+gatefailure; PR47986456147 has16success/delivery+gatefailure. PRdelivery147209533306 failed at Fresh downstream static module and embedded minimum-privilege acceptance; finite underlying cause pending independent encrypted evidence review. Old CI failures are not canceled/reclassified. Next candidate runs all baseline stages before its immutable full13 so new failures can be resolved without competing with capacity. No budget/timeout/retry/denominator change.

453 push delivery147239616975 failed Fresh default product and hidden detail installation acceptance. Parent independently bound/decrypted artifact16138364693/ZIP09dbe6a3d36deeb647ce519c5e3c537e2f8d79bf4b58d547a644c3c22fa989c6,249/249 hashes; safe index ec323da64c0c040eaf062e2efc0c312532a4d2f1e208afc41ec758fdd76ee2f0. qualitytasks real constructor enum line69 exact caption matched2 spans; preceding PATCH/list/tone checks passed. module-quality10pass/10cleanup,qualitytasks8pass1fail/9cleanup. Do not infer node visibility/root cause from this wrapper. All decrypted temporary plaintext removed by parent, key not shared. Local453 default-quality command exit0/399.79s remains a non-reproduction, not a CI failure fix. Local453 strict stage completed naturally exit0; subsequent immutable OIDC continues then stops at next Source fence for new finite diagnosis.

Parent corrected the453 failure boundary after raw/static byte check:MAIN line69,notDIALOG line66. Correct safe span observation SHA f4a697fe4c065f26f057cc1452573301f2de7127a7d98cf32d205451c00e5c1f; earlier hand-entered shortSHA withdrawn. Both span visibility UNKNOWN; no screenshot/computed visibility inference. Prior dialog hypothesis is superseded, not a proved cause. No select implementation changed.

f465 actual real-router/ElementPlus bounded red exit1/5.84s/raw1c4aafa2875e864224916f1a3ba808c025ac5f655d194952556b5dc593a411d0, clean/unchanged/failure checkout retained, browser149 exited/server closed. While actual lazy detail loader was held:oldList1/detailHeading0/captionMatches2; old helper settled and rejected before release. This establishes the readiness-oracle defect in the minimized real composition (component layer), not every historical CI timing detail. Repair test-only helper to await unique record heading before the unchanged exact caption assertion; actual final duplicate caption must remain rejected.
453 original strict completed exit0/675.29s; following development OIDC command exited1/299.09s/rawa7845963b1f07f2fbbebd64cea452b360ed9a7ca078edc52edb28c0cb09f5c85,5failed/5cleanup success. Queue stopped at Source fence2; no later M5/13 run. This separate new development browser failure is under finite classification, not inferred to be constructor/navigation or OIDC authorization failure.

c327 native blank launch real red exit1/2.46s/rawb6348bc3e462d17b72cea0b8cf0815f3a2706d74819415b7680676487f152f02,clean/unchanged/retained source. Deep selected TMPDIR125bytes,SocketPathTooLong=true,launched=false,fixture root removed. Its ownedBrowserGone=true was a default when no BrowserServer existed, not a measured PID absence; withdraw that field as process proof. Refine failed-launch PID absence from the single exact own Playwright launch record, no signals/raw text output; unknown state must retain fixture root. Shorten only fixture operator root while retaining deep Dataset path to separate root validity from selected browser TMPDIR, then reproduce unchanged helper before its one-variable fix.

d1b controlled-root native launch red exit1/2.65s/raw75a7331408422bd7c14defdf307e3e8b54ffb323e2f888af1f205c6220e649ae,clean/unchanged/retained source. Deep Dataset/selected TMPDIR81bytes,SocketPathTooLong=true,launched=false,exact failed launch PID absent=true,ownedBrowserGone=null (no BrowserServer existed),fixture root removed. Same fixed fixture/Chrome/flags now change only helper selection to trusted manager.root/tmp; preserve this causal pair. Root/tmp must be <=60 UTF8 bytes (the task's real root60 is already observed working for149); fail closed if longer or wrong owner/mode/symlink. No arbitrary path override/global fallback.

449 native scratch/helper green+navigation+lint command exit0/8.06s/raw88677609cb6b881311268ba6781d2166ff222687796136feae7f811700bbf6ce, clean/unchanged/checkout removed. Separate two node test files ran concurrently within this isolated component command, no formal topology/capacity or other task load; future mandatory combined command explicitly uses test-concurrency1. Harden duplicate negative to require exactly2 final captions,1 real detail heading and actual strict-mode failure, not arbitrary catch. Native invalid-root tests require their finite intended error classes. Add both separate regression commands to existing frontend CI/full verify alongside material12, preserving live9 and fixed28+14 identities. No final acceptance transfer from449 to the next source.

57604d7e85df15607523c36664c50833c48c9cf8 fixed-source serial three-file real native regressions plus lint exit0/19.42s/raw080325813e3e16e9b48d63a784b615a59566af63aa32248aabbf873a6d0f5a16, clean/unchanged/source checkout removed. Material12 + separate navigation readiness/strict-duplicate + native launch/path-negative checks, pinned taskChrome149, no API/SSO claim. 449 finite launch comparison actual Dataset81/selected task-root tmp30 bytes,launched=true,ownedBrowserGone=true,own fixture root removed; d1b same Dataset81 selected81 had SocketPathTooLong=true/failedPIDAbsent=true. Source-specific observations, not current full OIDC success.
Next frozen candidate repeats every M5 command, putting actual dev OIDC5 and default-quality9 immediately after fast checks before other baseline work and immutable tunnel13 last. No command/test identity/threshold skipped or relaxed. 453 prior14 baseline positives and strict positive remain old-Source; devOIDC5 launch failures, CI push constructor detail failure and Source-fence stop remain independently recorded. New Source requires both full CI events, all same-head mandatory gates and actual visual review before delivery; Worker remains Draft only.

SpecP2 actual red c1399f8233bf8799495e6cfeb30a85eb70ba9e07 pure read-stat injection command exit1/.19s/raw21416c18ec2dd7b2800720e52f4a8e74c5b533fbae0a44d807e770cee64f86ab,clean/unchanged/failure checkout retained. The exact ENOENT and valid-live cases passed while EACCES/EIO/malformed failed rejection. Next local observer rethrows every non-ENOENT/parse error as fixed unavailable text. Native fixture await/guard remains before directory removal on both normal close and failed launch; unknown errors retain root and never emit joined=true. No changes to shared identity/alive/005. Add pure5cases to existing separate frontend/verify native command.
0f57 original development OIDC stage completed5passed/5cleanup before the Source fence; full remaining M5/13 not executed and evidence stays0f57. New fixer needs full sameSource rerun.

SpecP2 fix7fb285efca486bb19a929daa324c42a335e4bc7f actual serial pure5cases + native blank launch/path negatives + router readiness/strict duplicate + material12 + lint exit0/19.23s/raw7e76e39486fb1af1e94680c94ed9778ba24e0c737054665ed67fe1cda0faab46,clean/unchanged/source checkout removed. Only explicit ENOENT proves absence at the local observer, every unknown/malformed read throws before fixture removal. Shared process helpers and005 lifecycle unchanged. Earlier d1b/449 PID-null absence fields were normal observations using the old swallowing helper, not robust proof against /proc faults; do not transfer their cleanup inference to this corrected contract. No actual /proc EACCES/EIO occurred in the real browser runs; injected failures demonstrate the required fail-closed behavior. Original SpecREVISE must be independently rechecked; Standards approval remains separate.
0f57 devOIDC actual frozen exit0/321.19s/raw7f4486145a208a8fbc0c8c00434b1682d54c8bda512bf47efa69e844b6e2b771,5passed/5cleanup,clean/unchanged/source checkout removed; outerstage0/321.84s/ff6f3d4b912569820e5b26fc1bd2d93d67be25323fbced1a9711eceb6792bc9a then Source fence2. This proves the native TMP fix at that Source, not new final candidate acceptance.
Resource maintenance in the confirmed serial quiet window: both local queues stopped,observed taskGo/cache writers0,root available7319449600bytes. Task-only go clean -cache actual exit0/.77s/empty-logSHAe3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855; root available10657001472bytes afterward. Preserved modcache, all failure/raw evidence, tool archives and all other task resources; guard5368709120bytes unchanged. This is environment cache regeneration, not a Go test result.

Final documentation freeze only: replace tunnel.md's time-dependent implementation/remaining-work wording with required current-Source acceptance/review preconditions. It does not assert current candidate passes, permit deployment or change any operational/reset step. All future candidate execution receipts and final32AC decisions are indexed in the task-owned external evidence index/PR metadata without rewriting historical Source results or changing reviewed implementation bytes after verification. cc5 full queue continues its immutable current command naturally then source-fences; no cancellation.

User explicitly restored resources and continuing implementation authorization. Worker actual statvfs:root24010240000bytes/build8589934592bytes; parent resume-space proof SHA2ce1abd99a1034e52e4cee523cfb14217ef44fef104c3f1c9999b18f5a2ccabb. No guard/mount/daemon/trust changes, no cleanup of other tasks. Original STOPPED.md/32JSON/currentSource failures remain historical; resumed state is external continuation/PR metadata. Readonly investigation did not establish the shadow root cause; controlled real-component red is next under the design above.

f8e4a2d11d1d19a151c1c416e4dd360a4bdf826e actual editor/shared-style/module-CSS Chrome149 keyboard red command exit1/7.73s/raw4dd0e1967ca141f8b6ad2d29d1c53445a5b357c9f5e973aae13dff2426648aae,clean/unchanged/failure checkout retained. Normal3cycles:9focus/early-RAF non-none shadows,3stable terminal shadows none; actual animation property box-shadow/duration0.2s. Forced-colors3cycles passed/no early shadow/no active animations. Browser strict ENOENT exit proof and server close passed. This supports inherited transition versus persistent cascade in this actual component; do not assign historical timing/old245 causality. Next single-variable test-only control removes only an actually observed lone box-shadow transition (or already-none), refusing any other transition property rather than broad overrides. Main original non-control mode remains failing until a justified product fix.

0663a2a764623b28fa9fe65dcb23f1e405633742 component single-variable control command actual exit1/8.57s/raw2f4d9dbba0acdbc2e140b687e79b064b41dad1887217ed577073dbc9ffc8ce99,clean/unchanged/failure checkout retained. Normal remains failed3cycles9early shadows with box-shadow animation/stable none; without-shadow-transition control observed before box-shadow/after none,3cycles0early shadows/noanimation and all checks passed; forced-colors3 passed. Browser strict exit and server closure passed. Overall red was preserved, not converted to success by reporting only control. Supports this mechanism in the real component; old245/disk causes remain separate.
008-B coordinator explicitly released its finite strict hold at2026-12-08T09:03:35Z; only that task hold is released, not a global port reservation. Own original free()/allocation checks remain mandatory.

Correction: parent found a hard confound in066 control. Context creation used mode===normal?none:active, so without-shadow-transition was forced-colors active while normal was none. Withdraw the earlier single-variable causal interpretation; retain all raw/summary files as CONFOUNDED_CONTROL. f8 normal-only red remains valid. 3b22 repair command exit0/11.13s/raw5508574d91f27818c49cc5a0648f9415202011fe5def70216f66cf277ab7ca4c remains a repair-source observation with confounded control, not valid baseline causal proof.
Fix only test media selection: active solely for forced-colors; normal/control both none. Observe/assert actual matchMedia once per mode and at every sample. Reproduce on immutable0663a2a764623b28fa9fe65dcb23f1e405633742 with a declared test-only overlay of these two test files (script and fixture media observation), original production CSS hash unchanged. Require normal red/control green/forced green and actual mediafalse/false/true before interpreting the control. Keep branch CSS pending; no root-cause closure or final acceptance until corrected baseline and fixed-source repeats plus original formal UI pass.

Corrected baseline replay: independent0663a2a764623b28fa9fe65dcb23f1e405633742 checkout, declared two-file test overlay from06d49bc5726ac4636599b3c7dc2363af39277209, CSS original SHA0bdfe07f7ab5370cc5cba4f5841282b913b9e3719d8a82fbe7139a4a1eb8250c unchanged/HEAD unchanged/diff exact two test paths. Actual test exit1/8.19s/rawbf1638df6b626ffa8ec7588f1e713474e592b6375b5e395d44db31920d3ca9a2; proof-runner0 means valid expected red, not a passing test. Actual normal/control mediafalse,false with original normal3cycles9early shadows red, transition-only control3cycles0early shadows green; forced mediatrueseparate3cycles green. All non-shadow/inner/outline/44px checks pass. Summary SHA6b9fa9afdd5f0fe97a32fea10140482a668271cec44e28554019ba2056617455, component summary SHAfc753abb8bb6fc2440d427f930101b25e1860ed1d8aa65dee84335ddeca222d9, raw/test-overlay checkout retained. Prior invalid short placeholder in coordination message withdrawn; only full actual hashes above apply.
06d fixed-CSS corrected-media regression+lint actual exit0/10.74s/rawccd01ac306376fe548698dd502f982a72eec88108c93f2b3c781d2fd3f15cd9f,clean/unchanged/source checkout removed; each of normal/control/forced3cycles12focused samples shadow none, actual mediafalse/false/true, all outline/inner/44px checks pass, strict browser exit/server close. Add this independent finite test to frontendCI/fullverify serial command. Next sameSource immutable artifact and original formal UI case, then full25/flat13/bothCI/visual32; no transfer from this component layer.

Main70 integration opened by parent final compatibility evidence: exact70c59cc9
merge-tree exit1 with workflow/preview.test/require-starter-gates conflicts, no
actual merge performed by parent. Worker initial git status exit0/empty; read
fixed main history, AGENT/AGENTS, README/architecture/operations and010 CI design,
inventory/classifier/receipt/DAG. Existing c144 automated24+independent full13 and
parent final manual visual/demo proof ee63da7e879beba610c987addca7c0af8688d805537e964943edc508abcfde40
remain c144/F5 only. Before implementation DECISIONS records bounded merge scope,
no schema/permissions impact, task-only dual-event push exception and affected
checks. New integration candidate and TN32 are pending; no Ready/merge/deploy.

Merge development tree: exact70c59cc9 merge command exit1 reproduced only the
three expected content conflicts. Resolution preserves main classifier/gate
implementation and all010 pack/stage/receipt validation bytes; adds tunnel to
26 full jobs (29 total including changes/docs/gate), retains its original checks
and adds independent full13 discovery/raw receipt validation against the shared
verified artifact. Push exception is only exact feat/starter-tunnel-module; PR
types and Source/event/ref isolation/cancel-in-progress:false are retained.
No server/web/contracts file differs from c144; user branding contract remains.

Actual development checks (merge tree, not frozen candidate): three node syntax
commands exit0; serial ci-lanes+ci-suite-evidence units exit0/1.09s/raw112e20f343d64f8e572109320ac29c33b34605268dfe6b1072ba7eeb72588468;
selected preview gate/artifact-mode regressions exit0/5.21s/raw81b3bb080cff176e57aef554121aec727a39bcbaba87b5399efd90479ebbd2e5;
Python ci-fresh-package five tests exit0/1.26s/rawd0da94186c9626829236e5516c2f203264b54163e14cdcc92effff619f00524b.
Task-local yaml2.8.2 unique-key parse and exact29-job/event assertions exit0;
actionlint1.7.7 (shellcheck/pyflakes unavailable, those integrations explicitly
disabled) exit0/empty output. Normal Go sumdb tool installation and npm
ignore-scripts used only this task's caches, no repository dependency changes.
Initial actionlint lookup and system PyYAML import failed because absent; tools
then installed privately. No Docker/browser/PG/build/full gate ran for these
development checks. PR body CLI edit exit1, exact REST body-only PATCH exit0,
Draft/open/c144 head unchanged at that metadata write. Old c144 matrix TN32 now
explicit INTEGRATION_PENDING, older31 rows remain historical c144/F5 only.

f69 merge candidate actual local24 stages all exit0, outerexit0, summary9762e0393e78676251b2f43edc6ea750273f445e88c0a693d21dc0df2e7ce581,
outer596b71ed745c97720d70fd25dbd785d067d896546162a242545404d97c8cf13e;
formal local13/capacity never started. Both source review axes approved f69 only.
PR48080642228 actual13=12passed+1permissions failed,13cleanup; remoteBuild85ce8709
capacity directly passed and independently parent checked, not localab7 evidence.
Exact finite first error proof76011d293264c691807db0ec2f59456f45b15ebe746c06109debc43f6fb191dd:
reader login SSO button click Timeout10000ms before reader form/me/matrix.

Oldc144/F5 diagnostic: initial auxiliary business heading setup failed before
the target (retained, not original bug); corrected actual navigation natural
switch exit0/6.12s/raw165319ac2183e7f97733aa92f0c64baff6af57bb8522b96dedbc09739bb6300c.
Actual401/provider200 ordered same-document target red exit1/14.68s/rawd2d81fec923dd2de449d84cfd9becd8e196cde6d2098d2abd9c9f0fbefa52cf1,
report7bc62b41ee084005bb24a730a537eabad105caffe94322f658b5ba22f88807f7,
0callback errors/pending/held, owned context closed. Document controls both real
reader binding true but commands exit2/inconclusive (Fetch old-ID continuation
errors): keep9b69da4c02241d9f80f1718052bdb5690378c8c61e7b883660242171ede2c612
and13e9af17333cfba780e2b7986da5677493b6f3ec011856c9e263d47483e0a62f.
Findings1759684bf45d67fa591fd2988268cdca24468c921ea1569eb51862e6106abeab.
No response/status/body/identity value was modified; no material/DOM screenshot,
seed, business write, production/auth/protocol edit or new topology. One mistaken
hand-filled coordination SHA was explicitly withdrawn for actual calculated
aa9796a579f739181056b203351f7b46e48cb0b3248175c35a28c058bf8fbbcd.

User conditional normal-merge authority is parent-coordinated only after exact
head acceptance; Worker never Ready/merge/deploy. Actual main e255 user-accepted
PR25 now requires a consolidated integration, not importing unmerged008 or
editing its workspace/resources. Readonly fetch exit0; merge-tree e255/f69 exit1
identified ten content conflicts, no actual merge yet. Migration source proves
full-filename ledger identity, so both0011 filenames can coexist without SQL
rewrites. Before implementation DECISIONS records narrow helper regression and
integration/evidence-reuse limits; oldf69/c144 results keep exact ownership.


Consolidated e255 integration development (dirty merge overlay, not a frozen
candidate pass): actual merge --no-ff --no-commit entered ten conflicts, resolved
by both intents; main branding/query/detail routes and010 producer/receipt additions
retained,009 tunnel/cookie-refresh/finite-image/APT/intent-cleanup retained. No
plans/README change, no source/008 resource edit, no production/auth policy change.
Baseline compiled PG16 entry has official metadata and verified remote/local
identity; PG17 race/minimum/restore/tunnel resources unchanged. Both0011 SQL
files checked byte-equal to their own parents, ledger identity is full filename.

Small Login regression history is retained: first original exactSSO red; early
control reached button/logout but failed synthetic IdP heading (encoding was a
hypothesis, not proven); subsequent lazy synthetic mount TypeErrors had no Login
provider request and are separate precondition failures. Stop that expansion.
Preload actual Login in the tiny hash-router fixture; with this identical fixture
old helper red1/13.72 and new document-only helper green0/4.22, pageErrors0, actual
HTTP finish/close and context/browser/server joins/pending0/ioErrors0. Index
/home/jiahua/.local/state/starter-tunnel-module-11my3o3u/integration-e255-development/login-static-red-green.json SHA fd1de8c580589f4a6fa7bfab18bbafad43dd20475b0cb287667f2662d4269865.
One real Keycloak old070/c144/F5 account switch then passed0/6.53; exact Alice/reader
binding, newdocument and beta read403 true, no interception/seed/material/write,
owned context closed. Raw ed1a6449f6f76634f5a7537d4c2f98b32c3b190ecf5b2807f8043dfa411bbac3;
summary d8404a8337fd8b1ad0db9d1d3b2863c0a01bef14fc54e90c58086ae06bba8b01.
This tests the new acceptance helper against old runtime, not new product Source;
original CI response ordering remains unknown. Existing preview/lease retained.

First new PG16 alias unit failed because its synthetic error used stderr whereas
existing run/absence contract uses cause. Corrected only that new test object;
production absence guards unchanged. Initial65unit64pass1fail raw
fcc890851b124c45530d2699d217c5ccbebbb23169a6ecd9978e9b117bdbdeff preserved.
Final development command exits/raw hashes:
- ci-preview-units-fixed: exit0, 11.78s, raw 2e605fafe0a142e26bbecc70a2c281d9737f6bcc683055255f1e513861bc2033.
- module-install-units: exit0, 4.25s, raw c1344e223a2b5898ea52d4b582b726d6e2cf19d1a4b7250d50e8fdfa6be7fcd6.
- web-state: exit0, 0.67s, raw bd5117951e5dedf5bd62338ed95258a1be19a4f403acdd300a879dee7f0e4ace.
- web-lint: exit0, 3.1s, raw bc747ff63796ccd13121a1ba814df6bb20aaa217d0725b0b86ec1ae10d5f71aa.
- web-build: exit0, 4.63s, raw bbbbc13f5c55ff0b7133099ae842d59d3c74e604afc5ba4a44ad3f16d4ec4160.
- login-final-component: exit0, 4.21s, raw 162c3f7205861ac6d85821d182e6a3d6f98972ae8f77e222fce7bbedd312df12.
- go-affected-race: exit0, 59.97s, raw b4e72f37552930ab88db735e80bda2e990c7819ffa441ccd97295e063bb4d96c.
- pg16-entry-identity: exit0, 13.92s, raw 59ee0ace925e8dcce24c6d0b79d8a89b976c6763367b092e26767b9582512636.
Go-json reports175 pass events (including package events) and1 explicit skipped
optional query-performance job without its report env; do not call that performance
passed. Dedicated race DSN explicit; PG16 identity check creates no DB. Syntax/
workflow checks exit0 (actionlint shellcheck/pyflakes integrations unavailable and
explicitly disabled). New synthetic regression added to existing serial frontend/
verify, original13 and main11 suite producers/independent receipts preserved.
No repeat of old24/local13/capacity/TLS/restore gates. Final candidate/source-only
incremental review/new required CI acceptance remain pending. Development index
/home/jiahua/.local/state/starter-tunnel-module-11my3o3u/integration-e255-development/consolidated-development-checks.json SHA 3eaad52446ce1370e6b9ee6c4e84ed3b922a122da5e313b196f3aee55c359646.


a896 SOURCE ONLY review returned Standards1P2 and Spec3P2, not approval. Real
push generated first failure is migration sequence collision0011, before runtime:
job147627349758/run48108633456, private raw620804b3e98afae8c7fc49edd6dec9fbce025823ec053ea0a8156f53dd299269;
finite proof28d0424b627ee0c9bd8549c7c0f8ca40c45cafdb848d3cebbc21b8921ad1c6b8.
Local verification-context repeated the exact precondition exit1. Four failed
producer metadata does not automatically prove every failure same root. Parent
revises the recorded both0011 assumption: only unmerged tunnel filename may use
unused0012, content unchanged, main/history/collision guard remain unchanged.
Before implementation DECISIONS records this plus exact constructor title/project
save and finite multi-origin/multi-context presentation fixes. Existing a896 CI
not cancelled, older successes/failures retained; no local24/13/capacity replay.


Four seam fixes concentrated after both reviews, before next candidate. Verified
full Git SQL tree had no0012, no foundation root lock; unmerged tunnel file moved
0011_tunnel ->0012_tunnel, exact SQL SHA c2da21241aac8622e1fd1bafa00f8d47a187d218658c6b14b3a5fe2bc329c54a
unchanged. Main0011 customer indexes and generic starter-app/verification guards
byte-unchanged. New existing-runner unit copies actual SQL inventory into its own
private Git foundation fixture, checks tree/create/committed exact lock and adds
an actual duplicate sequence negative; no runtime DB/production/private service.

Constructor readiness argument now exact'产品质量任务详情', shared helper's exact
heading/caption/duplicate negatives unchanged. Edge actual project submit changes
only exact button'确定'->'保存', oneclick/POST response/status/code/owner checks unchanged.
Original constructor actual case and real edge singlePOST remain nextCI coverage,
not falsely called locally executed. Existing real navigation helper regression
is an independent layer only.

Language regression first attempted an additional synthetic cross-origin real
locale-module page; heading precondition timed out before any language samples,
exit1/15s/raw ce851d5019dcb8a008b92a0e16847c02a73ddb00aed4a2cfabb374a1f965d542,
cleanup complete, cause not assigned. Stop that expansion: native origin storage
can test the preference function directly; main locale units and new realUI CI
cover rendering. Same final14-document preference regression with English navigator
in primary+administrative contexts: old control-only function red, finite three-
origin function green. Both actualLogin/document isolation stages passed first;
IdP/stream/other origins retain null preference, opaque document init has no error,
all owned contexts closed. It tests the function seam, not the old admin callsite;
new admin setup invokes it inside finally-protected ownership before navigation.
- presentation-final-red: exit1, 5.34s, raw fdf3790ab456c5e03cc52c20d1d7fc74f4c2c800aeb66c47a3c2e120d03d451c, report efcde83d56b4def831ee9801e207d37e150b73d613a5aefc58428cd9800b0e8e.
- presentation-final-green: exit0, 5.17s, raw c8d31c18ca907b8d18a98ee5fd9f6658d50f6cbe333985a5608a61e56ce8307a, report 3235ebc79b9a379db977183cff9676b77c18e9ba5c33dfc66b577a9c70362cb3.
- actual inventory tree/create/lock + duplicate negatives: exit0, 3.13s, raw 16cfe79a45019ce8e992b7f8b87da72ba5f905ddbe2458fcf2580bc734412a30.
- reallocated migration race: exit0, 2.93s, raw f6ed65d4dcd6198fc6616a0d510933eab4acac68f0498d93c3adc1409a99f504.
- lint: exit0, 3.1s, raw bc747ff63796ccd13121a1ba814df6bb20aaa217d0725b0b86ec1ae10d5f71aa.
- unchanged real navigation helper: exit0, 3.54s, raw ab040a919f452d4ea4a935ec0f91d01c498dfaa95bc4d2c69ace833bcf87b17f.
Boundary proof618568dbf6eda8513f4e6deb0a16850f4c6d8fb41f743a0f38bb43859194b7ba:
main migration, numeric collision guard, production projects/auth/session and
plans/README unchanged; syntax/diff checks0. No007/008/source resources or old
preview DB modified, no old24/13/capacity rerun, no retry/timeout/assertion relaxation.
All these are dirty review-fix development checks; new frozen candidate/review and
both required CI still pending, current a896 runs finish naturally, no cancellation.


8969 Standards source-only APPROVE/constructorP2 closed; Spec source-only REVISE,
migration/saveP2 closed but localeP2 incomplete at independent tunnel-revocation
administrator. Earlier storage function green did not prove that actual callsite.
Full source enumeration now includes primary/default, UI-role admin and separate
revocation role/member admin; only that last remaining setup needs the same
finite preference. Before code DECISIONS bounds actual factory login/storage
red-green and owned-context transfer/failure finally; no other gate repeat.


Remaining locale P2 actual factory proof: exported existing administrator without
behavior change first; its whole-file hash matches the explicit export-only
8969 overlay. One real operator Keycloak binding on retained070/c144/F5 succeeded,
but native control preference absent caused exact red exit1/3.91, raw
016960e879e70475ebb6e68752af8195fc012ef7eb401bdda7d9d5ffb18f4a3c,
summary8ab1a4eaa5cfaa98b6ee638b970a4260a0b9fe8ad3a58c0216b97c3df41cd2f7.
That red awaited context.close; its first cleanup oracle was pages-empty, not the
later close-event observer. Do not retrospectively claim a recorded close event.

Actual same factory now configures finite public preferences before newPage/login,
under finally; failure closes, success explicitly transfers to liveRevocation's
existing finally. No role/member/body/status/deadline/identity logic change. Real
operator positive green and configure/newPage injected failures used actual owned
browser contexts and actual close-event observations:
- login: exit0, 3.71s, raw 3c1c8693d8bf604ba37531ce6d22caa509b59e2a7066f043e53a6248e821b01b, summary 3a55acaeee770f3e0955cdd048053fe9e16af2dd7c9e865e74601e078bccb2a2.
- configure-failure: exit0, 0.68s, raw 42b50ab9343e89793da5eb137e8ad91886937092cc85d259a4d665a25aeb884b, summary f06f6184b1447c6066cd373791d8f1462010c77d37fc1912cc8553d717260e03.
- page-failure: exit0, 0.67s, raw 34d064d5da309451dd7896e047b594be9aad8f331482e7d46bd486cd4f48c38d, summary 0917f2d0b4f93e59aa3937390e3b95958c4072a161012d162f6282adf54a6dc5.
- actual-admin-factory-component: exit0/5.26s, raw 7f0614a8dae9f8e37e0dbbce14194e271673d1d63dae8f62e47a15f48a3ae922.
- actual-admin-factory-lint: exit0/3.0s, raw bc747ff63796ccd13121a1ba814df6bb20aaa217d0725b0b86ec1ae10d5f71aa.
Permanent existing native regression also calls this exact factory for real
context configure/newPage failures, requires the exact injected error and close
event before rejection, no fake auth. Original Login/HTTP isolation and14 finite
origin/context preference checks remain. Static whole-runtime/tunnel-suite scan
has19 context/login entries, only primary/default, UI-admin and revocation-admin
constructors on the tunnel path; three other baseline browser helpers stay outside
this suite. No additional explicit tunnel constructors found by that scan. Inventory
SHA e6df01f47f1ec77dc3b114a8a4725057d9b4d185220adacff7d63ce536c59c67. No new topology/seed/material/business
write/DB changes, no old24/13/capacity repeat. Old preview/lease retained. Actual new-
head role/member revocation and whole13 remain newCI evidence, not setup proof.

380 PR diagnostic design: parent committee consensus accepts attribution-first,
then only held-capabilities and required-lazy429/200 named schedules at actual
application frontend seam. No product cause proved. Source380 CI: push13pass;
PR11pass/2fail/13cleanup. Single reduced live round17.90s/exit1: connector launch
passed, Alice timed out before observed click/open/POST and never reached edge SSO;
hash/catch-stack gap remains explicit. Both owned contexts recorded close events.
No repeat live round is authorized. DECISIONS now fixes scope, three predictions,
real callsite/ownership/sanitization, commands and stopping rule before helper code.
No runtime/schema/permissions/budget changes; plans/README and all other task
resources remain untouched. Raw and external metadata remain at their original
Source/Build. This entry is a design action, not a new passing execution claim.

Attribution development: node --check helper/browser/focused spec exit0; finite
error/route redaction and immediate dual-rejection identity units2/2 exit0.
Initial lint rejected a redundant browser-global declaration in the focused spec;
remove that declaration, preserving existing ESLint policy. These are development
checks, not runtime/CI acceptance. The bounded experiment commit intentionally
retains the original exact New Project successful-render assertion in the429
schedule: record its real command/test exit separately from200 control. Do not
push this diagnostic experiment as an accepted candidate. Existing application
entry imports one focused spec with three explicitly named selections (held
capabilities, required module429, module200); no original case identity changes.
Only these selections run through the existing dev-fixture owner/lifecycle, with
task149, no Docker/new preview/live1163/old24/local13/capacity. Held responses are
released and joined in finally before owned context close; normal runner closes
its original backend/Vite. Temporary open wrapper is restored by identity.

6e2934 focused launch attempt: first invocation mistakenly used short Source,
pre-allocation exit1/0case; correct full Source attempt ab9dcc13 also exit1/16.14s,
cleanup success, but actual reporter suites/cases empty with No tests found.
Inventory found the imported focused cases; --case then passed their actual file
name while original frontend-integration testMatch only allowed application.spec.
This is test input selection, not a navigation/red mechanism. Outer raw
a43c992d08bbd341917d65c9bf34c6ac17d437f7252669e42fba01a8278d917b;
actual empty reporter raw d29582cfadfcccfe2221c189b36db5b657ee2139015014ed848a7f78fc4db217.
Fix only that finite existing project testMatch to original application plus this
one focused spec, remove cross-spec import. Other suites, original test sources/
identities, runner lifecycle/source guard unchanged. New three selections remain
independent. No new controller/framework/preview/Docker; no runtime mechanism yet
executed and no new acceptance claim. Continue only predeclared selected schedules.

bc5450fb actual selected schedules, all one case/retry0/cleanup success and actual
owned-context close/pending handlers0: held51e1769d exit1/29.10s, outerraw
0414828a21657b7a52d4d7fdc979ff812cf6187ecbbca4f92dc201a316f0b1a6;
lazy429963269b1 exit1/29.66s, outerraw
6803c0278920976edb851c7bd22f523be182da536252432c7f9ba693582ddf7d;
lazy200065c14d2 exit0/19.66s, outerraw
23de9ca03451c8759b998f1476d61ea3bebbfdec113e14f5d198bc61bf66e353.
External full safe facts focused-schedules-bc5450fb.json SHA
9ecc2a0e141514a91c31ced86e8ff804adfcc3be0ce191ecbd744d9391b8fa84.
Held router/application actually ended projects after requesting site; separate
click/page errors and zero open/POST/pages. Required real projects.vue429 generated
actual TypeError dynamic import failure; original render rejected;200 rendered.
No CI cause claim; three intended schedules stop here. Parent authorizes the
minimal concurrent absolute10s public callback-ready helper repair and focused
green, plus explicit expected rejection contract for429; no product policy fix.
DECISIONS records the named release ordering adjustment, not identical-timing claim.

Concentrated helper repair under development: controlCallback uses one absolute
10000ms deadline for concurrently armed URL and public main exact Projects-heading
waits, joins both outcomes and preserves original exception. Original live-me and
exact subject follow unchanged. No product code/authority/admission changes.
Held regression releases held capabilities when the new callback wait is armed,
asserts zero site navigation while held, then demands original launch/singlePOST/
actual edge page and committed site. The timing-control change is explicit above.
429 test retains the original10s render rejection and now requires actual429,
one actual required module, TypeError dynamic-import error, absent exact button
and unchanged home commit; it is an expected-negative contract, not admission fix.
200 control's successful original action remains independent bc5450fb evidence;
do not rerun it merely for source movement. New tiny attribution safety units
join the existing finite CI tunnel-unit list. Syntax/units2/2/lint exit0; focused
repair green and expected-negative execution still pending before this commit.

13ab1ade first repaired held execution19ed9b60 exit1/23.59s/cleanup success,
outerraw c9b60c5608c0f0718d4a47a29d756562f80242c0f0ed6a592edc9deadfe93eda.
Actual helper callback fulfilled within single window; no premature site goto;
after release router/application committed site, original click/page fulfilled,
one synchronous open/POST200/owned page. Whole test remained red at subsequent
synthetic destination navigation ERR_CONNECTION_CLOSED; no passing case claim.
Report51af230186d1cee1f68552ba4dab1e8e2d05a4051a0029f4a5b382413bad5e83.
Its synthetic context.route302 supplied no reachable destination service; official
Playwright route docs warn redirect chains only invoke the first route handler.
Fix only the synthetic target response to an owned200 document initiating a new
navigation, then owned final200 document. Require exactly entry+destination once,
unchanged actual site handler/URL validator/original launch wait/target heading/
singlePOST. No TLS server/framework/toy main router or real gateway claim. Preserve
the first failed green attempt and run this focused regression once after fix.

3f5844d3 focused repaired held7e23df26 actual1/retry0/passed/cleanup success,
outerexit0/20.18s/raw fe980c0c7a5b537650137031e2320edd78852464f6f5bd0a90c01a5efb175eb7;
report22aed635aa5f3bcebe5f1543bd4579b0a9642467a9d48ae0cf94e39aae863129.
Callback held siteNav0 then projects public ready; actual launch committed site,
one open/page/POST200, owned synthetic entry/destination each1, context closed.
Same Source expected-lazy429 negative: actual1/retry0/exit0/cleanup success,
outer0/29.57s/raw347dc05e9157632023847296ca169edefeac1dae78c6993b176ff812d7c337ba.
Its original render still rejects; no admission/product repair claim. The earlier
bc5450fb200 control remains exactly attributed; no mechanical rerun.

Final attribution-only ownership correction: the POST response listener was being
removed as soon as click/page settled, before the existing destination wait. A
finite actual-method/EventEmitter interface test drives a late response before
that original wait finishes: red childexit1/raw
f3a488f6f977e9aef56275f4125d938dd52b3cba1ffb9e067ffd04942cb86d9e,
green childexit0/raw b4814acfdfe764ee9af92bfe542ca92a8fe548cc6d152f157e31bb76ac5bd515.
Both are explicitly dirty3f overlays/pure interfaces, not another browser/route
schedule; the initial stub lacked getByRole and produced a separate fixture
TypeError before the intended pending-vs200 red, not a product observation.
Move only observer finally through the original destination wait, capture that
wait's original failure privately, and retain an actually opened page for owned
cleanup even if click fails. No extra wait/deadline/success-predicate change.
Final units3/3, syntax and lint exit0. Focused route cleanup now always closes
context even on join failure, tracks the synthetic destination handlers too and
requires no rejected/pending handlers; the module-response promise is immediately
handled and joined in finally. Do not rerun live/schedules solely for this cleanup;
earlier focused browser facts remain3f, new lifecycle interface result is separate.

Exact380 PR public release read-only mapping:12 rejected paths all assets.json
entries, including actual compiled StarterProjects component and8/10 direct JS
dependencies. Their exact bytes were extracted read-only from the stripped ELF's
file-backed embed entries and each of33 JS hashes matched the release; no binary
execution/service. Actual A completed step is its async callback's last statement,
so B is a source-derived association, not directly observed binding. Proof
ci-pr-cold-assets-and-source-association.json SHA
f3498731f72bbe7d389a80b36b3ef14f315cdf589583bbd79bd49a354ac39120.
No admission occupancy/root-cause proof or fix. Parent requests only bounded static
fanout/envelope comparison of at most two remedies next; no bundler/admission/TLS
or fixture-traffic change, new controller, load experiment or push is authorized yet.

Parent now explicitly selects A only: production CSS splitting disabled, no JS
bundle/chunk/logic, auth/admission/TLS/fixture/H2/cache/retry/budget changes.
Selection/design recorded before editing the flag. Existing builder has begun
an immutable006e baseline release; its detached source stays006e while primary
records the candidate. Record implementationHeadAtEnd separately if it advances.
Actual build graph verification precedes baseline/A original-cold once each,
serial fresh cleanup; A success permits exactly one original full UI/material
case on the same artifact. No looping on a green baseline/new A red; no automatic
fallback, full13/capacity/24 or intermediate push. Details/limits in DECISIONS.

1cfd source-only review: Spec APPROVE/0; Standards REVISE/one P2, focused HTTP
cleanup counts remaining pending promises and misses already-removed rejections.
Old pending0/contextClosed facts remain; withdraw inference that these prove all
historical handlers rejection-free. No original artifact case uses this fixture.

All authorized cases naturally completed once, actual1/retry0/pass/cleanup success,
destroyed descriptors and22 normal CID/NID removed records per case:
baseline006e/Build39d2cd7f/run060cbe25 outer0/229.69s;
A1cfd/Build224ace9c/rund6ddcbda outer0/228.98s;
same-A originalUI e153a20e outer0/193.96s,8ordinary images.
Exact hashes/Source/Build/result/raw/browser/IDs in external css-pair-final-facts.json
SHAc770a9118a53bc3b5a66600303b050548afa4b8664059327855608f196dbc972.
Baseline also green: bounded packaging validation, no old-cause reproduction claim.
Only after this safe boundary begin pure P2 extraction/red/fix/green; no rebuild/
replay/browser/local24/13/capacity or intermediate push.

P2 actual used tracker extracted with old behavior first, dirty1cfd:
node --test scripts/tunnel-attribution.test.mjs childexit1,6tests/4pass/2fail,
raw7f4c0701c6b7f1befe9bc72fa0d7bad4252b19e82e8b075bf6d71ef5febe31b6.
Failures are specifically historical rejection0!=1 after pending0 and after a
second join; success and in-progress first join remain valid controls. Same actual
caller/module then fixes only retention: bounded six known error names plus
other counters, no error text/body/URL; original promise rejection immediately
observed, pending removed only on settlement, joins never reset/double-count.
Pure green childexit0/6pass, raw
4dda0e70f483363af4ed049ffc5b41200448430ebb684d5fdf3b8586a0b795d0.
Private red/green summaries include exact dirty file hashes, separate from the
three immutable artifact cases. Final syntax/lint exit0; no browser/rebuild/replay.
Focused finally summarizes complete history after context close. Parent review
closure and new stable required CI remain pending; no self-approval/Ready/merge.
/home/jiahua/.local/state/starter-tunnel-module-11my3o3u/integration-e255-development/remaining-locale-factory-fix.json SHA 02973602efac0eb2463518f369c78c36af7b9e80ef7703f956ef44ba7479588a.


Post-Ready67c private-proxy diagnostic scope recorded before implementation.
The main parent accepted the completed C probe only as internal-write cancellation
with successful Transport200; it does not explain the CI503. The flagged Worker
is not restarted. Root implements this separately authorized defensive log change
on an isolated67c branch, without a probe replay, PR/source update or new CI.
Current required gate stays red and historical32 acceptance stays frozen.

Private-proxy diagnostic development checks (isolated67c branch):
go test -run '^TestPrivateProxyDiagnostic' -count=1 -timeout=30s -v
./internal/starter/tunnel: exit0,3/3 ordinary deterministic units,2.481s outer;
stdoutSHA87d941b88c3ab758d8a05ddb863cffe904d17d9a14986f0608c5d3c33cf3bef7.
The actual ErrorHandler path uses an immediate local failed-dial function without
opening a socket. Enabled/disabled observation returns identical status/headers/
body; tests also cover finite state classes, active/unknown lease normalization,
failure-time snapshots and no request-hint/raw-error disclosure. No caller is
cancelled, no interleaving schedule or prior C probe is executed.
Runtime logger compile only (go test -c ./internal/starter/runtime): exit0,
3.180s outer, no tests executed. gofmt/diff checks pass. This is diagnosability
only, not a reproduction or repair of the latest required CI503; PR head and old
32AC are untouched, no push/CI/Ready/merge. Full delivery remains blocked.
Exact command/cwd/argv hashes and results remain outside the source tree in
proxy-diagnostic-67c6ce05/development-results.json.


2026-12-10 context restored from committed cecd plus hashed external evidence.
Current-head historical push failure remains unresolved; parallel PR success does
not supersede it. New user direction is explicit: rebase tunnel onto UI branch
romantic-stingray, not rebase that UI branch. Source checkpoint/unfinished patch
and old private/ordinary evidence retained. UI base changes include shared CRUD,
generator v5, count/owner DTOs, account/navigation and no-private-key CI. This
entry records integration scope before implementation, not new acceptance.

UI-base rebase completed locally, with a recovery branch preserving cecd.
Affected development checks: 52 frontend state tests, lint, production build,
installer plan/apply/doctor and refusal tests, 15 local-verification tests, CI
inventory/receipt and tunnel attribution tests passed. Initial local-verification
failures exposed the old synthetic Go version, newly supported tunnel selection
and missing mock manager.root; corrected to current contracts without relaxing
checks. Initial signed-package tests used the default empty state; the original
task-owned signed data cache is verified separately. No network cancellation
probe, original 13 replay, resource cleanup, CI rerun or acceptance transfer.

The unfinished snapshot draft was deliberately completed on the rebased base,
not resumed through the flagged probe. Existing observer gets a finite typed
error-chain snapshot; Error/Unwrap/Is/As remain intact and exact sentinel errors
(including context cancellation/deadline) pass through unchanged. Therefore some
failure metadata may remain unknown; no cause or cancellation owner is inferred.
The connection error is copied before existing cleanup, not read later by the
logger. Deeper snapshots win. The private Module event whitelists all four new
fields and does not change the public proxy response.

Deterministic in-memory validation: three transport snapshot tests passed with
race enabled (no sockets/protocol schedules); four private proxy diagnostic
tests passed with race enabled, including unchanged HTTP output, finite values
and classification/Is/As preservation. No DB/browser/WSS/cancellation probe,
additional worker, new protocol/API or changed timeout/admission policy.
The third-party original source receipt and finite allowed-file inventory stay
unchanged; only existing overlay hashes are updated. This remains diagnostic
coverage, not a fix or reproduction of historical503. Final integrated acceptance
and applicable CI remain pending; old Source-specific32 accepts are untouched.

First immutable integrated verify at0a052def stopped in the multi-suite runner
unit before product execution. Its mock manager used the long inherited TMPDIR
as a real native browser root, triggering the production socket-path guard.
The unit has no browser and now explicitly mocks that boundary, still requiring
its exact owned root. Dedicated native-temp guards are unchanged. First full
verify failure/clean immutable checkout retained externally (raw7cba26230793a93b
df7772b264149b278b3e2656ca27e12512ca5cde6482d1f0); no case was skipped or relabelled.

Final cold-operator wiring inspection found that the newly explicit tunnel
preflight must also be selected by the CI setup action (PG17/KC/fixed browser).
Add image-suites:tunnel and reuse only the existing exact official-library alias
absence predicate; daemon/permission failures still never trigger pulls. Existing
allocation-time frozen image verification stays unchanged. The immutable local
verify already running continues on07944f09; its result will keep that source,
with this limited operator/CI delta checked independently before publication.

Pre-publication error-contract review also identified direct net.Error assertions
in HTTP/TLS consumers. A memory test first failed against the generic wrapper;
a finite network-specific wrapper now delegates the original Timeout/Temporary
methods only when the original error directly implemented net.Error. Plain
wrapped errors retain only their previous As-based network semantics. No caller
branch or timing is changed. First test invocation had no matching test due to
a working-directory edit error and is not evidence; the corrected exact test
then failed as expected before this correction.

Post-rebase operator audit found two source-proven old shell assumptions still
in the original UI case: always-visible tab bar, and a long-list ElementPlus
tenant control despite a two-tenant native-select fixture. Adapt only their
public presentation selection. Canonical navigation/page2 return, dirty confirm,
actual beta location/editor removal and all write/permission assertions remain.
The current1ff CI is neither cancelled nor relabelled; the local correction will
be checked with exactly the existing formal UI case, retry0, after current local
verification naturally completes. No new live-preview diagnostic round or
cancellation/protocol probe.

New CI1ff run48352908644 exposed source integration failures, separate from
old503: preview-manager148479439377 fails exact additional-case inventory;
evolution148478257860 fails full Create-vs-Get row equality at the new owner
display field; fresh-prepare148478257685 reports only assertion in the safe
stage summary. No private key/cipher was used. Exact stocktasks compare anchor
is source-proven stale, but its retrospective first-error line is unknown.
Register four exact new UI additions with project/mode checks, classify two
synthetic upload cases explicitly, snapshot actual read DTOs before/after business
evolution while requiring known owner and preserving every other field, and
update the exact single generated slot anchor. All product code/SQL/auth unchanged.
38 preview units passed; actual affected discovery/fresh producer/evolution are
required before the next push. The original UI case at e1cd84f0 passed once with
retry0/cleanup success (outer208.58s), raw7a06680decbbce7d604d1c0fc383fcc9bfb8d25140d4aeec3d02698148c8b9bb.
Full verify at07944f09 also passed1082.99s with explicit task PG and clean removed
checkout, raw2d1f243c8978cea9ec4649c3a59391271dcef88062eea5d1cba4269131ec47b0.
Both results keep their original Source/Build; no final-source acceptance inferred.

Remaining ordinary CI results were downloaded once with matching official ZIP
digests and parsed in private memory; no cipher/key or raw trace export. The
normal/strict OIDC failure is the first CRUD case. Local exact named OIDC at6df
failed at oidc.spec:84 (full subject expected as a cell); bounded local original
danger case on e1/driver6df failed at contrast.js:20 with the real confirmation
intercepting background clicks. Both resources cleaned successfully.

Concentrated test-only adaptation: expand EntityId and require exact full subject;
reset danger focus with native Shift+Tab inside the active dialog; scope list/
detail assertions to the actual record region; use qualitytasks.title (correcting
my mistaken name lookup); require ChangedMark alongside the exact concurrent
value; let the existing deliberate dual-instance handler seam see aria-hidden
controls; use account language control after authentication while preserving
public Login's native disclosure. All original security/write/version/contrast
assertions, case identities and timeouts stay. Product source/SQL/CSS unchanged.
Correct worktree pnpm lint passed; a preceding --dir invocation from the repo
root selected the root package manager11 instead of web10.34.8 and ran0 lint,
recorded as invocation error, not a product failure.


Original visual diagnostics on e1 artifact with2e driver: consumer case failed
at starter-visual:38 after dirty Escape left confirmation active; clipboard case
failed at :249 after all clipboard fallback/copy/paste assertions, waiting for the
removed return link. Each actualcase1, no retry, cleanup success. Preserve both
failures. Explicit cancel-retains-draft plus discard precede About; detail close
replaces the obsolete link. No product changes.2e original OIDC first case and
generated dual-instance case both passed in a frozen run (raw1670d29f698f89c164
53837be0ec6752a62eb4a2a82d9b50abd6fc9df85197bf); not strict-TLS evidence.


Correction after actual mobile verification: the narrow detail does retain its
return link, whose exact accessible name now includes the visible left arrow:
“← 返回工单列表”. The previous hypothesis that it was replaced by the desktop
close button was wrong; c45 clipboard failed precisely at that replacement.
Use the actual exact mobile link in both original cases; retain the desktop
close button and all return-state assertions. c45 other five selected cases pass,
including desktop CRUD, danger contrast, literal brand, English320 and guarded
draft/About. No product or artifact changes; recheck only the two mobile cases.


Rich downstream at8b completed12original cases:10passed,2failed, all cleanup
success. Constructor passed. Hidden-detail failure is after Leave/Back: the shared
module H1 remains present while navigation is pending. Require exact list URL,
absence of detail and editor before Back, keeping the original detail-return
assertion. Conflict failed because the has-locator included its dialog ancestor
inside each comparison section; use a relative exact heading locator, preserving
the Concurrent value+ChangedMark and explicit adoption/save assertions.

Test-only correction: reuse the already generated child, copy only the corrected
original fixture and commit that test; recheck only the two original failed cases
through the existing Environment, fresh allocations/retry0. Require every emitted
product file still equals the producer's recorded SHA before/after. Old producer
report remains10/2, not rewritten; new CI will execute the complete new candidate.
No SQL, generated product, production navigation or timeout changes.


Targeted rich conflict now passes with the correct relative section locator.
Detail follow-up stops at my newly added unscoped complementary count: the shell
sidebar is also complementary. Scope only the exact record.title region; do not
change the UI or infer that sidebar persistence is a navigation failure. Recheck
only this original case on the unchanged generated child product. Preserve the
27a follow-up and original10/2 reports.


### Confirmed shared-view editor lifecycle defect

The2a original generated detail case reaches list URL with the named detail gone,
but the dirty editor is still visible (failure :128). Source useCrudPage keeps
its editor across shared-view id/query moves; only its notice resets on route
commit. Ranked explanations: (1) persistent shared component retains editor state,
matching source and the completed-navigation snapshot; (2) drawer exit animation
would eventually hide it, contradicted by timeout and editorOpen having no path
reset; (3) navigation did not commit, contradicted by exact list URL and absent
named detail. Original Back then meets another dirty guard. No cancellation or
gateway inference is involved.

Minimal production correction: at the existing committed route.fullPath watcher,
close the editor as existing closeEditor does, without changing its draft data,
unknown-outcome flags, authorizations, epochs or request lifetimes. A rejected
navigation leaves route.fullPath unchanged, so Continue Editing retains its draft.
Do not react to permission refresh or proposed URL/hash independently. The exact
original generated test already supplies a real router/drawer red regression;
its accepted list move must hide the editor before Back. Validate that test, plus
the existing dirty browser-Back cancellation case, lint/state/build. Schema and
permission matrices unchanged. No new framework, endpoint or global registry.


Shared editor correction is green on the complete original generated detail
case (be03 root, exact child, all generated product SHA still unchanged), plus
the original browser Back/current-tab dirty cancellation case at exactbe03
(21.65s exit0, clean/unchanged/checkout removed). Web state52 and lint pass.
The English no-enum mobile fixture has the identical exact-name mismatch at its
return anchor; include its actual visible arrow while retaining return/filter
assertions. One original inventory producer validates its three cases. No new
behavior change beyond the committed-path editor dismissal.


### Current CI fresh downstream boundary

417CI fresh-runtime ordinary result has four actual cases: normal command times
out, read-only command fails, other two pass. The current generated contribution
places activate only in the existing detail-actions slot; module:stocktasks's own
fixture already follows detail, while web/tests/fresh-application still expects
the command inside a list row and expects a read-only command before opening any
record. Adapt only these two original UI call sites: open the real detail, retain
exact command, observe one successful POST/updated state, close before tenant
switch; reader opens a real record and still requires disabled command. No grant
or product UI changes. Existing retention deliberately fails the first case and
requires exactly one of four failures; the unrelated read-only oracle can violate
that requirement. Do not weaken the negative-control assertions or assume its
whole cause until it runs correctly.

Reuse the existing fresh6df prepared application/release source, with only root's
committed shared-CRUD lifecycle fix and this exact fresh fixture copied into its
foundation. All installed generated contribution files must retain their original
bytes. Make an explicit derived child commit/build/report (do not rewrite old
producer report), then original runtime4 and retention once serially via existing
Environment. Preview-manager's separate verify-draft-and-update failure still
needs its own actual original-case local evidence; do not merge these causes.


417 original preview integration reproduced locally at verify-draft-and-update.
Its private original failure points to preview-browser:28:238: the broad dialog
locator matches the business drawer and the still-exiting confirmation (strict
mode), at not.toBeVisible after explicit Leave. Earlier draft value/focus, old
Build and zero-write assertions passed. Do not change clocks/polling/production
modality: name the actual 新建项目 dialog and exact 项目名称 input, preserving every
original refresh/version/focus/no-replay assertion. Reuse417 product artifact with
new operator helper, explicitly binding their different Sources; next currentCI
will rebuild current Source itself. No extra live-preview round or blocked probe.


CurrentCI additionally has fieldmatrix2 failures before UI depth and the same
dual-instance timeout. The exact dual-instance case passes locally again atca8
(23.41s, retry0, cleanupsuccess); do not declare its CI cause fixed or raise its
timeout. The keyless ordinary result currently drops every first assertion
location, so a next natural run cannot distinguish the timeout boundary.

Minimal test-report-only attribution: failed attempts may include a finite class
and a structured error location only when it belongs to that exact discovered
spec file. Emit the known spec path, bounded positive line/column, or null; no
message, stack, selector, URL, body, identity, credentials or arbitrary error name.
Successful/discovery attempts remain byte-shape compatible. Two memory unit cases
cover valid location, foreign-file/invalid bounds and payload non-disclosure;
selection, retry0 and result completeness guards are unchanged. This is not a
fix or retrospective cause for the CI timeout.


### Fieldmatrix fixture outside the existing string contract

The two original cases reproduce atde15, first POST assertion :19, actual400
versus expected200. The fixture sends an interior newline in notes. Generated
validText explicitly rejects all Unicode controls, and its unchanged frontend
validator matches; all other values fit the declared bounds and body limit.
Do not loosen this existing input contract or alter generator/SQL. Keep the old
newline input as an explicit400 negative control, then use a legal500-character
notes value with every other extreme unchanged. The valid request must still200,
all ten fields/groups,2 viewports, editor width, exact summary/amount and overflow
assertions remain; additionally require exact notes in the real editor. Existing
pre-wrap display support is unchanged, not a new multiline input contract.

Reuse an isolated child worktree of the original generated fieldmatrix app; copy
only this root fixture, commit it, verify every emitted product SHA before/after,
then run both original cases once. Old2fail producer report is preserved. The
finite failed-attempt position now actually identifies this assertion without
exporting its raw message. The reporting tests total24 including the real generic
timeout-plus-secondary-location shape; this supersedes the earlier planned two
new units count (three were needed).


### Spec correction: dedicated recovery must remain PG17

Independent Spec4507 found a real P2: restore used fixture none, which now creates
PG16 baseline Datasets. A successful PG16 restore does not fulfill the explicit
PG17 restoration requirement; keep every historical result/image unchanged.

Add only a finite internal test fixture tunnel-restore: a supplied verified
artifact, test mode and prepareOnly are mandatory; no TLS/reuse/backup topology
overrides and no Environment application start. Select the existing frozen
postgres17 definition, skip seed as none did, label its exact restore purpose and
keep the same identity/ownership/cleanup checks. All ordinary fixtures keep PG16.
No arbitrary image/env override, new resource budget, protocol or schema. The
existing restore caller selects this profile and requires both real
server_version_num values in [170000,180000), binding them into its summary.

Pure tests cover both fixed image selections, unknown/preview selectors and
invalid allocation/start paths before any resources. Run the original real
independent restore once on the corrected profile after the currently running
4507 full verification naturally completes; no cancellation or resource overlap.
The final corrected frozen candidate also requires complete verify/explicit PG
under the repo matrix, and exact final CI;4507 is not relabeled as that Source.

Incremental Spec review caught the actual Go restore oracle's remaining baseline
purpose check before runtime. Require exactly tunnel-restore-dataset there too;
task, Dataset, allocation and manager comparisons remain mandatory. The earlier
db82 source-only revision is not reported as a successful real restore.

### Keyless CI early-failure attribution

39da real independent PG17 restore passes, both server versions170012, two
cleanup successes and source cleanup success. CI generated dual-instance fails
at generated.spec.js207 exact option click; fresh-verify fails early before any
case with only assertion classification. The downloaded original prepared
package/digests validate; its pure prefix passes locally in tmpfs and disk modes.
These outcomes do not identify either CI cause. Add only the allowlisted failed
verify stage to the existing bounded private-log summary, with negative privacy
tests and original exit preservation; old failures remain unchanged.

The two new stage-boundary tests first failed against the existing summary
(2 failures, rawSHA d42bfe13fd309a7ad9e47973f30e57178d310fbc8c8fcf9e7cfce19f265706cf;
the outer reporting shell exited0, not a green unittest). After preserving only
allowlisted failed timing stages, all4 PublicStageSummary tests pass, including
the real private ci-step command/exit7 and malformed/unknown/success negatives.
This improves attribution only; it does not resolve the historical CI assertion.

### Dual-instance oracle scope correction, not a focus fix

8be original case with the same Chrome149.0.7827.55 headless-shell passes once
(23.01s, raw b84e954ace531b32f78965b4ba19b635f9b6cd6aed73984863b4cc55d590b817).
Independent test-only94793 controlled enter schedule also passes once (24.39s,
raw a06dc393ce6f6f5781cf09e0646fa5ef0d35f354422e545291759608ee4ded56):
two actual animations; before/after first focus, combobox focus and visible list
all true. This does not reproduce or explain CI; stop the focus-fix hypothesis.
The production tree and feature branch exclude that controlled CSS overlay.
Bind the first select's own list by aria-controls and add visibility/enabled
preconditions to the existing real click. No forced/hidden click, removed
assertion, timing budget or product behavior change. Original CI failure remains.

E9 real CI dual-instance failure is now a visibility assertion at211, not its
click. A single test-only239b already-expanded precondition run passes23.29s
(raw e1c56041daa93560f9bcfaeab28bc0014d6acb91982c927367b8d6b2d02b8c91),
expanded=true/mutations0 before original Enter. No product/select behavior is
changed. Preserve these non-reproductions and the CI red. The next diagnostic
delta only maps bounded same-spec framework error text to fixed action-state
enums in the existing result formatter, with pure privacy/unknown/receipt tests.

Three pure regressions first returned childexit1 (1pass/2fail), rawSHA
29dfb871b328a91bbc7e3903c92a186404926b53011b0ae1eb25d2a79c4df650.
After the finite same-spec mapping, the entire existing receipt suite passes
27/27, including unchanged rejection matrices. Syntax and diff checks pass.
Unknown messages keep their prior shape and no original error object is mutated.
This remains reporting only, not a repair or explanation of either CI failure.

The concurrent-editor structural case now makes the new shared drawer entrance
precondition explicit. Original initial description/ID assertions remain before
the wait. After actual finite animations settle, both descriptions must still
match and mutations remain0 before the original keyboard action. Any rejected
animation fails; no hidden/forced click, time budget or production code changes.
This does not promote either non-reproducing control into historical causality.

41e original case fails locally23.19s/raw26d9fae1d2a0a455e4f0e42bbdf94886d67b000487259ec02958ee59c59b276a,
at the new locator.evaluate208 with AbortError from the animation wait, actual1
and cleanup success. Retain it; no historical CI defect was reproduced. Replace
that overly broad custom wait with native scrollIntoViewIfNeeded on both real
drawers, which checks stable geometry before the existing keyboard action.
No promise rejection is swallowed; the custom promise mechanism is removed.
All initial/post-wait ID/description/zero-mutation and real selection checks stay.


2026-12-12: Before latest-main rebase, fixed main39ea2963 and tunnel ef6a793f.
Static analysis shows an identity-contract replacement, not a UI-only merge.
The user explicitly chose new main account/tenant/member/role/assignment semantics
without legacy compatibility, and capability-specific OIDC remote revocation.
MI01-MI09 scope/schema/permission/verification recorded inDECISIONS before work.
Previous ef6 full/CI/32 acceptance remains historical; no new Source acceptance yet.
No tests/services/resources started for this pre-rebase analysis.

2026-12-12 main39 integration development (unfrozen): rebase completed on
39ea2963756c69dece55c9cc8b1ae2e79090074e; recovered ref preserved. Canonical
opaque/hash references, fixed OIDC session/flow purpose, explicit offline quarantine,
current v4/spaces and source-built post-JIT fixture governance are in development.
Targeted canonical auth/profile/reset/default-off/runtime checks passed. A broader
service run exposed an erroneous test overlay deletion; corrected to the original
resource-disable oracle and reran focused service checks successfully. No result is
final Source evidence; no push/CI/full13/restore/visual acceptance is claimed yet.

2ab11eff frozen build exit1/25.20s: license collector inherited from main refused
the already reviewed local remotedialer replacement; source clean/unchanged, failed
checkout retained. No product runtime started. Spec source review found the original
delivery oracle's main-only24 inventory omitted six optional tunnel stores. Both
integration gaps are corrected narrowly with refusal/whole-tree provenance and
original default-off DML checks retained. New candidate/evidence still pending.

f0 immutable build passed (32 manifest files including licenses). Its first original
UI case actually executed once and failed before any tunnel management step: real
Keycloak CODE_TO_TOKEN_ERROR not_allowed, exact fixed reason matched offline tokens
not allowed for user/client. The fixture had unnecessarily requested offline_access
although it requires introspection. Correct only its requested scopes to main's
standard three, retain callback/identity/10s assertions. Original failure and full
cleanup retained; no transport/product fix or blanket rerun inferred.

a5 UI executed once and cleaned up successfully after failure. Real Keycloak
login and exact local identity succeeded; original navigation wait then timed out
before any management operation. Post-JIT explicit grants were present, but the
helper's hash-only navigation reused the bare account's cached context. Align
fixture synchronization with main joinBare: public refresh and real alpha option
selection; no product, grants, deadline or original navigation oracle changed.

3b original UI advanced through real control/edge JIT, both registered WSS agents,
and canonical list/detail/back. Failed exact input-focus assertion during held
capability refresh; cleanup succeeded. Main's generic content inert expression had
replaced the prior tunnel-only refreshing exception during rebase. Restore that
limited expression; retain original UI zero-write and save-recovery assertions,
module submit/snapshot guards, and main behavior for all other states/modules.

a317 original UI passed held-refresh focus/zero-writes, all eight ordinary focus
captures, unknown rotation response, real503/502 recovery, tenant switch and audited
role revocation. Its last expiry fixture updated two control sessions for Alice:
separate edge-persona preparation legitimately created another owned login. Select
the current browser opaque-cookie hash instead, keeping exact one-row expiry and
the original401/login/editor-removal assertions. No session service behavior changes.

974 source review caught the production secure-cookie prefix before runtime:
this immutable starterd fixture uses exactly __Host-starter_control_oidc, not its
development-only unprefixed name. Correct that fixed name; do not accept aliases.
No 974 UI run was started and its build is not runtime acceptance.

5c fullverify completed exit0/1523.78s with explicit disposable PG, clean/unchanged
and source removed. Its59result records contain94actual cases (frontend36 in one
record); all11dev suites and generated verification passed. Earlier path-failure
attempt remains failure/0browsercases. RemoteCI48934503641 reported rich constructor
heading ambiguous (line82, DTO field name undefined) and module-quality back click
timeout (line259, decorative arrow excluded from accessible name). Public ZIP
digests verified; no private log/key/decryption used. Correct only these two test
selectors/expected field, preserving every original behavior/safety assertion.

beea rich qualitytasks actual12/retry0/pass/cleanup success with unmodified generated
files; original module-quality clipboard case actual1/retry0/pass/cleanup success.
Read-only/platform original case actual1 passes locally, so priorCI failure is not
retrospectively explained. One attempted short-manager tunnel setup stopped before
any case because its signed-browser-package cache was not prepared; retained as
environment failure, then used the already prepared original manager for the actual
case (no guard bypass or copied provenance).
Original expiry beea case actual1 reproduced4!=2, both edges first live35s; cleanup
succeeded. Additional non-stream preparation sessions explain the broad fixture
query count. Restrict to owner+alpha+two distinct transport appIDs and live rows,
keep exact2/10s/new401. No runtime lease behavior changed.
Controller/persona finite phase propagation in the existing9unit attribution seam:
old implementation7pass2fail/exit1, new implementation9pass/exit0. Same test bytes,
no browser/socket/network/Go started; private sentinel stays private, exact exception
identity and original successful caller phase remain. Unknown CI login/UI causes
remain unknown; diagnostic fields are not a product fix.

cf68 local full verify naturally passed exit0/1520.70s, explicit PG, clean/head
unchanged/source removed; rawSHA76053883e847d74c1541106feb92f80bcabbfc86a976b8125ffb9f5de70fd9d5.
RemoteCI48941509982 module-quality passed. New default-shape failure is generated
inventory's original320px no-enum case at line57, exact decorative-arrow back-link
locator. Current main's fixture uses Back to Inventory, byte delta is the one old
arrow restored by rebase; restore main's selector, preserving behavior assertions.
Public owned ZIP16602449322 SHA bcbb204cc42bfe84e48c111978856c08b2a9ef1ef268759f70101b851a5cdc4a
verified. Provisioning CI line89 missing empty-state remains unexplained; current
local same-source case passed. No readiness wait or product patch added on a guess.

Latest main39 CI fa10:26jobs success/docs1skip/tunnel+gate failed. Formal13 has
11passed/2failed/13cleanup success. Readonly first fails after click/page+POST200
when destination navigation rejects; expiry fails in edge persona callback/public
view preparation, before streams/expiry timing. Ordinary errors lack net code and
specific wait type; failed persona's collected events were not copied to parent.
No common cause or product behavior correction is proven.
Retained-preview setup passed once13.842s. Fresh local same actualCI artifact
Build14b438f0, empty subjects/new3PG/realm/browser, original login+seedEdges incl.
prepareEdgePersonas passed once26.446s;5explicit JIT grants/2realWSS agents.
All3owned contexts closed; exact new allocation destroyed/resources-removed and
container/network selectors empty; all old previews retained. This is diagnostic
common setup, not full13. Host resources and Node driver24.22.0 vsCI24.22.3 still
differ; official Node archive transfer timed out and partial was not executed.
NSS prerequisite was reverified through original preparer from this same task's
signed public DATA; a prior empty incomplete own cache directory was archived,
not a guard bypass. Add only MI12–15 reporting changes, retaining old failures.

MI12–14 memory regression: unchanged old reporting implementation8pass/6fail
of14/exit1; the same new test bytes after finite code/operation and collected-event
propagation changes14/14/exit0. Actual old/new rawSHA respectively
beb7ed431f2529e6a6b94e46bef184fdd82b117903a6e008b8b0e56a128bfd54 /
fd024a4d6803a822a4dda2c2c3d4f07d0f35b8ba600990041cbce34dee492874.
Only in-memory stubs/synthetic errors; no browser/socket/DB/network process.
This validates privacy and reporting behavior, not a reproduction or repair of
the two CI preparation failures. Existing15 reviewed Chromium codes plus closed
target/unknown are observations only, never used for acceptance/control flow.

f901 Spec review P2: parser omitted digit2 in the already-reviewed HTTP2 error
code; not a transport defect and no historical cause inference. Memory regression
first15tests14pass/1fail, then regex-only correction15/15pass/exit0. Unknown
HTTP3/future code still withheld. Red/green actual rawSHA respectively
8254c157226e5f225c1b4eecbb2892f4e1ae93a5a0a0a2b43f911bf9ca77f6b2 /
e4b70b943db5400b1ecb375a63e3232fe4f585b76969267ec93e6cb99346f8a4 . No browser/network/protocol or product change.


MI16–23 development starts from4f988ab0, per user request to remove Keycloak from
core tunnel prerequisites. Latest CI48956281916 remains12pass/1fail, all cleanup:
five permission personas passed, final connector control username fill timed out.
No root cause/behaviour fix inferred. Local earlier original common preparation
passed but did not reproduce this final six-account permission transition.
The change separates test dependencies, retaining mandatory OIDC evidence.

Development checks: setup/dependency regression first failed2/2 against the old
core image dependency and missing explicit OIDC suite; after separation passed.
Affected initial133-node run132pass/1metadata-test failure: its old fixed slice12
no longer removed a core11 case; corrected to truncate relative to actual length,
retaining the complete-discovery negative, not changing the receipt guard.
Next affected63-node run passed, covering both19-case receipts, profile mismatch,
IdP-free material policy and CI/DAG/image selection. Fixture Go package compiles;
web lint passed. These are development evidence, not full production suite results.
Additional surveyed coupling: common preview setup probes Docker even for native
Go/Vite dev suites whose requiredImages is empty. That preflight dependency is a
separate shared-runner concern; this change does not weaken its checks or expand
scope into all baseline suites. Real PG/Chromium/isolated networks in core are
intentional acceptance dependencies. Core registration no longer invokes RP JIT.

Review correction before any push: the proxy deliberately strips x-token, so a
Starter edge cannot use local header authentication through that gateway. Do not
relax that filtering. Split the old readonly/connect case's two responsibilities:
core retains the five-persona control permissions and verifies edge401 without
identity transfer; OIDC gets a separate real connector identity200/read403/write403
case. Total is core11/OIDC9, with every old assertion retained. Cold prepares only
Alice's two RPs; the new independent identity case prepares only connector/A.
Original preflight test still expected Keycloak for core; update its image set and
keep missing-image/daemon negatives. First fresh core attempt executed0business
cases: probeTunnel referenced the old global origins name after profile extraction;
its14normal containers and7networks were actually destroyed. Fix that lookup to
its descriptor origins; do not misclassify it as the old CI IdP failure.

Core1bd target: actual one case failed/cleanup success after real local Alice
login; no external providers/IdP process, all five mount negatives and14normal
components initialized. Exact failure was seedEdges desktop business-nav lookup,
not Keycloak/authentication. Local login had omitted the1440x1000 viewport setup
previously hidden inside enterTunnelLogin. Restore that identical explicit test
viewport in the local adapter only; rerun the affected original case. No product
layout, deadline, auth or permission change. Previous0case origins error retained.

The dependency survey also found that actual NIC/direct-access isolation lived
only inside cold OIDC. Add it to the core permissions case too; keep all original
isolation checks and make only the IdP positive depend on its actual presence.
The completed28f build is retained but not used as evidence for this later delta.

Fixed629 full core suite naturally completed11unique/actual1/retry0,10pass+1UI
fixture failure,11cleanup success, all14normal containers+7networks per allocation
matched exact removed receipts; no IdP exists. Six local revocations, capacity and
reconnect passed. Original run/index remain failed. The UI failure's exact owned
pg-control log hash matched and reported starter_sessions_check2: main0012 local
sessions require absolute_expires_at=expires_at, whereas the old OIDC-only SQL
used two volatile clock_timestamp calls. Replace only these two calls with the
same statement_timestamp instant, retaining the equality constraint, actual
DB expiry, exact one affected session,401/lock/draft assertions and all deadlines.
PostgreSQL17 function semantics: https://www.postgresql.org/docs/17/functions-datetime.html#FUNCTIONS-DATETIME-CURRENT
After this fixture-only correction use the actual UI case once, then current
OIDC9 and root full verify/explicit PG. Keep629 ten passing cases source-specific
and document unchanged-call-site impact, rather than rerunning that unaffected
local matrix; final normal CI must still run both complete suites on final HEAD.

## MI24–MI29 user documentation (documentation only)

User requested documentation after the human preview/HTTPS/target-application
discussion. Scope and exclusions were recorded in DECISIONS before the edits.
Root README, document hub, architecture, operations, production delivery, advanced
module entry and tunnel guide now explain the optional/default-off feature,
operator-to-user workflow, one-Agent/multiple-application model, existing targets,
public HTTPS/private HTTP-or-HTTPS, separate CA files and independent target login.
Authorization/x-token filtering and the resulting header-only target-auth limit
are documented, not bypassed. No permission/schema/runtime/CI change.

Documentation checks: git diff --check exit0; seven user documents,62 relative
links/anchors and fenced blocks checked; source consistency checked against
permission dependencies, Agent HTTPS validation, target protocol validation,
Cookie/header filtering, Agent uniqueness and CA config fields. All changed files
are Markdown; no task preview credential, instance or ephemeral URL is included.
Runtime/full-suite tests NOT RUN for this documentation-only delta, per the
repository matrix. Existing008 runtime/CI evidence and retained human preview stay
bound to008; they are not renamed as tests of the documentation commit. No preview
restart, new CI, Ready/merge/deploy or resource cleanup is part of this edit.
