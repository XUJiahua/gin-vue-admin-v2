# 009 可选隧道模块与高级模块接入标准

2026-12-07。用户已授权从最新origin/main验证并实施，非仅技术验证。状态IN PROGRESS，不是验收报告。

## 固定基线与漂移检查

- 从本次fetch的origin/main `867f41b2029b1178b19e9296257160c415921213`创建隔离worktree：`/home/jiahua/.paseo/worktrees/11my3o3u/starter-tunnel-module`，分支`feat/starter-tunnel-module`，PR目标main。
- 来源只读：`/home/jiahua/.paseo/worktrees/1a5fqrrx/hardy-turkey` commit `405d6e542a67555f04196eacc0b1cab51480a813`。不改其文件、运行环境或数据。
- PR23已在main，008/PR25尚未合入。不得先合并或cherry-pick未合并008；本次不能声称具备008全部i18n/产品化能力。
- 开始先执行`git rev-parse HEAD`和`git diff --stat 867f41b2029b1178b19e9296257160c415921213..HEAD`，HEAD应等于基线、工作树仅有本合同；后续按步骤核对自己的提交。main若更新只读fetch比较，完成兼容分析后再决定集成，不能静默换证据源。

## 目标和排除项

真实可用的单公网中控、多内网边缘反向隧道。边缘Agent受批准注册后主动WSS，用户经中控访问边缘应用；中控与边缘应用分别使用Keycloak OIDC，设备用独立机器凭据。将本次接入沉淀为可重复的高级模块接入流程。用户原第4点按“访问边缘应用”解释。

首版支持每边缘一个Agent、一个站点多个HTTP/HTTPS目标，HTTP/上传/WS/SSE、在线/目标可达诊断、注册/轮换/撤销、Vue管理与详情、显式启停。部署物包含独立edge Agent命令/二进制及可运行配置示例，不要求边缘安装整个中控。

排除HA、多Agent负载均衡、自动升级、SSH/RDP/UDP/VPN、任意应用零配置、DNS/证书自动签发、外部角色同步和源历史数据自动导入。不替换Go/Gin/GORM、Vue/Element Plus，不改上游module/品牌保护文件，不修改历史SQL，不修改008工作区/预览/资源。

用户已明确要求移植源项目，自有代码按此范围迁入并注明来源commit；保留所有第三方许可和本地补丁说明。发现独立第三方权利/许可冲突时报告具体范围，先推进不受影响部分，不凭空假定根目录缺LICENSE等于Apache/MIT授权。

## 当前代码与装配选择

先读本worktree的AGENT.MD/AGENTS.md、docs/starter/README.md、architecture.md、operations.md、oidc.md、production-delivery.md、testing.md及源docs/design/application-oidc.md、docs/third-party-dependencies.md。

- `server/internal/starter/modules/registry.go`：静态Routes/Catalog；`access/guard.go`：AuthorizeAll单SQL快照Decision；服务按projects/service.go构造注入DB、identity.FromContext取身份，审计同事务。
- `routecontract/routes.go`：只接受tenant前缀有限业务方法且拒绝wildcard。保留现约束，显式增加受审查的机器入口和虚拟host代理装配，不为所有模块开放任意匿名路由。
- `runtime/runtime.go`：New仅返回Gin engine；`cmd/starterd/main.go`：30秒读写超时和HTTP Shutdown。新增有限生命周期/代理装配，不把所有业务API超时清零；WS升级连接必须显式关闭。
- `migrate/migrate.go`：离线全量追加迁移。首版选“模块编入但默认关闭，新增表仅经显式离线迁移安装；停用保留表/数据”。不新建插件市场或任意执行hooks，不为隧道扩大CRUD九文件/五处接线安装器权限。
- 来源`internal/agent/agent.go`、`tunnel.go`：反向WSS、本地ACL/DNS pinning；`internal/control/proxy.go`：独立host、短票据、HTTP/WS/SSE、Cookie/Header处理；`access.go`、`auth_leases.go`：跟踪撤销。可抽取源码和测试，不能跨module直接import其internal包。
- 来源`internal/control/store.go:127–162`有admin bypass，User/组织/站点授权不能搬入。身份、存储、审计适配Starter。
- 来源Go1.27.2、当前Starter Go1.26.10，先验证最小传输子集。优先保持底座工具链；必须升级时先记录依赖所需版本/理由并同步所有声明/CI，不擅自伪造go directive或去掉race补丁换绿。

## 允许变更范围

