# 005 — 可持续预览环境与端到端验证设计

状态：设计提案，尚未实施、未运行本方案新增验收、未经过独立设计审查。2026-12-06。
源码依据：Starter `b1fe4e6f28c833450c38dcab9b7f9512b0cf4eaa`，并只读参考 Finder 的 worktree preview。
004巡检实验继续固定原基线；本设计不得注入正在进行的实验，不以实验结果尚未产生为理由先改底座。

## 1. 目标、范围与取舍

目标：开发者和Agent能用统一命令获得版本明确、地址稳定、数据独立、可持续刷新的Starter成品；
同一套环境生命周期也能为自动验证提供一次性环境，测试报告能精确说明测试了什么源码、制品与数据。

保留 Go/Gin/GORM、Vue3/Element Plus、Playwright、当前离线CLI与内嵌starterd交付。
默认验证生产形态的嵌入制品，不用新框架或另起一套业务认证。Vite继续用于开发/前端集成测试。

本轮设计包含：预览管理器、构建与数据隔离、OIDC与HTTPS入口、严格readiness、显式测试项目、fixture/证据与CI整合。
不包含托管Agent平台、云端多机调度、任意代码安全沙箱、真实生产数据接管、生产部署、外部角色同步或跨旧格式兼容。
不自动修改DNS/Tunnel/主机信任库，不清理共享缓存，不把人工预览自动授权给破坏性测试。

关键选择：

| 维度 | 选择 | 原因 |
| --- | --- | --- |
| 运行形态 | 嵌入Vue的真实starterd + PostgreSQL | 与现有发布契约一致；避免预览正常但生产包失败 |
| 开发预览数据 | 每个预览私有、刷新时保留 | 用户能连续操作演示，不与主checkout/其他分支互相污染 |
| 自动测试数据 | 每个run/可变suite独立创建 | 结果可重放，撤权/故障注入不影响人工演示 |
| 生命周期 | 同一管理Module，两种明确用途 | 不再为CI、人工预览和下游各写一套进程清理逻辑 |
| 构建与执行 | 重构建串行，既有实例继续服务 | 控制内存/磁盘，同时支持多个已启动预览 |
| 权限来源 | 原本地账号、角色、membership与Manager | 预览/测试身份不成为业务权限后门 |

## 2. 当前事实与真实缺口

现有能力可直接沿用：

- `scripts/build-starter-release.sh`：前端build、嵌入、starterd/starterctl、manifest/SHA与migration清单。
- `starterd`：生产配置校验、最小PG运行角色、启动只读schema检查、/readyz、真实认证/授权/审计。
- `scripts/verify.sh`：Go检查、状态测试、前端lint/build及多组浏览器；PG、Keycloak、delivery、fresh与evolution另有CI接线。
- `web/tests/starter.spec.js`、roles/members等：真实浏览器到Go/临时库；OIDC另用真实Keycloak。
- delivery/fresh浏览器：真实嵌入发布包、非owner PostgreSQL、恢复前后及生成下游。

缺口：

1. 没有统一worktree槽位、固定地址、源码变化提示、后台监督和安全回收。
2. 预览/测试的端口、实例版本、日志、fixture与清理分散在多个脚本。
3. `playwright.config.js`通过互斥环境变量链选组，默认只跑一组；误拼变量可能跑错套件。
4. `application.spec.js`大量mock接口，属于前端集成测试；不能把它与真实端到端结果合并宣传。
5. 默认浏览器fixture端口固定18888，Vite默认18080；并行任务容易冲突，不能靠复用未知服务解决。
6. 本地loopback便利参数不等于生产OIDC的HTTP例外：`starterd`仍为production，外部会话要求Secure Cookie及HTTPS。
7. 现有build脚本依赖Git HEAD且写本工作树dist/embed目录；需要在私有快照构建并准确标识dirty源码。

Finder中可借鉴源码快照、槽位锁、process identity、后台worker、build lock及本地/公网双重探测。
其共享主库/配置、Next构建、/app路由和自动启动迁移不带入Starter。提取代码时保留适用许可证与来源说明。

