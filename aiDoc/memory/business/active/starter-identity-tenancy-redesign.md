# Starter 账号、租户与授权重设计

## 基本信息

- 提出日期：2026-12-10
- 当前状态：`active`；C1–C8、G1、在线provider与P1/P2已确认；用户已批准产品实施，当前实施中。
- 需求类型：身份、租户、授权与 OIDC 设计；优先级高。
- 基线：PR #40，`eff01b57f6d4a77cf9a967d0da818e11fb1e15d5`；既有独立 worktree 的 `feat/identity-tenancy-redesign`。用户明确指定沿用，不另从 main 分叉。

## 用户原始意图摘要

用五个概念简化授权；外部人员由IdP管理、默认JIT裸UUID、本地凭据username、目录搜索/mixed自助关联。G1通用OIDC已确认；本轮新增平台在线provider管理、加密只写secret、SSRF/热生效/防锁死、P1仅页面配置/P2停用保留，以及设计阶段的成熟库选型核实。

## 影响范围与排除项

- 设计已获确认并进入实施；当前交付产品、迁移、原套件/生产制品验证与PR #41 CI收敛。新增[复盘](starter-identity-tenancy-retro.md)、退役标识符守卫及macOS测试说明。
- 不做旧身份兼容、SCIM、外部角色映射、IdP人员代管；不修改历史迁移、不安装依赖、不碰共享node_modules或其他任务资源。保留18888–18890、28180–28185端口。
- 后续涉及 Go/Gin/GORM、Vue/Element Plus、schema、离线初始化、生成器与独立验收；保留上游 module 名称。不提供旧授权兼容或生产数据自动导入。

## 已确认约束

- 两层；平台管理员、租户所有者内置，租户自定义角色；同层只能授出本人具有且范围以内的权限，不能改自己的分配。
- 平台不隐式读租户业务；显式加入/指派必须审计并在成员页标记。最后平台管理员/最后启用所有者受并发保护。
- local/mixed的平台与租户管理员仅创建本地凭据账号，租户开户只入本租户；oidc不开户/重置，停用只停Starter访问。临时密码首登强改，无邮件邀请。
- oidc/mixed首次外部登录默认按issuer/sub JIT裸账号，无任何租户/角色；账号内部仅UUID，username只在可选本地密码凭据。显示名/邮箱来自每次成功登录的验证声明快照，可空、仅显示/搜索，不参与身份。
- 平台看全部账号含裸账号，可按显示名/邮箱搜索并直接加租户（零角色、平台标记）；租户有权者可搜全站，UI只显示名称/邮箱/是否在本租户，提交选中UUID。旧“精确用户名添加/防枚举”决定已被覆盖，明确接受目录可枚举的隐私代价。
- 无手工sub预绑定；mixed本地用户从我的账号近期重验密码、外部state/nonce/PKCE验证，再用同一发起本地会话完成自助关联。平台可解绑误建裸账号供后续重新关联；无直接转移/复杂账号合并，不搬成员/角色。
- 首版多IdP，至少两个provider独立issuer/client/secret/callback与登录入口，测试覆盖两条路径。
- “平台→身份提供方”新增/编辑/启用先测试discovery/JWKS成功再保存，issuer不可改、全库唯一，secret环境主密钥加密且API仅返已设置；保存无需重启。停用为独立本地撤销，不依赖失联IdP再次测试，不能顺带修改连接配置。
- P1部署只留mode/本地登录应急开关/密钥/SSRF等全局设置，无provider/client ID/secret列表。首次安装先用部署允许的本地入口init首位管理员，再在线配IdP并实际验证，取代上一版纯oidc先JIT的启动流程。页面不可关闭本地应急开关。
- P2无provider物理删除，停用撤全部session/flow、保留绑定，重启用需测试且旧会话不复活。最后可登录平台管理员检查含provider/账号/绑定并发变化；连通测试不冒充client secret或人员已实际验证。
- SSRF生产HTTPS、默认拒私网/回环/link-local/metadata，覆盖DNS/实际拨号/重定向/代理与所有SDK出站；内网只按部署精确白名单，开发loopback例外不扩到生产。新provider只JIT裸UUID，不能以同邮箱/名称接管账号。
- 库选型优先已有、成熟活跃依赖，所有候选核实维护/许可证/awesome-go，自己写仅胶水和Starter规则。本轮不改go.mod/go.sum、不安装包，按用户要求批量只读查询且无token/本机配置修改。
- 成员停用暂停分配，启用恢复；移除删除分配；业务 own/tenant 与 requiredKeys 保留。
- 不按email/username自动关联、不信外部角色、不接受外token、不因失效外部Cookie回退。C1治理例外、C2追加替换迁移、C5无外部同步/映射、C7本地opaque与仅退出Starter、C8单治理锁/固定平台角色均按推荐确认。

## G1 已确认

- 通用OIDC：有introspection endpoint逐请求检查；无endpoint登录验ID token、默认15分钟会话，到期refresh成功才续，失败失效；无refresh则重登，禁止因已声明endpoint故障降级。启动不因缺失endpoint失败；每provider配置claims字段，缺失可空；CI除Keycloak增加无endpoint测试OP。
- “IdP停用后最长一个周期失效”依赖续期拒绝及IdP传播，非OIDC通用硬保证。refresh密文、CAS/租约、默认15分钟周期/8小时绝对期限与失败不放行均已纳入确认设计，但尚未实施或验收。
- 实施时需将AGENTS.md/oidc.md的“never skip introspection”、无refresh、只支持Keycloak强字段/RS256等约定改为能力profile；本阶段不修改这些现行文件。

## 设计验收与权限、schema

- D01：核对指定文档与代码，列出事实偏差并提供路径依据。
- D02：设计覆盖五概念、权限矩阵、授权、保护、流程、API、页面、审计、威胁模型与编号实施 AC。
- D03：落实已确认G1、在线provider、P1/P2与原身份设计；API/schema/威胁/页面/测试一致，区分连通测试与真实登录证明。
- D04：交付不在真实迁移目录的 PostgreSQL/SQLite SQL 草案，说明数据库约束与服务事务边界、破坏性追加迁移选择。
- D05：更新契约、固定28/14与provider专项，实施AC共30项；新增库选型/维护日期/主来源/许可与go.mod影响，不杜撰安全或兼容性已验证。
- D06：文档检查通过后本地commit；不推送，停止等待另行实施授权。
- 权限矩阵、schema 影响、实施 AC 与验证命令集中见设计文档，不在此复制另一套标准。

## 当前进展

