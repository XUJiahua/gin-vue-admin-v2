# Explicit verification targets

`corepack pnpm test:e2e` defaults to the **app** project only. It is not the full gate.
Choose one explicit fixture project using `STARTER_E2E_SUITE=roles corepack pnpm test:e2e`
and `--project=roles` when calling Playwright directly. Unknown names, multiple
selections in one fixture, retired priority flags and missing IdP dependencies
fail. Retries default to zero. Each mutable suite needs its own Dataset.

The common runner accepts full immutable source commit IDs:

```bash
node scripts/test-e2e.mjs --suite app,roles,members --source FULL_40_HEX_SHA
node scripts/test-e2e.mjs --suite oidc --source FULL_40_HEX_SHA
node scripts/test-e2e.mjs --suite embedded --artifact /absolute/release/manifest.json
node scripts/test-e2e.mjs --suite oidc-embedded --artifact /absolute/release/manifest.json
node --test scripts/preview.test.mjs
```

It creates a new linked checkout and per-live-case environment with private credentials; the pure mocked integration group shares only its non-mutating backend fixture, pins its source hash,
records case inventory, rejects zero tests, runs a real browser and cleans its
owned environment in finally. Failure/retry uses a new run/attempt directory;
previous failures and raw result hashes remain available. Private fixtures and
storage states must not be published as ordinary CI evidence.

`frontend-integration` contains the existing mocked and fault injection UI cases;
its result is separate from live app/roles/members/attachments/customers/
provisioning/workorders/admin-boundary and OIDC checks. Dev-fixture results are
not embedded production acceptance. Human keyboard/assistive-technology review
is a separate result and cannot be inferred from an API test or screenshot.

The strict embedded suite runs the original five OIDC cases using a real embedded artifact, private PG verify-full,
real HTTPS Keycloak with S256 Code+PKCE, and dedicated app/browser container CA
trust. It separately verifies untrusted CA, wrong hostname and a TLS route to another real embedded instance all fail. Host trust, Go TLS validation and production Secure Cookie behavior stay
unchanged. Public DNS not configured is reported honestly and does not prevent
local PR verification. An HTTP development OIDC pass does not satisfy strict TLS.

The exact original case/title/source-line migration inventory is in
[the ledger](../../plans/PREVIEW-LEDGER.md), with the exact69 original case IDs,
explicit new projects and coverage correction in [the case map](../../plans/PREVIEW-CASE-MAP.json).
`node scripts/preview-case-map.mjs` regenerates discovery-only inventories without
starting any service; discovery does not count as execution. Existing unit, Go race, PG barriers,
independent generated28+14, behavioral mutants, delivery/restore, downstream,
evolution and dependency gates remain required. The manager tests join
`starter-gate`; they do not replace any of those gates.

Original discovery projects come only from that frozen69 map; new suites do not
change its bytes, identities or denominator. The additional `presentation` suite
is explicitly mocked and runs separately via `node scripts/test-e2e.mjs --suite
presentation --source FULL_COMMIT` (also wired in verify.sh and CI). Embedded
module-quality9 and the default downstream9 remain separately executed suites;
the latter includes a real declared `constructor` enum value with an omitted
tone to verify the neutral fallback reads only own mapping keys.
Installation structure tests use five hash-locked supported-source fixtures,
so an installed downstream's handwritten wiring cannot redefine their baseline;
the real plan/doctor still refuses unknown or evolved public structures.

