# 可选隧道

本页描述安装与运维步骤。实际使用前须核对当前 Source 的完整验收与审查证据；
不能仅凭本页或历史 Source 的通过结果部署。独立验收状态见
[合同](../../plans/009-starter-tunnel-module.md) 与 [账本](../../plans/009-LEDGER.md)。
高级模块接入流程见 [advanced-modules](advanced-modules.md)。

控制台、应用网关与内网上游是不同边界。公网 Origin/Host 来自 operator allowlist
和已授权/versioned 应用绑定，不能由请求 Forwarded/X-Forwarded-* 选择。
内网上游 HTTPS 使用其固定目标名验证 CA/SNI；公网 HTTP Host 与 Origin 保持应用
的公网地址，让边缘 Starter 的独立 OIDC 回调及 CSRF 校验按部署公网 base 工作。
Cookie 按 hostname 隔离，换端口不构成隔离；中控与应用不能共用 hostname。

## 控制台身份 Cookie profile 的切换

受信任 runtime 的有限 control profile 使用 `__Host-starter_control_oidc` 和
`__Host-starter_control_oidc_flow`（development 去掉 `__Host-`）。边缘 Starter
保留标准 session/flow 名，网关使用独立保留名。profile 不从客户端选择。
标准与控制面分别使用主线固定 Cookie 名，数据库 session/flow 记录同时保存固定
auth_profile。改名 Cookie/flow 不能跨 profile 使用。已知但不属于当前 profile 的
外部 session cookie 返回认证失败，不会回退到有效本地 opaque session。这是对新增保留名的明确拒绝边界。

每次启用/停用 control profile **之前**，操作本部署专用数据库，不操作边缘或其他任务：

1. 停止本部署的所有 HTTP 实例和 worker，确认没有在途授权码交换。
2. 备份并确认使用 operator DSN；用新构建的离线工具执行：

   ```sh
   # STARTER_DATABASE_DSN 由本部署 secret 环境提供；不写在参数或报告。
   starterctl identity-sessions-reset -driver pgsql -ack-stopped
   ```

3. 检查结构化 revokedSessions/revokedFlows/auditId 和 gateway 结果。该命令在同一事务内删除
   所有本地 opaque/password_change/OIDC session、两个 profile 的 pending login/link flow、
   未使用 provider check、隧道 entry 票据与网关 session 并写审计；任一步失败全部回滚。
   不删除外部绑定、账号、本地角色或 membership，不结束 IdP 的全局 SSO。
   设备、凭据与站点数据保留。运行命令前需已离线安装本版本迁移。
4. 再切换 profile 并重启。显式新 SSO 登录/成功回调，以及拒绝跨 profile 的退出请求，
   清理实际存在的 inactive profile session/flow Cookie；旧会话与在途 flow 必须重新登录，不能继续或通过改名恢复。
5. 恢复备份使用下节独立的 `tunnel-restore-reset`，连同设备与注册材料一起失效；不要仅清用户会话后就启用恢复目标。

`-ack-stopped` 是 operator 对停机事实的明确确认，不是进程探测。DB table lock 只能
保护本事务，不能阻止仍运行的旧授权交换在提交后插入会话。工具不会在 HTTP 或
应用启动时自动清表。切换前须按当前 Source 验证隧道管理/网关停启、数据保留与旧入口拒绝。

## 独立 Agent 与发布配置

发布目录含 `starteredge`、`starteredge-version.json`、`SHA256SUMS`、
`tunnel.json`、`tunnel-{control,edge}.example.json`、独立 grants、第三方许可与补丁清单。
Agent 不要求安装中控、数据库或 Vue。先校验整个发布清单，再确认
`starteredge version` 的 revision 与发布 manifest.revision 一致。

1. 按 `tunnel-control.example.json` 修改中控的受信任配置，设置
   `STARTER_TUNNEL_CONFIG=/private/tunnel-control.json`。控制台公网 base 必须等于
   `STARTER_PUBLIC_URL`，应用主机名必须不同且证书正常。设备独立凭据不使用用户 token。