## 3. 术语与最小模型

根CONTEXT.md记录业务定义；本节描述实现关系：

| 对象 | 生命周期/标识 | 与其他对象的关系 |
| --- | --- | --- |
| Source snapshot | sourceHash；包含commit及实际文件内容 | 不可变；可来自精确commit或显式工作树快照 |
| Build | buildId、artifactSHA、manifest | 从一个snapshot构建一次，可被多个独立环境运行 |
| Preview instance | instanceId，长期槽位归属 | 绑定一个worktree、稳定origin；有active/pending build及私有Dataset |
| Dataset | datasetId、fixture版本、ledger/计划摘要 | 包含独立DB/roles/本地账号与授权；需要OIDC时含独立realm/client/binding |
| Test run | runId、attemptId | 钉住一个build与一次性Dataset，产生不可覆盖Result和证据 |

preview ready、public ready、test passed是三个不同结论。HTTP200也不等于任何一个结论。
停止进程不删除Dataset；刷新不重新bootstrap；一次测试结束不释放人工预览的槽位。

## 4. Module Interface与命令

一个环境管理Module隐藏登记、所有权、构建、进程、数据与探测；外部Interface只暴露：

```text
up(request) -> EnvironmentDescriptor
refresh(instanceId, request) -> EnvironmentDescriptor
status(selector) -> EnvironmentDescriptor[]
stop(instanceId) -> StopResult
destroy(instanceId, expectedAllocation) -> CleanupResult
prepareRun(buildTarget, fixture, options) -> RunTarget
closeRun(runId, retention) -> CleanupResult
```

内部真实Seam是Build（私有快照到制品）、Dataset（离线准备/销毁）和Process（启动/身份/停止）；
不为假设中的Kubernetes/远程云后端添加通用插件接口。Node24标准库执行宿主编排；现有Python工具以结构化CLI Adapter复用。
不引入npm运行依赖来解析主机配置，不执行配置文件中的任意shell表达式。

拟提供：

```bash
# 下列都是待实现的Interface，不是当前已有命令。
make preview ARGS='up --fixture roles-basic'
make preview ARGS='status --json'
make preview ARGS='refresh'
make preview ARGS='stop'
make preview ARGS='destroy --instance INSTANCE_UUID --expected-allocation ALLOCATION_UUID'
make preview ARGS='routes'                 # 只输出待配置的入口规则

node scripts/test-e2e.mjs --suite app,roles,members --source COMMIT_SHA
node scripts/test-e2e.mjs --suite oidc --source COMMIT_SHA
node scripts/test-e2e.mjs --suite embedded --artifact /absolute/release/manifest.json
node scripts/test-e2e.mjs --suite smoke --target /absolute/environment.json
```

preview命令默认当前linked worktree，主checkout拒绝up/refresh。--instance可用于原worktree被删除后的status/stop/destroy。
测试suite是显式枚举；未知、空集合、矛盾组合、匹配0测试都失败，不退回默认suite。CLI输出JSON schema带format版本与错误类别。
新实例up必须明确选择fixture名称或none；已有实例up不重放fixture。none可启动空授权环境，但不宣称已具备可登录业务用户。
Paseo先以一次性动作调用这些命令或显示descriptor，不把已退出的up命令当常驻服务。
若以后接入Paseo受监督脚本，应使用同一Process Adapter的前台入口，不能另建一套PID/清理逻辑。

## 5. 宿主登记、状态与资源预算

默认宿主登记在源码外 `~/.local/state/starter-preview`，可用STARTER_PREVIEW_HOME指定绝对私有目录。
管理配置不含DSN/password；origin、端口、可用槽位和资源限制在这里定义，不借用Finder端口和域名。

