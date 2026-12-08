# 架构与边界

生产入口 server/cmd/starterd，本地 server/cmd/starterdev；internal/starter/runtime 组合服务、认证和 HTTP。没有 initialize/global/系统服务聚合器，离线 starterctl/startergen/starterverify 不作为 HTTP 工具暴露。栈和上游 Go module 名称不变。

五个身份概念：UUID 账号、可读 ID 租户、成员、角色（权限→范围）、分配。平台内置平台管理员，租户内置所有者和自定义角色；账号与租户在线创建，只有空库第一位平台管理员离线 init。详见 [身份设计](identity-design.md)。

identitystore 持久化和统一锁；identityadmin 实现授权/生命周期保护/事务审计；passwordauth 验证密码和 opaque 会话；oidcauth/providers/oidcclient/oidchttp 组合成熟 OIDC/OAuth 库、在线 provider、加密及 SSRF 策略；identityhttp 是严格 DTO/Origin/会话边界。业务只接受 context，经 identity.FromContext 读 Principal，构造注入 DB，不依赖 HTTP claims、global 或生成工具。

身份仅来自已验证会话及实时启用账号。精确 issuer/sub 默认 JIT 裸账号，不按 email/username 绑定，不信任外部角色，外部 Cookie 无效时不回退本地 header。provider 有 introspection 逐请求检查，无端点用已验证 ID token + 默认 15 分钟短会话 + refresh；失效边界与代价见 [OIDC](oidc.md)。

租户参数仅选资源；数据库实时验证启用账号、租户、成员、启用角色和分配，平台不隐式绕过。每键多角色取并集，再与动作 requiredKeys 的范围取交集。AuthorizeAll 一条 SQL 读取全部依赖，同一 Decision 约束前读、写入和返回。无成员上限、Manager、profile、generation 或 active-role。

| 范围 | 读取 | 写入 |
| --- | --- | --- |
| 无 | 拒绝 | 拒绝 |
| own | 当前 subject 所有记录 | 新建自己的，更新/删除自己的 |
| tenant | 当前租户所有记录 | 新建自己的，更新/删除当前租户记录 |

tenant/owner 条件在分页前生效，无权限 403，范围外单条 404，列表空数据为 []。DTO 拒绝未知/重复字段及尾随 JSON；owner/tenant/ID 由服务赋值，更新/删除检查 version。记录写前统一 UTC 微秒精度，owner 展示与后续读取一致。业务写入和审计同事务，审计故障回滚，不存 token 或正文。

治理写入使用 settings 单例锁（PG FOR UPDATE、SQLite BEGIN IMMEDIATE），锁内重读授权、检查版本、可授完整矩阵和自己的分配保护，保护所有租户至少一位启用所有者及平台至少一位可登录管理员，和审计同事务。平台指派仅显式零角色加入/固定所有者，保留原因和来源；平台管理员只能看平台治理审计，不能直接读租户业务审计。

离线 checksummed 迁移只追加，生产启动只检查不建表/seed。0012 替换旧身份表，已有任意应用数据时拒绝，开发旧库重建；不兼容接管旧模型、不改历史 SQL 字节、不伪造 ledger。业务导入仍须显式 tenant/owner 和哈希证明。详见 [schema](schema-lineage.md)。

撤权下次授权检查生效，已通过检查的并发请求可能完成，无跨 HTTP/DB/IdP 线性 fencing。前端在 web/src/starter/modules 代码声明路由/导航，v4 capabilities 决定展示；隐藏导航不构成授权，epoch/视图保护、未知写入不自动重试仍保留。