- 历史设计提交`6dcbb04b`，上一轮修订`dc5005aaa6365b954c40f9492dee138e2ae48f00`。本轮以dc5005aa为父提交，只改设计/SQL/本记录，新建本地commit，不推送、不实施。
- 复核config/runtime从YAML/secret-env静态装配及SafeURL接受一般HTTPS而无私网/DNS拦截；记录成熟依赖实际版本和现有自建尝试计数。新设计补15表provider/check receipt、归属FK与登录proof、热生效及本地初始化闭环。
- 本阶段按纯文档选择验收：`git diff --check`、本地 Markdown 相对链接/路径一致性检查；草案在内存 SQLite 开 FK 执行并检查关键约束（只是设计辅助，不是运行时验收）。
- 历史检查：首版13表/12项拒绝，上一轮13表/16项拒绝与22项AC检查均通过。本轮另行执行`git diff --check`与`python3 -`文档/链接/源路径/代码围栏/30项AC/C1–C8/G1确认/P1无provider YAML检查均退出0；内存SQLite15表DDL及20项非法写入拒绝通过，核对provider/issuer/session/flow复合FK、密文/receipt形状、显式停用删会话保留绑定/重新启用不复活、两issuer同sub。仅草案辅助检查，不能证明实际加密/SSRF/防锁死/并发/热生效服务。无数据库文件或新增测试脚本；提交前另跑`git diff --cached --check`。
- 库核实日期2026-12-10：用户补充批量要求后，一条只读Python命令查询23个GitHub公开仓库元数据/最新Release（无Release查默认分支commit），awesome-go README一次下载435,693字节后内存匹配，stdout结果无token、无文件写入/配置修改；维护/许可/收录表在设计第14节。此前单repo探测属于用户追加批量要求前，不混称整个会话只有一次探测。API的base64Captcha许可NOASSERTION由官方LICENSE补核为Apache-2.0。
- 运行时、PostgreSQL、Keycloak/无endpoint测试OP、完整`bash scripts/verify.sh`均未运行；纯文档提案，SQL不在真实迁移目录。两数据库共用DDL仅实跑SQLite，不能证明JIT/关联/refresh服务逻辑或PG事务行为。不启动服务，无CI/PR链接。
- 事实补充：历史platform_admins表、旧binding自撤销、旧matching-email用例语义均已记录；本轮确认现行启动强制introspection端点与无refresh，详见设计“事实核对”。

## 后续待办

- 文档检查/本地提交后停止，等待另行实施授权；G1/P1/P2均不重复询问。后续实现先验证安全transport注入与成熟OP fixture兼容，再落地Starter特有规则。
- 实施必须使用一次性数据库、完整 verify 及 PostgreSQL/Keycloak/生成/delivery/evolution 专项，精确最终 HEAD CI/starter-gate 与独立源码审阅。


## 交互原型阶段（2026-12-10）

- 用户新授权：独立 Vue 3 / Element Plus 假数据原型 `web/prototype/identity/`，不新增 npm 依赖，不改 server、web/src 生产页面/路由/测试；允许 Paseo 终端持续运行在 127.0.0.1:28186。此授权覆盖上文「不启动长期服务」的设计阶段限制，其他保留端口仍禁止。
- 本阶段不进入真实实现。原型可本地提交，commit 标注 prototype，不推送、不进最终 PR；后续只挑选文档设计提交。交互决定/备选/待拍板集中在 [原型说明](../../../../docs/starter/identity-prototype-notes.md)，不复制新流程记录。
- P01：六种身份与三种认证模式可切换；平台入口只对平台管理员可见，平台需显式加入/指派才进入租户。
- P02：裸账号、开租户、添加成员、权限矩阵、成员详情、provider、我的账号/强改密码八条流程可点通，含失败/空状态；补平台账号搜索、跨租户所有者停用冲突、临时密码与解绑。
- P03：复用现有主题 token、原生 select/44px 控件/28rem 确认框；桌面1440与裸账号/添加成员/矩阵390无页面横向溢出。
- P04：全部假数据，不调用 API 或外部 IdP；SSRF/加密/事务/真实授权/会话仅模拟，不能混称实现完成；schema 草案不改。
- P05：一个 `verify.mjs`、每次一次浏览器启动，所有流程点击/截图/页面异常/网络边界汇总。只用本机缓存 Chromium1248，不下载安装；截图与 index.html 保存在 `~/.local/state/starter-ui-evidence/identity-prototype-<SHA>/`，不提交截图。
- P06：本地 prototype commit 后保持预览、停止等待交互确认，不推送、不进入实现。
- 权限矩阵沿用设计第2.1节，原型模拟 owner 全权限/admin own与部分管理键/member无管理/bare无成员/first受限。schema 影响为零，生产依赖/迁移/测试为零。
- 验证选择：用户明确授权一次性交互原型且不得接后端/改生产代码，本阶段使用独立 Vite build、原型 Playwright 脚本、diff/链接/范围检查。完整产品 verify/PG/Keycloak/CI未运行，不以原型测试替代安全验收。
- 启动：Paseo terminal `73d42b6e-79ab-4365-b66c-177c072ea3ec`，命令 `node node_modules/vite/bin/vite.js --config prototype/identity/vite.config.mjs`。node_modules为被忽略的现成依赖 symlink，锁文件字节相同，无包安装；独立缓存/产物在原型目录忽略。
- 开发首轮：11组中7通过，27截图、页面/控制台/API异常0；失败定位为帮助文字混入控件可访问名称及模拟下拉框缺稳定标签，已集中修正。独立 Vite build退出0，仅全量Element Plus导致单块大于500kB的体积提示，不是产品构建变化。
- 开发第二轮完整11组通过、41截图、浏览器异常/警告/API请求为0；已人工复查三类390截图。集中补重置矩阵回归与手机管理键截屏，独立 Vite build/native 和 node --check退出0。提交后对固定HEAD整体重跑，最终证据目录由SHA命名，实际结果以 summary.json 与最终汇报为准，不为写回结果而改变证据SHA。


## 已确认交互修订（2026-12-10，仍不实施）