```text
registry.json                  # instance/slot/worktree归属，原子写+flock
instances/<instanceId>/
  environment.json             # 无secret的版本、状态和资源索引
  private/                     # 0700；runtime env、fixture密码、OIDC secret等0600
  builds/<buildId>/             # 不可变快照、制品与原始manifest
  runtime/                     # 当前进程/log/data索引；不装业务依赖
  datasets/<datasetId>/         # 本实例拥有的DB/roles/fixture/realm清单
  evidence/<runId>/             # 测试结果或人工检查记录
```

registry锁只保护分配/状态提交；per-instance操作锁防止并发refresh/destroy；host build锁只串行重构建。
状态包括allocated/preparing/building/starting/ready/stopped/failed/recovery-required；
若旧build仍服务，descriptor分别报告activeBuildId与pendingBuild状态，不能把候选构建成功误报成正在运行版本。

默认2个预览槽位、1个重构建；各build临时空间上限8GiB、启动前root可用空间最低5GiB，可显式配置。
超额拒绝新任务，不能自动删活跃实例/共享cache。每实例默认保留当前及上一个build，失败证据保留7天。
`gc --dry-run`列出已停止、过保留期的本管理器资源；执行GC只按登记与identity交集删除，live实例永不按TTL自动杀死。
CI收到cancel也走finally清理；host crash后status核实boot ID/PID启动时间、容器ID/labels和端口，标记孤儿，不盲目认领复用PID。

## 6. 构建、刷新和版本身份

preview默认快照当前tracked文件及未忽略的新源码，包含未提交改动；明确排除.git、忽略目录、env/local配置与运行秘密。
公开列出排除路径；源码中意外提交的秘密不由此工具自动证明安全。快照包含path/mode/bytes，symlink不允许逃出根目录。
复制前后fingerprint不同则失败，不能构建混合时刻源码。后续编辑只改变sourceChanged，不改变已经形成的snapshot。
正式E2E/gate只接受clean精确commit或已冻结且完整可重放的实验snapshot，dirty人工预览不冒充commit验收。

在私有snapshot执行冻结锁安装、Vue build、embed、Go build，不写原worktree的dist/embed/node_modules。
构建脚本接受受校验的snapshot metadata，不能在无.git的快照中凭空调用git得到别处HEAD；
revision、sourceHash、sourceDateEpoch、lock/toolchain/flags和fixture兼容信息写入manifest，继续生成SHA256SUMS。
Web与Go同时嵌入同一buildId；输出schema/migration哈希及runtime-grants哈希。无secret写入制品。

refresh顺序：

1. 锁实例，取得当前资源身份；冻结新snapshot，先在旧实例仍服务时构建候选。
2. 用候选starterctl只读check私有Dataset，确认ledger/配置匹配。
3. 有新migration则返回needs-migration，旧实例继续；不让HTTP启动或普通refresh自动迁移。
4. 管理者另行选择`migrate --instance ... --plan-sha ...`：停本实例，离线owner执行已审迁移/grants，再启动候选。
5. 无schema变化时停止旧进程、启动新build并严格探测，成功才提交activeBuildId；同端口会有短暂切换，不承诺零停机。
6. 新启动失败且ledger未变化、旧build仍兼容时可恢复旧build；schema已推进时不得自动回旧二进制，进入recovery-required。

refresh保留Dataset、凭据与地址；浏览器旧JS不会自动变新。预览专属版本提示可显示短buildId和“已有新版本，请刷新”，
dirty表单继续走现有离开确认，不强制刷新丢草稿。正式产品界面不展示preview调试信息。

新增可选 `/__starter/preview` 身份端点：仅显式实例UUID及有效构建元数据同时存在时注册，否则404。
返回instanceId/buildId/sourceHash/revision/assetManifestHash，no-store；不返回路径、分支名、数据库、账号或secret。
身份来自启动装配与不可变制品，不从请求/业务权限推导，不新增HTTP控制或seed入口。
本端点只用于辨认环境，不当作可信代码签名或业务鉴权。

## 7. 数据与凭据隔离

