# Starter 账号、租户、角色与 OIDC 设计草案

状态：**C1–C8 已按本次用户修订确认；通用 OIDC 方案 G1 推荐、待确认；尚未实现**。日期：2026-12-10。代码核对基线：`eff01b57f6d4a77cf9a967d0da818e11fb1e15d5`（PR #40），分支 `feat/identity-tenancy-redesign`。

本设计是下一阶段提案，不覆盖现行运行契约。集中放在 `docs/starter/identity-design.md`，便于同时审阅账号、租户与认证边界；现行 [架构](architecture.md)、[成员](members.md)、[角色](roles.md)、[OIDC](oidc.md) 在实施时再一起改写，避免把提案误读为已上线能力。[SQL 草案](identity-schema-draft.sql) 不在迁移目录；[需求与阶段记录](../../aiDoc/memory/business/active/starter-identity-tenancy-redesign.md) 承载状态。

## 1. 范围与事实核对

本阶段交付设计、SQL 草案和需求登记，本地提交后停止。排除实现代码、真实迁移、部署、推送、PR、生产导入和长期服务；用户保留的 18888–18890、28180–28185 端口不使用。沿用用户指定的既有 worktree/分支。后续保留 Go/Gin/GORM、Vue 3/Element Plus 和上游 Go module 名称。

已读取根 `AGENTS.md`、`AGENT.MD` 及 `docs/starter/` 下 README、architecture、operations、members、roles、account-provision、oidc。

| 核对项 | 基线代码证据与结论 |
| --- | --- |
| 开户与临时密码 | `server/internal/starter/accountprovision/provision.go`、`localauth/login.go`：开户是离线计划；登录只暴露 login/captcha，无在线开户/重置/首登强改。拟新增能力，不能复用现有 proof 充当生命周期状态。 |
| 租户 | `server/internal/starter/migrate/sql/0010_access_roles.sql`、`access/models.go`：只有 access namespace，无带显示名的租户实体。 |
| 四重成员条件 | `access/guard.go`、`access/membership.go`、`access/service.go`、`members/service.go`：live account/member、keys、profile、Manager 都参与；0005 先建 Manager，0010 再加 profile/generation。 |
| 平台能力 | `access/catalog.go` 和 `contracts/access/platform-example.json`：仅平台 roles/bindings 读写，不开户、不开租户。`0004_platform_admin.sql` 还留有历史 `starter_platform_admins` 表；它不是当前平台租户旁路，不应将表存在误认为现有功能。 |
| 单管理员限制 | `access/service.go` 的 `writeRole/writeBindings`：不能新增/恢复自己的绑定，不能增加本人所持共享角色的权限。第二人不是所有写入的审批流，而是当前自增业务权的必需交接方式；旧代码允许撤销自己的 binding，新设计按用户约束改为所有自己的分配修改均拒绝。 |
| 停用成员 | `access/models.go`、`access/membership.go`：旧 generation 使原绑定不复活；新需求明确反转为暂停/恢复，不保留兼容分支。 |
| 固定 28 与角色 14 | `acceptance/crud.go`、`acceptance/roles.go`：28 项是数据边界，14 项是独立角色语义；不能把 14 项误当成 Manager/profile 管理测试。 |
| OIDC | `server/internal/starter/externalauth/session.go`、`bindings.go`、`runtime/starter_oidc.go`：已有多issuer、精确绑定、逐请求introspection、实时账号检查和加密access token，无refresh。新设计默认JIT、mixed自助关联，重新关联前先解绑删旧会话，不采用generation。 |
| 通用OIDC事实差距 | `server/internal/starter/externalauth/config.go:143`附近强制introspection URL通过SafeURL，且固定RS256和openid scope。当前不能声称任意OIDC IdP可用；G1拟按能力处理端点、配置claims/scope/认证方式与安全算法，并增加refresh分支，尚未实现。 |
| Keycloak 失效证据 | `web/tests/oidc.spec.js` 的 disabling 用例已有“停用后下一请求拒绝”证据；不能据此声称删除、所有种类 logout 或任意 IdP 都同样即时，也不等于会同步修改本地账号/成员。 |
| 邮箱事实偏差 | `migrate/sql/v2/0001_accounts_postgres.sql` 的 `sys_users` 无 email；`oidc.md` 已说明历史 matching-email 用例实际是同名未绑定拒绝。后续要补真正邮箱碰撞测试。 |

## 2. 五个概念与两层

| 中文名称 | 定义与边界 |
| --- | --- |
| 账号 | 内部仅用UUID的应用访问记录，可有本地凭据或外部身份；登录方式不决定权限。OIDC人员由IdP管理，可先有无成员/角色的裸账号；显示名/邮箱是可空资料快照。username只属于可选本地密码凭据。保留deleted_at墓碑，无在线硬删。 |
| 租户 | 独立业务空间，有不可变 ID、可改显示名与启用状态。ID 用服务端 UUID，显示名不唯一；不从 URL 名字推导成员资格。 |
| 成员 | 账号加入某租户的关系，仅含启用状态和来源；没有数据范围、Manager 或成员上限。 |
| 角色 | 某一层的“权限键 → 范围”集合；同一租户共享角色，不能跨租户引用。无行政/业务角色两套规则。 |
| 分配 | 把角色授给账号；租户分配必须依附成员。多角色逐键取并集，没有 deny、角色继承或 active-role。 |

权限、登录凭据、审计、version 是上述对象的属性/技术记录，不再引入 profile、委派对象、Manager、generation 或 namespace 产品概念。

- 平台层只提供内置“平台管理员”，拥有平台管理权限，无租户业务权限。本期不做自定义平台角色，数据结构可表达固定平台角色。
- 每租户内置不可编辑的“租户所有者”，显式包含本租户全部管理与已安装业务键；可有多位。新增模块须经安装变更显式扩充内置角色矩阵，不使用运行时 `*`。
- “租户管理员”“只读成员”等是可编辑的普通租户角色。默认可提供创建模板，模板不是另一种授权来源；管理员删掉某业务键后也失去授出它的能力。
- 普通成员可以没有任何分配，此时只能看到自己的账号、成员状态和无业务权限提示。
- 账号 ID 是 UUID，业务 owner 仍可用 `gva:<uuid>` 的内部 subject 表达，避免无关地重命名所有业务列；该前缀不代表信任旧 GVA 角色或 token。

### 2.1 权限键与权限矩阵

业务键沿用 `<模块>.<动作>`；平台管理采用独立模块前缀，不能和租户键互换。

| 层 / 模块 | 权限键（本期完整集合） | 范围与依赖 |
| --- | --- | --- |
| 平台账号 | `platform.accounts.read/create/update/resetPassword/manageIdentities` | 仅platform；写依赖read。create/resetPassword仅local/mixed本地凭据；update管Starter启停与本地资料；manageIdentities只提供外部解绑，不手工绑定/转移。 |
| 平台租户 | `platform.tenants.read/create/update/addMember/assignOwner` | 仅platform；写依赖read，create/addMember/assignOwner另依赖platform.accounts.read；addMember仅建零角色成员，assignOwner为固定所有者治理例外。 |
| 平台分配 | `platform.assignments.read/manage` | 仅 `platform`；manage 依赖 read + accounts.read；只分配/撤销内置平台管理员。 |
| 平台审计 | `platform.audit.read` | 仅 `platform`；平台治理与身份事件，不读取租户业务审计正文。 |
| 租户信息 | `tenant.read/update` | 仅 `tenant`；update 依赖 read，update 仅改显示名，平台负责整体启停。 |
| 成员 | `members.read/manage` | 仅 `tenant`；manage 依赖 read；可增、停用、启用、移除，但分配变化还需 assignments.manage。 |
| 租户找人/本地开户 | `accounts.search/create` | 仅tenant；均依赖members.read/manage。search按显示名/邮箱搜索全站账号；create仅local/mixed建本地凭据账号并加入本租户；不管理已有全局账号身份/状态。 |
| 角色 | `roles.read/manage` | 仅 `tenant`；manage 依赖 read；管理键也可以放进自定义角色。 |
| 分配 | `assignments.read/manage` | 仅 `tenant`；read 依赖 members.read + roles.read，manage 再依赖 assignments.read。 |
| 租户审计 | `audit.read` | 仅 `tenant`；本租户治理与业务审计，返回脱敏字段。 |
| 项目 | `projects.read/create/update/delete` | read/update/delete 支持 own/tenant；create 仅 own；update/delete 依赖同模块 read。 |
| 客户 | `customers.read/create/update/delete` | 同上；phone 不能经盲写响应泄漏。 |
| 附件 | `attachments.read/create/update/delete` | 同上；content/download 依赖 read；owner/tenant 由服务赋值。 |
| 工单及后续生成模块 | `workorders.read/create/update/delete`、新增模块声明键 | 同 CRUD 约定；requiredKeys 仍由代码编译声明，禁止动态字符串决定执行检查点。 |

表中斜线表示逐一列出的独立键，例如 `platform.accounts.read`、`platform.accounts.create`，不表示通配符。角色允许保存缺 read 的单键以表达显式矩阵，但能力由 requiredKeys 交集决定；页面提示缺失依赖，不暗中补授权限。