- 用户确认I1–I8，覆盖旧版的UUID只读、成员模态、每格重复上限、纯名称改动重测。最终规则已合入设计第7.1节，原型说明标注已合并、无待拍板项。原型仍一次性、不进最终PR；不推送、不改server/web/src/真实迁移/依赖，不实施真实服务。
- P07：裸账号手动刷新，标签hidden→visible自动查一次，无轮询；强改密码不获得该入口。
- P08：租户主键改slug，按显示名生成可编辑默认值，中文无转写用tenant-短随机；手改后不随名称覆盖，沿用`^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$`精确/区分大小写，创建后不可变。列表仅名称/人数/状态，详情ID复制；冲突保留草稿、建议新ID并确认采用。
- P09：成员详情右侧抽屉；角色分配与矩阵保存均有影响预览。管理权限中文为主/键为小字；同上限集中说明，动作控件对齐，390手机适配。
- P10：连接测试只绑定连接字段；名称/原因/JIT/可选显示声明等不重测，非连接保存仍需版本/授权/审计与锁内确认连接未变。新增/连接改变/重启用必测，不能信前端布尔。
- P11：密码默认隐藏且可显示；secret旧值只显示已设置，无读取。临时密码成功后仅本次内存完整展示一次及复制，关闭/继续/导航/退出清空；API不返回明文。取消内联加入保留裸账号并告知，不保留可重读密码。
- schema草案影响：starter_tenants.id与全部tenant_id列VARCHAR(100)，双参数trim/substr CHECK保证现行ASCII字符规则；账号/其他资源仍UUID，无另建slug别名表。只改草案，不触真实迁移。API同步slug/冲突建议、拆分裸账号创建与加入、provider连接receipt与非连接保存边界；增加AC31（旧30项编号不变）。
- 本轮沿用原型验证选择：独立build/native与node --check通过，只有全量Element Plus块体积提示；内存SQLite15表、21个ID边界（含NUL）、精确唯一性/外键检查通过。PG/SQLite官方函数文档核实双参数trim，未实跑PG或产品完整verify/Keycloak。
- 全部点击/截图在同一verify.mjs，冻结commit后整体一次运行、一次浏览器启动，使用已有1248与指定PLAYWRIGHT_BROWSERS_PATH，最终结果以新SHA证据目录summary/index与汇报为准。28186原Paseo终端继续保持，源标记slug-drawer-v2由浏览器验证。


## 产品实施（合并基线 bb9634a9）

用户已批准实现，并授权推送本分支、在XUJiahua/starter开base=main的草稿PR；不自动合并/部署。先复核eff01b57..e18f6afb，写响应owner、UTC微秒时间戳、生成器断言、下游wiring/provenance更新已加入设计1.1，无已确认决定变化。

- 范围：设计全部31项AC、五概念/两层、在线账号/租户/成员/角色/分配/IdP、opaque本地会话/强改密、JIT/mixed关联/解绑、按能力introspection或refresh、安全HTTP与加密、追加空旧数据替换迁移、初始化、生成/下游/运行文档与CI测试适配。平台自加入/指派移入租户详情，最终删除一次性原型。
- 排除：生产/历史数据转换、旧授权兼容、IdP人员Admin API、邮件邀请、SCIM/组映射/事件同步、复杂账号合并、硬删tenant/provider、SSO全局退出、自动合并或部署。
- 权限矩阵：设计2.1为规范；平台仅platform.*，进入租户须显式成员/角色；所有者完整本租户键；普通管理员管理键+完整旧/新/changed角色≤本人有效并集；普通成员按requiredKeys交集；裸账号仅本人资料/会话；强改密会话仅改密/退出。自分配/自己成员变更禁止，专用平台治理例外独立审计。
- Schema：只追加0012替换迁移并保留历史checksum；迁移前逐表拒绝非空旧身份/授权/业务数据，不静默drop数据。15张新表草案落地，tenant主键VARCHAR(100)现行slug规则，account UUID，本地username仅凭据。治理单锁、version/集合version、审计同事务；PG/SQLite均验证。
- 验收标准：设计第12节AC01–AC31逐条作为本次实施验收，编号不变；AC20包含精确最终HEAD完整CI/starter-gate，未通过不能宣称交付验收完成。结果在本记录/PR补充，不另建重复流程文件。
- 开发验证：先跑受影响Go/Node/浏览器用例，安全断言做一次有意义的变异检查；收敛后固定干净SHA，完整bash scripts/verify.sh；一次性STARTER_TEST_POSTGRES_DSN下go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev；verify-snapshot-mutant.py；disposable Keycloak与无introspection OP；生成/下游/严格TLS/delivery/evolution按operations/testing既有入口。Playwright仅复用本机缓存，不下载安装。
- 预览：先检查18891/28187空闲，新临时DB，Paseo终端保持；不占用18888–18890、28180–28186。init→开租户→在线Keycloak→JIT裸账号→目录搜索加入分配→业务可见。凭据只留私有文件，提交/PR不写密码。
- 最终独立subagent仅评审固定候选安全边界；集中修复后复核，再完整验收、推送/草稿PR。无安全边界问题或需改变确认决定时不反复询问。
- 当前状态：实施前事实/契约登记完成，尚未宣称任何新运行能力或AC通过。


### 实施依赖核对（进行中）

已按用户要求核查go.mod/go.sum diff，之后不再使用-mod=mod；默认与readonly模式定向测试均须验证依赖文件哈希不变。最终PR列出精确直接/传递变化与许可证。

- 新直接：safeurl v0.2.6（Apache-2.0）、zitadel/oidc/v3 v3.55.1（Apache-2.0）；x/time v0.15.0（BSD-3-Clause，接入限流后提升direct）。go-jose/v4由indirect提升direct，用于JWKS解析。
- 既有直接：oauth2 v0.36.0→v0.38.0、x/crypto v0.46.0→v0.53.0；go-jose v4.1.8→v4.1.9。ZITADEL的已下载go.mod明确要求这三个最小版本（crypto为其indirect），不是go get选择latest。保留并做OIDC/密码/JOSE兼容测试。go-oidc v3.22.0、Gin v1.10.0、GORM v1.31.1、JWT v5.2.2保持原版本。
- x/net v0.48.0→v0.55.0由ZITADEL/crypto要求；x/sys v0.39.0→v0.46.0由crypto要求；x/text v0.32.0→v0.44.0由ZITADEL要求；x/sync v0.19.0→v0.25.0由text要求。后续tidy与依赖门禁仍需完整核对；无必要升级会回退。
- 新传递的OpenTelemetry/日志、zitadel/schema、gorilla/securecookie、muhlemmer/gu等来自ZITADEL RS/OP包导入；不是新增独立产品能力。当前编译只验证接线，不能宣称OIDC/SSRF安全行为验收通过。

### 实施进展（定向开发检查，尚非最终候选）