preview每实例一个独立PG数据库和owner/app角色；自动测试每run或共享可变状态的suite再分独立Dataset。
可以共享一个明确标为starter-preview专用的PG进程降低资源，但不同dataset有不同DB、角色、密码和权限。
不连接主checkout真实库，不导入用户业务数据，不复用其他项目鉴权配置或密钥。
故障注入由runner的离线fixture operator仅作用于本run Dataset，例如暂时撤审计INSERT；恢复动作在finally，app不持这些权限，不加测试HTTP控制面。

prepare在宿主离线执行，记录每一步的命令、fixture版本与计划SHA：

1. 核实专用cluster ownership；创建私有数据库与最小角色。
2. 用构建配套starterctl install/check，必要的追加迁移只由明确operator动作执行。
3. account-check/apply、access-check/apply、精确OIDC bind；fixture必须列明确tenant/subject/keys/ranges/profile/Manager。
4. 应用该制品的runtime-grants；app进程只注入app DSN，不持owner/IdP管理凭据。
5. fixture正常样本通过真实API或显式离线计划准备，异常样本/fault injection分库并标记，不放宽业务DTO。

`roles-basic`等fixture是显式选择的开发数据配方，不是默认超级管理员；`up --fixture roles-basic`本身是准备本私有环境的明确动作。
bootstrap只执行一次；普通refresh不得重播plan、重置密码或重授撤销角色。fixture版本变化返回needs-fixture-action。
`reset`创建新Dataset并显式切换，旧数据按保留期处理；不能偷偷drop再声称保留了预览数据。
destroy只能删除本instance所有权匹配的数据库/roles/realm/目录；身份不明或有其他引用则拒绝并报告，不能按名称前缀批量删除。
PG清理复核cluster/container身份、记录的数据库OID与role OID；IdP清理复核realm/client ID。不能只凭复用后的名称删除新对象。
stop保留数据。Dataset与测试证据有独立保留期限；清理不连带删源码、凭据来源、主库或共享image/cache。

## 8. 地址、TLS与OIDC

地址分localOrigin和可选publicOrigin，authority是配置中的精确origin。路径仍是 `/#/starter` 与 `/api`，不搬Finder的/app。
默认loopback启动；public需事先准备独立hostname与TLS/Tunnel，`routes`只输出配置，不自动改DNS/重启公共gateway。
每个公网槽位独立hostname，避免同站点Cookie跨不同端口串会话；外部入口覆盖全站、保留Origin、明确trusted proxies。
公网预览保持正常登录/角色授权，不能在gateway注入全能token，也不对外暴露PG/Keycloak管理API或observe secret。

必须遵守当前starterd配置约束：

| 场景 | URL与数据库 | OIDC |
| --- | --- | --- |
| 本地密码预览 | 现有STARTER_LOOPBACK_TEST=1，listen/public/DB均loopback，HTTP+PG sslmode=disable | 不据此宣称生产OIDC已验证 |
| 嵌入制品OIDC/公网预览 | app/public HTTPS；PG sslmode=verify-full；正常证书校验 | provider issuer/discovery/JWKS/token/introspection均HTTPS，Secure Cookie |
| 现有dev-fixture OIDC测试 | 保留其development/loopback明确范围 | 可用loopback HTTP，但报告属于dev-fixture链 |

关键事实：production profile的SecureCookies不会因STARTER_LOOPBACK_TEST而关闭。
不能为了方便新增“忽略TLS/关闭Secure/信任任意issuer”开关，让本地HTTP检查冒充生产OIDC。

严格本地OIDC验收使用任务专属TLS gateway/CA与PG、Keycloak证书，服务端和浏览器在专用测试容器信任该CA，
不改宿主全局信任库、不设ignoreHTTPSErrors、不跳过Go TLS。环境启动前实际测试证书链/hostname与所有issuer端点可达，失败即ENV-FAILED。
域名解析、gateway及信任材料属于专属fixture manifest；CI可完全本地实现，不需公网DNS或企业凭据。
人工公网预览使用正常公共TLS；没有可用公网配置时local-ready仍可报告，public-ready必须pending/failed。