2. 中控采用主线 local/mixed/oidc 身份治理：OIDC 提供方由在线检测及保存流程配置，
   使用与边缘独立的 client、公网 callback、数据库、provider-secret/session vault key。
   JIT 只创建裸账号，租户成员和逐 key 的 own/tenant 角色须显式治理；没有 Manager/profile
   或旧 membership 数据范围兼容。网关只保留可信内部 session hash，不保存原 token。
   按显式离线迁移和 `tunnel-grants.sql` 授权，不扩默认 runtime grants。
3. 每个边缘将 `tunnel-edge.example.json` 复制到本机，修改真实 controlURL、有限
   CIDR/host/ports；HTTPS 目标使用其内网证书名，正常验证 CA/SNI。公网 Host/Origin
   仍保持应用域名。自有 CA 通过 caFile/独立私有信任文件提供，不使用 skipTLS。
4. 创建归属当前部署用户的700目录保存 credentialFile，配置文件不放令牌。
   在中控创建站点、设备、应用，使用“注册 / 轮换”下载一次性材料到私有600文件。
   控制台不可再次读取材料；丢失或响应不明时刷新版本后显式轮换，不重试原注册。

   ```sh
   starteredge register -config /etc/starteredge/edge.json -enrollment-file /private/enrollment.json
   starteredge run -config /etc/starteredge/edge.json
   ```

5. 注册成功后删除一次性文件；运行凭据文件保持600，已有文件不会被自动覆盖。
   轮换后先停旧 Agent、用新材料在新的私有路径注册，再显式更新 credentialFile
   并重启；撤销后的旧代次拒绝重连。Agent 自主出站 WSS，不开放公网入站。
6. 边缘 Starter 使用自己的数据库、OIDC client、准确公网回调/Origin 与精确 issuer/sub
   身份治理。默认 JIT 仅按验证后的精确 issuer/sub 创建裸账号，不授予租户权限；
   中控 connect 不授边缘业务权限，不按 email/username 或外部 role 自动绑定。

`Dockerfile.edge` 可在同一发布目录构建独立 scratch 镜像；私有 CA/配置与凭据由
只读/可写的精确挂载提供。边缘仅需到中控和 IdP 的出站路由；不能用任意 IdP 反代
补足网络前提。所有应用流量由中控解密并转发，部署者须信任中控并按冻结预算验收容量。

## 固定准入预算

声明中的 `pendingRequests:16` 是预准入等待请求名额，`admissionMilliseconds:2000`
是从网关 handler 到达开始的单次绝对截止；不是监听层总 TCP 连接保证，也不能由客户端或
运行配置扩容。保留 global16 已准入请求、edge8 活跃转发流；全局等待、边缘等待、初次
认证与 watcher 后的 live fence 共用截止，不能叠成4秒。满额、超时或取消在拨号前拒绝，
不预读 body，不另建队列 goroutine。拒绝慢 body 时中止读取，避免 HTTP 隐式 drain
留住已退出记账的 handler。停止时取消并 join 等待者；活跃会话继续使用独立授权租约。
这些名额的 header/socket/handler 内存和 workers 纳入原 RSS/worker 预算。
2秒上限不是时延通过线；仍须实测新增HTTP p95<=100ms、双边缘冷启动/长流/上传及饱和。

## 有限资源观测

Unix/Linux Agent 的显式 `run` 命令接收 operator 对本 Agent 进程发送的 SIGUSR1，
输出单条 `status:resources` 的时间与当前 Go goroutine 数；不输出配置、身份、
凭据或栈。仅有一个容量1的合并信号队列与退出时 join 的 status worker，计入
原 worker 预算；register/version 不启动它。非 Unix 平台此信号观测未支持。
中控沿原 observe-token 保护的 metrics 提供 `starter_go_goroutines`。这些数是
采样观测，不能代替 worker/连接 Close 验证或冒称连续峰值。

## 恢复目标的显式信任隔离

先将备份恢复到独立、停机的本部署目标，核 schema/checksum 与完整行摘要，
再操作该目标的 operator DSN。不得启动恢复的中控 HTTP/worker 后才清旧信任。