- 0012 替换迁移与空库拒绝条件、新15表、治理串行锁/版本/审计、新权限目录、在线账号/租户/成员/角色/分配服务已加入。生产 runtime 开始接新 HTTP 入口，旧计划/Manager/profile 的代码、夹具和文档尚待清理，不能视为迁移完成。
- 新会话为可撤销 opaque；密码强改受限、临时凭据过期；OIDC 精确 pair JIT、多 issuer、混合双重证明关联、解绑墓碑、逐请求 introspection、无 endpoint 的 refresh 轮换/租约/CAS与撤销已加入。ZITADEL 真 OP 夹具运行实际 code/PKCE/签名/refresh，不另写 OP。
- 定向通过：`GOFLAGS=-mod=readonly GOCACHE=/private/tmp/starter-identity-go-cache go test ./internal/starter/oidcauth -count=1`（2.719s，两个 issuer/相同 sub/email 不合并、两种能力、关联/墓碑、轮换/省略新 ID token、停用下周期拒绝、续期并发退出不复活）；该命令使用自动关闭的随机本地 OP 端口。
- `GOFLAGS=-mod=readonly ... go test ./internal/starter/runtime -run '^TestIdentityRuntime' -count=1` 通过（2.411s）：在线开户/开 slug 租户、平台无业务旁路、owner 写/读一致、受限会话/旧 JWT/无效外部 Cookie 不回退、目录最小字段、禁止改租户 ID。尚未跑全量、PG、Keycloak、浏览器或独立最终评审。
- OP 子包还需4项间接依赖：doublestar/v4 v4.10.7、chi/v5 v5.5.0、httpforwarded v0.1.0、rs/cors v1.11.1；通过显式同版本 `go get github.com/zitadel/oidc/v3/pkg/op@v3.55.1` 补齐，之后测试仍 readonly。x/time 已直接用于 rate.Limiter；rogpeppe 升级来自 otel auto/sdk 的模块约束。最终仍须完整依赖/许可证清单及测试。

实施进度：新 opaque 本地会话、两种 OIDC 会话策略、多提供方在线管理、事务授权与保护已进入定向测试；生产 Vue 页面已接新 API，基础构建通过（尚非候选全量验收）。开发预览使用新的 `/private/tmp/starter-identity-development/identity.sqlite`，Paseo 终端后端 18891 / 前端 28187，不复用旧预览。密码和密钥仅在该私有目录的 0600 文件中。

实现细节：本地登录逐 IP / 用户名限流始终启用，IP 连续失败五次后要求验证码，成功清除计数，15 分钟过期；计数有容量上限，饱和时要求验证码。目录搜索另行限流。暂停成员仍可受限编辑其分配，新授予要求启用账号；对已停用账号允许撤权。PostgreSQL readiness 逐项核对所需权限，避免 `has_table_privilege` 多项参数“任一满足”误判。

开发补充：新 `web/tests/identity-journey.mjs` 与既有 e2e 都解析到同一套 @playwright/test→playwright→playwright-core 1.61.1；该版本本地 browsers.json 与官方 v1.61.1 清单均要求 Chromium 1228。缓存 1248 来自另一项目 Playwright 1.64.1，并非本脚本导入不同版本。本机不下载、不更改锁定版本；脚本默认 chromium.launch()，仅沿用现有 e2e 可选的 executable 环境变量做本地诊断。显式1248的开发点击结果不证明默认1228路径通过，CI不得依赖本机绝对路径。开发第三轮8组中7通过、无pageerror；剩余为独立场景导航触发旧草稿确认，已改独立文档加载，尚待整体重跑。390截图发现抽屉内部内容撑宽，已收紧grid最小宽度并将抽屉scrollWidth纳入检查。首次改密未知写入禁止重试，仅允许退出后核对新凭据。

用户补充资源约束：本机 Docker 有其他项目资源。PG/Keycloak仅按现有 operations/Environment 入口新建本任务前缀的一次性容器，先检查空闲端口，记录精确ID/标签/归属；不复用、停止、修改其他项目的容器、卷或网络，关闭时仅 exact-owner 清理本次资源。Docker容器列表查询只读，不构成使用授权。

- 2026-12-10 定向回归：默认/readonly 模式 `go test ./internal/starter/... ./cmd/starterctl ./cmd/starterd` 除沙箱禁止 httptest 绑定端口的 OIDC 包外通过；OIDC 包获准后单独重跑通过。补充 provider receipt 的操作者/候选/期限/重放/审计回滚与并发停用最后登录路径断言通过。
- 实际开发 UI journey 8/8 通过、无 pageerror，1440/390 截图与 summary/index 在 `/private/tmp/starter-identity-ui-development-04/`；本机明确使用 Chromium 1248 override，非默认 1228 或 CI 完整验收。不在共享 node_modules 安装、修改包，不提交符号链接。
- 浏览器旧 role/member/provisioning/OIDC 用例保留历史标题/编号，断言改为当前在线流程；移除 generation/profile/sub 预绑定。更新一次性 strict TLS 环境通过普通治理 API 创建 provider、精确登记回调；仍在定向验证，尚非最终候选。
- 成员状态按钮由服务端返回 canChangeState（仅布尔，不披露分配）；拥有 members.manage 且覆盖保留角色即可操作，不额外要求查看分配。变更时事务重新检查。回归确认无分配读取权也可停用零角色成员，不得改变所有者或自己。

- macOS 本地验证限制已具体定位：`scripts/preview.test.mjs` / Environment 的 Linux `/proc` 进程身份与 `flock` 生命周期检查；`scripts/ci-lanes.test.mjs:24` 的非法 UTF-8 文件名创建在当前文件系统返回 EILSEQ；`scripts/local-verification.test.mjs:22` 的计时测试使用系统 `/bin/bash`，缺 EPOCHREALTIME。未修改安全断言换绿。`/tmp`→`/private/tmp` 的 symlink 拒绝另作环境路径问题，显式 TMPDIR=/private/tmp 后 receipt 回归通过。两个挂起测试主进程 22164 / 28916 经精确 PID、完整命令和 cwd 核验后仅 TERM 本进程；没有按名称或进程组停止、没有碰预览端口/其他 worktree。仍须 Linux CI 覆盖，不能计为本地全量通过。

- `go mod tidy -diff` 找到旧 JWT 与三个无源码依赖 indirect 残留及测试闭包 checksum 缺项；已用默认 `go mod tidy` 清理/补齐，不使用 -mod=mod。JWT v5.2.2 移除（不是版本升级），kr/pretty、go-difflib、go-internal 不再显式 require。后续 readonly 测试/再跑 tidy -diff 验证，不改变版本安全门禁。

- 兼容标记同步：新身份语义不兼容旧成员范围，foundation compatibilityMajor=5、policy=tenant-permissions-v2；当前 manifest 字段仍 crud/v2，生成 bundle/gen v5。不新增旧 reader。当前示例、installer/下游工具和生成模板一并更新；历史计划/迁移不改。