新增`server/internal/starter/tunnel/`、必要`server/internal/starter/advanced/`，独立Agent包/`server/cmd/starteredge/`；第三方remotedialer补丁保留于明确third_party目录。最小修改runtime/startup/config/access目录/permissions/migration catalog/observability/OIDC会话适配，追加迁移SQL。前端限模块descriptor、API、`web/src/view/starter/tunnel/`和必要公共导航/配置接线；尽量不改共享视觉组件。

新增`contracts/advanced/tunnel.json`有限接入声明（最终名字记录DECISIONS）、docs/starter/advanced-modules.md及tunnel.md、示例配置、测试fixture、专属scripts和CI job。允许测试runner/配置解析/备份恢复/minPG/演进的必要接线，但保留既有suite身份、分母、生命周期、安全检查。修改本任务plans/009-*；父维护plans/README.md。超出此范围先说明原因，不静默扩展。

## 权限和身份矩阵（实施前细化成实际keys与依赖）

| 主体/动作 | 允许与硬边界 |
| --- | --- |
| 未登录/无membership | 无站点、设备、目标、访问票据权限 |
| 人类read | scope内站点/应用/设备只读；不返回设备secret |
| 人类manage/create/update/delete/credential | 独立写keys，read依赖，own/tenant Decision同时限制父子资源，version必需；不得由read推导 |
| 人类connect | 独立访问key+read依赖；membership与对象scope仍是上限，不由管理权限或平台admin隐式推导 |
| 人类probe | 独立动作/依赖；不能把探测变成任意URL SSRF |
| Agent | 单独AgentIdentity绑定tenant/site/agent/generation，只能本机已批准设备通道和限定诊断；不能注入gva Principal或访问管理API |
| 边缘业务用户 | 独立OIDC issuer/sub精确本地绑定和业务权限，中控connect不授边缘业务权限 |

注册凭证、运行设备凭据、用户launch票据与网关会话分别建模，不用人类SSO token当设备密码。注册单次/有界、拒绝跨tenant/site重放，令牌仅一次显示、hash存储；响应丢失提供明确轮换而非自动重复创建。tenant/owner服务赋值，已认证机器的归属来自DB而非提示头。

## Schema与安全行为

追加站点、设备/凭据代次、应用目标、单次票据、网关会话等必要表，名称/约束/索引先记DECISIONS；不复制源State数据库。持久变更、票据消费与审计事务一致。凭据不入普通日志、URL查询除短期单次entry票据外不放secret，entry须no-referrer/no-store及清理日志query。

业务入口继续live账号、membership、角色单快照；跨host网关需底座提供可信会话验证适配，不能只凭subject字符串注入身份。每个请求检查有效用户/会话/授权；长流采用有限授权租约，首版冻结最大失效窗口<=10秒（含DB/IdP失败停止续租），过期不复活。提交事务后断开相关设备/请求，不能声称网络与DB原子。取消带generation防止错误杀新连接。

独立控制台/应用host，应用host-only cookie，精确Host白名单；过滤中控cookie/x-token/身份提示头，保留边缘应用自己的会话。边缘OIDC公网base/回调/Origin精确配置，绝不信任任意Forwarded头。中控与边缘分别OIDC client；不自动按email/username绑定、不复用外部角色、不跳introspection、不接直接外部token，不因无效cookie回退。

保留Agent本地CIDR/port/host上限、解析后验证实际IP、禁metadata/linklocal等；远程策略只收紧。正常CA/SNI，生产不skipTLS。边缘仅出站访问中控和IdP；不得用任意IdP反代掩盖网络前提。所有流量经中控，中控是可信解密网关，资源与容量需实际测量。

## 编号验收（TN01–TN32，全部保持独立状态）

