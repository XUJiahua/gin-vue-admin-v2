# 005 implementation ledger

Baseline: origin/main b1fe4e6f28c833450c38dcab9b7f9512b0cf4eaa. Branch feat/starter-preview-e2e, isolated linked worktree. Accepted design SHA256: 6fd999b3a757fa75dcb4b62b13736b46fcbb3d92cafeb85ad216a6e0233c837c.

## Scope and exclusions (recorded before implementation)

Implement all four milestones of 005: private source/build identity and owned lifecycle; isolated PostgreSQL datasets and persistent refresh plus strict TLS/OIDC; explicit suite selection and immutable evidence; downstream/recovery/CI reuse and reviewable cumulative Draft PR. No production deployment, DNS changes, main pushes, schema changes, permission semantic changes, host trust changes or experiment/oracle access. No child agents. Public readiness remains not-configured absent explicit public origin.

## Permission matrix and schema

|Actor|Allowed|Denied|
|---|---|---|
|Anonymous probe|Bounded preview identity, health, assets|Secrets, data, process control|
|Browser user|Existing role/membership permissions|Preview-based bypass|
|App|Existing minimum runtime PG grants|Owner, DDL, seed, IdP administration|
|Host manager|Exactly registered owned resources|Other services, production, prefix cleanup|
|Offline fixture operator|Reviewed finite plans on private Dataset|HTTP fixture or app owner credentials|
|Runner|Own run Dataset and evidence|Mutating human preview|

No new business schema; no historical SQL/checksum edits. Registry and evidence are private host files. Existing migration install/check/apply is offline only.

## Acceptance mapping

All criteria initially NOT-RUN. Proposed evidence locations: scripts/preview.test.mjs (PV01–09, E2E08–09); strict TLS job (PV04–05, PV10, E2E05); existing browser suites (E2E01–07); final exact-head CI and independent parent review (E2E10). Each criterion requires actual runtime evidence before PASS.


1. PV01：两个linked worktree同时up，slot/origin/instance/build/dataset都可识别，无端口/文件/DB互相覆盖。
2. PV02：主checkout、满位、未知slot、占用端口、错误ownership均拒绝；不停止无关进程。
3. PV03：源码快照含声明范围的dirty/new源码，复制中编辑失败；原worktree无dist/embed/依赖污染，sourceChanged准确。
4. PV04：前后端buildId一致，manifest/artifact/asset哈希核实；wrong-slot、旧build、占位HTML、丢JS/TLS错误均非ready。
5. PV05：本地ready与public-ready分报；错误Tunnel转发被识别，未配置公网不声称公网成功。
6. PV06：refresh保持地址与演示数据/撤权；新migration/fixture变化显式阻止自动重播，schema推进后无非法旧binary回退。
7. PV07：stop/destroy/GC基于boot/PID/container/label身份；worktree已删除、进程崩溃、host重启、取消构建均可准确处理，别的资源不动。
8. PV08：临时空间/构建锁/保留策略生效；低磁盘拒绝新构建，旧服务继续；不删共享cache。
9. PV09：两个Dataset的账号/角色/tenant/数据/secret/realm不串；销毁仅清owned资源，app始终无owner/IdP管理权限。
10. PV10：严格嵌入OIDC使用正常TLS、Secure Cookie、精确callback与逐请求introspection；无ignoreTLS/no-fallback放宽；本地HTTP形态不冒充该结果。
11. E2E01：显式suite/project选择、未知组合/0测试失败；不再靠互斥env链默选，默认命令范围写清。
12. E2E02：integration/mock、fault injection、live E2E、human review结果分开；真人/脚本浏览器任务不被纯API结果替代。
13. E2E03：普通app E2E走真实登录→角色/member→CRUD/附件/撤权；service独立安全断言继续存在，无测试身份旁路。
14. E2E04：同artifact的最小PG生产包完成角色矩阵/分配、只写/只读/foreign-owner、version/audit故障回滚；不是Vite绿灯替代。
15. E2E05：真Keycloak同本地Principal同权、realm-admin不赋权、Origin/无效Cookie+JWT/live账号/本地role撤销/IdP故障逐项验证。
16. E2E06：新下游模块可通过现有注册/测试目录接入，导航/自定义命令/新key默认拒绝再授权，不改共享runner/auth/layout。
17. E2E07：restore整库行摘要一致，原账号/私有blob/role与generation撤权/审计在恢复目标和浏览器上验证，源库不被覆盖。
18. E2E08：每run新Dataset且persona browser隔离；并行/失败/取消/重跑均不污染另一run或人工预览，所有结果及cleanup可追溯。
19. E2E09：现有case/28+14/mutants/PG barrier与所有适用gate有迁移映射，无skip/编译失败当检出/少跑分母；新manager真实进程测试入gate。
20. E2E10：最终exact-head完整CI、独立源码review、README命令重放、版本/日志/销毁演示完成；无任何真实部署/生产数据操作。


## Verification commands and resources