- PostgreSQL 17.6 development race: the task owned a new isolated network and disposable container, then cleaned both exact IDs after checking owner labels. The first run found a PostgreSQL ::text catalog deparse mismatch in migrate/runtime; other packages passed. The corrected full-predicate check and weakened-index rejection tests passed the smallest PostgreSQL reproduction (migrate 2.358s, runtime 69.248s). This is not final-HEAD acceptance or minimum-PG16 evidence.
- Go vet ./..., build-tagged e2e entry, 52 frontend state tests, affected ESLint and production Vite build passed. Native config loader avoids writing shared node_modules/.vite-temp. UI development round 05 passed 7/8; the remaining script selector waited too little for dialog closing. A wait for the closed dialog is added before opening it again; the complete script will be rerun in one browser.


- 独立安全评审候选92ad44d3发现两项P2，已集中修复：角色影响预览/保存仅返回人数，成员明细须同时有members.read和assignments.read；平台审计包含source=platform的租户治理，排除租户自主治理和业务事件。新增两条race回归通过，分别撤去修复的变异均被对应断言检出，证据/private/tmp/starter-identity-review-mutations。
- 发布包新增实际生产Go依赖清单和LICENSE/NOTICE/版权原文保留（57模块），由readonly go list实际闭包生成，缺许可/替换模块拒绝；不新增工具依赖。清单无本机缓存路径。发布manifest自动计入两文件。
- 浏览器第07轮完整8/8通过、无pageerror、1440/390无横向溢出，证据/private/tmp/starter-identity-ui-development-07。连续停启失败由确认框关闭/前次请求未完成导致；等待确认框隐藏且按钮可用后再填下一次原因，未降低产品保护。仍为本地1248开发证据，待最终冻结新库重跑。
- 生成开发验收三种形状均28/28、14/14、12/12。owner/read/role变异均被检出，但旧role汇总器要求固定28全部通过，与新模型撤权断言冲突；改为强制检出独立“无角色读取”和“分配撤销”，不改任何验收用例或数量，待完整重跑。

### 2026-12-10：scope 与最终预览补充（开发中）

- 用户同意默认 scope 改为 openid/profile/email；Keycloak 普通 refresh 不需要 offline_access。事实核实：ZITADEL OP 库要求 offline_access，此前无端点轮换 fixture 已显式申请，不能声称默认 scope 下也可续期。分别验证默认 scope 缺失提示/到期拒绝与额外 scope 下的实际 token 轮换/旧 token 失效；不自研或篡改库的签发规则。
- 无端点 provider 测试/保存页解释 discovery/JWKS 不能证明 refresh 获取、额外 scope/参数及实际登录核实要求；首次实际登录后立即显示不可续期提示。Self 仅增加非敏感 externalSession 投影，无 schema/权限变化。
- 25a2dfb5 预览已转为开发排错状态，不再作为最终冻结证据。新候选将重新构建、新临时库及新自有 Keycloak 实例，跑完整九流程；就绪后按精确 PID/完整容器和网络 ID + owner 标签清理旧 25 资源。保留独立演示人员未登录、provider 启用。
- 本机固定验收限制：verify.sh 的 EPOCHREALTIME 来自 upstream d170981c9，不改入口、不安装 Bash。按子清单分别运行；Linux /proc、flock、GNU du -sb、非法 UTF-8 文件名、默认 Chromium1228 等本地不覆盖，交 Linux CI。共享 node_modules 不安装/修改，构建用 Vite native config loader；本机浏览器证据使用缓存 Chromium1248，CI 使用仓库锁定1228。
- 25 候选已有 Go race（受限监听包另行批准运行）、PG17.6 全包及独立 snapshot 变异通过，生成三模块各28/14/12与精确重放通过。完整依赖树 moderate 为既有开发依赖 glob7.2.3（eslint→file-entry-cache→flat-cache→rimraf→glob，GHSA-c6wh-w8c3-cv3g），本 PR package/lockfile 未变；生产依赖 audit 零漏洞。新候选须重新验收，不把历史结果冒充最终结果。

- 后续用户确认覆盖前述统一最小默认值：省略 scopes 时按 discovery 能力推荐，有 introspection 用 openid/profile/email，无则加 offline_access；显式管理员列表不覆盖，回执绑定最终列表。无端点实际登录同事务记录 provider 最近续期观察+审计，列表/详情对缺失明显提示，连接变更/启用重置。追加0013两列，0012字节不变；新增观察不参与授权、不改变配置版本。验收补充 AC13/AC26：能力默认、显式覆盖、真实轮换、缺失即时提示/平台状态/审计、变更重置均验证。

- 开发复现已通过：受影响 OIDC/identityadmin/migrate race；补充 OIDC 回归（观察审计失败使登录、绑定和会话全部回滚，名称保留/连接变更重置、配置版本稳定、实际 token 轮换）通过；frontend lint 与52项state通过。独立增量安全复核无新增阻断项。下一步固定候选，完整子检查及新预览九流程结果记 PR，不移动验证中的候选。

- c476bbe7固定验收结果：完整verify-backend通过（format/vet/全race/e2e-tag/build）；前端52state/lint/native build通过；PG17.6全race与双连接snapshot变异通过（/private/tmp/starter-identity-pg-9zcdhw8j），自有资源已清理；生成三模块各28/14/12及owner/read/role有效receipt变异均通过（/private/tmp/starter-identity-generated-evidence-c476bbe7）。独立最终安全源码评审无阻断，涵盖0013及此前P2修复。
- c476bbe7新库/新Keycloak冻结预览首轮8/9：真实外部登录、裸账号、显式加入已成功，第九组测试导航定位同时命中首页与侧栏两个合法链接。仅修浏览器脚本为限定业务区域，并每次新建自有realm下未登录人员，避免复跑时既有账号破坏JIT前置条件；不改运行时/前端产品/数据库。新SHA只重跑受影响lint/九流程；PG/生成/后端结果保留为相同运行源码的c476证据，明确来源SHA。预览会按新SHA重建，明确复用本次新库与Keycloak，旧25资源待新预览成功后清理。PR #41保持draft，全部规定结果与本地限制写正文。

### PR #41 CI 修复批次（2026-12-10，进行中）