1. TN01：新主线基线/源commit/工具链/来源许可与补丁证明入库，代码只在隔离worktree生成。
2. TN02：高级模块声明能验证ID/版本/底座兼容、依赖、路由入口、secrets引用、worker与资源预算；未知/重复/冲突明确拒绝。
3. TN03：默认关闭无设备/网关入口、worker、IdP请求或设备secret要求，基础功能正常。
4. TN04：启用缺少必要配置、冲突host/端口/不安全URL时明确启动拒绝，不运行半初始化服务；基础产品保留关闭方案。
5. TN05：已有基础库显式追加迁移与全新安装均通过，旧SQL/checksum不变，minimum PG grants显式有限。
6. TN06：有权用户创建站点、应用并取得受限注册材料；无membership/只读/跨owner/伪造tenant与owner分别拒绝。
7. TN07：Agent独立命令真实注册、WSS上线；未批准/重放/错site/错tenant/已撤设备凭据均拒绝。
8. TN08：两个不同边缘均由出站连接中控，无公网入站；公侧浏览器无法直连内网目标但经网关可访问。
9. TN09：设备凭据轮换、撤销关闭旧通道并拒重连，新代次不被旧异步取消误杀。
10. TN10：设备身份不能进入人类管理API；机器通道不能伪造本地Principal/租户。
11. TN11：站点、设备、应用CRUD list/get/update/delete在pagination前scope，stale version和audit失败回滚。
12. TN12：connect独立于read/manage；不因平台角色、创建者以外提示或SSO外部角色绕过。
13. TN13：launch单次短票据绑定用户会话、tenant/app/host；过期、重放、交换到另一host均拒绝。
14. TN14：代理与控制台Cookie隔离、网关cookie不发上游、上游不能覆盖网关cookie；token/凭据不进普通报告。
15. TN15：源HTTP方法/body/query/status/header及上传经真隧道正确传输；已发送写请求断线不自动重放。
16. TN16：WS与SSE经真隧道持续传输超过默认业务30秒，关闭不遗留goroutine/连接。
17. TN17：CIDR/port/host、DNS rebind/metadata、错误TLS证书/SNI、恶意Host/Forwarded/目标URL分别拒绝。
18. TN18：中控真实Keycloak登录、精确绑定/live检查/本地role；未绑定、禁用、IdP故障不回退。
19. TN19：边缘Starter独立OIDC client，经公网代理host完成回调和业务操作；中控有权但边缘无业务权限仍拒绝。
20. TN20：两端SSO cookie写Origin与CSRF保护，通过可信公网base工作，客户端token不共享。
21. TN21：撤role/member、停账号、退出及票据/网关会话过期后，新请求拒绝，既有WS/SSE在<=10秒内实际停止。
22. TN22：DB/IdP故障不续授权租约、不因延迟回复复活；长流失效窗口按实测报告。
23. TN23：断网/Agent重启/中控重启恢复连接，新请求可用；不重放业务写入，不跨目标复用污染连接池。
24. TN24：在线与目标可达分开，有限probe/错误码/关联ID，不暴露token或原始敏感URL。
25. TN25：生命周期Ready/Drain/Close有真测试，所有worker/WS/SSE停止；停用保留数据、旧入口不可访问。
26. TN26：资源上限、慢客户端/大上传/至少2边缘并发、超限拒绝与不泄漏测试；M0先冻结有限并发/内存/时延预算后按原预算测量，不事后调阈值换绿。
27. TN27：Vue管理列表/详情/注册/轮换/撤销/打开应用实际完成；只读与无权限、错误恢复明确，不靠编辑查看详情。
28. TN28：1280/1440/390/320、长标签、键盘focus及44px操作不挤压；版权保持且不挡操作；若宣称双语必须两语言真操作，否则明确目前中文范围，不冒称008已实现。
29. TN29：发布构建含可运行edge Agent和配置示例，校验二进制commit/hash，端到端演示步骤无需外部CI凭据。
30. TN30：生产备份/恢复、升级/关闭重启检查与故障留证；只操作本任务资源，清理结果独立于测试结果。
31. TN31：同HEAD完整verify、PG race/snapshot mutant、现有Keycloak/strictTLS、生成28+14、delivery/fresh/evolution/dependencies和新tunnel suite均通过；保留原case身份分母，新用例独立列。
32. TN32：高级模块安装/启用/授权/停用标准文档可照做，普通源码PR、当前HEAD的完整必需CI绿、独立Standards/Spec与实际视觉审查后才交付Ready；不合并部署。

## 分阶段执行与验证命令

M0（先提交合同/DECISIONS/LEDGER）：核基线，验证传输子集工具链、生命周期设计、权限keys、schema及预算，记录资源归属/工具命令。不等待3–5人日人工审批，技术链路成功后自主推进完整范围。

M1：新增最小真WSS拨号/Agent ACL、模块关闭与生命周期，业务管理单快照及追加schema。新增Go测试作为协议/权限入口测试，依据来源tunnel_test.go/agent_test.go和Starter projects/service_test.go，禁止只mock全链路。

M2：网关票据/会话、请求级授权与长流租约；复用来源真实HTTP/WS/SSE/撤销用例并替换身份仓储。真实两个隔离edge网络（Docker network/namespace等）和有限IdP出站，不能用全loopback宣称内网隔离。

M3：Keycloak两端独立client与边缘Starter业务验证；使用临时实例CA和真实浏览器，不改宿主信任，不借008或源项目的私有服务。保持原005 Environment/Dataset/Process生命周期，新suite显式归属。

M4：Vue管理、诊断、CLI/部署包、有限高级模块声明验证与安装/停用流程；现有CRUD manifest/verifier不扩大为任意文件hook。