OIDC每Dataset独立realm/client或等价严格隔离的client绑定；issuer/client/redirect URI、local subject和binding写入fixture摘要。
同一实例refresh保留origin与身份绑定；销毁重建换密钥/realm，原会话失效，不复用旧测试storageState。
callback精确为public-origin + `/api/starter/auth/oidc/<provider>/callback`，无通配域名。
Keycloak可共享任务专属进程，各realm/client隔离；只通过离线fixture使用管理权限，不交给app。
真实浏览器走Code+PKCE、introspection、Origin、live账号/本地role；外部realm-admin不自动授权，无效Cookie不回退JWT。

## 9. 就绪协议与环境Descriptor

local probe与public probe分别执行，不能只检查200或端口。artifact环境的严格顺序：

1. process/container归属与instanceId/buildId匹配。
2. `/api/health`及`/readyz`返回要求状态；readyz成功不能用401/403/重定向代替。
3. 身份端点返回当前expected实例与build；错误转发到另一slot立即失败。
4. `/`返回真实HTML、包含同build stamp；从HTML/asset manifest取同源JS并验证响应类型/哈希。
5. 公网以实际origin、正常TLS再做相同检查，不跟随到别的站点后算成功。

此协议不登录、不创建业务记录，不构成E2E业务pass；可另执行明确选择的登录smoke。
Playwright webServer宽泛的HTTP可用判断只负责进程启动，不能取代本协议。

```json
{
  "format": "starter-environment/v1",
  "instanceId": "UUID",
  "mode": "preview",
  "targetKind": "artifact",
  "source": {"commit": "40hex", "sourceHash": "sha256", "dirty": false},
  "build": {"buildId": "UUID", "artifactSHA256": "sha256", "manifestPath": "/private-host/path/manifest.json"},
  "dataset": {"datasetId": "UUID", "fixtureVersion": "roles-basic/v1", "planHashes": ["sha256"]},
  "origins": {"local": "http://127.0.0.1:PORT", "public": null},
  "readiness": {"local": "ready", "public": "not-configured"},
  "activeBuildId": "UUID",
  "sourceChanged": false,
  "privateEnvironmentFile": "/private-host/path/runtime-env.json"
}
```

该文件为本机runner输入，路径字段不通过公网端点返回；私有文件不含在public报告中，CLI不打印其内容。
private runtime-env.json是严格key/string映射，由spawn传env，不source、不执行shell或变量插值。
runner拒绝未识别format、source/artifact不匹配、已销毁dataset、owner身份不明或错误origin。

保留的快速Go fixture + Vite使用`targetKind=dev-fixture`：私有源码快照、受监督的确切PID/启动命令与同一source标识，
检查health、测试实例身份、真实Vite HTML及同源模块资源；artifact字段为null，不能伪造生产artifact SHA。
两个targetKind的probe规则分别固定；所有人工preview、embedded/严格OIDC/recovery gate只能选择artifact。
mock前端项目可用dev-fixture，但其probe通过不变成生产包或真实业务验收通过。

## 10. 验证分层与明确的E2E定义

| 层级/项目 | 被测目标 | 允许mock | 能证明什么 |
| --- | --- | --- | --- |
| state/unit | session、导航、领域/权限函数 | 明确的依赖替身 | 状态机与局部规则 |
| frontend-integration | Vite + 页面 | 明确mock API/故障 | dirty/乱序/布局等可控状态；不标E2E |
| app-e2e | 真Go runtime + 私有SQLite/PG + 浏览器 | 不mock关键认证/授权/领域成功路径 | 真实登录、CRUD、角色/成员/附件/撤权链 |
| oidc-e2e | 上述 + 真Keycloak | 不假外部token/身份 | SSO、同本地角色、Origin/撤权/no-fallback |
| embedded-e2e | 真发布artifact + 最小PG + 浏览器 | 成功路径不mock | 交付形态及数据库权限；包括严格TLS OIDC场景 |
| downstream-e2e | 新下游的真实模块与artifact | 同上 | 安装、导航、自定义命令/新key及业务迭代 |
| recovery | pg_dump/restore到独立目标 + 同artifact/浏览器 | 不伪造恢复行 | 角色/会话/附件/审计等恢复后可用 |
| human-review | 实际UI/键盘/读屏 | 不用截图替代任务 | 视觉任务与辅助技术体验，不混为自动E2E |