| 主体 | 账号与租户管理 | 成员与角色 | 业务数据 |
| --- | --- | --- | --- |
| 平台管理员，未加入租户 | 查全部账号/裸账号、暂停Starter访问、解绑；local/mixed另可本地开户/重置 | 开租户、零角色加入或指派所有者；不浏览完整租户成员/角色 | 无 |
| 租户所有者 | 搜索全站账号、本地开户（local/mixed）、改租户名 | 本租户全权限，可分配所有者给别人 | 本租户已安装模块完整权限 |
| 自定义租户管理员 | 只按实际键；开户不能接管已有账号 | 同时具备操作键且目标权限不超过本人 | 只按实际矩阵，无头衔加成 |
| 普通成员 | 自己的资料与凭据 | 不具有管理能力，除非明确授出相关键 | 多角色并集与 requiredKeys 交集 |
| 停用账号/成员 | 停用账号不能认证；停用成员不能进入该租户 | 分配保留但不生效 | 无；其他启用租户不因成员停用受影响 |

## 3. 授权判定与保护规则

### 3.1 业务判定

1. 入口先验证本地凭据或 OIDC 会话，再查唯一、启用且未删除的账号，才向 context 写入 Principal；服务仍接受 context，使用 `identity.FromContext`。body/header/query 中的账号、角色、scope 不能成为 Principal。
2. tenant ID 只选择资源。必须同时命中启用租户、启用成员和同租户有效分配、启用角色；平台分配不参与租户查询。账号或租户停用优先拒绝。
3. `E(k) = max(该成员所有有效角色的 k 范围)`；无该键等于 none。没有 membership read/write 上限。own < tenant；platform 与 tenant 不在同一个大小序中。
4. 一次 `AuthorizeAll` SQL 读齐账号、租户、成员、角色与所有 requiredKeys 的同一快照。动作结果为各键范围交集，任一缺失拒绝。一个 Decision 供前读、写入和返回复用，tenant/owner 条件先于分页。
5. own 是“获授权成员本人的记录”，不是把授权人的记录交给别人。授予比较的是范围级别 own ≤ own，不是两人的实际行集合包含；不支持指定第三人 owner 的范围表达式。create 始终写当前租户、当前账号 owner，禁止 body 伪造。
6. 无动作权 403；已获动作权但单资源超范围 404；未登录/无效会话 401；存储/IdP 故障 503。保留 DTO 白名单、严格 JSON、版本冲突 409、事务审计与分页协议。

### 3.2 唯一日常授予规则

所有普通角色创建、编辑、分配都满足：**具备该管理操作的 requiredKeys，且授出的每个键本人拥有、范围不超过本人；不能修改自己的分配。** 管理键不等于代授能力；本人多角色有效并集就是唯一可授边界，不再维护另一张委派上限。

- 创建角色：完整新矩阵 ≤ 本人 E；编辑角色：完整旧矩阵和新矩阵都 ≤ 本人 E，防止低权管理员接管高权角色。分配/撤销：所有 changed 项对应的完整角色矩阵 ≤ 本人 E；未改分配不要求重新覆盖。允许降权操作，但不借此越级管理高权角色。
- 禁止通过角色间接改自己：本人持有该角色分配（包括停用成员下暂停的分配）时，不能修改其矩阵、启停或删除；只改名称/说明可行。可复制为新角色后分配给别人。平台管理员和所有者角色本身不可编辑/停用/删除。
- 分配给自己、撤销自己的分配、改变自己成员启用状态、移除自己均拒绝；普通开户操作不能连带授自己角色。日常所有者已经具有全量权限，不再需要第二人替他增加业务权。其他管理员没有的权力仍须向所有者取得，这是边界，不新增审批流程。
- 恢复成员会恢复其全部分配，必须在事务内检查每个保留角色的完整矩阵 ≤ 操作者 E，且需 assignments.manage；不能用停用/启用绕过授予检查。恢复账号/租户由全局治理执行，属于恢复被冻结权限，不修改分配，页面展示影响摘要并审计。
- 停用/移除别人同样检查其全部角色与成员管理键（移除还需 assignments.manage），不能通过这些入口删除更高权者；没有分配的成员只需 members.manage。停用不改分配，移除删除全部分配。移除后重新加入创建新成员 ID，原分配不会复活。
- 编辑共享角色考虑全部持有人，包括暂停的分配；提交返回影响人数/成员，version 冲突保留草稿。角色矩阵一次替换，不能靠多次局部改动避开完整矩阵检查。
- 人员离职不递归撤销其过去授予别人的权限；这些是本租户持有的分配。审计可追溯，平台/所有者可以清理。否则将重新引入难理解的委派链。

### 3.3 显式治理边界（C1 已确认）

“平台没有租户业务权”与“平台可把自己指派为所有者”意味着不能把日常同层授予规则按字面用于所有治理操作。以下是用户要求能力所必需的**显式例外**，不可暗藏在 Guard 中：

| 入口 | 被持有的权限 / 建立的事实 | 限制 |
| --- | --- | --- |
| `starterctl init` | 操作员建立第一位平台管理员 | 初始化只成功一次；local可建本地账号，oidc从先登录的裸账号UUID选定；无HTTP管理员bootstrap、手工sub绑定或非空平台接管。 |
| 平台页面开租户 | platform.tenants.create 建立租户、内置角色、首位成员与所有者分配 | 完整单事务；必须指定启用账号；没有“先建无所有者租户”中间态。 |
| 平台页面“加入租户” | platform.tenants.addMember 为选定UUID建立零角色成员 | 只创建新成员，不恢复暂停分配/代授自定义角色；目标可为本人，记录平台来源和原因。 |
| 平台页面“指派所有者” | platform.tenants.assignOwner 授出固定租户所有者角色 | 只允许新增/恢复所有者，不可代授任意租户自定义角色；目标可为本人。需填写原因、版本确认，写明将获得全量业务权。 |

上述治理操作记录明确action/source，不伪装为平台已拥有`projects.*`。C1已确认：指派自己为所有者是日常“不能修改自己的分配”的显式在线例外；平台也可只建零角色成员等待租户授权，不能顺带恢复旧分配或代授自定义角色。

平台来源的成员与所有者分配都标记“由平台指派”，包含首次/最近指派者、时间、原因和审计链接；租户成员页持续可见，即使后来普通编辑也不抹去来源。成员移除后重新加入可查历史审计；同一成员暂不支持清除来源标记。租户所有者可移除平台加入的人（包括该租户的一个所有者），仍遵守至少一名所有者保护。

### 3.4 最后管理员、并发与审计

- 平台至少一个**账号启用、未删除且有平台管理员分配**的人；每租户（包括停用租户）至少一个**账号启用、未删除、成员启用且有内置所有者分配**的人。不能用自定义等价权限矩阵冒充所有者计数。外部 IdP 的实时可用性不能成为本地事务可保证的事实。
- 启停账号/成员、删除分配、移除成员均检查提交后的计数。平台停用账号若使任一租户零所有者，整体 409，返回平台可见的需交接租户 ID/显示名，不披露业务。先在线指派继任者，再停用。
- 推荐首版所有身份/租户/角色/分配写入串行锁一个既有平台设置行；PostgreSQL `SELECT ... FOR UPDATE`，SQLite `BEGIN IMMEDIATE`。锁后重读操作者、目标、版本、全部受影响计数；账号停用和跨租户写均用同一锁顺序。牺牲管理写并发换取可靠简单；业务 CRUD 不拿这个锁。
- version 是普通乐观锁，非 generation。成员、角色、账号、租户独立 version；每位成员另有分配集合 version，替换/移除/重新启用时递增，避免并发覆盖。单事务验证 version、授权、全部计数、写变更与审计。初始化也使用该锁。不存在“先检查再另外提交”。
- 登录/自助关联先在锁外完成密码验证或远端OIDC交换、按provider能力检查，发会话前锁内重读账号、凭据/绑定version与flow发起会话。变化则拒绝；并发重置/解绑不能签发旧凭据会话。G1续期以会话version/租约串行处理，提交前同锁重验；网络不占治理锁，普通读和退出不拿治理写锁。
- 审计写失败则全部回滚，禁止成功响应后异步补审计。认证失败另记脱敏安全日志；它不伪装为事务成功事件。
- 撤权在下一次服务授权检查生效；已通过检查的请求可能完成，不承诺跨请求、数据库与 IdP 线性一致。业务关键写仍以既有单 Decision 约束前读/写，不把角色存在性缓存到 token。
- 平台不提供租户硬删，本期只停用/启用。硬删账号、业务 owner 重分配、账号合并均排除，避免审计与历史归属悬空。

## 4. 典型使用流程