```sh
# DSN 由目标部署的私有 secret 环境提供；该命令作用于本部署所有租户。
starterctl tunnel-restore-reset -driver pgsql -ack-stopped
```

这与 profile 切换的 `identity-sessions-reset` 是不同命令。恢复命令在同一事务
失效全部本地/password_change/OIDC session、两个 profile 的 login/link flow、
provider check、全部 launch/gateway session、未删除
设备的运行凭据和注册材料，递增设备 generation/version，写三类审计。
只输出行数与审计 ID；任何子步骤、计数溢出或审计失败均回滚。站点、应用、
设备 ID、tenant/owner、目标与启停标记保留；不改 schema/default grants，
不在启动/HTTP 自动执行，不接受 tenant/subject 等容易误解为范围的额外参数。

不再采用本地 JWT 或依赖换签名 key 隔离旧会话。必须保留 provider-secret vault key 的
可解密性；如独立轮换，按主线受控迁移流程重新加密，不能盲换 key 破坏提供方配置。
数据库备份不能推断备份点之后的账号、外部身份、角色和成员撤权；启用前按独立批准的
最新账号/授权计划核对这些状态，不按邮箱或 IdP 角色自动补绑定。恢复命令不结束
IdP 的全局 SSO，也不代替该核对。

核对成功后再配置、启用新中控；旧设备文件不能重连。每个设备须经有独立
credential 权限的用户读取新版本、显式轮换并用新私有路径注册，清理旧材料。
停用模块保留业务表/拓扑；重新启用仍需显式配置、离线 grants 和正常 CA/SNI。
`-ack-stopped` 是停机事实声明，不是进程发现或网络与数据库原子性的保证。

### 独立恢复演练门禁

```sh
node scripts/verify-tunnel-restore.mjs --artifact /absolute/release/manifest.json
```

此门禁沿用 Environment 的原 Dataset 分配、身份核验和 finally 清理，创建两个
全新且独立的 PostgreSQL 容器；不使用 race/minimum 库。先逐表核整库摘要和
迁移 checksum，再执行实际 release `starterctl tunnel-restore-reset`。
恢复 oracle 使用受控签名 OIDC provider 检验标准/中控两种 session、flow 与
可信 handle 的旧值拒绝；它不是新增真实 Keycloak 验收。实际 release starterd
另验证旧 opaque 本地会话401、新批准本地会话200、默认关闭无机器入口且数据
保留；显式重新批准后真 TLS/WSS 注册与 HTTP 访问仍可运行。真实 Keycloak、
两个隔离边缘、容量及完整 required CI 分别报告，不能互相替代。

原始 dump、私有 context、批准清单与日志只留在任务私有目录；普通 CI 制品只
包含白名单结构化摘要。`testExit`、产品断言和逐资源 cleanup 状态独立，不用
清理成功掩盖产品失败。CI 同时保留 push 与 PR 两个事件的必需运行，不主动
取消尚未完成的旧运行。

## 主线身份与撤权时效

人类 API 和网关可信内部引用调用同一 canonical passwordauth/oidcauth 路径，保留
实时账号/提供方状态、introspection 或短会话 refresh/CAS。网关引用的固定外层截止
使用 session 的 absoluteExpiresAt，不把可续期的短 TTL 当成固定会话寿命。
本地账号、租户/成员、角色/分配和 provider 停用以及退出仍按原 live lease 检查及时生效。
支持 introspection 的提供方每次按主线验证；仅 refresh 的提供方可能直到短会话到期
续期时才观察远端撤权，不能对这类远端变更承诺10秒。失败或不确定续期按主线拒绝，
不回退旧身份。正式 Keycloak fixture 的 introspection 前提须由实际配置证明。

本轮基线包含主线0012/0013，隧道原 SQL 字节移到0014，0015显式清除并重建临时
网关信任记录以采用 opaque 会话类型，0016追加固定 OIDC profile 字段。旧身份数据库
不受兼容迁移支持；按主线新 lineage 使用全新可丢弃开发库，不对旧任务数据库自动改写。
