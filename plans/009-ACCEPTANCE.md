# 009 验收证据规则与独立编号

这是验收索引与判定要求，不是通过报告。M0账本的32项NOT VERIFIED是初始历史状态；
最终交付须另附当前候选完整SHA/SourceHash/Build/run/命令exit/原始摘要hash，逐项
给出 VERIFIED、FAILED 或 UNCOVERED。旧Source通过不能转为新Source通过；
环境准备失败且未进入case的attempt不进入已执行case分母，仍必须留证。

| 编号 | 必须独立给出的当前候选证据 |
| --- | --- |
| TN01 | origin/main漂移、来源405d6e54、隔离工作树、官方Go校验/Node/pnpm、许可与原23文件/补丁receipt |
| TN02 | advanced-check正例及未知/重复/冲突/路由/依赖/secret/worker/预算拒绝 |
| TN03 | 默认关闭无新增入口/worker/IdP/secret依赖，原app suite正常 |
| TN04 | 启用缺参、冲突authority/不安全URL失败且未半初始化，关闭路径可启动 |
| TN05 | 基础库追加迁移+新安装、历史SQL/checksum、独立PG最小grants与严格catalog反例 |
| TN06 | 真UI创建/批准材料及membership/read-only/tenant/owner/未知字段拒绝 |
| TN07 | 独立CLI注册/真WSS，未批准/重放/错site/错tenant/撤销凭据拒绝 |
| TN08 | 两边缘出站WSS、逐接口/地址/端口probe、公侧不可直连私网但网关可达 |
| TN09 | rotate/revoke关闭旧通道/实际WS-SSE stop时间，旧重连401，新generation不被旧取消杀死 |
| TN10 | 当前有效设备凭据不能进入人类API；机器提示头不构造Principal/tenant |
| TN11 | 三资源CRUD、scope-before-page、parent+child、version、审计回滚、单Decision响应 |
| TN12 | connect独立于read/manage，主线逐key角色与实时启用成员门槛，无旧membership范围兼容；platform/外部role不绕过 |
| TN13 | launch单次/短期/session/tenant/app/host绑定，过期/重放/host交换拒绝 |
| TN14 | control/gateway/edge cookie及flow名隔离、保留边缘SSO、上游保留名拒绝、无secret普通报告 |
| TN15 | 真WSS方法/body/query/status/header/32MiB上传；接收过一次的写断线不重放 |
| TN16 | 双边缘各WS/SSE >=35s真实增量；取消与Close不遗留owned worker/连接 |
| TN17 | 本地ACL/DNS pinning/rebind/metadata/TLS-SNI/恶意Host-Forwarded-URL分别拒绝 |
| TN18 | 中控真实Keycloak、精确binding/live account/local role，unbound/disabled/IdP故障不回退 |
| TN19 | 独立edge client/public callback/不同local subject/业务写；control connect不授edge业务权 |
| TN20 | 两端Origin/CSRF、host-only cookie、可信public base且token不共享 |
| TN21 | role/member/account/logout/expiry各独立fresh case，新请求拒绝与原WS/SSE <=10s实际停止 |
| TN22 | DB/IdP故障原流 <=10s停止、无晚回复复活、恢复只允许新请求 |
| TN23 | 真NIC断网、Agent/中控PID1重启、双target标识、保留代次及无写重放 |
| TN24 | 在线与目标可达分离、有限probe/codes/requestID，不暴露敏感URL/token |
| TN25 | Ready/Drain/Close真实join、真实controller stop exit/流关闭、默认off保留拓扑/旧入口404 |
| TN26 | 冻结8/16active+16pending/2s、1MiB/stream、256/512MiB、384worker、p95added100ms；恶意帧/慢读/32MiB/饱和/双edge progress |
| TN27 | 真UI列表/只读详情/注册轮换撤销/launch/probe/未知响应恢复及独立动作权限 |
| TN28 | 1440/1280/390/320、长标签、keyboard/forced-colors/focus/44px/版权；中文范围，不冒称008双语 |
| TN29 | release含独立starteredge/version/commit/hash、正常CA配置示例/许可，完整本地演示不需CI私钥 |
| TN30 | 独立2PG dump/restore当前完整表清单/逐表摘要（本基线30项），实际CLI quarantine与新opaque session，独立批准撤权、min-app新注册/WSSHTTP、升级/关闭/清理 |
| TN31 | 同Source完整verify、显式PG/race/snapshot mutant、nested race/vet、KC/strictTLS、原28+14、delivery/fresh/evolution/dependencies、新tunnel/restore硬门禁 |
| TN32 | advanced安装/启用/授权/停用可照做、普通源码Draft PR、所有required CI双事件、独立Standards/Spec与实际视觉；Ready由父复核 |