1. **首次安装**：离线install/migrate；local用`starterctl init`建立首位本地管理员，临时密码不出argv/JSON/日志；oidc先启动登录入口，让指定人员登录生成裸账号，再离线`starterctl init --account-id <UUID>`授首位平台分配，mixed可二选一。init不认邮箱/显示名、不输入sub、不创建IdP人员；锁内检查启用账号、当前允许的登录方式、初始化标记及平台分配，一次事务审计。未初始化也可JIT，但不会自动成为管理员。
2. **开租户**：平台按显示名/邮箱找到已有启用UUID（含裸账号），或在local/mixed先建本地账号；输入租户名/首位所有者后原子建立完整集合。OIDC人员先在IdP存在并登录，无外部开户按钮。
3. **组建团队**：所有者建自定义角色；有accounts.search者搜索全站显示名/邮箱，选UUID加入本租户。local/mixed也可本地开户同时加入；初始roleIds需assignments.manage及可授边界，失败全部回滚。同名/邮箱不自动选中或合并。
4. **日常授权**：矩阵展示可授范围，提交分配集合version原子替换changed项，服务端锁内重算。平台普通加成员只给零角色，业务权限由租户授予或显式所有者指派产生。
5. **停用与移除**：成员停用暂停、启用重验后恢复、移除删分配，保留业务owner和审计；账号停用只停Starter访问，不改IdP人员；租户停用保留结构。最后管理员/所有者与审计保护保持。
6. **本地密码**：仅local/mixed建立本地凭据，正常创建必填唯一username；临时密码建议24小时有效，首登5分钟受限改密会话，完成后撤旧会话重登。密码12–72个UTF-8字节，无控制字符、bcrypt保存；租户不能重置已有全局凭据，外部账号无本地reset。
7. **外部登录/自助关联**：默认JIT裸账号，未加入租户显示“尚未加入任何租户，请联系管理员”；mixed本地用户从“我的账号”重新验密码并完成独立外部flow才关联。误建裸账号先平台解绑再自助关联，不搬旧成员/角色。多个provider从首版可选。

## 5. OIDC 串联（Keycloak 为例）

C3/C4/C6 已按用户修订确认；本节 G1 能力分支为**推荐，待确认 G1**。不再保留预绑定或手工输入 sub 的路径。

### 5.1 人员权威、部署模式与多个 IdP

**外部 IdP 管人员与外部凭据，Starter 只管应用访问和授权。** OIDC 的本地账号是 `(issuer,sub)` 对应的 UUID 访问记录，不是另一套人员目录。Starter 的 enabled 只控制 Starter 访问，不修改 IdP 用户状态。local/mixed 仍可管理本地密码凭据，不把这项能力扩展成外部开户。

| 模式 | 开户 / 登录 / 管理 | 边界 |
| --- | --- | --- |
| local | 本地密码登录；平台或有 accounts.create 的租户管理员可创建本地账号，设置 username/临时密码；本地重置首登强改 | 不配置 providers，不注册 OIDC 路由。 |
| oidc | 登录页列出所有 providers；首次外部登录默认 JIT 裸账号，平台看全部账号并将人加入租户 | **不提供开户、密码设置/重置或手工绑定**；人员创建、密码、资料修改都在 IdP。停用只停 Starter 访问。 |
| mixed | 本地入口与所有 provider 入口并列；首次外部登录同样默认 JIT；本地密码用户可从“我的账号”明确关联外部登录 | 平台/租户开户仅创建本地账号与本地凭据；无本地凭据的外部账号不能通过 reset 偷加本地登录方式。 |

首版不调用 IdP Admin API，不实现双向人员同步、外部组授权或自动关联同名人员。已确认 C5 不做 SCIM、事件监听、周期对账或组/角色映射；这不取消 JIT 与本地访问暂停。仅 OIDC 部署在 IdP 故障时没有本地密码旁路；mixed 的外部用户被停用也不会自动禁用其已经存在的本地登录方式。

**一开始就支持多个 IdP**：每个 provider 独立 id、label、精确 issuer、client-id、secret 环境变量与 callback，登录页完整列出。provider id/issuer 不重复；同一 issuer 的多个不同 client 若要并用需另行定义 pairwise sub 语义，首版拒绝重复 issuer。provider id 不是身份键，稳定身份仍是 issuer/sub。一个 Starter UUID 可经明确自助关联拥有多个 issuer 的身份；相同 sub 在不同 issuer 下绝不合并。

配置草案（尚未实现；`session-check: auto` 及 refresh/claims 配置属于待确认 G1）：

```yaml
starter:
  auth:
    mode: mixed                       # local | oidc | mixed；缺省 local
  oidc:
    public-base-url: https://app.example.com/api
    session-key-env: STARTER_SESSION_KEY
    session-ttl-seconds: 900
    max-session-seconds: 28800         # G1无endpoint分支绝对期限，推荐8小时
    providers:
      - id: corporate
        label: 企业统一身份
        issuer: https://sso.example.com/realms/company
        client-id: starter-web
        client-secret-env: STARTER_CORPORATE_OIDC_SECRET
        session-check: auto           # 有 introspection 则逐请求检查，否则短会话/续期
        scopes: [openid, profile, email]
        token-endpoint-auth-method: client_secret_basic
        claims: {display-name: name, email: email, email-verified: email_verified}
      - id: partner
        label: 合作方身份
        issuer: https://login.partner.example
        client-id: starter-partner
        client-secret-env: STARTER_PARTNER_OIDC_SECRET
        session-check: auto
        scopes: [openid, profile, email, offline_access]
        token-endpoint-auth-method: client_secret_post
        claims: {display-name: display_name, email: mail, email-verified: email_verified}
```

JIT 在 oidc/mixed 默认开启，不需要另批预开户计划；没有按 email/username 关闭碰撞账号或选择接管对象的分支。切换 mode/provider 是部署变更，不自动增删凭据、不默默合并账号；local 必须无 provider，oidc/mixed 至少一项，配置冲突启动失败。移除 provider 后其 Starter 会话下一次检查失效；操作前确认平台/租户仍有可用管理员。已有初始化记录的库不能用 init 恢复或接管。

### 5.2 首次登录：默认创建裸账号

1. 用户选择 provider，完成 Authorization Code + S256 PKCE、一次性 state/nonce 与 ID token 验证；G1 有 endpoint 分支还在建立会话前 introspect。全部通过才查**精确 `(issuer,sub)`**。
2. 已绑定到启用、未删除 Starter 账号时，使用原 UUID 和本地授权。账号停用不能另建替身绕过；已解绑身份走第 5.3 节，不自动 JIT。
3. 从未见过该 pair 时，同事务创建全新 UUID 账号、身份关联、已验证资料快照与审计，**不创建成员、不分配任何角色（含平台管理员）**。并发首次登录用唯一键与锁收敛为同一账号；失败不留半成品。
4. 无平台分配、无租户成员的用户固定落在“**尚未加入任何租户，请联系管理员**”页，可查看自己的 UUID、可空显示名/邮箱和退出；mixed 的本地用户可在“我的账号”发起自助关联。无成员不等于无权登录。

OIDC 账号**没有 Starter username**，不生成随机用户名，也不把 preferred_username/email 当身份。账号内部始终只用 UUID。username 仅存在于可选本地密码凭据中：OIDC-only 为无凭据行/NULL；本地登录必须有符合规范的唯一 username。相同邮箱/用户名来自另一个 issuer 仍生成另一个 UUID，这是明确选择；搜索看到同名行不意味着可合并。

### 5.3 mixed 自助关联、平台解绑与误建裸账号

“我的账号 → 添加外部登录”仅接受**已经通过本地密码登录的正式会话**，OIDC-only、强改密码会话不能借此新建本地凭据或接管另一个账号。

1. 近期重新验证当前账号本地密码（推荐5分钟窗口），固定本地 session hash、account UUID、凭据 version 和 provider；新建 purpose=link 的一次性服务端 flow。不能仅凭现有浏览器 Cookie 判定本地密码已验证。
2. 独立外部state/nonce/S256 PKCE回调验明provider的issuer/sub，服务端在flow保存加密的短期验证结果并标记callback已消费。返回“我的账号”后，页面自动以原本地x-token调用complete接口；它必须匹配发起session，防GET回调无法带本地header时错误使用另一个账号。浏览器不传targetAccountId/sub，不展示额外人工审批。
3. complete在治理锁内重读账号、密码version、同一本地会话、重新验证时限与外部pair：未见过或平台明确解绑的身份才可绑定给发起账号；本账号为幂等，其他账号409。完成/过期删除flow；同一callback或complete不可重放，切换账号不能完成旧flow。不会自动转移或搬成员/角色。
4. 成功只增加登录方式、更新已验证资料快照与审计，保持本地 UUID、成员、角色不变。link 回调不得错误进入 JIT 创建另一账号；purpose=login 的回调也不能当 link 使用。

平台保留**解绑**入口（需 manageIdentities、原因、version）：删除该身份全部 Starter 会话，将稳定身份记录置 unlinked/account_id=NULL，并保留 issuer/sub 唯一记录和审计。旧草案“关闭后永不再关联”已废弃；已解绑 pair 的普通登录拒绝 JIT，提示从本地账号发起关联，避免解绑后下一次登录又误建裸账号。只有再次完成上面双重验证才能关联到另一 UUID；平台没有输入 sub 的绑定/直接转移接口，不支持其他账号合并。

误建裸账号处理：用户先登录外部得到裸 UUID；平台核对后解绑，用户再以目标本地账号登录并自助关联。旧裸账号只要没有任何成员/分配且失去最后登录方式，可在同事务停用并标注“已解绑，无登录方式”，保留记录和审计；不复制/删除业务数据。一般账号失去最后可用方式则409，先完成替代方式；尤其不能借解绑撤尽最后平台管理员/所有者。平台解绑不能自动复活或启用旧账号。并发 JIT/解绑/link 必须同锁并重验绑定 version；旧会话不能在新关联后换用新账号。