真实故障注入用例单列`networkMode=fault-injected`；例如故意延迟读取可复用route.fetch/barrier，不能把被fulfill的授权响应当后端成功证明。
mock集成用例保留价值，但与end-to-end报告分组、分母和标签完全区分。

## 11. Runner、fixture与Playwright组织

拟统一为显式project/suite目录，不再用多个STARTER_E2E_*变量的优先级隐式选组：

```text
web/tests/unit/                 # 保留node:test
web/tests/integration/          # 当前application里的mock状态场景
web/tests/e2e/app/              # starter/roles/members/attachments/customers/provisioning
web/tests/e2e/oidc/
web/tests/e2e/embedded/
web/tests/e2e/downstream/
web/tests/support/              # login、语义定位、run target，不放授权计算替身
```

runner流程：解析suite → 验证case枚举非空 → 钉source/artifact → prepare专属run → offline fixture → 启动/严格probe → Playwright → 收集结果 → finally cleanup。
每个mutation suite拥有自己的Dataset；同suite多case默认worker1，共享资源的case用显式fixture reset/独立账号，不能依赖上个case顺序。
验证稳定后可并行只读case，写/撤权/故障注入不能无隔离并行。默认retries=0，重跑产生新attemptId并保留原失败，不把flaky靠重试抹掉。

测试目标由EnvironmentDescriptor提供，baseURL/端口/fixture state不在多个配置中硬编码。
本地fixture入口接受loopback listen参数，替代固定18888，但不增加HTTP seed/测试控制面。
目标已有服务时不能仅按端口reuseExistingServer；必须身份匹配且属于同run，普通人工preview拒绝业务mutation suite。
`--target`指向mode=preview时首版只允许非破坏性smoke；完整业务E2E创建独立run，不自动复制人工库或直接在上面reset。

环境资源由runner持有，Playwright可用setup/teardown project记录认证准备与证据，但不得另行重复启动/释放同一DB。
每run/persona独立browser context与storageState，OIDC、本地/外部用户和多tenant不能共用全局登录文件。
必须验证登录流程的case真正输入账号走登录，不能一律storageState绕过；复用会话的普通CRUD可用本run认证fixture。
所有secret/auth-state均在私有目录，销毁Dataset后失效。失败报告仍保存所需合成场景证据，public索引不包含cookie/token内容。

套件发现要支持新模块：新模块在普通测试目录提交自身业务case与有限fixture计划，runner自动发现符合规则的case；
不要求改共享Layout、runner或server auth。模块声明Spec仍只负责业务权限，不变成任意测试代码加载器。
新增key的测试必须覆盖默认拒绝→operator明确扩委派上限（若需）→角色UI给其他用户授权→真实请求成功，不能Catalog出现就自动grant。
每个suite清单声明需要的模块/fixture/后端/IdP，缺依赖报environment错误，不静默少跑。

## 12. 现有测试与CI的迁移

迁移是等价接线，不借整理改断言：

| 当前入口 | 新归属/处理 |
| --- | --- |
| node:test state | 保留fast单独运行 |
| application.spec.js | 按实际网络行为拆integration与少数live case；每case保留旧ID映射 |
| starter/roles/members/attachments/customers/provisioning | app-e2e；fixture状态/端口改为run target，真实API断言保持 |
| oidc.spec.js + render-test-keycloak | oidc-e2e；独立realm/client；dev形态与严格嵌入TLS形态分报 |
| delivery.spec.js + verify-delivery.py | embedded/recovery；保留最小权限SQL拒绝、整库行摘要、恢复后撤权及blob |
| fresh-application + fresh-runtime | downstream-e2e；调用共同资源生命周期，不把有限安装diff/缺项负例删掉 |
| 当前evolution | 保留真实业务/key/schema迭代和两应用数据证明，复用build/run/证据，不仅更新文档 |
| generated28+14及mutants/PG snapshot | 保持独立Oracle与分母；使用共同临时资源但不由生成器定义验收 |