- 纳入同一修复提交：app/frontend、keycloak、admin-boundary、members、provisioning、attachments、customers、generated/workorders、preview-manager、delivery、strict-tls、module-quality、fresh-runtime、fresh-retention、fresh-oidc、default-shape、fresh-verify，共 17 个失败 job（run 48535380338）。生成固定验收在该 run 已通过，不能以删除/弱化断言换绿。
- 本机以现有 release 构建脚本在私有源快照生成 linux/amd64 制品（仅构建调用适配 native Vite loader/macOS CA 文件路径），使用实际 Dockerfile、runtime-grants.sql、host networking/read-only/UID65532/资源限制与独占 PG17.6 复现容器退出：退出码1，固定错误为 offline schema check failed。源码确认 starterd/role.go 仍查询 0012 已删除的旧身份表；修复当前表的权限检查，增加列级授权拒绝与实际部署 grants 正控。
- 复现资源已按 docker-owner.json 精确 ID 和 starter.identity-ci-owner 标签清理两个容器、网络与唯一镜像 tag；不 prune。原始日志只在 /private/tmp/starter-identity-ci-repro/（0700），container.env为0600，不发布 DSN/密码。
- 原有多个 spec/fixture 已改为新模型，并非全部仍用旧计划；逐项检查实际问题。当前发现登录 helper 的重定向正则过早通过、独立 case 错误依赖前例 adminHeaders、operator 登录 helper 错误要求业务页面。保留授权/越权/撤权语义。
- 本批次涉及运行时安全检查，按严格验收；受影响检查先最小复现，收敛后固定新 SHA，按既有 macOS 限制逐子检查记录；Linux /proc、flock、GNU du 的完整 runner 与下游生命周期由 CI 覆盖。生产代码变化后重建冻结预览。

- 确认产品缺陷：共享 CRUD 仍读取已移除的 /me.memberships；客户/附件仍读取旧 capabilities 模块布尔字段。后端列表可返回200而页面显示无权/未启用。改为仅使用 v4 spaces 与 enabledModules；全局检索生产前端无旧读取，删除未使用的旧成员上限/Manager/profile文案。内部 principal 是从当前 account UUID 派生的业务 subject 适配，并非旧 /me.principal。
- 漏测说明：identity-journey 第九组只检项目入口/标题，且先遇到重复链接定位失败，冻结8/9未完成该组；标题在拒绝内容之前已渲染，不能证明列表可用。新断言先证未授模块入口隐藏/API403，再显式授四模块 own read，逐一检查列表200、空数据/空状态与无拒绝提示。新 SHA 必须重建冻结预览，不沿用旧8/9结论。
- 原有8组真实浏览器用例本地私有诊断（非Linux完整runner）由14失败/16通过收敛至2失败/33通过；剩余为菜单关闭动画与下一菜单定位竞态、分配保存尚未完成即断言撤权。等待真实交互完成，不删除下载字节/撤权断言；继续最小复验。Linux/proc/flock/tmpfs生命周期不改。
- default-shape 的 qualitytasks、fresh-runtime 的 stocktasks 仍有旧 access API/previewHash/UI步骤，改为当前 role-preview/roles 与版本机制。原 profile 可委派但自身无业务权的 fixture 不符合新唯一授予规则：拆出受益人的窄 read/命令角色，操作者显式仅 own read/命令，仍验证列表为空、他人记录404、创建403，不授 tenant 数据。生成器没有输出 e2e spec/fixture，此次修复受影响的安装验收 fixture；同步 starterd 配置快照与 installer 精确 hash。

- Keycloak client PUT实际返回204；trusted helper只在调用方明确expectedStatus=204+expectEmpty时接受空正文，默认精确200/JSON，未声明204、带内容长度204、意外503、非法JSON、重定向均拒绝。TLS既有401/403/503负控显式声明状态，不减少断言。最小Node回归1/1通过；公开日志拒绝新旧外部Cookie名1/1通过。
- 全局脚本扫描找到preview integration/migrations/TLS lifecycle遗留access/bindings，改为先证明平台无成员权限403，再普通API显式指派operator所有者、按member/assignment版本撤reader分配；保留refresh/backup/recover后撤权不复活。
- OIDC spec/strict-seed错误Cookie名starter_session改为实际starter_oidc（生产__Host-前缀）；保护标志、退出后旧Cookie401、无效外部Cookie加有效本地token仍401均保留，日志保护新旧名字。mixed用例原本退出后复用已撤本地token，改为先证旧token401，再新建密码会话同权对比；服务端删除另有RealOP并发logout行数为0断言。
- 产品缺陷另列：我的账号完成外部关联后移除link=ready触发view epoch重建，成功notice丢失，me引用旧快照仍显示未关联。改为me计算最新context、成功刷新并通过仅展示用router history state保留按账号限定的提示；绑定安全仍由双重证明及后端complete执行。oidc spec覆盖新快照/成功提示/刷新不重放complete，最终预览须新SHA重建。
- 诊断Keycloak每次独占创建，测试总脚本finally从descriptor.json读取调用destroyDevIdP，已完成实例均精确删除。最新五项中前四通过，第五安全断言和关联UI均通过，末尾私有适配器漏传access状态路径，补齐后复验；不混称Linux完整runner通过。最终汇报列全部运行资源与清理证明。

- 扩大诊断共98项：74通过；其中4项fresh-application误用普通dev fixture（缺shell人员/stocktasks），不作产品结论；13项product-experience暴露旧登录等待/私有适配器未传密码，改用公共新模型signIn；其余旧成员标题、租户chooser、owner标识以及附件菜单切换适配。修复后最小复验25项通过、附件只读另1项通过；OIDC五项完整通过。纯mock外来租户测试仍证明无foreign请求，并新增正向alpha列表请求；不兼容capabilities测试发现enabledModules元素未校验的产品边界缺口，修复严格字符串/格式/去重，负控通过。
- 原有角色导航单测仅保留明确伪造旧memberships/managedTenants的负控，其余fixture删去旧结构；生产前端全局无旧结构访问。52state与lint通过。独立增量源码复核无阻断（未代替浏览器/容器/最终SHA验收）。
- 本修复批次将固定为单一候选提交；后续测试证据/资源清单与最终SHA记现有PR，避免验证期间改动候选。新候选需新库、新Keycloak、四模块列表与九流程预览；CI未绿前保持draft。

### run 48551692146 收敛批次（开发中）