### 5.4 页面操作与人员查找

| 操作 | local / mixed 的本地凭据 | oidc / mixed 的外部身份 |
| --- | --- | --- |
| 创建 | 在线创建本地凭据账号；租户开户同时仅加入当前租户 | 不提供外部开户/手工sub绑定；由IdP建人，首次登录JIT裸账号。 |
| 重置密码 | 只重置已有本地凭据，首登强改；租户管理员不能重置已有全局账号 | 不显示外部重置按钮；去IdP管理，不调用Admin API。 |
| 停用账号 | 暂停该UUID全部Starter访问并撤会话，分配保留 | 完全相同；不改外部人员enabled，不影响其他应用。 |
| 添加登录方式 | mixed本地用户明确自助关联外部身份 | 外部账号不经平台密码重置获得本地方式；多IdP可经本地会话逐一明确关联。 |

**搜索规则已覆盖旧“仅完整用户名添加”决定。** 平台账号列表可见全站账号（包括裸账号、停用账号和解绑保留记录），按显示名/邮箱搜索，选中 UUID 后直接加入指定租户。平台加入仅建立零角色成员，来源“由平台指派”；要给所有者必须另走已确认的专用治理入口。平台不能任意代授租户自定义角色。

租户管理员具有 `accounts.search`（依赖 members.read/manage）时可按显示名/邮箱搜索**全站账号**，不以已加入某租户为前提；页面只显示**显示名、邮箱、是否已在本租户**。响应另外带不可作为凭据的 accountId UUID 用于提交选择，不显示 username、sub、provider、全局停用状态、其他租户或角色。搜索本身不创建成员或授权；添加必须提交选中的 UUID，由服务锁内重验启用状态/成员与权限。已在本租户包含其停用成员；不把搜索中的 inTenant 标志当写入时事实。全局停用/无法加入统一返回冲突，不因搜索能见就可加入。

显示名/邮箱来自每次成功外部登录的**已验证声明快照**（字段按provider配置，可缺失为NULL），仅显示/搜索，不用于匹配身份、授权、找回密码或邀请；email_verified也不是身份凭据。每个身份保留快照，账号显示投影取最近成功登录的那一份（确定性时间/ID排序）；missing claim 会清空该份值，不回退成用户名或另一个人的邮箱。账号投影同事务刷新，解绑后按剩余身份重算，没有则清空；本地新账号可填写本地显示名/可选邮箱，但外部成功登录后其展示由验证快照驱动，不接受管理员覆盖外部资料。相同邮箱允许多个账号，结果必须分行，不做去重合并；缺失全部资料仍可在平台完整列表以UUID行占位识别，租户搜索不会因此捏造名字。

搜索是已确认的便利性/隐私取舍：有权限的租户管理员可以枚举跨租户人员目录及邮箱。需有限q（2–100字符）、字面子串匹配、limit/offset（最多100/页）、限流、安全日志与最小返回字段；不提供未登录目录、无限导出或成员/权限推断。账号/身份目录与业务记录隔离；**不再声称租户对全站人员存在性保密**。

### 5.5 推荐，待确认 G1：通用 OIDC 与按能力检查

目标是通用接入符合所选安全profile的 OIDC IdP，Keycloak只是集成例子，不把“Keycloak introspection 特定字段/RS256-only”当作OIDC定义。保留成熟库、Authorization Code + S256、精确issuer/aud/azp、签名、expiry/iat、nonce/state、可用时at_hash验证；安全签名算法白名单与client认证方式按provider支持配置，不接受alg=none，不把任意URL/token视为可用IdP。多租户Entra部署使用明确tenant issuer，不能接受未约束的动态issuer。发现/交换/续期/introspection保持超时与不跟随重定向，不向重定向目标泄漏client secret。

当前 `server/internal/starter/externalauth/config.go:143` 附近把 discovery 中 introspection URL 与 auth/token/JWKS 一起强制校验；缺失便失败。实施需改成：必需端点仍检查可信HTTPS（开发仅loopback），introspection **存在时才要求合法且可用**；字段缺失不是启动错误。端点声明后不合法/故障不得降级到无端点模式。配置secret/客户端认证失败同样不降级。mode/provider选择固定在配置与发现结果中，会话记录所用策略；配置变化重建会话，不由请求选择较弱策略。

| provider 能力 | 建立与后续检查 | 失效代价 |
| --- | --- | --- |
| 有 introspection_endpoint | 登录验证ID token并introspect；之后**每个受保护请求**都introspect，无active缓存，照常实时查Starter账号/绑定/成员/角色。默认不保存refresh，到期重新登录 | IdP返回inactive后当次401；网络故障503，无外部Cookie到本地token回退。已通过检查的并发请求可能完成。 |
| 无 introspection_endpoint（如Google/Entra此类接入） | 登录时验证ID token后建默认15分钟短会话；周期内凭本地opaque会话与实时Starter状态，不逐请求验证外token。到期必须refresh成功才开下一周期；未获refresh token则到期重新发起OIDC登录 | **IdP停用后最长一个会话周期才失效**是部署目标，前提为停用/撤销已传播且IdP在下一次refresh/新认证时拒绝；不是逐请求失效。若IdP仍允许续期，可能跨越多个周期，不能宣传15分钟硬保证。 |

无endpoint分支每个周期最长 `min(配置TTL,该次token响应中有效的expiry)`；首次还受已验证ID token expiry约束，不能按每次业务请求滚动延长。建议保留当前60–3600秒配置边界，默认900秒。到期入口可由受保护请求中间件触发续期（写请求需先验证Origin），但在成功前**不执行原业务操作**；显式refresh接口同样先校验Cookie/Origin，只能用服务端已存token，不能提交外部token作为凭据。Cookie的opaque定位符可保留到绝对到期，expires_at之外仅允许尝试续期而非访问业务；必须再设absolute_expires_at（推荐8小时，provider可更短），达到后删除会话并重新登录。