## 分母和分类

既有frontend-integration保留27个身份；生成固定28与独立14角色验收不改分母。
当前按MI16–23拆为核心`tunnel`11项（本地会话）与`tunnel-oidc`9项（真实Keycloak）；原13行为保留，readonly中的边缘身份断言单列，另加6项本地撤权。历史13身份/结果保持原Source，不重命名转授；
独立whole-PG restore与minimum grants各有自己的命令/分母，不替代两套20项。
受控OIDC或loopback协议只能支持相应层；Keycloak/bridge与容量必须用其真实case。
网络、DB与IdP不是同一原子事务；撤权窗口以实际计时给出。采样Go goroutine不等于
连续高水，384结论须同时引用静态有限生命周期/真实join回归和实际采样。

## 收敛命令

所有本地门禁使用任务独立Go1.27.2、Node24、pnpm10.34.8/cache/state/tmpfs；
PG命令显式读取私有race DSN，不能把未设DSN的SQLite结果记为PG。
全部浏览器/Dataset/Process由既有Environment管理；新tunnel只用独立有界bridge。
同一宿主的baseline浏览器门禁与网络create/connect/disconnect/cleanup实验串行，
保留原ERR_NETWORK_CHANGED红例，不通过放宽重试或deadline处理。

- `bash scripts/verify.sh`（独立冻结checkout）
- `go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev`（server，显式PG）
- `python3 scripts/verify-snapshot-mutant.py --out /absolute/new-private-report`
- `go test -race -count=1 ./...` 与 `go vet ./...`（嵌套remotedialer，串行）
- `node scripts/test-e2e.mjs --suite oidc --source FULL_SHA`
- `node scripts/test-e2e.mjs --suite oidc-embedded --artifact /absolute/release/manifest.json`
- `python3 scripts/verify-tunnel-grants.py --out /absolute/new-private-report`
- `node scripts/verify-tunnel-restore.mjs --artifact /absolute/release/manifest.json`
- `node scripts/test-e2e.mjs --suite tunnel --artifact /absolute/release/manifest.json`
- `node scripts/test-e2e.mjs --suite tunnel-oidc --artifact /absolute/release/manifest.json`
- `python3 scripts/verify-delivery.py`（STARTER_RELEASE_DIR为同Source制品）
- `python3 scripts/verify-fresh-application.py --out /absolute/new-private-fixture`
- `python3 scripts/verify-fresh-runtime.py --fixture /absolute/the-owned-fixture`
- `python3 scripts/verify-evolution.py --target-commit FULL_SHA`
- `python3 scripts/verify-dependencies.py --report-dir /absolute/new-private-report`

最终报告与PR列出实际命令、exit、CI链接、Source/Build和每个未覆盖项；不得从
单个run绿推完整rollup。失败/清理、历史/当前Source、baseline/真实内网各自区分。

### 2026-12-12 主线身份适配裁定

MI01–MI09见DECISIONS。TN21/TN22的本地账号/租户/成员/角色/提供方停用、退出与租约截止
继续要求原及时撤权；远端 IdP 变更按实际 sessionCheckMode 分别验证。introspection
前提明确时验证实时远端撤权；refresh-only 验证短 TTL 到期续期、未知/失败拒绝，不伪造
所有提供方远端10秒保证。TN30不再使用旧JWT换钥或固定29表，保留实际全表 keyset/digest、
所有新身份信任表清理与 provider secret 可解密性。旧 Source 证据保持原属，当前集成尚未验收。