- 仓库所有者XUJiahua已于2026-12-10T11:45:48Z亲手标记PR为ready，用户确认保持，不再改draft。候选e728ecd2已推送；本批次等该run结束，集中修复后仅一次提交推送。
- 生产容器已能启动，但runtime.starterReady对客户/附件错误要求物理DELETE，实际runtime-grants有意只给SELECT/INSERT/UPDATE（软删除），因此readyz503。CI strict-tls/default-shape artifact与preview-manager日志明确同因；不归因于CA/网络，也不放宽probe精确200/类型/制品身份检查。不增加SQL授权/迁移/依赖，修正产品的必需操作集合。生产交付约定同步。
- 扩充现有真实PG runtime-role回归：实际部署SQL正控下GET readyz200；逐项撤identity audit/business audit/customer/attachment INSERT，readyz503但health200，恢复后200。修复前该新增断言真实失败（503而非200），修复后通过；在私有源副本跳过必需权限拒绝的变异被200而非503断言检出。每次独占PG按完整ID+owner标签finally清理，证据/private/tmp/starter-identity-ci-repro/pg-runtime-ready-readiness-{before,after,mutant}.log。
- frontend公开result仅定位owner CRUD首例，原始失败断言未发布；本机旧例慢动画重复3/3通过，不能声称重现了CI断言。补真实POST/PATCH200、对话框完全关闭、旧菜单消失后再操作，不降低CRUD/越权/跨租户/撤销断言。三例全套慢动画重复9/9通过，仍须新CI验证。
- 操作偏差：诊断Vite一次未设cacheDir，写入共享node_modules/.vite优化缓存；未安装或修改包内容。已按PID/命令/cwd停止该进程，改为/private/tmp/starter-identity-ci-repro/vite-cache后单独启动。共享缓存不删除，避免影响其他worktree；后续冻结预览显式使用私有cacheDir。
- 本批次scope：产品就绪权限检查、现有PG正负控与浏览器顺序；排除业务授权/DDL/schema/密钥默认值/依赖变更。继续沿设计AC17/24/26/31及原权限矩阵，schema无变化。验证：受影响Go/PG回归与变异、原app浏览器最小复验、现有release/Docker精确readyz与health；最终新SHA/新库/新Keycloak九流程、独立增量review以及完整LinuxCI。

- 用户追加A/B/C：[复盘](starter-identity-tenancy-retro.md)及索引；退役守卫覆盖源码/测试并接现有verify-backend（含format-only），白名单仅两处历史SQL目录，设计清单不作为生产源码；Cookie名与EncryptionKeyBytes以identitystore/contract.go为唯一来源，Go/浏览器/fixture引用；testing.md汇总macOS限制，AGENTS只加一行链接。后续Linux lane入口、脚本ts-check/tsc/lint、CI脱敏失败摘要列独立待办，不在本PR安装依赖。

- 本轮最终9个job失败（含fresh-verify），17个通过；集中readyz、frontend与A/B/C后再推送。退役guard 3/3（含私有fixture真实CLI退出1）、Cookie日志与trusted helper2/2、52state/lint、module-install2/2通过；迁移提取负控排除同次重建表后migrate race通过，其他受影响Go包通过。独立A/B/C增量review无阻断，值/权限/历史SQL/依赖未变；词法guard不替代源码评审。候选提交后再记录固定SHA运行证据于PR；产品就绪改动要求新库/新Keycloak重建冻结预览。

### run 48576871509 修复批次（开发中）

- c36f9902已推送，生产ready修复已使delivery/strict-TLS等越过原失败。provisioning与fresh-oidc在Playwright系统依赖apt字体包缺失时失败，零用例执行，按用户指示不改代码；全run结束后仅一次rerun --failed，仍同因则记录基础设施未通过。
- preview-manager全表比较失败实际是测试窗口内登录：preview.integration取baseline后才启动preview-browser；后者POST /api/base/login，passwordauth.Login事务新增starter_sessions及session.login审计。将baseline移到draft-ready屏障之后、manager.refresh之前；屏障验证恰好1次登录、0次业务写。全部表继续比较，refresh/recover/reset旧库连续性断言不减少。
- PG角色测试真实干净源复现frontend not embedded（仅README占位），本地带DSN专项先前已执行但忽略的release资产掩盖了失败；普通backend无DSN不算该专项证据。测试配置单独关闭静态UI，保留真实ready/health与实际grant正负控，不跳过PG测试；复盘补条。
- 本批新增两处产品修复：登录后保留合法 `/starter?tenant=…` 首页跳转，角色列表恢复具名、可聚焦的滚动区域。授权、DDL、依赖无变化；最终固定 SHA 后须用新库、新 Keycloak 重建冻结预览。
- fresh-runtime 原始 stocktasks 用例已在真实下游源及生产 UI 的本机诊断中复现：登录丢失首页 query，双租户账号没有当前空间，业务导航不可见。修复后原例 1/1 通过，仍检查 own 列表为空、他人记录 404、创建 403、显式授权、旧版本 409 与只读写入 403。app 首例补充该首页跳转断言。
- module-quality 六处失败逐项本机复现并修复，6/6 通过；qualitytasks 隐藏详情例复现至旧“当前租户”选择器，改为“当前空间”并在切换后显式进入模块，验证 beta 列表真实 200/空数组而非首页空状态，原例 1/1 通过。这些私有本机适配结果不冒充完整 Linux lane。fresh-verify 的工单失败尚未在 Linux 复现，不能仅凭推测归因。
- 用户批准推送前本机 Linux 门槛：独占带 owner 标签的 Ubuntu 26.04 容器，只挂载干净工作树快照，在容器内安装匹配 CI 的工具链并运行隔离 Docker daemon。至少完整执行 postgres、fresh-postgres、preview-manager、fresh-runtime、fresh-verify、default-shape、module-quality，并回归 delivery、strict-tls、frontend；先 Linux 基线复现，再修复验收，一次合并提交推送。命令和架构差异记 testing.md，宿主不安装软件、不改共享依赖。
- 已按要求尝试一次 `gh run rerun 48576871509 --repo XUJiahua/starter --failed`，GitHub 返回需要仓库管理员权限；未改认证配置或反复重试。apt 字体包失败仍属基础设施，待有权限的管理员重跑。
- Linux 干净 c36 基线已逐一确认：PG 角色测试无嵌入时真实报错，替换测试配置后相同 Go race 最小回归通过；原 preview integration 的 deepEqual 只差会话与身份审计两表，保留原始失败及清理结果。全量 lane 尚待新候选执行，不能将预期失败计为产品验收通过。
- Linux 工具链为 Go1.26.10、Node24.22.0、pnpm10.34.8、Python3.14.4，安装仓库锁定 Chromium/headless-shell1228；无宿主1248覆写。独立 ARM64 runner 内执行实际 AMD64 release ELF 的控制通过；私有 cgroup 嵌套修正后实测内层128MiB/1核/128 PID限制生效，控制资源已清理。与AMD64托管runner的架构差异明确披露。
- fresh-verify 的原工单首例，在按原流程重新生成、固定28/14/12与pack通过的 c36 Linux 下游上最小复现为1/1通过（无重试），尚不能说明原CI失败断言的根因；最终必须执行干净解包下游的完整verify.sh和receipt检查。
- 仅替换两份快照测试脚本、继续使用同一 c36 原样生产制品的 Linux preview integration 已完整通过：10组控制（含刷新、崩溃恢复、备份恢复、失败证据、删除worktree恢复、重置与TTL），cleanup成功；所有表继续比较。两处已确认问题均完成旧版失败/修复通过的容器最小验证。按交付契约先固定本地干净候选供十个lane验收，全部通过前不推送；最终命令和结果统一记PR，不把最小复现替代完整lane。