先提交旧case→新project/case的完整映射，逐项说明只是移动、fixture接线或仍独立运行。
backend/PG/前端/keycloak/generated/角色/成员等适用检查继续进入starter-gate；不能因新runner总绿替代未运行的旧门禁。

CI按source构建一次受测release并上传不可变artifact，embedded/oidc/recovery下载同一SHA；
mutation/owner/read/snapshot对照本来就是不同源码，必须另建并标记，不能声称复用正常artifact。
各suite环境和结果分开；重任务按runner预算并行，合成fixture无外部企业凭据。
保留已有job职责与必需gate，先适配后消除重复构建/重复suite，不为了固定job数量牺牲覆盖。
新增preview manager自身测试进入gate；公网路由检查仅在明确具备该环境的宿主上运行，本地模拟错误路由仍必测。
公网未配置不算public验收通过，也不使完全本地的普通PR CI依赖真实DNS/Tunnel。

## 13. 可追溯证据与失败分类

每run输出Result及索引：source commit/hash/dirty、buildId/artifact+asset hashes、toolchain/locks/flags、
instanceId/datasetId、fixture/plan/ledger摘要、origin/TLS模式、suite/project/case ID、attempt、命令/exit、结果及未覆盖。
关键失败附trace、浏览器console、语义快照/截图、HTTP状态、服务脱敏日志、数据库副作用/audit摘要。
mocked/fault-injected/live、dev-fixture/embedded严格区分；自动与手工结论分开；source不匹配拒绝合并为同一次绿色。

状态最少为passed/failed/not-run/environment-failed；cleanup另报success/partial/failed，不把测试失败伪装环境问题，
也不能清理失败后丢掉原测试结果。结果文件原子写、原log带raw hash，后续压缩只改encoding不改字节。
只对合成且脱敏的证据上传普通CI artifact；完整storageState/DB备份/trace有私有保留策略，不上传真实凭据。
process/slot/build日志能回答“现在看到哪一版、对应哪个run、为何没ready、谁拥有资源、怎样停止”。

## 14. 文件落点、权限与schema影响

拟新增：

```text
scripts/preview.mjs                 # CLI Adapter
scripts/runtime-env/                # registry / build / dataset / process / probe内部实现
scripts/test-e2e.mjs                # 显式suite入口，复用同一Environment Interface
scripts/e2e-fixture.py              # 复用starter_fixture与离线CLI的实际计划执行
scripts/preview.test.mjs            # 临时worktree/真实process/资源隔离测试
server/internal/starter/buildmeta/  # 只读构建信息及可选身份端点
docs/starter/preview.md
docs/starter/testing.md
```

修改点：build release脚本、starterd/runtime启动装配的有限preview字段、web入口build stamp、
Playwright project/fixture、现有验证脚本/Makefile/CI；业务services/access策略不因此改变。
新增Module不import这些工具；生产HTTP不调用环境管理器、Docker或operator。

**Schema：** 本方案不新增业务表/迁移；registry/result是宿主文件协议。临时库安装既有schema，fixture只在明确私有库离线写入。
OIDC继续既有会话/绑定表，不引入preview账号特权。历史SQL、Go module、版权品牌保持。

| 执行者 | 可做 | 不可做 |
| --- | --- | --- |
| 匿名probe | 读取显式preview身份/health与静态资源 | 凭此得到账号、权限、数据或控制进程 |
| 浏览器演示用户 | 原角色/membership允许的操作 | 按slot/build/fixture身份越权 |
| app进程 | 最小PG业务与事务审计 | owner/DDL/fixture/模板/bootstrap/IdP管理 |
| 宿主管理器 | 本管理器登记的资源、离线专属库准备与生命周期 | 主库/其他worktree资源、任意路径清理、自动部署 |
| fixture operator | 精确owned Dataset中的有限审阅计划 | 通过HTTP暴露、把管理secret注入app |
| runner | 本run测试/证据和最终清理 | 对人工preview执行破坏性suite或隐式清数据 |