Task label task=starter-preview-e2e-11my3o3u. Ports 31601–31604, PG31632, Keycloak31690, TLS31680 initially free (ss, 2026-12-06). Root free 17GiB; shm free 31GiB. Own tmpfs maximum8GiB, heavy tasks serial. Never occupy excluded ports or stop other workspaces.

Actual toolchain in server/web: go1.26.10, Node v24.22.0, corepack pnpm10.34.8. Docker29.9.2 available. Commands: node --test scripts/preview.test.mjs; Go buildmeta/cmd/runtime race; bash scripts/verify.sh; full starter PG race with owned STARTER_TEST_POSTGRES_DSN; verify-snapshot-mutant.py; verify-delivery.py; verify-fresh-application.py; verify-evolution.py; verify-dependencies.py; strict Keycloak HTTPS Code+PKCE; git diff --check. No result claimed yet.

## Original case migration inventory (committed before code)

Titles and source lines below preserve original identity. Template titles retain their original expansion loops; no assertions are dropped. Files remain in place initially. application → frontend-integration (mock/fault cases retain classification); other suites → live dev-fixture; delivery → embedded/recovery; fresh → downstream. Backend/unit/generated28+14/mutants/PG barriers remain independent unchanged gates.

|Original source/case|Explicit project|Action|
|---|---|---|
|web/tests/admin-boundary.spec.js:17 `test('retired management routes are absent for business users', `|admin-boundary.spec|Preserve assertion; wire target only|
|web/tests/admin-boundary.spec.js:28 `test('retired management routes stay absent for operator identities and ambient cookies', `|admin-boundary.spec|Preserve assertion; wire target only|
|web/tests/admin-boundary.spec.js:36 `test('retired public management endpoints are absent anonymously', `|admin-boundary.spec|Preserve assertion; wire target only|
|web/tests/admin-boundary.spec.js:43 `test('production-style management keeps legacy data tools absent even for a platform operator', `|admin-boundary.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:18 `test('one declaration supplies navigation, home, title and deep links without admin menus', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:19 `const admin = []; page.on('request', (req) => { if (new URL(req.url()).pathname.startsWith('/api/') && /getMenu/getUserInfo/`|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:30 `test('tenant and same-route query navigation cancel atomically with dirty input', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:40 `test('focus refresh retains dirty form and 503 preserves draft while locking submit', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:50 `test('write-only projects create without issuing a list GET', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:62 `for (const width of [1440, 1280, 390, 320]) test(`navigation reachable at ${width}px`, `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:81 `test('late old-view 401 invalidates the same session after tenant navigation', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:93 `test('old-session token and 401 cannot mutate replacement login', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:109 `test('A B A rejects first A payload even with identical tenant string', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:127 `test('320px with 200 percent text and dark theme retains task access', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:140 `test('browser Back and closing current tab keep dirty navigation atomic', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:169 `test('confirmed role reduction removes draft with unchanged membership; management grants no projects', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:180 `test('ambiguous mutation response preserves input without automatic replay', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:195 `test('delayed logout completes before replacement password or SSO authentication', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:214 `test('failed logout locks business requests until explicit successful retry', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:231 `test('old bootstrap promise cannot overwrite a replacement login context', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:251 `test('320px business form remains usable with 200 percent text', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:261 `test('foreign URL tenant hint is canonicalized without a foreign data request', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:271 `test('incompatible capabilities never commit a partial application context', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:281 `test('forced session invalidation dismisses an outstanding dirty confirmation', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:294 `test('known logout stays committed when a replacement password is rejected', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:311 `test('leaving a confirmed-action view cannot start its old mutation', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:326 `test('late captcha success and token header do not affect the replacement session', `|application.spec|Preserve assertion; wire target only|
|web/tests/application.spec.js:345 `for (const failure of ['logout', 'password']) test(`login UI recovers unknown ${failure} without replay or concurrent authentication`, `|application.spec|Preserve assertion; wire target only|
|web/tests/attachments.spec.js:26 `test('mapped legacy bytes stay private; owner uploads, downloads, renames, revokes and switches tenant', `|attachments.spec|Preserve assertion; wire target only|
|web/tests/attachments.spec.js:54 `test('tenant reader downloads but cannot upload, rename or revoke', `|attachments.spec|Preserve assertion; wire target only|
|web/tests/attachments.spec.js:66 `test('platform operator receives no implicit business attachment access', `|attachments.spec|Preserve assertion; wire target only|
|web/tests/attachments.spec.js:73 `test('stale attachment editor refreshes without overwriting the newer version', `|attachments.spec|Preserve assertion; wire target only|
|web/tests/customers.spec.js:18 `test('mapped legacy customer stays private; owner CRUD and tenant switch', `|customers.spec|Preserve assertion; wire target only|
|web/tests/customers.spec.js:42 `test('tenant reader can read contacts but cannot mutate', `|customers.spec|Preserve assertion; wire target only|
|web/tests/customers.spec.js:50 `test('platform operator has no implicit customer data access', `|customers.spec|Preserve assertion; wire target only|
|web/tests/customers.spec.js:56 `test('stale customer editor refreshes without overwriting contact changes', `|customers.spec|Preserve assertion; wire target only|
|web/tests/delivery.spec.js:12 `test('release frontend at root uses real API and private customer CRUD', `|delivery.spec|Preserve assertion; wire target only|
|web/tests/delivery.spec.js:39 `test('runtime grants preserve read-only membership and no implicit access', `|delivery.spec|Preserve assertion; wire target only|
|web/tests/delivery.spec.js:46 `test('ungranted account stays empty and local logout revokes the old token', `|delivery.spec|Preserve assertion; wire target only|
|web/tests/fresh-application.spec.js:9 `test('fresh embedded application discovers generated module and performs domain command', `|fresh-application.spec|Preserve assertion; wire target only|
|web/tests/fresh-application.spec.js:10 `const admin = []; page.on('request', (r) => { if (/getMenu/getUserInfo/.test(r.url())) admin.push(r.url()) })`|fresh-application.spec|Preserve assertion; wire target only|
|web/tests/fresh-application.spec.js:25 `test('fresh read-only account sees disabled mutation controls', `|fresh-application.spec|Preserve assertion; wire target only|
|web/tests/fresh-application.spec.js:31 `test('fresh write-only account can create project without list request', `|fresh-application.spec|Preserve assertion; wire target only|
|web/tests/fresh-application.spec.js:33 `page.on('request', (r) => { if (r.method() === 'GET' && /\/projects(?:\?/$)/.test(r.url())) lists++ })`|fresh-application.spec|Preserve assertion; wire target only|
|web/tests/fresh-application.spec.js:42 `test('fresh embedded workorder page uses Chinese captions and identifiable unknown status', `|fresh-application.spec|Preserve assertion; wire target only|
|web/tests/generated.spec.js:11 `test('generated typed form CRUD, ownership and tenant switch', `|generated.spec|Preserve assertion; wire target only|
|web/tests/generated.spec.js:51 `test('generated read-only page and denied API writes', `|generated.spec|Preserve assertion; wire target only|
|web/tests/generated.spec.js:66 `test('anonymous generated route requires login', `|generated.spec|Preserve assertion; wire target only|
|web/tests/generated.spec.js:71 `test('workorder captions and unknown fallback preserve actual API enum values', `|generated.spec|Preserve assertion; wire target only|
|web/tests/generated.spec.js:139 `test('two generated instances in one Vue app isolate description IDs through lifecycle changes', `|generated.spec|Preserve assertion; wire target only|
|web/tests/members.spec.js:41 `test('manager creates and re-enables membership; only explicit current-generation roles allow business access', `|members.spec|Preserve assertion; wire target only|
|web/tests/members.spec.js:88 `test(`${username} has no implicit member-manager capability`, `|members.spec|Preserve assertion; wire target only|
|web/tests/members.spec.js:98 `test('stale member editor refreshes and never overwrites a newer grant', `|members.spec|Preserve assertion; wire target only|
|web/tests/oidc.spec.js:32 `test('external-only Keycloak browser login, scoped CRUD, CSRF rejection and logout', `|oidc.spec|Preserve assertion; wire target only|
|web/tests/oidc.spec.js:94 `test('external realm-admin with matching email is not automatically bound', `|oidc.spec|Preserve assertion; wire target only|
|web/tests/oidc.spec.js:103 `test('disabling the Keycloak account rejects its next business request', `|oidc.spec|Preserve assertion; wire target only|
|web/tests/oidc.spec.js:123 `test('Keycloak cookie session uploads and downloads private attachments with Origin enforcement', `|oidc.spec|Preserve assertion; wire target only|
|web/tests/oidc.spec.js:149 `test('password and Keycloak share local role management; external roles grant nothing and local revocation is immediate', `|oidc.spec|Preserve assertion; wire target only|
|web/tests/provisioning.spec.js:28 `test('fresh production account: reviewed CLI plan, no grants, explicit grant, browser CRUD and safe replay', `|provisioning.spec|Preserve assertion; wire target only|
|web/tests/provisioning.spec.js:112 `test('external-only provisioning creates no local password or implicit business access', `|provisioning.spec|Preserve assertion; wire target only|
|web/tests/roles.spec.js:37 `test('real role matrix, first member, explicit binding and immediate revocation constrain business APIs', `|roles.spec|Preserve assertion; wire target only|
|web/tests/roles.spec.js:89 `test('platform management works without a tenant, fixed profiles are read-only and self assignment is denied', `|roles.spec|Preserve assertion; wire target only|
|web/tests/roles.spec.js:114 `test('stale preview retains editor; matrix remains keyboard accessible at a narrow viewport', `|roles.spec|Preserve assertion; wire target only|
|web/tests/roles.spec.js:143 `test('zero-data member can administer roles and members without receiving business actions', `|roles.spec|Preserve assertion; wire target only|
|web/tests/starter.spec.js:13 `test('authenticated owner CRUD and tenant switch', `|starter.spec|Preserve assertion; wire target only|
|web/tests/starter.spec.js:35 `test('read-only tenant member cannot write', `|starter.spec|Preserve assertion; wire target only|
|web/tests/starter.spec.js:47 `test('anonymous browser is sent to login', `|starter.spec|Preserve assertion; wire target only|

## Milestones / evidence

M0: Required docs and current release/verify/Playwright wiring inspected. Design hash confirmed, clean baseline except supplied plan files. Existing CI is .github/workflows/ci.yaml. Strict embedded TLS spike is first environment experiment; HTTP development OIDC cannot satisfy it.

M1 work-in-progress (uncommitted implementation, not acceptance PASS): six new Node tests pass (real flock contention/release; real PID identity mismatch and stop; dirty/new/ignored/secret/symlink snapshot; private-root checks; main checkout refusal; suite validation). Go buildmeta and starterd race tests pass. First private artifact build is installing frozen dependencies, network slow; no embedded/TLS pass claimed. Source process does not mutate worktree build outputs. Task-only bounded tmpfs mounted at /dev/shm/starter-preview-e2e-11my3o3u-capped, source starter-preview-e2e-11my3o3u, size8GiB, uid/gid1000 mode0700 using exact-path Docker/nsenter mount; host trust unchanged. Initial uncapped scratch is retained solely for first spike evidence and will be cleaned after its owned processes/resources stop. Strict local TLS test implementation uses app/browser container CA trust, PG verify-full, separate Keycloak realm and exact callback. Still NOT-RUN.

Early artifact feasibility: source e4d3e8b2 + explicitly dirty frozen snapshot 8141b27e381b29169abf57ecf3d31af631394b7bd6911152e25e4fc8886733a7; build c8237c72-8cc5-4080-a8de-4c80727667ba; starterd SHA256 e7c2f07a45b613e278d8f973deaeca4b63dcb3f3293c360c10c6036422495c39. Explicit roles-basic private PG + non-owner embedded runtime + identity/HTML/JS strict probe ready on31601. This is dirty feasibility evidence, NOT final gate. Initial proxy install cancelled by verified PID, failed raw log retained; same snapshot resumed with invocation-only proxy bypass. Initial PG initialization race fixed by waiting for final TCP service instead of temporary initdb Unix socket.

TLS attempt1 ENV-FAILED: restarting a tmpfs-backed PG container erased its test Dataset; OID mismatch correctly blocked automatic cleanup. Exact owned empty test container was manually removed only after full ID+labels, tmpfs mount and absent database/role proof; incident-cleanup.json retained. Human preview unaffected. Fix: private Dataset bind data directory (uid1000), TLS configuration reload, no destructive restart. Attempt2 rejected full slot until explicit incident cleanup. Attempt3 reached true embedded HTTPS/PG verify-full/Keycloak HTTPS; dedicated browser setup failed because its base image's apt proxy points to an unavailable server; no browser pass claimed. Override apt proxy only inside disposable browser container. All original evidence retained.

Budget implementation decision: Node stdlib cannot impose an OS filesystem quota on an arbitrary ordinary directory. Build/dev-fixture will require an externally provisioned private tmpfs <=8GiB and >=5GiB free, rather than claiming periodic du checks are a hard cap. Manager never auto-mounts or uses privilege. Current task has the explicit owned capped mount recorded above; README/CI must provision equivalent scratch. This is a Linux-local deployment constraint, not a relaxation of PV08.

First clean common-runner app attempt (source6e9c013455b81491255c293fee8ca7972f72d1fc, sourceHash bef355cee0305b727c7384a55324fb5db6b18491fce88a587d7af1b8c0d9562e): 3 cases discovered, all failed, cleanup success. Original raw SHA256291271c779c064bfae59b35b36bc1135ec997f249ed0bb422a6f75f454189b3c and trace retained in capped runs/07916288-8938-48b7-84ce-cd9c497531ff. Trace proves /starter/me and /starter/capabilities incorrectly returned Vite HTML200: frozen snapshot excluded .env.test/public env as designed, but adapter had not supplied explicit public API base. Fix is explicit /api Vite build/runtime environment plus dev probe asserting actual unauthenticated /api/starter/me401 JSON, not re-including env files or weakening login assertions. Original app cases remain the regression loop.

Strict TLS feasibility attempt6 PASS (dirty frozen source beb1eb21c070b72144d691a105e5d08844c129123e82aaaaa6c7d76938321c68, source commit f47bc1b64b2795a7bd9a73d9f73952f49b0a51db + recorded dirty files; build5d9dddfc-d82f-4815-8cc3-56b1b4deaac3; starterd SHA256689c849f645384b8dcb8150c6572a609c06ded6bce0b3318c2bf65414ba6d691). Test instance f09a4a2d-676c-4c11-98ad-02267407f224, evidence under capped instances/<id>/evidence. Checks: normal CA/hostname, actual HTTPS Code S256 PKCE/exact callback, __Host Secure/HttpOnly/Lax production cookie, browser real read/mutation, PG TLS connection verified, cleanup success. CA trust only in owned app/browser containers. Public not-configured. This is NOT exact-head acceptance; final freeze reruns full chain. Attempt4 missing direct playwright dependency and attempt5 old artifact's missing API base both retained; no original result overwritten.

M2 persistence correction: capped tmpfs is ONLY STARTER_PREVIEW_BUILD_HOME. STARTER_PREVIEW_HOME is a separate owned0700 persistent directory containing registry, exact frozen source bytes, final artifacts, Dataset and evidence. Successful build output is written to persistent state; install/dist/embed compile in bounded scratch only. This corrects the early feasibility setup's entire-state tmpfs and restores sustainable data/ownership across host restart. Setup/README/CI now explicitly provision both directories outside the worktree; manager never sudo/mounts. Actual read-only setup passes on persistent /home/jiahua/.local/state/starter-preview-e2e-11my3o3u + capped /dev/shm/starter-preview-e2e-11my3o3u-capped. Early owned human fixture instances d60c1fe5… and64fce19c… are explicitly destroyed by exact allocation after retaining descriptors; no user business data involved. Their source/failure evidence remains in original task roots for final archiving.

M2/M3 work-in-progress includes explicit migrate-plan/plan-SHA offline action, recovery-required on unsafe rollback, artifact import/hash/source checks, embedded-delivery fixture packaging, common runner artifact branch, per-case live/mock/fault result classification, denominator/skip/retry rejection. These paths require targeted runtime verification before any acceptance PASS. Original delivery browser assertions remain; only password input can use the run's private persona file. Legacy standalone delivery/fresh/evolution gates still remain required and have not yet been migrated to the common lifecycle.

Common embedded runner targeted PASS on clean b33cee6863da2a864b84e7f4d265033537a10b00, sourceHash a723c13845d0a9724e273c90e61f21da9b2ce65095cd127316a3f7ee501639c0, Build7c130642-3e28-4c13-bf5a-605c008b84a2, artifactSHA f9110c85ac650192d4babaa4de1ee177b2dd6cb7d735f67b6d1d89ba4edebeae. 3/3 original delivery browser cases, retries0, private PG/app grants, original blob bytes and read-only/ungranted/logout assertions retained; rawSHA a33dd681dd765a05a7671989f57a24b525b77da5467b0ee739bdec50253ae9e1, cleanup success. This targeted head is not final frozen acceptance. Per-case IDs/network mode/attempt/source/build/Dataset are in persistent runs/9afd4538-7a06-4404-9399-d7fe140aafc5.

Next real lifecycle script added: two concurrent linked allocations with one shared immutable artifact; cross-instance token rejection and wrong-slot probe; API role revocation + data/whole-row digests across refresh; exact owned process crash and stopped persistent PG restart without rebootstrap; independent full backup/restore and role denial; deleted-worktree recovery. Pending execution. Added system_identifier + OID checks and PG_VERSION preflight so recovery cannot initialize an empty replacement PG cluster. Cleanup bypasses task cancellation in its scoped context while normal build child groups are cancelled by validated identity. Preview-only version status uses an anonymous bounded metadata poll, pauses during dirty/modal states, and never forces reload or changes authentication. Modern Web Guidance accessibility applied: polite status, no focus move and no announcement while inert/dirty; no claims of real screen-reader review.

Lifecycle attempt1 (clean49ea8b1b artifact824a573c…, sourceHash8716a1d6…) completed concurrent two linked worktrees/independent PG/passwords/slot identity and rejected real wrong-slot probe; then refresh FAILED because imported/shared artifact allocation had not created its own candidate-build directory. Original result and cleanup success retained under persistent integration/dc3e6da3-ed59-4c6c-ba0e-9e23a9c958fe. Fix creates the owned build parent before refresh; no assertion changed. Other lifecycle criteria remain pending.

Dev-fixture isolation audit found the old test fixture's shared signing key/issuer and fixed newmember UUID could permit token reuse between runs. Fixture-only inputs now supply random per-run JWT/session keys, passwords and issuer; existing direct fixture defaults remain for standalone legacy CI. Browser cases read the run's private password instead of changing assertions. The common OIDC runner now allocates an owned Keycloak process plus unique realm/client IDs/passwords, verifies issuer and realm/client identity, keeps admin credentials in a separate test-operator environment file, and injects only confidential-client/session settings into the app fixture. This new path is pending real Keycloak regression.

M3 wiring update: package test:e2e now calls the shared Node runner; Playwright no longer owns a separate webServer supervisor. Every live case receives a new Dataset/credentials/browser worker; only the pure mocked frontend-integration group shares its non-mutating backend fixture. Frozen dev source and compiled fixture may be reused within one run after hash/owner/source verification, with separate runtime/env/data for every case and explicit final source-pool release. No case assertion or original title removed. OIDC direct fixture defaults remain synthetic legacy helpers, while the common runner uses a private owned IdP and per-case realm/client. Pending runtime verification of this new wiring. README now has four bash blocks: original three local setup/listener blocks unchanged; fourth is explicit privileged build-tmpfs operator setup, asserted separately and never executed implicitly by README verifier.

Per-case wiring attempt1 on c4666bdc: app3 + roles4 did not enter business assertions because Playwright's variadic --project consumed the following filename; all seven original failed command logs/results are retained. OIDC failed its owned Keycloak startup before case discovery. Fix uses --project=NAME, labels empty/non-JSON test execution as environment-failed, and gives only the owned IdP container DAC_OVERRIDE needed for private uid-mismatched imports/image-owned runtime files; app remains non-root with no added capabilities. Evidence gap: c4666bdc's old IdP cleanup wrote raw Keycloak logs inside the subsequently deleted private directory; that raw service log is unrecoverable, while the original environment-failure record remains. Log placement has been corrected to persistent runtime with unique names, no fabricated replacement or pass claimed. Final-head runs must retain those logs and hashes.

M3 targeted PASS on clean2420abce (full SHA recorded in run index): app3/3 + roles4/4 + genuine Keycloak oidc5/5. Run8024c9b2-649d-46ed-b59f-2ec4b21f9564, every live case unique Dataset and credentials, per-case owned realm/client, retries0, all cleanup success. This is dev-fixture evidence only and does not replace final embedded TLS. Original c466 failed attempts and lost-raw-log gap remain above. Public checked service-log snapshots, raw hashes and private trace chmod are being added for the required deliberate-failure retention control; that control is still pending.


Parent-required retention control implementation is now explicit: a detached, separately committed test-only variant forces one real OIDC browser assertion to fail after genuine login. Its original result must stay failed, while an independent manager-control result may pass only if cleanup succeeds, raw result/trace/service bytes and hashes remain, all private evidence directories/files are0700/0600, and live credential/control files are gone. Public environment.json no longer contains owner/app DSNs/passwords or IdP administrative/client secrets; full operator state lives only in private/control.json. Retirement journal separates resource deletion, secret deletion and final tombstone, while runtime diagnostics stay outside private/. Artifact processes now use the common non-root read-only scratch image adapter, preserving exact image/container/boot/PID identity. These new paths are pending runtime control verification.

Retention control attempt1 on baseline97c662d1 created deliberate failing variant6f109bbf189d6c28de1bec3f43fb771449b05931 (patchSHA1e0e3314ffb08b0972a4e4df1cf6f26c3454c0f1e9247c0451ff6afe8886576f). Inner real OIDC case FAILED as intended, cleanup success; original raw result SHA367338d40a60d2a5e8564fb5f675e53e5252b28797dc29d914127f42d75b583f and trace remain private. The independent retention validator FAILED because the service-log export scanner incorrectly treated KEYCLOAK issuer/username as KEY secrets. Original result is unchanged. Supplemental observation (not replacement PASS) confirms private credentials directory removed, terminal public state has no admin/client/password fields, original 4153-byte Keycloak log remains0600 with recorded SHA854e3f06d1321e0260f56662f6f4a8a92d38fcde6d314f1a0f9cdcc67ba5b5a7. Scanner now matches whole environment-key words; source/unit regression added. Repeat control must pass independently and retain attempt1.


Retention control attempt2 PASS on baseline9610b7d38df592b825759f34093b7f6a362dafe9, explicit failing variant8b880a59474c6ba7e297a7052937e989a2382cdf. Inner case remains FAILED; cleanup success. Persistent retention-controls/14e05f1f-3c10-4d3d-a356-7bfe238236d0 binds sourceHash57931636…, rawresultSHAe1741611…, private traceSHA24353aa8…, nonempty4153byte IdP logSHAbf01cbb5…, all evidence0700/0600, credentials directory absent. This control pass is not a product/OIDC case pass. Prior validator failure and c466 missing raw log remain permanent.

Lifecycle attempt2 ENV-FAILED on shared clean49 artifact: concurrent image preparation exposed an unready image intent. Cleanup success; original integration result retained. Fix serializes image preparation by immutable build ID, verifies full image ID/labels, only resumes absent uncommitted image intent. Attempt3 PASS in integration/0c024eba-f7c9-40d5-b71c-2f87cd26f95b on the SAME49 artifact/source: two independent PG allocations, wrong-slot rejection, revoked role and full-row hashes across refresh, actual container KILL plus PG stop/recover, independent full backup/restore, deleted-worktree recover, cleanup success. Runner changes were dirty9610 worktree; this is targeted artifact49 lifecycle evidence, never final-head acceptance.

M2/M4 next implementation scope: explicit fixture compatibility SHA acknowledgement does not replay seed/grants/passwords; reset allocates a NEW Dataset, retains one old Dataset, rotates runtime keys, and needs exact reviewed plan SHA. Interrupted reset recovery selects original owned Dataset only through exact pending plan, no bootstrap. Purge is exact retired Dataset+allocation. GC rechecks no live primary process or listener, regardless of stale stopped metadata. No business schema change.

Finite Python oracle migration (existing assertions stay independent):

| Existing case/oracle | Shared lifecycle replacement | Assertions retained or strengthened |
| --- | --- | --- |
| delivery private PG role setup/collision | Environment.prepareRun, exclusive cluster + DB/role OIDs | original least privilege SQL denials; reject unknown owned identity |
| delivery source/restore starters | Environment recover + same nonroot read-only artifact Process | original routes, audit rollback/readiness faults, all three browser cases before/after restore |
| delivery whole PG dump/restore | same backupDataset/restoreDataset into independent empty Dataset | original exact table inventory, every-row digests, role/profile/binding/generation/audit/blob checks |
| delivery fresh replica revoke | finite test-only replica lease in same Environment/run | add positive token acceptance BEFORE logout under same issuer/key; then original401 on primary+replica; owner deletion blocked until replica closes |
| fresh generated application runtime | finite Environment bridge, separate generated Source/Build | original command/default-deny/read+mutation/stale/audit/fault/browser/config/registry checks remain required |

Bridge requests/results/raw logs stay in private state outside release artifact. No app receives owner/IdP admin credentials. App launch uses one container adapter; Python oracles retain SQL/HTTP/business assertions without independent start/kill/docker-prefix cleanup. New paths require targeted verification; no M2/M4 completion claim.


Shared delivery attempt1 reached all original18 SQL denials/routes/role CRUD/business+blob/audit+readiness fault assertions, then ENV-FAILED before browser because legacy pnpm was not version controlled. Cleanup success, original private oracle logs retained. Fix: browser execution now uses Corepack/frozen lock install in the same capped scratch/build lock, source identity pinned to the artifact, exact3-case inventory and retries0, raw result/trace retained with hashes. Attempt2 PASS using artifact49: source3/3 + independently restored3/3 original browser cases; all23 table exact row digests, original role/profile/binding/generation/audit+blob assertions, and strengthened fresh-replica positive token acceptance before logout followed by primary/replica401. Shared Environment handles exclusive PG, nonroot read-only process, restore and lease cleanup. Evidence oracles/delivery-7990e05c-087d-47c7-a96a-70a55ae15f6a; cleanup success. Source artifact remains clean49; runner is the documented dirty9610 development revision, not final head. Expanded manager chain adds actual blob restore, reset/new-key isolation, OID cleanup refusal and live-stale-TTL guard; pending execution.


Expanded lifecycle attempt4 PASS on the same artifact49 (integration/f92802da-4d2e-4c1b-9926-b714105bae26): genuine blob upload/download and exact restore bytes, explicit reset creates a different Dataset/rotates credentials at same origin while old all-row digests and revoked bindings stay unchanged; wrong allocation purge and foreign OID cleanup refused; stale stopped+old timestamp did not let GC kill a live actual container; exact retired purge and full cleanup success. Source/manager inventory now recorded separately in the result for targeted old-artifact runs.

Fresh migration implementation: generated application's original fixed installation-path diff and Go tests remain; private source freeze/build/lint use the common bounded Build. Runtime uses the same exclusive Dataset/Process and private random persona; original4 browser cases remain. Missing-config and missing-registry variants are separate clean committed Sources with actual artifacts. Rejection control requires compilation success AND launched candidate nonzero exit AND checked old-build recovery; build failure cannot count as mutant rejection. All are pending fresh runtime execution. CI introduces one shared immutable release job and a separate frozen-metadata replay, consumers download/hash+mode-check same artifact, while downstream variants honestly retain distinct Sources/Builds. Original gates remain required; no CI PASS yet.


Fresh shared lifecycle targeted PASS on foundation172373f8753cde2541b63bd516f63ccbf0dfac37, installed appb88319c7845cc55eba45d69bfbdb4178bfd93564, sourceHash9832b354def2c4c7cee81080ca655751ec8d580cde58dda1fabe6e8b3b825e75, Build313cc83e-c5c9-4613-a3fe-68b9d0f78272, artifactSHA2d7a0653efeae95d840ff8bfea7a9c8f3546c0fb331aeaf328708c624e5b1844. Original4 embedded browser cases and default-deny/new explicit domain command grant/read+write/409/audit rollback/foreign tenant/HEAD/missing runtime grant checks pass. Disabled-module variant Build5be94558… actually ran and hid route/capability. Missing-registry variant Build2b23ee46… compiled, actually exited1; retained raw logSHAaf4c23a7…, then old checked artifact recovered. No compile failure counted. Cleanup success, private random password removed; report at fresh-172373f8-attempt1/report.json and runtime-lifecycle/cleanup-result.json. Not final head.

Strict TLS integration implementation now uses the SAME Environment lifecycle and scratch artifact image, per-instance CA/PG verify-full/gateway/exclusive HTTPS Keycloak and code+PKCE binding. CA trust stays in dedicated browser/app containers or one test-request child process. No SecureCookie/auth/config relaxation. TLS resources/IDs/realm/client belong in the descriptor; stop retains, recover verifies, destroy logs before deleting credentials. Original5 OIDC case titles/assertions will run again against production cookie name, normal TLS and offline PG account-disable adapter; dev-fixture5 remain independently required. Explicit strict fixture uses reviewed offline account/access/Manager/platform plans and API-created named samples, not the dev fixture's legacy import table setup; actual import behavior remains covered by the unchanged development attachment/customer cases and offline import gates. These production strict cases are pending, no PASS claimed.


Strict integrated artifact build attempt1 on cleanbea6a7e3 failed the existing frontend lint: owned browser fixture used an empty destructuring pattern. No runtime/strict PASS and no compiler failure treated as a test result. Original Build e1de9662-fdb8-45ad-af74-fffff8b05c9e source inventory, build log and failure-bd25f365… remain private/persistent. Fix references Playwright's worker fixture explicitly; strict config joins the same lint command.


Strict build attempt2 on cleane5f223cc ENV-FAILED before Go compile. Explicit umask077 exposed snapshot file writes masking recorded0644 to0600; metadata validator correctly rejected mode mismatch, but shell eval-of-command-substitution incorrectly swallowed its failed exit. Sourcehash/build/failure logs remain in Buildf358efc4-0485-45f4-b349-1130535d2b08. Fix explicitly restores each frozen file's recorded mode and captures metadata in a separately checked assignment before eval. Added real umask077 snapshot regression. No strict runtime result from these build failures.


Strict shared Environment acceptance targeted PASS for all5 original OIDC cases, clean product Sourcea658549a8fea8b3eb73ecfba1d1634e6d63580a1, sourceHash1ae4f88d16a401a4c2e9d5e6f01f93d9f52f967ddd948faadc2c040a850abafe, Build8874b6e4-d64b-4848-8a3e-94bd0643ba34, artifactSHA162de1ef60d3f62b42c6b182b89d180b3ae7fbb8f1c688d68394ff1fe63e6203. Evidence strict-tls/0bbcae71-0ede-4999-a481-5aec2d52ee26, every case separate PG/realm/client/CA, true production scratch image/user65532, normal TLS/PG verify-full, HTTPS PKCE, production cookie, actual download and offline PG live-account disable, real wrong-route to second embedded instance, untrusted CA/wrong-hostname curl60, retries0 and cleanup success. Explicit local Chrome158 image override; default MCR browser image download did not complete locally. This is original5 coverage only: new same-username positive control was added later and remains pending in BOTH dev and strict profiles. No same-email collision claim.

Strict runtime attempts retained independently: attempt1 before resource allocation rejected case checkout modes under umask077; attempt2 missed helper import and recorded failed cleanup of absent worktrees; attempt3 rejected arbitrary exported release directory because Build root assumed release/; fixes use private exact-byte/mode checkouts and explicit releaseDirectory. Attempt4 reached production TLS app/IdP, then official MCR browser image pull exceeded5min; only its exact validated Docker client was stopped. Original ENV failure and cleanup failure remain. Cleanup retry rawSHA/path recorded failure caused Docker's lowercase `error: no such object: EXACT_ALLOCATED_NAME`; exact error normalization fixed and a SEPARATE repaired cleanup result confirms success. Current absent handling requires exit1, JSON [] and an exact selector-specific Docker error; permission/network/daemon or different-selector errors remain failures. Original c466 lost IdP raw bytes remain a permanent gap.

M2/M3 changes pending integration verification: successful/failed build scratch is removed while source/release/raw logs stay persistent; accepted immutable Builds are not rebuilt by resume. Snapshot validation emits data fields, no eval, remains active under Python optimization. New Dataset credential/plans live in private/ while PostgreSQL diagnostics live in runtime/; public Dataset/retired-IdP metadata strips secrets. Cleanup failures now always retain separate raw log/hash. New strict results record exact browser image ID/reference/version and honest local-image source provenance; MCR remains unverified until CI. Real low-space file allocation and actual candidate-process cancellation controls are implemented in preview-chaos.mjs, not yet run.

Module discovery convention is finite source-owned suite.json/fixture.json/spec files under web/tests/modules/NAME. Module recipes use the existing offline CLI and explicit role/member/Manager/profile plans; no arbitrary shell/SQL or business auth/Layout edits. The fresh stocktasks fixture now contributes one independent browser case verifying private-owner UI, new command default deny, explicit runtime role preview/apply and read-only ceiling. Original4 downstream cases stay intact. New discovery/path/schema/runtime flows still require a generated fresh build and execution. Node checks and targeted Go email/role-claim exclusion test pass; complete final gates/CI remain pending.

Coverage correction approved by parent: the historical matching-email case title/ID stays, but v2 sys_users has no email field. Both dev/strict fixtures now create local oidc-unbound; same case adds real password login+me200 before rejecting external unbound SSO. No schema change. Independent Go TestEmailAndRoleClaimsCannotReplaceExplicitBinding passed race; it validates email/role claims cannot replace explicit bind and is NOT same-email DB collision evidence. New browser control results are pending both profiles.