- b18本机Linux第一批完整通过：postgres（含快照变异）、release精确重放、fresh-prepare 28/14/12及pack、fresh-postgres全量race、preview-manager全部生命周期。delivery首次在tmpfs pnpm下载ECONNRESET，独立相同锁文件安装通过后原命令重跑，真实生产/备份恢复及源库和恢复库浏览器均通过。strict-tls因本地vfs双浏览器复制消耗宿主磁盘而主动取消，既有cleanup成功，不计用例通过；只在本任务容器内改用经验证的fuse-overlayfs并补文档，再固定候选运行完整lane。Go/npm依赖与产品源码未因该环境调整改变。

### 9078 独立评审后六项修复（2026-12-11，开发中）

- 范围仅六项：拒绝新旧密码相同；当前密码复验错误400且保留会话/表单；外部未验证邮箱不作目录搜索匹配并标记；平台恢复停用成员的角色审计；无DSN明确列PG未运行；退役守卫别名负控。其余P2仅私有follow-up草稿，不改产品。
- AC32：临时/正式改密复用当前密码均400+password_unchanged，未修改凭据/会话；前端就地提示。AC33：改密/关联复验错误400+invalid_current_password，正式会话/me200、无登录跳转、保留输入；真正会话失效仍401。
- AC34：最新外部快照邮箱未验证（含缺失验证声明）不参与平台/租户账号目录邮箱匹配，显示名仍可搜到且展示未验证；已验证和本地资料搜索保持。AC35：平台指派停用成员所有者时，审计记录恢复的自定义角色ID/名称，审计失败整笔回滚。
- AC36：未设PG DSN时入口列出未运行PG专项，已设不输出该提示，CI执行不变。AC37：别名/解构/括号旧能力读取被守卫拒绝，真实私有fixture负控退出1。
- 权限矩阵沿既定设计不变：本人本地凭据可改密；mixed正式本地会话双重证明关联；accounts.search+members.read/manage查租户目录；platform.accounts.read查全站；platform.tenants.assignOwner显式指派。schema无DDL/迁移/依赖变化，仅邮箱验证展示投影与审计JSON扩展。
- 按用户短循环覆盖默认全量本地流程：开发仅受影响Go race包、guard Node回归/别名变异、shell语法/PG提示正负控、frontend state/lint和单个provisioning/OIDC浏览器spec；不搭Linux复刻。一次提交推送后以最终HEAD完整CI验收；绿后新库/新Keycloak冻结预览，清理9078旧预览。

- 本轮最小验证：passwordauth/identityhttp/identityadmin/oidcauth四包race通过；新增email true/false/缺失专项及恢复角色审计/回滚专项race通过；同密码保护Go overlay变异被临时密码复用断言检出（预期失败）；guard4/4含真实CLI别名负控、PG提示无/有DSN正负控2/2、bash -n、frontend lint与52state通过。
- 原有provisioning首例和真实Keycloak关联原例各1/1通过，覆盖首登/正式同密码拒绝、错密码留在原页/保留输入、正式/me200和继续成功关联。使用仓库锁定Playwright解析，本机显式1248；私有macOS最小适配首轮OIDC漏注册动态callback，补用现有configureOwnedProvider后原例通过，非产品缺陷。两轮独占进程/Keycloak已精确核对清理；无共享node_modules写入。
- 独立增量源码评审指出的守卫多段/optional别名与直接解构遗漏已补负控；Self邮箱与验证标记合并单SQL，二次只读复核无新增阻断。Go/前端依赖与迁移均无改动。其余P2草稿仅存/private/tmp/starter-identity-review-9078ad89/followup-issue.md（0600），未建GitHub issue。CI/最终新预览结果随后记现有PR，不在验证中移动候选。

- runtime身份/成员HTTP最小回归最初因目录字段白名单仍固定4项失败；更新为原4项+emailUnverified验证标记的完整5项，继续禁止额外披露字段，重跑通过。新增只读查询投影不写schema。最终提交前私有凭据diff比对、diff --check、受影响JS/shell语法通过。

### 合入已合并的PR #42（2026-12-11）

- d38febb6完整CI run48690220309已结束：25 job通过，attachments首例失败（其余5例通过），starter-gate随之失败，docs跳过。原始断言未在公开artifact中输出，不能猜根因。本机原附件spec6/6与150ms慢交互首例1/1均通过；用户确认无法复现则不改附件代码。
- 按用户指令merge upstream/main的6532b641（PR#42），不rebase/force。唯一冲突evidence.mjs保留当前统一契约的新旧/Secure Cookie拒绝，保留#42严格secretValues、containsEvidenceSecret和publicFailureText；publicFailureText预截断检查、白名单、fail-closed与main字节一致。服务日志通过共享拒绝函数；新增测试从统一契约取Cookie名，原拒绝断言扩展至四种，不给退役守卫开白名单。
- 仅合并接线/测试契约适配，不改产品/依赖/schema/附件断言。合并前相同私有真实TMPDIR下ci-suite-evidence20/20；合并后跑全套该Node回归、ci-lanes/受影响guard与日志保护最小例。随后一次推送；新run公开starter-ci-failure/v1后按摘要诊断，不搭本地Linux复刻；冻结预览仍等CI全绿后重建。

- 合并最小验证：ci-suite-evidence31/31；日志拒绝当前/退役Cookie、secret名识别、trusted HTTP定向3/3；退役guard4/4；Node语法/diff通过。ci-lanes完整本地尝试6/7通过，唯一失败为已知macOS无法创建非法UTF-8文件名（EILSEQ），不改/跳过CI安全测试，交新LinuxCI。独立合并源码复核确认publicFailureText/strict secretValues未弱化；测试适配中错误展开参数被回归与评审检出，改为逐名循环后31/31。