M5：完整安全/生产/恢复/容量门禁、固定源码截图与证据索引、Draft PR→独立审查→最多2轮修复→父最终CI/Ready。

已核实当前存在的命令：

```sh
git rev-parse HEAD
(cd server && go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev)
(cd web && corepack pnpm install --frozen-lockfile)
node scripts/preview-setup.mjs --json
node scripts/test-e2e.mjs --suite app,frontend-integration,roles --source "$(git rev-parse HEAD)"
node scripts/test-e2e.mjs --suite oidc --source "$(git rev-parse HEAD)"
bash scripts/verify.sh
python3 scripts/verify-snapshot-mutant.py --out /absolute/new-task-report
```

期望全部exit0；PG命令必须设置本任务STARTER_TEST_POSTGRES_DSN，未设不能当PG通过。新增隧道套件/Agent和advanced声明检查命令在M0/M1实现时记入DECISIONS并成为CI硬门禁。existing delivery/fresh/evolution/strict参数按当前脚本--help确定并精确记录，不能猜路径、把未跑写通过。go/node/pnpm使用专属正确版本，不改全机默认工具。

## 资源、证据与交付

任务owner `starter-tunnel-module-11my3o3u`；独立持久state/DSN/fixtures和最多8GiB build tmpfs，生产库禁止。根盘约9.6GiB余量，保留现有5GiB guard，不以降低guard换绿。Worker不可借其他任务PG/Pulse/store/CA/端口，不自行修改daemon/挂载/宿主信任。缺资源给父精确最小需求，其余工作继续。公开镜像必须远端验证真实digest，不能把本地image ID当registry digest。

2026-12-07父修订网络约束：派发消息中全面禁止host network过宽，现仅为既有005 Environment/Dataset/Process代码路径的基础app/strict/delivery/fresh/evolution等原门禁保留其原有host-network运行方式，精确本任务manager/allocation/instance归属与有界资源要求仍成立；不为此重写005整体网络层，也不新增任意host-network开关。此类结果标记为baseline，不能充当TN08或任何真实边缘隔离的证据。新增tunnel suite及隔离/故障拓扑必须使用有界独立bridge/internal网络，边缘无公网入站；不得用host network或原有loopback fixture代替。仍不允许privileged、修改daemon/宿主信任/全局DNS、借用其他任务服务；原case身份/分母保持。此修订源于父核对artifact-process、trusted-browser、idp、tls的现存loopback/DSN/issuer依赖，不是降低隧道隔离验收。

明文凭据仅私有600/700路径；不cat personas、ENV、raw trace/error-context到工具输出。诊断只提安全结构化字段；原始证据私有/加密保留，父私钥不交Worker或CI。截图/报告标Source/Build/run/类别/hash，dirty/旧源结果独立，保存所有真实失败与cleanup结果。

Worker先commit本合同、DECISIONS/LEDGER再实现，按逻辑提交，允许推隔离分支并建立以main为目标的Draft PR，正文包含范围/排除/32AC/权限/schema/命令/风险。CI push与PR event如同时为required不可取消留下fail；最终独立核required与完整rollup，不以单run绿替代。不得自行APPROVE、Ready、merge/deploy或清理他人资源。008仍由原Worker实施，本任务不创建额外coding subagent。

遇scope扩大、独立许可冲突、生产资源需要或设计假设不成立，报告具体证据/影响，继续不依赖该条件的工作，不绕过安全边界；普通可逆实现决定自行解决。每阶段给父固定commit、实际命令exit、未通过项、可复查证据，不将阶段里程碑当整体完成。

## 2026-12-08 admission有界等待设计修订

Source80b3cff1真实双edge冷启动+各WS/SSE场景仍因global16立即拒绝静态资源而空白，旧仅在global已admit内等待不足。父批准备选A：global16/edge8活跃传输不变，新增最多16个pre-admission等待请求（不是监听层TCP总连接上限），与per-edge等待共用单个最多2秒admission绝对截止；不新增queue goroutine、不预读body，新增header/socket/handler内存及workers须纳入原RSS/owned worker预算，不抬1MiB active-stream、RSS256steady/512peak、p95 added100ms、5秒写截止。Drain/取消必须释放并join等待者，拒绝慢body不能遗留未计数drain，等待后重新验证live身份/对象版本/代次及watcher fence。新增字段/限制同步有限advanced声明/CLI/文档与反例，实际双edge冷启动、既有长流、上传、饱和/取消/timeout均重验。B修改Starter preload不是通用代理兼容保证，本次不靠改变前端打包绕过验收。Source80旧失败保留，此修订不是通过结论。