The `oidc` dev-fixture suite and `oidc-embedded` production TLS suite have separate
results. The latter uses the production `__Host-starter_session` cookie, real
per-request introspection and an offline owned-PG account-state operator. The app
has only its minimum DB role and confidential-client/session settings. Realm
administration credentials go only to the test worker. Browser downloads use a
private, explicitly shared artifact directory when attaching via CDP; normal CA
and hostname checks remain enabled ([Playwright CDP API](https://playwright.dev/docs/api/class-browsertype#browser-type-connect-over-cdp)).

Every attempt keeps raw JSON, trace and service logs privately even after failure
and resource cleanup. Structured results distinguish product failure, environment
failure and cleanup failure. Ordinary CI artifacts contain aggregate results and
checked service logs; they exclude secrets, dumps and raw traces. A repaired rerun
creates a new attempt and never overwrites the failed one. `--case` is an explicit
local diagnostic narrowing with an uncovered-case list; CI runs full denominators.

A module can contribute `web/tests/modules/NAME/suite.json`, `fixture.json` and
ordinary spec files. The suite declaration is `{ "format":"starter-module-suite/v1",
"module":"NAME", "files":["NAME.spec.js"] }`; files must be committed ordinary
files in that directory. Run `--suite module:NAME --artifact ...`. The finite
`starter-module-fixture/v1` recipe `crud-role-matrix/v1` creates explicit own,
read-only, write-only and administrative personas in alpha/beta. An optional
`delegation` map names only this module's declared keys and reviewed own/tenant
ceilings; it grants no business role implicitly. The real offline CLI validates
its Catalog and all plans. No arbitrary SQL, shell hooks, auth or Layout override
is accepted. The fresh stocktasks fixture demonstrates discovery and a command
that remains denied until an explicit runtime role preview/apply.

The historical OIDC case title “external realm-admin with matching email is not
automatically bound” is retained for migration identity. Current sys_users has
no email column. Both dev and strict profiles now require a real password login
to the same local username `oidc-unbound`, then reject the unbound external SSO
identity. This covers a username collision, **not a same-email collision**. The
independent Go `TestEmailAndRoleClaimsCannotReplaceExplicitBinding` validates
that signed email/role claims cannot replace an explicit binding. Results are
reported separately.

## 默认生成产品质量回归

该回归独立于固定28+14权限分母，沿同一Environment、不可变source/Build与每case Dataset。

```bash
node scripts/test-e2e.mjs --suite module-quality --source "$(git rev-parse HEAD)"
# 新下游：两次原样生成、独立verify、只读安装plan、精确source preflight、显式patch应用、doctor、真实Build与embedded suite。
python3 scripts/verify-default-experience.py --out /absolute/new-default-product-downstream
python3 scripts/module-install.test.py
```

`module-quality`验证当前原样工单生成页的中文caption/CRUD/320、390、桌面/键盘展开和复制原ID。
新下游qualitytasks仅贡献普通静态详情页与显式module suite，原生成列表字节不改；长标签、特殊文本、隐藏归属/深链/刷新/Back/无效ID/独立权限与dirty取消单独验证。unknown enum回包属fault-injected-live测试，不计为正常live响应。
这些自动case不等同于原生text-only 200%或Orca通过：后两项须记录真实浏览器字体/几何和读屏输出，禁止deviceScaleFactor/rootCSS代替。

原生放大与真实读屏是两个独立检查，需Linux上已安装Xvfb、Firefox/geckodriver、Google Chrome、Orca和speech-dispatcher；不更换应用工具链，不修改宿主信任/桌面设置。先完成上面的新下游Build，取该run的精确artifact路径：

```bash
node scripts/verify-native-default.mjs --artifact /absolute/qualitytasks-release/manifest.json --repo /absolute/qualitytasks-application --out /absolute/new-native-evidence
node scripts/verify-native-default.mjs --orca --artifact /absolute/qualitytasks-release/manifest.json --repo /absolute/qualitytasks-application --out /absolute/new-orca-evidence
```

两命令使用既有Environment创建一次性test Dataset和精确source-mode checkout，finally清理；浏览器/读屏器用专属X display、D-Bus和runtime目录。Firefox通过自己隔离浏览器的native fullZoom=1/textZoom=2校准14→28，使用[标准BiDi viewport](https://developer.mozilla.org/en-US/docs/Web/WebDriver/Reference/BiDi/Modules/browsingContext/setViewport)精确设置1280/390/320布局宽度，不设置devicePixelRatio/页面CSS字体。只请求窄窗口时Firefox会钳到500px，不能当作320/390通过。native输出单列正常CRUD与unknown回包fault-injected-live。`--orca`以真实Orca的SPEECH OUTPUT检查原生HTML对照、生成表单标签和复制status，不能拿ARIA树当通过；读屏失败保留原日志并返回非零。

## 可选隧道独立门禁（009 实施中）

`node scripts/test-e2e.mjs --suite tunnel --source "$(git rev-parse HEAD)"`
或 `--artifact /absolute/release/manifest.json` 使用已有 Environment/Process/Dataset
生命周期：每个 case 全新三库、Keycloak realm/三个独立client、双边缘 bridge/internal 网络，
固定 Source/Build，正常 CA/SNI 浏览器、精确 finally cleanup。此 suite 不使用 host network。
当前已加入双端冷启动/业务/32MiB上传/WS/SSE/实际网卡隔离 case；后续32AC仍按009账本独立
记录，不能将单 case 当整体完成。原 app/roles/Keycloak/strict/generator case 身份和分母保留。

独立 `tunnel` CI job 另外执行来源哈希、有限挂载反例、嵌套 remotedialer race/vet 和真实
minimum PG grants。starter-gate 要求该 job 成功。裸日志、DOM、注册材料和密码仅留私有
state，通过既有证据流程加密；公开 artifact 只含明确选择的结构化报告，不上传原始隧道日志。
本地运行不需要 IdP 外部凭据；CI 的私有证据 recipient 公钥沿用既有环境流程，不传私钥。

### 有限浏览器 NSS 公开依赖

TLS/隧道 fixture 分配前显式执行 `node scripts/prepare-browser-apt.mjs`，从官方
HTTPS noble-updates/security main 和固定公开镜像的原 Ubuntu keyring 建立任务
私有只读数据缓存。已有 operator 提供的签名公开 bundle 可用 `--from /absolute/bundle`
导入，目录里的脚本不会执行或挂载。缺失、改动、未知路径/文件、签名或包版本
不符均拒绝；不得改成 trusted=yes、跳 CA/签名、强制安装或提高 readiness。

`node --test scripts/browser-apt.test.mjs` 与
`node scripts/verify-browser-apt-install.mjs` 分别检查篡改反例，以及实际 network-none
安装/NSS数据库和篡改后包数据库未变。缓存仅两种固定 NSS 包和签名元数据，不是
模块插件或通用 package hook。现有27/28+14/新13分母不变。

`node scripts/verify-dataset-intent-cleanup.mjs` independently checks real exact
Docker absence for saved private pre-creation Dataset intents, plus mismatched
identity, initialized/nonempty data and daemon-response negatives. It creates no
containers or networks and does not substitute for normal Dataset lifecycle gates.

### 材料弹窗的原生组件回归

`cd web && node --test scripts/test-tunnel-material.mjs` 启动独占 loopback Vite 测试页、全新浏览器进程/上下文，加载真实 EnrollmentDialog SFC、Vue/Element Plus。只用明确无效的合成材料和组件状态，测试12条关闭/取消/Esc/卸载/上下文/重开/Blob/异步复制路径；输出只有布尔值、计数、Source/SFC SHA、浏览器版本及独立清理状态，不保存材料、DOM、截图或 trace。报告位于任务 TMPDIR 的私有目录。

CI 与完整 verify 将它作为独立组件层必需命令；保留原隧道13个case和原底座case身份/分母。该页不构建到产品入口，没有 API、真实登录或授权证明，不能替代固定发布制品、pinned浏览器、Keycloak、隔离网络或容量。按原 Playwright 安装前置运行，可使用已有 PLAYWRIGHT_CHROMIUM_EXECUTABLE 系统工具选项；版本必须如实标记，不能把组件层的其他浏览器结果套成正式制品门禁。其服务、浏览器及临时 profile 由该命令在 finally 关闭并核进程退出。

Native Playwright CLI browsers use the manager's verified private `STARTER_PREVIEW_HOME/tmp`,
not the deeply nested Dataset directory, because Chromium singleton sockets have a short Unix
path budget. This derived directory must be at most60 UTF8 bytes, owned by the current task
user, private0700 and without symlink ancestors; invalid configurations fail closed. Individual
random browser profiles and their cleanup remain Playwright-owned. Backend/Vite/Dataset
private env, embedded/CDP browsers and container TLS trust retain their existing lifecycle.
`node --test web/scripts/test-quality-navigation.mjs` and
`node --test web/scripts/test-native-browser-temp.mjs` are separate real native component/launch
regressions, not API/SSO acceptance; use the pinned Chromium installation prerequisite.

`node --test web/scripts/test-tunnel-focus.mjs` mounts the actual RecordEditor with
ElementPlus, Starter theme and module CSS. It records real keyboard focus-event/RAF
metrics as well as a bounded animation-finished terminal sample in normal and forced
colors. Each sample keeps the exact no-second-shadow, visible outline and44px checks.
The diagnostic transition control explicitly uses normal media; actual matchMedia is
asserted per mode/sample. This separate synthetic component test cannot replace the
original real Keycloak/tunnel UI case or its four-width artifact screenshots.