refresh token只存服务端AES-GCM密文，AAD绑定session hash/provider/身份；不进浏览器、日志、审计。只在无endpoint分支按provider要求申请续期权限（有些用offline_access，有些需要access_type=offline等受控固定参数），不保证每次登录都返回refresh；缺失不能伪造“已续期”。Google的refresh获取条件并非所有IdP通用，见[Google OIDC文档](https://developers.google.com/identity/openid-connect/openid-connect)。

同一会话续期以version/CAS和限时refresh租约串行化，远端调用在锁外；成功后锁内重验原session未删、账号/身份版本、租约owner、有效期，保存轮换后的密文和下一周期，审计后才放行。并发请求不重复消费一次性refresh；租约超时、响应丢失或轮换结果未知，不盲目重试旧token，结束会话重新登录。Starter停用/解绑/退出若先提交，续期不能重建被删会话。

续期invalid_grant/拒绝或验签/身份不符即删会话并401；网络/上游故障当次503且**不放行过期会话**，结束本地会话要求重登，无失败宽限或本地JWT回退。返回新ID token时验证签名、issuer/sub/aud仍对应原身份，iat/exp有效，返回auth_time须对应原认证；nonce可缺失，返回时须匹配原nonce。协议允许refresh响应不含ID token：保留原验证身份，可信token端点成功响应延长应用会话，不声称验证了新ID token，资料也不从未验证access token解析。见[OIDC Core §12.2](https://openid.net/specs/openid-connect-core-1_0.html#RefreshTokenResponse)。

通用introspection按[RFC7662](https://www.rfc-editor.org/rfc/rfc7662)校验active与可用的token绑定声明，不能要求所有IdP都返回当前Keycloak组合iss/sub/client_id/aud/exp；若provider不能提供可验证的client/subject绑定，需要适配profile与测试，不能静默删除绑定校验。为避免冒充“任意IdP零配置保证”，上线需记录discovery、认证方式、scope/claims与撤权实测。IdP停用能否使refresh失效及传播时间取决于其策略；[Entra撤销说明](https://learn.microsoft.com/en-us/entra/identity/users/users-revoke-access)区分应用会话、token与同步，支持上述条件边界。

这不是增加SCIM/事件/组同步：Starter账号enabled仍由平台管理，外部人员停用不自动改本地状态；mixed已有本地密码仍有效。需要严格一处停用所有方式应选oidc并验证IdP撤权/续期行为，或另案增加生命周期同步。

### 5.6 资料、多 issuer、退出与运维

- claims映射每provider独立配置，默认name/email/email_verified；缺失、类型不符的可选值为空并记脱敏诊断，不导致无资料人员被拒绝登录；有限长度/控制字符清理且按文本渲染防XSS。必需iss/sub/aud/exp不允许通过映射改名或省略。
- 同sub不同issuer建立独立账号，跨issuer同邮箱也不关联；关联只能经mixed本地账号的双重证明流程。停用或删除IdP人员不会清除Starter分配/业务owner/审计；裸账号和残留记录由平台看到，不做自动授权清理。
- 浏览器仅有opaque HttpOnly外部会话Cookie，数据库保存会话hash与AES-GCM加密access/可选G1 refresh token，密文绑定session/provider/身份；生产__Host-、Secure、SameSite=Lax、Path=/，Cookie写请求精确Origin；本地管理仅显式x-token，不接受开发Cookie代替。无效外部Cookie不自动尝试本地凭据，用户须显式退出后再选登录方式。
- C7已确认：本地用可撤销opaque x-token，正式默认1小时，无隐式续期；强改密码会话5分钟只许change-password/logout。外部续期是G1新增的能力分支，不改变本地会话策略。
- 退出Starter只删当前会话和本地token/Cookie，不退出全局SSO；账号停用/本地改密与重置撤所有Starter会话，解绑撤该身份会话，也删refresh密文。失效/过期Cookie仍可在精确Origin检查后幂等清理。首版不做SSO全局退出或back-channel logout（C7）。
- IdP停用最后所有者不受本地事务控制；绝不为凑人数放行失效会话。平台可显式指派其他可用UUID，建议多位管理员但不强制第二审批。oidc模式全部provider同时不可用时需IdP/部署恢复，不提供非空库init绕过。

## 6. HTTP API 草案

路径省略 `/api`。沿用 `{code,data,msg}`、真实 HTTP 状态码、列表 data 数组与 limit/offset；可用现有 meta.hasMore，无 total。受保护响应 `Cache-Control: no-store`。默认 body ≤16 KiB（角色 ≤64 KiB），拒绝未知/重复字段与尾随 JSON，列表 limit 1–100，offset 0–100000。认证密码请求 ≤4 KiB；不记录其正文或参数。

| 方法 / 路径 | 输入与行为 | 权限 |
| --- | --- | --- |
| GET /starter/me、/starter/capabilities | 当前账号、平台能力、启用租户 ID/显示名；capabilities 新协议不含 profile/Manager/generation | 正式登录；仅自己的上下文 |
| POST /starter/auth/login | username、password、captcha；返回正式或强改密码会话、expiresAt、nextAction | auth.mode 允许 local；统一失败信息、IP/用户名速率限制 |
| POST /starter/auth/change-password | currentPassword、newPassword；正式或强改会话，完成后重新登录 | 当前账号本人；OIDC-only 拒绝 |
| POST /starter/auth/logout | 撤销当前会话，Cookie 精确 Origin，失效 Cookie 亦可清理 | 无业务返回，幂等 |
| GET /starter/auth/providers；GET /starter/auth/oidc/:provider/login、callback | 多provider白名单；普通callback默认JIT；link流程由服务端purpose区分，不能按回调参数选择账号 | 第5节验证；无手工sub输入 |
| GET /starter/account；POST /starter/account/external-links/:provider | 我的UUID、可空资料、登录方式；POST currentPassword近期重验，生成绑定本地session/账号的link flow并返回授权URL | 仅mixed本地密码正式会话；密码/发起会话version固定，不能传targetAccountId/sub |
| POST /starter/account/external-links/:provider/complete | 回调返回后页面自动提交，以一次性flow句柄定位服务端已验证结果，不收外部身份/声明 | 同原发起x-token与flow Cookie/Origin，重验版本/期限后原子关联并消费flow，切账号拒绝 |
| POST /starter/auth/refresh | 仅G1无introspection分支，以已有Cookie定位服务端refresh密文；不接收外部token | 精确Origin、会话租约/CAS、未绝对到期；成功才延长，失败不放行 |
| GET/POST /starter/platform/accounts；GET /starter/platform/accounts/:id | GET全部账号含裸账号，按显示名/邮箱q搜索；POST username/displayName/email?/temporaryPassword仅建本地凭据 | platform.accounts.read/create；POST仅local/mixed；oidc不注册开户 |
| PATCH /starter/platform/accounts/:id | enabled/version只影响Starter；本地来源账号可改本地资料，OIDC快照只由登录更新；不能变ID/username/外部身份 | platform.accounts.update；停用/启用及最后持有人保护 |
| POST /starter/platform/accounts/:id/reset-password | temporaryPassword/version；仅已有本地凭据，返回无密码 | platform.accounts.resetPassword；仅local/mixed，无凭据拒绝，不能凭reset给外部账号加本地方式 |
| GET /starter/platform/accounts/:id/identities；DELETE /identities/:bindingID | GET来源最小摘要；DELETE reason/version解绑并撤相关会话；无POST/replace/transfer | read / manageIdentities；最后方式保护及误建裸账号例外，第5.3节 |
| GET/POST /starter/platform/tenants | POST displayName、initialOwnerAccountId、reason；返回完整租户版本 | platform.tenants.read/create |
| PATCH /starter/platform/tenants/:id | displayName、enabled、version；保留最后所有者 | platform.tenants.update |
| POST /starter/platform/tenants/:id/members | accountId/reason/tenantVersion；新建零角色成员并标记由平台指派，不恢复既有分配 | platform.tenants.addMember；现有成员409，不借此调整权限 |
| POST /starter/platform/tenants/:id/owners | accountId、reason、tenantVersion；原子加入/恢复成员并新增固定所有者分配，可指派自己 | platform.tenants.assignOwner；治理例外 |
| GET/PUT /starter/platform/accounts/:id/assignments | GET 平台角色集合及 assignmentVersion；PUT roleIds、assignmentVersion，只能固定管理员角色，不能改自己 | platform.assignments.read/manage |
| GET/PATCH /starter/tenants/:tid | GET 租户 ID/显示名；PATCH displayName/version | tenant.read/update |
| GET /starter/tenants/:tid/account-search | q按显示名/邮箱字面搜索全站，data元素仅accountId/displayName/email/inTenant；UI只显示后三项 | accounts.search + members.read/manage；限流/有限分页，无其他租户/角色/凭据字段 |
| GET/POST /starter/tenants/:tid/members | POST选中accountId，可附roleIds；锁内重验启用账号后加入，重复409 | members.read/manage；附角色需assignments.manage与可授边界 |
| POST /starter/tenants/:tid/accounts | username/displayName/email?/temporaryPassword，可附roleIds；仅本地账号+加入+初始分配同事务 | accounts.create + members.manage；仅local/mixed，附角色再需assignments.manage；不接受provider/sub |
| PATCH/DELETE /starter/tenants/:tid/members/:mid | PATCH enabled/version/assignmentVersion；DELETE 带同版本删除成员与全部分配 | members.manage；恢复或删除分配需 assignments.manage，执行第3节边界 |
| GET/POST /starter/tenants/:tid/roles；PATCH/DELETE /roles/:rid | name、description、permissions；修改/删除带 version；builtin 只读 | roles.read/manage 与完整矩阵边界 |
| GET/PUT /starter/tenants/:tid/members/:mid/assignments | roleIds、assignmentVersion、memberVersion；一次原子替换 changed 项，不能本人 | assignments.read/manage |
| GET /starter/platform/audit；GET /starter/tenants/:tid/audit | 受限事件类型、resource、时间筛选；无密码/token/外部原始声明 | platform.audit.read / audit.read |

搜索便利性已由用户确认：租户管理员可发现跨租户人员目录，结果不泄露其他租户归属/角色/登录方式。q为2–100字符字面子串，分页/限流，无未登录搜索与导出；提交选中UUID仍实时验权，不信任inTenant。未知/全局停用等添加失败统一“无法加入该账号，请联系平台管理员”，已是本租户成员409明确提示。tenant/member/account/role路径ID都要重新查归属。

roles删除要求无分配（包括暂停），否则409列出本租户受影响者。账号无在线硬删；外部显示名/邮箱仅成功验证的声明更新，本地username仅用于密码登录。解绑一般须保留替代登录方式；无任何成员/分配的误建裸账号可失去最后身份并同事务停用保留记录。last-admin/owner计数也检查当前模式下可用登录方式，但不声称远端人员实时启用。

## 7. 页面清单

继续用 `web/src/view/starter` 和现有模块注册；平台与租户在共享布局下分组，不新建另一套前端框架。

| 页面 | 核心操作与必要反馈 |
| --- | --- |
| 登录 / 首次修改密码 | 列出每个provider，按模式提供本地入口；受限会话只显示改密；OIDC没有开户/重置。 |
| 我的账号 / 尚未加入租户 | UUID、可空资料/来源、退出；裸账号显示“尚未加入任何租户，请联系管理员”；mixed本地用户可重验密码后添加外部登录。 |
| 平台 · 账号 | 全部账号含裸账号，显示名/邮箱搜索并直接选租户加入；Starter启停、身份解绑与平台分配；local/mixed另有本地开户/已有凭据重置，无手工sub绑定。 |
| 平台 · 租户 | ID/显示名/状态、开租户、首位所有者、零角色加入或指派所有者；平台来源和原因可追溯，不在此查看业务数据。 |
| 平台 · 审计 | 账号、租户与指派追踪；指派记录链接回租户/账号，不泄漏租户业务。 |
| 租户选择 / 无权限 | 多租户选空间；无成员或无业务权仍可进入自己的账号信息和获准管理入口。 |
| 租户 · 成员 | 显示名/邮箱搜索全站账号，结果只显示名称/邮箱/本租户是否已有，选UUID加入；local/mixed可本地开户；启停/移除/分配，显示“你”/所有者/平台指派。自身分配控件禁用。 |
| 租户 · 角色与授权 | 同一矩阵展示业务和管理键、范围；自定义角色 CRUD、成员角色集合、变更影响。内置所有者只读；本人持有角色的权限编辑禁用。 |
| 租户 · 设置与审计 | 显示名修改、治理与业务事件；权限受 tenant.update/audit.read。 |

页面隐藏按钮只是可用性，服务端独立检查；冲突保留草稿供核对，未知提交结果不自动重放。密码字段提交后清空、不回显、不下载包含密码的计划文件。

## 8. Schema 草案与迁移建议

独立 [SQL 草案](identity-schema-draft.sql) 使用 PostgreSQL 与 SQLite 共有语法；UUID 在服务生成，不依赖数据库扩展。时间由服务以 UTC 写入；SQLite 每连接开外键。SQL 不带 DROP、seed 或 AutoMigrate，不应直接当真实迁移执行。

| 对象 | 拟用表 | 主要约束 |
| --- | --- | --- |
| 账号/本地凭据 | starter_accounts、starter_password_credentials | 账号只有UUID，显示名/email可空且非唯一；username唯一性只在可选本地密码凭据表（列可NULL，无值不能本地登录），正常本地开户必填；密码hash/must_change/expiry分离。 |
| 租户/成员 | starter_tenants、starter_tenant_members | 真租户 FK；每租户账号唯一，成员 ID 不复用；分配集合 version。 |
| 角色/矩阵 | starter_roles、starter_role_permissions | tenant_id 空只允许固定平台管理员；租户内名称、builtin 唯一，权限范围形状检查；编译目录进一步限制键。 |
| 分配 | starter_platform_assignments、starter_tenant_assignments | 同一个“分配”概念的两种物理表，避免 NULL 多态 FK 绕过；平台复合 FK 强制 platform 角色；租户复合 FK 同时绑定成员/角色的 tenant。 |
| 外部身份/会话 | starter_external_identities、starter_sessions、starter_oidc_flows | issuer/sub唯一；解绑保留身份行、account_id=NULL，不再JIT；双重验证后可自助关联。flow区分login/link且固定发起账号/本地会话/验密证据。G1另有会话策略、refresh密文、周期/绝对期限及CAS租约，明确待确认。 |
| 锁与初始化标记 | starter_identity_settings | 固定 singleton 行，带初始化完成时间；仅内部锁/配置，不是新的授权对象。 |
| 治理审计 | starter_identity_audit_events | actor、目标、tenant、source、reason、before/after 的脱敏结构；无账号/成员 FK，移除后仍可追溯。业务 audit 原表保留。 |

SQL中成员保存platform_appointed_*，普通编辑不能擦掉平台来源。复合FK阻止跨租户角色分配；不能靠CHECK保证跨行最后所有者、“不改自己”、JIT零授权或自助关联双重证明，必须锁内服务验证。解绑先删旧会话，再清身份account_id；重新关联更新version，不搬旧账号成员/角色。账号资料投影与身份声明快照同事务更新，搜索仅用投影；B-tree不承诺子串搜索加速，先限制分页/频率。G1密文AAD、refresh租约重验/未知结果结束会话也属服务边界，不把DDL当完整安全证明。

### 8.1 C2 已确认：追加一次破坏性迁移，旧开发库重装

保留已发布迁移原字节与 ledger checksum，在实施当时的末尾追加一个新迁移；当前基线末尾为0011，因此可能是0012，以实际合并基线为准。该迁移建新表并删除旧授权/开户证明/旧会话表；**没有旧授权自动翻译或双读兼容**。

- 迁移前显式离线工具检查：若旧账号/授权/业务表存在任何实际数据，拒绝执行并说明“请备份并重建专用开发库”；不能把旧权限静默丢掉后让业务数据失主。用户已同意旧开发库重装，不等于授权删除不明数据库。
- 全新安装会先执行历史链，再追加迁移删除空的旧表；这有短暂冗余，但遵守 append-only。旧 ledger 仍真实记录原 checksum。迁移后 production startup 检查新 catalog，不启动 seed。
- 移除旧 `starter_access_*`、`starter_memberships`、`starter_membership_managers`、历史 `starter_platform_admins`、`starter_account_provisions`、旧 `starter_identity_bindings/starter_oidc_sessions/starter_oidc_flows`；旧 `sys_users/jwt_blacklists` 在新账号/会话链上线后删除。业务表、业务 audit 与 migration ledger 保留定义。最终 DROP 顺序在真实迁移前基于 FK catalog 核对，本草案不执行删除。
- install/migrate 与 init 分离；init 创建内置平台角色和第一个分配，开租户事务创建内置所有者矩阵。新模块显式安装更新所有者矩阵并写审计/版本，不能生产启动补权限。
- 不迁移旧业务数据。未来若确有保留需求，须另做显式 account/tenant/owner 映射与 backfill 验收，不复用旧管理员身份猜测归属。

用户已确认追加方案，不重写历史链或append-only规则。“破坏性”仅指新迁移替换空旧结构，不授予自动删除非空数据库权限；历史备选不作为实施分支保留。

## 9. 审计事件与威胁模型

事件至少包含eventId、UTC时间、actor（或operator:init）、认证方式、tenantId、action/resourceId、requestId/traceId/spanId、source/reason和脱敏before/after。issuer/sub仅在有权身份审计中可见；目录搜索可返回邮箱，但审计不附其他身份或搜索结果全集。业务正文、密码/hash、cookie/access/refresh token、verifier与secret不入审计。治理审计保留矩阵和分配变更；搜索日志只记调用者/当前租户/时间/结果数等，不抄邮箱查询明文。

| 类别 | 必备事件 |
| --- | --- |
| 初始化 | identity.initialized |
| 账号 | account.created/updated/enabled/disabled；password.temporary_set/changed；identity.self_linked/unlinked；account.jit_created；identity.profile_updated（仅来源/时间和变更字段，不抄邮箱正文） |
| 租户 | tenant.created/renamed/enabled/disabled；tenant.member_appointed/owner_appointed（含平台来源、原因/本人标记） |
| 成员 | member.added/disabled/enabled/removed |
| 角色与分配 | role.created/updated/disabled/enabled/deleted；assignment.granted/revoked；builtin.catalog_updated |
| 会话 | session.login/logout/revoked；强改会话建立/完成；G1 session.refreshed；自助关联发起/失败、账号搜索、登录失败、已解绑身份拒绝与IdP故障另入脱敏安全日志，无token或目录结果全集 |

同一复合操作记录父事件与必要子事件，全部同事务。平台来源既写全局治理事件，也供该租户审计检索（同一 event tenantId 可索引，无需两份不一致副本）。JIT 创建与身份绑定同事务，Cookie 只在提交成功后发出。

| 威胁 | 防护与验收重点 |
| --- | --- |
| 权限提升 | 完整旧/新矩阵 ≤ actor E；管理键不代替可授边界；禁止本人分配及本人持有角色矩阵变更；暂停后恢复重验全部角色；DTO 拒 forged scope/profile/builtin。 |
| 跨租户 | tenant FK 与复合分配 FK；实时成员；授权后分页；Decision 前读/写复用；别租户 ID 返回范围外，不能凭角色 ID 越界。 |
| 平台越权 | 平台角色不进入tenant Guard；平台加成员零角色，所有者只走专用入口/原因/持久标记/审计。平台可解绑，但不能输入sub绑定或搬权限；local/mixed平台仍可重置本地密码，代管风险需审计，不能声称绝无账号代入可能。 |
| 账号枚举与隐私 | 已确认允许有accounts.search的租户管理员按名称/邮箱搜索全站目录，暴露人员存在性和邮箱，可能批量枚举/跨租户画像。接受便利性代价；最小字段、有限查询/分页、限流/安全日志，无匿名目录/导出/其他租户角色；不能再声称防枚举已解决。名称/邮箱可同名/变更/不可信，选择UUID时需人工核对，搜索不授身份或权限。 |
| 外部身份劫持 | 精确issuer/sub唯一，不按email/用户名关联；login/link purpose隔离，link固定本地会话/近期验密/凭据version和外部state/nonce/PKCE；已占用pair拒绝而非覆盖，平台解绑先撤会话；重关联不搬原账号权限。JIT零授权、外部角色忽略、直连外token拒绝、无效Cookie不回退。 |
| 并发撤尽所有者/管理员 | 所有治理写同锁后重读、提交后计数、version与审计同事务；PostgreSQL barrier 两连接竞争证明至多一个成功，SQLite实际写事务证明不产生零人。 |
| CSRF/会话窃取 | HttpOnly/Secure、Cookie写精确Origin；本地显式header；会话hash/加密access及G1 refresh token、密文AAD、短TTL/绝对期限；改密/解绑/停用撤销。续期在业务写前验Origin，轮换CAS、租约与删除优先防旧会话复活。 |
| 管理员已撤权仍提交草稿 | 提交时锁内重算全部权限，不信任 capabilities/前端预览；角色/成员/集合 version 冲突，失败不写成功审计。 |
| 临时密码滥用 | 凭据仅限改密、短期到期、密码12–72字节且bcrypt保存、不回显；首登完成前无业务；管理员可知初始密码是代管的明确边界。 |
| IdP故障/外部最后所有者失效 | fail closed；本地计数不假装知道远端状态；平台显式指派恢复，建议多位持有人；mixed本地可用性与企业离职语义明确。 |
| G1无introspection撤权延迟 | 周期内不查IdP，默认最多15分钟才强制续期；停用后的单周期失效依赖IdP拒绝refresh及传播，不能宣称通用硬保证。续期失败不放行业务，无refresh则重登；测试延迟/轮换/并发/网络未知结果。 |

## 10. 实施时需要改写的契约与文档

本阶段不改以下现行规则；确认后实施要一次更新，不在代码里保留旧语义：

| 位置 | 改写内容 |
| --- | --- |
| 根 AGENTS.md / AGENT.MD | 取消membership范围上限/Manager/profile/generation，写入唯一授予规则/治理例外/最后所有者。保留“不按email/username自动绑定、不信外部角色、不接受外token、不回退”；若G1确认，将“Never ... skip introspection”改为“存在endpoint必须逐请求检查；无endpoint走显式短会话/refresh策略”，不能以endpoint故障降级。保留事务/单快照/离线迁移和完整验证。 |
| 根 README / README-en、docs/starter/README、operations | JSON bootstrap改init+在线团队治理；local/mixed仅本地开户，oidc先JIT再用UUID初始化；默认裸账号/账号搜索/自助关联/多IdP。删除精确用户名加成员和手工sub绑定说明。 |
| architecture / members / roles / account-provision / oidc | 五概念、真实租户、两层权限、暂停恢复；OIDC人员由IdP管理，Starter仅访问/授权、JIT默认、自助关联与解绑、目录搜索隐私代价。oidc.md删除“无自动开户/在线绑定”“不保存refresh”“强制introspection端点/Keycloak字段”的通用断言，按已确认项及待确认G1分别改写；补双provider、claims映射与短会话失效条件。 |
| aiDoc/modules/starter-boundary.md、aiDoc/frontend-backend/starter-contract.md | 新服务/DTO/Principal边界；新capabilities协议与API；不含profile/Manager/代次/preview hash。 |
| schema-lineage / legacy-schema / legacy-data-inventory | 新追加替换迁移、空旧结构条件、非空拒绝、明确无数据兼容与后续显式映射。 |
| generator / testing / production-delivery / evolution / handoff | 新fixture、固定28/14映射、账号UUID与可选本地username、session/flow/配置/最小DB权限、两provider及G1无introspection OP、下游演进/备份恢复。不得把Keycloak证据当作任意IdP承诺。 |
| contracts/access 样例及现有 plans | 旧plan不再是支持路径；移除生产文档入口。历史证据保留历史标识，不篡改旧报告宣称新语义已通过。 |

退役平台、plugin、在线工具、旧 Casbin 路由继续不注册。本设计的新平台 API 只注册本文的有限身份治理能力，不恢复上游管理产品。

现行规则此刻保持有效；上述G1改写是待确认的实施清单，本阶段没有修改AGENTS.md、oidc.md或运行代码。C5不做外部生命周期/组同步，不等于取消本地访问检查或支持从外部角色直接授权。

## 11. 测试影响与固定验收调整

### 11.1 固定 28 项：保持编号与边界，不再用成员 read/write 上限造数据

`server/internal/starter/acceptance/crud.go` 的 fixture 改为显式账号、租户、成员、角色与分配；底层 setup 不依赖退休计划。固定边界不删项、不合并进角色测试。

| 编号 | 保留的语义 / 调整 |
| --- | --- |
| 01–02 | 匿名 list/create 拒绝；改为新会话认证入口。 |
| 03–04 | 服务指派 tenant/owner、字段持久化；不变。 |
| 05–06 | owner-only / tenant 列表；用角色 read own/tenant 表达，不用 membership ceiling。 |
| 07–09 | 外租户 get/update/delete；不变，加入真 tenant FK fixture。 |
| 10–12 | 同租户其他owner get/update/delete拒绝；改角色 own。 |
| 13 | 租户 reader；只分配 read tenant 角色。 |
| 14–16 | 只读 create/update/delete拒绝；不变。 |
| 17 | 平台管理员没有成员/角色时不能绕过；再加显式指派后阳性（新增专项，不篡改原断言）。 |
| 18 | live revocation；用停用成员/撤角色分配证明，新增启用恢复阳性与移除重加不恢复。 |
| 19–25 | mass assignment、version、atomic audit、audit failure rollback、严格字段、分页边界、scope先分页均保留。 |
| 26–27 | disabled/deleted account；26用新账号状态，27在隔离存储fixture设置新账号deleted_at，证明有会话/分配也不认证，不用26的重复停用代替删除语义（首版无在线删除）。 |
| 28 | 非法resource输入；不变。 |

### 11.2 独立 14 项角色断言：保持独立，不拿生成器测试代替

`acceptance/roles.go` 的 14 项仍成立，重写 setup/故障注入目标；删除 `f.grant(...tenant,tenant)` 的成员上限预设。并发 snapshot mutant 继续必须能被杀死。

| 编号 / 原名 | 新模型的断言 |
| --- | --- |
| 01–04 member_without_role_* | 启用成员没有分配仍不能read/create/update/delete。 |
| 05 mutation_without_read | 有update/delete无read拒绝。 |
| 06 read_own_write_tenant | read own 与 write tenant 交集 own，不能操作别人。 |
| 07 read_tenant_write_own | 交集 own。 |
| 08 readonly_role | 只有read的角色不能写。 |
| 09 binding_revocation | 名称可保留历史编号，语义改为assignment撤销下一检查生效。 |
| 10 role_disable | 停用角色失效，启用由非本人且有边界的管理员执行。 |
| 11 service_direct_scope | 直接服务调用仍检查scope，不依赖HTTP。 |
| 12 service_direct_missing_read | 直接服务删除缺read拒绝。 |
| 13 role_store_failure | 新role_permissions/分配查询故障返回503，不能默认allow。 |
| 14 other_module_range | 其他模块tenant范围不能放大本模块own。 |

另外新增独立管理专项：唯一授予规则正反例、跨角色并集可授、完整旧/新矩阵、本人分配/共享角色、暂停恢复/移除、跨租户FK、最后管理员/所有者、账号全局停用涉及多租户、平台指派持续来源、全站目录搜索权限/隐私字段、JIT与自助关联、临时密码强改、双provider和G1续期、审计回滚。28/14不覆盖这些新风险，不能以数量未变宣称已验收全体系。

### 11.3 本地 dev 与 disposable Keycloak/CI

- `server/internal/starter/e2e`、`testfixture`、`runtime/*test.go`、`access/*test.go`、`localauth`、`externalauth`、`migrate`、starterctl fixtures 全面换模型；业务模块仍使用注入Guard与同一Decision，不在各模块复制新授权规则。
- `web/tests/members.spec.js`、`roles.spec.js`、`oidc.spec.js`及provisioning用例覆盖local/mixed本地开户、oidc无开户/重置、JIT裸账号、平台搜索并入租户、租户目录最小字段与授权；通过mixed自助关联实现同UUID同权，保留外部角色不授权、即时本地撤权、Origin和无回退。不再写开户/access计划或手工sub绑定。
- 一次性 Keycloak realm/client/user 仍由 runner 按精确 owner 创建/清理。每个 live case 独立 Dataset/persona/realm/client，随机凭据只在私有文件，不从外部 issuer/生产导入。禁止长期服务和复用用户预览；端口由 runner 在保留端口外分配。
- 开发 local 模式不依赖容器；需要OIDC再启动专属 disposable Keycloak。业务 client 保持 confidential + Standard flow + S256，禁用 password grant，显式aud mapper；Admin API凭据仅属于测试控制面，用于停用/删除外部用户，不进Starter运行配置。
- 增加local/oidc/mixed入口/路由拒绝；默认JIT并发只一UUID、无username/成员/角色、未加入提示；同邮箱不合并、停用不JIT替身；claims缺失可空/成功登录刷新/搜索不认身份；仅local/mixed本地开户，username只在凭据表。平台与租户目录权限/返回字段/限流、平台普通加入零角色有来源。
- mixed自助关联覆盖近期本地重验、flow purpose、同一发起session、过期/重放/切账号/密码版本变化、pair已占用409、已解绑不再JIT、误建裸账号解绑后重关联、旧session全部失效、不搬成员/角色；审计失败全部回滚。OIDC-only不能通过reset/link获得本地凭据。
- **至少两个provider首版真实可选**：独立issuer/client/secret/callback与claims映射，同sub/同邮箱不同issuer分别建号，错误secret/issuer/audience与跨provider state不可混用，登录页两入口；local/mixed明确关联后同UUID，不按email合并。
- 固定镜像digest新增：Keycloak停用、删除、用户logout、realm sign-out、token撤销分别测已发token下一请求与时间；上游故障503、无JWT回退；短TTL到期；Starter退出不等于SSO退出。记录实际失效时效，不通过弱化断言掩盖语义变化。
- **G1确认后CI除Keycloak再加无introspection的轻量测试OP**（可用现有fake IdP扩展为完整code+PKCE+JWKS+refresh fixture，或Dex，不能靠关闭Keycloak检查冒充）。不需外部Google/Entra凭据。验证发现元数据无endpoint可启动；有endpoint非法/故障不降级；短周期用受控时钟推进，续期成功/拒绝/无refresh/可无新ID token/轮换/并发CAS/租约丢失/停用或解绑竞争；默认15分钟与绝对期限；安全存储不漏token；claims缺失、多provider登录与link语义均运行。
- production strict-TLS与development OIDC分开交证据；Cookie/Origin、access及G1 refresh密文、IdP停止后有endpoint当次503与无endpoint周期边界分别断言。G1无endpoint的“停用后下周期拒绝”必须由测试OP和各部署IdP证明，不能宣传为通用硬保证。不增加应用Admin API/SCIM/group mapper/事件监听。
- 生成模板、模块重放、fixed verifier、receipt mutant 与 catalog检查、最小PG权限/备份恢复、两应用evolution都随schema和auth变化更新；保留代码独立测试方向，不能让模板自己认证自己。

本阶段验证只做文档diff/相对链接/路径一致性；SQLite内存执行SQL草案并核对凭据username、裸账号、解绑/link及G1会话形状，属于辅助设计检查，不算实现验收。不运行服务、完整verify、PG、Keycloak或测试OP。

后续实施候选冻结后必须运行（命令沿用现有入口，不引入新控制层）：

```bash
git diff --check
bash scripts/verify.sh
# 使用明确的一次性 PG DSN，不能用未设 DSN 的 skip 代替：
(cd server && go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev)
python3 scripts/verify-snapshot-mutant.py --out /absolute/new-external-report-directory
node scripts/test-e2e.mjs --suite oidc --source "$(git rev-parse HEAD)"
```

完整命令的环境、fixture与报告目录沿用 [operations](operations.md)、[testing](testing.md)；production embedded strict-TLS、generated、readme/fresh/runtime、delivery、evolution 专项按各现有入口运行，未跑不可声称通过。实际命令/结果写在同一需求记录/后续PR。完整精确最终HEAD CI、starter-gate 和独立源码审阅仍是实施交付要求；本阶段不推送故无新 CI 链接。

## 12. 编号实施验收标准

| 编号 | 可验证标准 |
| --- | --- |
| AC01 | init仅一次：local/mixed可本地创建首位管理员，oidc先JIT再明确UUID授首位平台分配；不输入sub、无邮箱关联/自动管理员；并发/再次init不能接管。 |
| AC02 | local/mixed在线本地开户、三模式在线开租户/选所有者；oidc无开户/重置；平台可搜索裸账号并零角色加入租户，有来源/审计，失败无半成品。 |
| AC03 | 真租户ID/显示名与账号UUID可用；账号表没有username，username仅可选本地凭据；OIDC资料可空且非身份；无角色成员无业务权，平台无成员不读业务。 |
| AC04 | 创建/编辑/分配完整矩阵不超过本人有效并集；超键、超范围、跨层或跨租户拒绝。 |
| AC05 | 本人分配变更、本人成员启停/移除、本人持有角色矩阵变化拒绝；所有者无需第二管理员即可管理全租户。 |
| AC06 | 平台指派所有者（含自己）必须走专用入口；原因/来源/审计与租户标记保留；普通租户Guard无平台旁路。 |
| AC07 | 最后启用所有者/平台管理员不能被并发撤尽；账号停用跨多个租户原子检查；PG与SQLite均有证据。 |
| AC08 | 停用暂停全部分配、启用恢复且重验可授范围；移除删除分配，重新加入不复活；无generation。 |
| AC09 | 租户本地开户仅local/mixed并只入本租户；不能操作已有全局凭据/身份/状态。按名称/邮箱搜索全站账号，结果只显示名称/邮箱/是否在本租户，UUID仅选取；权限、分页/限流、隐私代价有证据。 |
| AC10 | 临时密码只能改密、首登强改、到期与重置撤会话；正式会话/受限会话不可混用。 |
| AC11 | local/oidc/mixed路由与配置一致；外部账号无本地reset；切模式不产生凭据；首版两个provider独立secret/client/issuer/callback和登录入口，不能串用。 |
| AC12 | oidc/mixed默认issuer/sub JIT只建裸UUID，无username/成员/角色；未入租户页可用；并发唯一、邮箱/用户名碰撞不关联、外部角色不授权；资料可空且每次成功登录刷新。 |
| AC13 | 有endpoint每请求introspect且live-account，故障不降级/不回退；直连外token拒绝，Origin/PKCE/nonce/state/TLS通过。G1确认后无endpoint可启动，短周期/refresh/无refresh重登、密文/轮换CAS/租约/绝对期限与失败关闭独立验收。 |
| AC14 | Keycloak撤权时效固定digest证据；G1无endpoint测试OP验证下周期拒绝/续期失败、无新ID token、网络未知与并发撤会话不复活；部署失效承诺注明前提。mixed本地离职边界与退出仅Starter清楚。 |
| AC15 | AuthorizeAll同SQL快照、单Decision、分页前scope、requiredKeys交集；原固定28项与独立14项逐项通过，snapshot/owner/missing-read/missing-role变异体仍失败。 |
| AC16 | 所有治理/业务变更与相应审计同事务；版本冲突不丢更新；日志/审计无凭据或业务正文；平台身份代管可追踪。 |
| AC17 | 追加迁移保留历史checksum，对非空旧数据拒绝；新空库两种数据库安装成功；启动不建表、不seed；最小PG权限/备份恢复通过。 |
| AC18 | 前端平台账号/租户、租户成员/角色授权及模式登录可用，键盘和读屏可操作；文档/生成/离线工具不再依赖旧计划。 |
| AC19 | 退役legacy/plugin/在线生成路由全身份继续未注册；新平台有限API不恢复上游产品。 |
| AC20 | 完整verify、适用PG/Keycloak/strict-TLS/生成/delivery/evolution与精确HEAD CI/starter-gate通过，独立源码review；未覆盖项、风险、SHA与证据逐项报告。 |
| AC21 | mixed本地用户近期重验密码+外部验证后，用同一发起x-token完成关联；purpose/回调重放/账号切换/凭据变更/已占用pair/审计回滚拒绝；无手工sub绑定或跨账号权限合并。 |
| AC22 | 平台解绑撤旧会话、保留unlinked唯一记录，普通登录不再JIT；无成员/分配裸账号可停用保留，双重证明后重关联到另一UUID；有权账号最后登录方式/最后管理员保护不绕过。 |

以上是后续实现标准，本阶段不声称已满足。设计阶段D01–D06见需求记录。

## 13. 已确认决定与唯一待确认项

以下以本次用户确认覆盖上一版草案，不再将C1–C8当开放问题：

| 决定 | 已确认内容 | 明确代价 / 边界 |
| --- | --- | --- |
| C1 | init/开租户/显式指派所有者的治理例外，可指派自己；原因/标记/审计 | 平台不能隐式读业务；普通加成员仍零角色。 |
| C2 | 追加替换迁移；非空旧数据拒绝，旧开发库重装 | 保留历史checksum，不重写迁移链。 |
| C3 | IdP管外部人员，Starter仅应用访问/授权；oidc无开户/密码重置，停用只停Starter | local/mixed的本地凭据开户仍在线；不代理Admin API。 |
| C4 | oidc/mixed默认JIT裸UUID，零成员/角色、无Starter username、未入租户提示；不按邮箱/用户名关联 | 可能出现同名/同邮箱多个UUID，不自动合并。 |
| C5 | 无外部组映射、SCIM、事件或周期对账 | mixed本地密码不会随IdP停用；有endpoint逐次introspection，G1能力扩展仍待确认。 |
| C6 | 无手工sub预绑定；mixed本地用户近期验密+外部验证自助关联；平台可解绑误建裸账号后再自助关联 | 不提供平台直接绑定/转移，不搬成员/角色；复杂账号合并排除。 |
| C7 | 本地opaque x-token、受限改密会话；默认只退Starter，无全局SSO/back-channel logout | G1仅为无endpoint的外部会话另提refresh，不影响本地策略。 |
| C8 | 单治理写锁、固定内置平台管理员，无自定义平台角色 | 管理写吞吐与平台权限细分受限，未来按需求扩展。 |
| 账号查找（补充确认） | 平台全部账号含裸账号；租户管理员按名称/邮箱搜索全站，界面只显示名称/邮箱/本租户是否已有；选择UUID加入 | 接受跨租户人员存在性和邮箱可枚举，权限/最小字段/限流只降低滥用，不承诺隐藏目录。 |
| 多IdP（补充确认） | 首版至少两个provider可独立配置secret/client/issuer/callback并列登录，测试两条完整路径 | 同sub/邮箱不同issuer不合并，资料映射独立。 |

**G1：推荐，待确认。** 通用支持符合安全profile的OIDC IdP，Keycloak只作例子：有introspection endpoint逐请求检查；无endpoint（如Google/Entra此类接入）登录验ID token后建默认15分钟会话、到期refresh成功才续期，失败失效，无refresh则重新登录；启动不因endpoint缺失报错，claims按provider配置且可空；CI增加无endpoint测试OP。SQL中refresh/周期/绝对期限/租约字段均明确属于这一未确认提案。

G1的“停用后最长一个周期”必须以IdP下一次续期拒绝及其传播为前提；如果IdP仍发token，协议无法提供通用15分钟硬保证，需部署测试/更强同步另案。每次Starter本地状态/角色检查、无效Cookie不回退等保护仍保留。

本阶段只修订上述三个文件并本地提交，不推送、不实施。提交后停止，等待G1确认及用户另行授权实施。