## 15. 编号验收标准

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

## 16. 实施顺序与验证命令

建议在一个从origin/main创建的隔离分支分四里程碑提交，最终累计Draft PR；本地阶段针对性验证，不每阶段重复完整CI。

1. **环境与制品**：术语/descriptor、私有snapshot/build metadata、slot/locks/process/严格probe；先支持本地嵌入密码预览。
2. **Dataset与持续预览**：显式fixture、最小PG、保留/refresh/migrate/reset/destroy；TLS、独立OIDC和可选公网identity检查。
3. **验证接线**：显式projects/runner、原case映射、每run隔离、真实app/embedded/oidc、结果协议；现有断言不放宽。
4. **完整交付**：fresh/downstream/recovery复用、CI单制品、多实例/故障/资源回收、用户文档和独立源码review。

先做最小TLS可行性验证：以当前production starterd、私有PG verify-full与真实Keycloak，在专属测试信任环境走完整Code+PKCE；
不能等业务suite全部改完才发现production Secure Cookie链不成立。失败必须区分证书/解析/realm配置与应用缺陷。
不为此更改004冻结基线、oracle或当前实验；两项工作互相引用结果，不混用验收。

未来实施应运行的检查（当前这些新命令/文件尚不存在，不声称已通过）：

```bash
node --test scripts/preview.test.mjs
(cd server && go test -race -count=1 ./internal/starter/buildmeta ./cmd/starterd ./internal/starter/runtime)
node scripts/test-e2e.mjs --suite app,roles,members,attachments,customers,provisioning --source FULL_SHA
node scripts/test-e2e.mjs --suite oidc,embedded --source FULL_SHA
bash scripts/verify.sh
# 在本任务专用PG上设置STARTER_TEST_POSTGRES_DSN后：
(cd server && go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev)
python3 scripts/verify-snapshot-mutant.py --out /absolute/new-report-directory
python3 scripts/verify-delivery.py
python3 scripts/verify-fresh-application.py --out /absolute/new-downstream
python3 scripts/verify-evolution.py --target-commit FULL_SHA
python3 scripts/verify-dependencies.py --report-dir /absolute/new-dependency-report
git diff --check
```

fixture准备和所有浏览器结果都绑定同一明确source/artifact；完整gate仍有Go/生成/权限/迁移检查，不把E2E变成唯一证明。
风险：常驻资源占用、TLS/解析前置条件、fixture维护与迁移成本、单机Linux限制、刷新短暂中断、构建/测试成本。
首版不支持任意远程DB/任意生产origin，不承诺跨主机/Windows、零停机或生产SLA。

## 17. 参考与本轮设计验证

- 只读参考：`/home/jiahua/workspace/cubbber/evofinder/docs/worktree-preview.md`、`scripts/preview*.mjs`及对应真实进程测试。
- Starter依据：当前build-starter-release、starterd config/runtime、Playwright三个配置、verify.sh、CI和delivery/fresh脚本。
- [Playwright projects](https://playwright.dev/docs/test-projects)：显式分组及选择。
- [Setup/teardown](https://playwright.dev/docs/test-global-setup-teardown)：project依赖可将准备/清理纳入报告与trace；环境资源归属仍由runner统一管理。
- [Web server](https://playwright.dev/docs/test-webserver)、[API配置](https://playwright.dev/docs/api/class-testconfig)：默认HTTP就绪范围不等于本方案严格身份/资产probe。
- [Authentication](https://playwright.dev/docs/auth)：按身份隔离storageState；本方案进一步限制在同run/同Dataset使用。

本轮只写设计、纯术语和需求记忆/索引。无DDL、运行时代码、依赖、CI或实际preview/DNS变更，不启动新环境。
设计验证为当前源码接口核对、文档链接/冲突marker/diffcheck；未运行未来实现命令，不复用已有CI冒充本方案通过。
