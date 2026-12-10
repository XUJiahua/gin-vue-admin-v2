# Starter 账号、租户、角色与 OIDC 设计草案

状态：**待用户确认，尚未实现**。日期：2026-12-10。代码核对基线：`eff01b57f6d4a77cf9a967d0da818e11fb1e15d5`（PR #40），分支 `feat/identity-tenancy-redesign`。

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
| OIDC | `externalauth/session.go`、`bindings.go`、`runtime/starter_oidc.go`：已支持多 issuer、精确绑定、逐请求 introspection、本地启用检查、加密 access token、短会话，无 refresh。当前绑定与会话另有 generation；新设计用绑定不可变 ID 与删会话替代。 |
| Keycloak 失效证据 | `web/tests/oidc.spec.js` 的 disabling 用例已有“停用后下一请求拒绝”证据；不能据此声称删除、所有种类 logout 或任意 IdP 都同样即时，也不等于会同步修改本地账号/成员。 |
| 邮箱事实偏差 | `migrate/sql/v2/0001_accounts_postgres.sql` 的 `sys_users` 无 email；`oidc.md` 已说明历史 matching-email 用例实际是同名未绑定拒绝。后续要补真正邮箱碰撞测试。 |

## 2. 五个概念与两层

| 中文名称 | 定义与边界 |
| --- | --- |
| 账号 | 全局唯一人员标识、完整用户名、显示名、启用状态；可以有本地密码和/或多个明确绑定的外部身份。登录方式不决定权限。预留 deleted_at 墓碑以拒绝已删除身份；首版不开放删除入口，用户名不回收。 |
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
| 平台账号 | `platform.accounts.read/create/update/resetPassword/manageIdentities` | 仅 `platform`；create/update/resetPassword/manageIdentities 均依赖 read。update 包含全局启停；manageIdentities 管增删登录方式，不等于 resetPassword；不开放硬删。 |
| 平台租户 | `platform.tenants.read/create/update/assignOwner` | 仅 `platform`；后三者依赖 read；create 和 assignOwner 另依赖 accounts.read 以选定负责人。 |
| 平台分配 | `platform.assignments.read/manage` | 仅 `platform`；manage 依赖 read + accounts.read；只分配/撤销内置平台管理员。 |
| 平台审计 | `platform.audit.read` | 仅 `platform`；平台治理与身份事件，不读取租户业务审计正文。 |
| 租户信息 | `tenant.read/update` | 仅 `tenant`；update 依赖 read，update 仅改显示名，平台负责整体启停。 |
| 成员 | `members.read/manage` | 仅 `tenant`；manage 依赖 read；可增、停用、启用、移除，但分配变化还需 assignments.manage。 |
| 租户开户 | `accounts.create` | 仅 `tenant`；依赖 members.read/manage；只能创建新全局账号并原子加入当前租户，不能更改已有全局账号凭据、身份或状态。 |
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
| 平台管理员，未加入租户 | 全局开户/启停/重置/身份绑定、开租户、显式指派所有者 | 仅可查看治理所需所有者摘要、指派记录；不浏览完整租户成员/角色 | 无 |
| 租户所有者 | 本租户开户、改租户名 | 本租户全权限，可分配所有者给别人 | 本租户已安装模块完整权限 |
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

### 3.3 显式治理边界：必须单独确认

“平台没有租户业务权”与“平台可把自己指派为所有者”意味着不能把日常同层授予规则按字面用于所有治理操作。以下是用户要求能力所必需的**显式例外**，不可暗藏在 Guard 中：

| 入口 | 被持有的权限 / 建立的事实 | 限制 |
| --- | --- | --- |
| 空库 `starterctl init` | 操作员建立第一位平台管理员 | 初始化事务只可成功一次；无 HTTP bootstrap；非空平台分配拒绝重放/接管。 |
| 平台页面开租户 | platform.tenants.create 建立租户、内置角色、首位成员与所有者分配 | 完整单事务；必须指定启用账号；没有“先建无所有者租户”中间态。 |
| 平台页面“指派所有者” | platform.tenants.assignOwner 授出固定租户所有者角色 | 只允许新增/恢复所有者，不可代授任意租户自定义角色；目标可为本人。需填写原因、版本确认，写明将获得全量业务权。 |

这三种操作记录明确 action/source；不伪装为平台已拥有 `projects.*`。指派自己是“不能修改自己的分配”的唯一在线例外；如果不接受这个例外，就无法同时提供“平台可自行加入为所有者”的用户要求。**推荐保留例外并公开展示，待确认 C1。** 平台若只想成为普通成员，应先成为所有者，之后由另一所有者调整其分配；不增加第二种平台越界授予接口。

平台来源的成员与所有者分配都标记“由平台指派”，包含首次/最近指派者、时间、原因和审计链接；租户成员页持续可见，即使后来普通编辑也不抹去来源。成员移除后重新加入可查历史审计；同一成员暂不支持清除来源标记。租户所有者可移除平台加入的人（包括该租户的一个所有者），仍遵守至少一名所有者保护。

### 3.4 最后管理员、并发与审计

- 平台至少一个**账号启用、未删除且有平台管理员分配**的人；每租户（包括停用租户）至少一个**账号启用、未删除、成员启用且有内置所有者分配**的人。不能用自定义等价权限矩阵冒充所有者计数。外部 IdP 的实时可用性不能成为本地事务可保证的事实。
- 启停账号/成员、删除分配、移除成员均检查提交后的计数。平台停用账号若使任一租户零所有者，整体 409，返回平台可见的需交接租户 ID/显示名，不披露业务。先在线指派继任者，再停用。
- 推荐首版所有身份/租户/角色/分配写入串行锁一个既有平台设置行；PostgreSQL `SELECT ... FOR UPDATE`，SQLite `BEGIN IMMEDIATE`。锁后重读操作者、目标、版本、全部受影响计数；账号停用和跨租户写均用同一锁顺序。牺牲管理写并发换取可靠简单；业务 CRUD 不拿这个锁。
- version 是普通乐观锁，非 generation。成员、角色、账号、租户独立 version；每位成员另有分配集合 version，替换/移除/重新启用时递增，避免并发覆盖。单事务验证 version、授权、全部计数、写变更与审计。初始化也使用该锁。不存在“先检查再另外提交”。
- 登录先在锁外完成密码验证或远端 OIDC 交换/introspection，发会话前在锁内重读账号、密码凭据/绑定 version 与启用状态；变化就拒绝并重新登录。这样并发重置/解绑不能在清会话后又签发一个基于旧凭据的有效会话。远端网络调用不占治理锁；普通读取、退出和过期会话清理不需要治理写锁。
- 审计写失败则全部回滚，禁止成功响应后异步补审计。认证失败另记脱敏安全日志；它不伪装为事务成功事件。
- 撤权在下一次服务授权检查生效；已通过检查的请求可能完成，不承诺跨请求、数据库与 IdP 线性一致。业务关键写仍以既有单 Decision 约束前读/写，不把角色存在性缓存到 token。
- 平台不提供租户硬删，本期只停用/启用。硬删账号、业务 owner 重分配、账号合并均排除，避免审计与历史归属悬空。

## 4. 典型使用流程

1. **首次安装**：显式离线 install/migrate；`starterctl init` 交互输入首位管理员用户名与临时密码，或仅 OIDC 模式下明确 issuer/sub 与用户名。一次事务建账号、平台内置角色/分配、初始化标记及审计。密码不出现在 argv/JSON/日志，首登强改；OIDC 分支无临时本地密码。之后不再需要 account/access/Manager JSON。仅 OIDC 的首位绑定需运维从可信 Keycloak 管理信息取得 sub。
2. **开租户**：平台账号页在线开户或选择已有启用账号；租户页输入显示名、首位所有者，服务生成租户 ID；一键建立上述完整初始集合。首位所有者可为平台管理员本人，明确平台来源，不自动加入其他租户。
3. **组建团队**：所有者创建“租户管理员”“只读成员”等角色；按完整用户名添加已有账号，或在当前租户页创建新账号并加入。开户和加入原子完成，可选择初始角色，仍检查 assignments.manage 和可授边界；失败不留下孤儿开户。既有用户名碰撞不修改原账号，提示改走精确添加流程。
4. **日常授权**：角色矩阵展示本人可授范围；在成员详情勾角色、提交当前分配集合 version，一次替换所有 changed 项。列表展示原值/目标值与影响；不强制另外调用预览接口或拿 plan hash 才能保存，服务器在事务中复算。
5. **停用与移除**：停用成员暂停其全部分配，启用经过恢复检查后原样生效；移除删除分配但保留业务历史 owner 和审计。账号全局停用关闭所有登录与租户访问；不会删除成员。租户停用阻断租户入口与业务，保留所有成员/角色，平台可恢复。
6. **本地密码**：管理员设临时密码（推荐24小时有效），账号先取得仅允许修改密码/退出的5分钟短期凭据，不能访问 /me 完整租户数据或业务；改密后撤销全部旧会话并重新登录。reset 同样强改且立即撤销旧凭据，租户管理员不能重置已有全局账号密码。支持自己验证当前密码后改密；密码12–72个UTF-8字节，无控制字符、不截断，沿用bcrypt保存。
7. **OIDC 登录**：见第 5 节；完成绑定才使用同一本地账号/角色。登录后落在“平台”或“选择租户/待加入”入口，不固定跳到 projects。零业务权限用户能正常进入账号与团队管理，不伪造业务读权。

## 5. OIDC / Keycloak 串联

### 5.1 权威来源与部署模式

**推荐：Starter 是应用账号、租户、成员、角色、分配与启用状态的权威；密码凭据由选定的认证方式管理。Keycloak 是外部认证权威。** 混合是凭据并存，不是两边任意覆盖账号或权限。

| 方案 | 优点 | 代价与推荐 |
| --- | --- | --- |
| Starter 管账号，Keycloak 只认证 | 本地权限模型唯一、在线开团队无需 IdP 管理凭据，多 IdP 可组合 | OIDC 人员要先在 IdP 存在并明确绑定；**推荐首版**。 |
| Keycloak 管全部账号生命周期，Starter 镜像 | 企业目录统一，IdP 开户可同步 | 要 Admin API/SCIM/事件/对账、冲突与失败补偿；只有 OIDC 部署还较自然，独立本地模式受损。首版不选。 |
| 双向管理/Starter 代理 Keycloak 开户 | 用户可从同一 UI 管外部密码 | 跨库无法同事务，有部分成功、重试、凭据存储与归属争议；增加 provisioning job/outbox，首版不选。 |

配置草案（新键，未实现）：

```yaml
starter:
  auth:
    mode: mixed                 # local | oidc | mixed；缺省 local
  oidc:
    public-base-url: https://app.example.com/api
    session-key-env: STARTER_SESSION_KEY
    session-ttl-seconds: 900
    providers:
      - id: corporate
        label: 企业统一身份
        issuer: https://sso.example.com/realms/company
        client-id: starter-web
        client-secret-env: STARTER_OIDC_SECRET
        provisioning: prebound  # prebound | jit；缺省 prebound
```

| 模式 | 页面和认证 | 配置校验 |
| --- | --- | --- |
| local | 只显示密码登录；开户要求临时密码；OIDC 路由不注册 | 不接受 providers/外部绑定操作，配置冲突启动失败。 |
| oidc | 只显示 provider 登录；开户建本地账号并显式绑定，不生成本地密码；重置入口指向 IdP 管理说明 | 至少一个 provider；本地登录/密码 reset 入口关闭，即便数据库遗留 hash 也拒绝。 |
| mixed | 两种入口并列；新账号选本地、OIDC 或两者 | 账号仅具有实际建立的凭据；无本地凭据的账号不能被“重置密码”偷偷加上本地恢复入口，新增本地方式需独立“启用本地登录”操作、全局身份管理与审计。 |

切换模式属于部署变更，启动不能悄悄增删凭据；去掉 provider 后其会话下一次请求拒绝。变更前先确保平台和每租户有可用管理员；仅 OIDC 的 IdP 故障影响全站认证，这是明确代价，不内置绕过登录。灾难恢复用受控备份/部署恢复，不能通过重跑 init 接管非空库。

### 5.2 首次登录与明确绑定

| 选项 | 推荐与代价 |
| --- | --- |
| 预建账号 + issuer/sub 精确绑定 | **默认推荐**。平台管理员在线管理已有账号的外部绑定；租户管理员只能在“新建全局账号并加入当前租户”的事务中绑定新账号，不能绑定/改绑已有全局账号。sub 来自可信 IdP 管理信息，非从邮箱推导。对预开户有一步操作成本。 |
| issuer+sub JIT | 提供按 provider 显式开启的可选模式：验签、state/nonce、PKCE、首次 introspection 都通过后，原子建立全新账号与绑定，不创建成员或任何角色。适合大企业 SSO 首次进入；代价是本地空账号与后续团队加入步骤。 |
| email/username 命中已有账号自动关联 | **不支持**，包括 email_verified=true；邮箱回收、外部同名和多 issuer 都不能取得既有账号。 |

JIT 只查 `(issuer,sub)`，已有禁用/关闭绑定不得新建替身绕开；并发首次登录用唯一约束收敛为一个账号，失败回滚账号和审计。用户名用服务端生成的 `sso-<随机不可猜测串>`，遵守全局规范，不采用 preferred_username 覆盖/争抢本地名字。页面允许本人查看并复制完整用户名供团队添加；用户名首版不可修改。显示名可以来自经验证的 claim；不影响身份。

已有账号的绑定由平台管理员精确输入 provider/sub 并确认变更影响；不能把管理员当前浏览器收到的某个 sub 自动套给被编辑账号。解绑删除该绑定全部会话，保留关闭记录；不允许将同一 `(issuer,sub)` 在线转给另一个账号，误绑先关闭并人工核实，账号合并/改绑流程另案设计。关闭记录保留唯一键，JIT 不复活。

用户自行“添加登录方式”可在 mixed 中作为明确绑定流程：已登录账号近期再次验证已有凭据，外部独立 state/nonce/PKCE 回调验证，二者都成功才增加该账号的新绑定；不通过名字查找账号。受限改密凭据不能用此入口。首版推荐先交付平台绑定，新登录方式的自助绑定可延后，见 C6。

### 5.3 OIDC 下三个管理动作的含义

| 动作 | Starter 的行为 | Keycloak 的行为 |
| --- | --- | --- |
| 新建账号 | 建立本地应用账号，选择 provider、明确 sub 建绑定，平台可见；租户开户同时加入当前租户 | 首版不调用 Admin API；人需已在 Keycloak 存在。页面说明“请先在身份提供方创建人员”；不接受其外部密码。 |
| 重置密码 | local/mixed 且有本地凭据：只重置本地临时密码；OIDC-only 账号不显示本地重置按钮 | 外部密码、临时密码与首登强改由 Keycloak 管理员设置；提供固定配置的管理入口/说明，不把 secret 带入链接。 |
| 停用账号 | 仅全局暂停 Starter 使用，撤销本地/OIDC 会话，实时 live-account 检查兜底；启用不复活已删会话 | 不停用外部用户，不影响其他应用；页面明确“停用 Starter 访问”。 |

平台在线开户/开租户在三种模式都存在；OIDC 模式创建的是应用账号和绑定，不声称已在企业目录开户。若用户要求“一键同时建 Keycloak 用户”，需确认改用第三方案并增加独立可靠任务与补偿，而不是把远端调用放在数据库事务里假装原子成功。

### 5.4 生命周期与失效时效

| 变化 | 推荐语义与时效 | introspection 的边界 |
| --- | --- | --- |
| Starter 停用账号/解绑/撤销分配/停用成员 | 提交后的下一次检查拒绝相应访问；删除相关会话，角色/成员实时读取 | 无需向 IdP 查组或同步成员；已通过检查的并发请求可能完成。 |
| Keycloak 停用/删除用户 | 每个受保护 OIDC 请求都 introspect，无 active 缓存；IdP 返回 inactive 后当次拒绝 | 依赖固定版本 IdP 行为与传播；现有停用用例应保留，新增删除和已发 token 用例。不是把 Starter 的 enabled 自动改为 false。 |
| Keycloak 组/角色变化 | 不影响 Starter 分配 | introspection active 不表达应用授权，也不保证旧 token 中组/角色 claim 已刷新。 |
| Keycloak 故障 | 登录/会话请求 503，不回退本地凭据；mixed 用户可显式退出失效外部会话再主动选择本地登录 | 不能自动忽略无效 Cookie，退出是清 Cookie/撤会话的专用入口而非业务降级。 |
| mixed 账号在 Keycloak 停用 | 该外部会话失效；本地登录仍可用，除非另停用 Starter 账号 | **这是选择 mixed 的代价**。企业离职若要求一处全停，应使用 oidc 模式或人工先停 Starter。 |

会话 TTL 默认 15 分钟，部署上限 60 分钟，取本地 TTL/ID token/access token expiry 最小值；Keycloak fixture 推荐 access token 5 分钟，生产另按企业策略设置。无 refresh/隐式续期。即使某 IdP 未即时反馈停用，当前 Starter 会话也不超过上述本地上限；不能把“会话到期”说成“本地账号生命周期已同步”，也不能承诺该 IdP 后续仍会阻止被停用者重新认证，需上线前专项实测。

**首版不引入 SCIM、Keycloak 事件监听或周期对账。** 这减少后台服务和同步状态；代价是 IdP 用户删除后本地账号/成员/审计仍保留，由管理员清理，页面不声称 IdP 人员实时在线。标准 back-channel logout 可作为下一步增强，收到已验证 logout token 后立即删对应会话，但它不是账号禁用同步，也不能代替 introspection。若要“IdP 离职自动暂停 Starter 所有登录方式”，应另立有幂等、重放、顺序、对账和最后所有者恢复策略的生命周期同步需求。

IdP 从外部停用最后所有者时，本地数据库无法阻止它。不能为守住计数继续放行失效 token；租户可能暂时无人能登录，平台应指派其他可用账号为所有者。建议平台和重要租户至少两人，非强制第二审批。仅 OIDC 所有管理员同时不可用时需 IdP 管理/恢复，不假造本地旁路。

以上时效是基于协议与本地检查的设计推论，不是本阶段实测。参考：introspection 查询 token 活性，而非用户同步；[RFC 7662](https://www.rfc-editor.org/rfc/rfc7662)、[Keycloak OIDC endpoints](https://www.keycloak.org/securing-apps/oidc-layers)。Keycloak 文档也区分结束 SSO 会话与撤销 outstanding access token，因此不能把各种 logout 等同：[管理指南的 Managing user sessions](https://www.keycloak.org/docs/latest/server_admin/)。

### 5.5 外部组/角色映射

**推荐首版不提供 group/role → 成员/角色映射**，包括平台管理员的显式映射。登录只认身份，本地授权唯一；代价是团队分配在 Starter 管一次，不随企业组自动变化。

如果以后允许，至少要：精确 issuer/client/稳定 group ID 白名单；每条租户映射由该租户具有相应键和范围的管理员创建，平台不能单独代授；映射不授内置所有者/平台管理员、不修改映射创建者自己的分配；每次生效重验操作者仍具可授范围，角色扩权使映射失效；区分同步分配与人工分配，组移除只删同步来源；对账受同一事务锁与审计约束、不能撤尽最后所有者。这里会新增来源合并/长期授权责任，明显增加复杂度，故不为“可能需要”提前建表。外部 role claim 仍完全忽略。

### 5.6 会话、退出、多 issuer 与资料

- 沿用 Authorization Code + S256 PKCE、一次性 state/nonce、精确 issuer/aud/azp/iat/at_hash 验证；只接受已配置 HTTPS issuer，开发仅 loopback HTTP；成熟 go-oidc/oauth2，不接受业务 API 直连外部 token。
- 浏览器只持 opaque HttpOnly 会话 Cookie；数据库存 hash 和绑定会话 hash 的 AES-GCM access token 密文；生产 `__Host-`、Secure、SameSite=Lax。Cookie 写请求精确 Origin；本地管理仍只显式 x-token，环境开发 Cookie 不能进管理 API。
- 推荐本地凭据也使用可撤销的 opaque 会话 token（通过 x-token 发送），避免再保留 JWT 黑名单体系；业务不解析权限声明。临时密码登录只建 purpose=password-change、5 分钟受限会话，服务端逐请求检查 purpose。正式本地会话默认 1 小时，无静默续期。模式不变，但前端登录协议需更新，见 C7。
- 默认“退出 Starter”只删除当前会话、清 Cookie/本地 token，不影响其他应用 SSO。密码更改/重置、全局停用撤销该账号全部 Starter 会话；解绑撤销对应绑定的会话。即使当前外部 Cookie 失效，仍允许精确 Origin 的幂等退出清理；不能借退出返回业务数据。
- 首版不做全局 SSO logout；若后续做，使用已配置 post_logout_redirect_uri 和标准 RP-Initiated Logout，明确提示影响其他应用。不把删除 Starter Cookie 当作退出 Keycloak。
- 多 issuer 以配置中精确 URL 为标识，provider ID 只是稳定配置别名；同 sub 不同 issuer 是不同身份。同账号可有多个明确绑定；同 issuer/sub 永远唯一，不自动合并账号；issuer URL 改动是新身份提供方接入，不修改旧字符串伪装迁移。
- 显示名与邮箱不是身份键。推荐本地账号显示名由本地管理；外部绑定另保存最近经验证 ID token 的 displayName/email/emailVerified 快照，仅在成功登录时更新，标注来源，不覆盖本地显示名。email 可空、不全局唯一，不用于恢复/邀请/匹配。多 issuer 不互相覆盖快照，前端可查看各来源。首版不增加 UserInfo 的额外逐请求依赖。
- 本地用户名保持小写 ASCII、字母开头、5–64 字符，点/下划线/连字符规则沿用；对所有开户来源做同一规范化和唯一约束。OIDC preferred_username 冲突不关联、不覆盖；JIT 生成名字，预建账号由管理员选名字。

back-channel logout 若实施须验证签名、issuer、aud、iat、events、sid/sub、jti 重放且拒绝 nonce；精确定位绑定/会话，不能拿普通 ID token 当 logout token。[OIDC Back-Channel Logout 标准](https://openid.net/specs/openid-connect-backchannel-1_0.html) 是扩展参考，本草案 schema 不提前加入 sid/重放表。

## 6. HTTP API 草案

路径省略 `/api`。沿用 `{code,data,msg}`、真实 HTTP 状态码、列表 data 数组与 limit/offset；可用现有 meta.hasMore，无 total。受保护响应 `Cache-Control: no-store`。默认 body ≤16 KiB（角色 ≤64 KiB），拒绝未知/重复字段与尾随 JSON，列表 limit 1–100，offset 0–100000。认证密码请求 ≤4 KiB；不记录其正文或参数。

| 方法 / 路径 | 输入与行为 | 权限 |
| --- | --- | --- |
| GET /starter/me、/starter/capabilities | 当前账号、平台能力、启用租户 ID/显示名；capabilities 新协议不含 profile/Manager/generation | 正式登录；仅自己的上下文 |
| POST /starter/auth/login | username、password、captcha；返回正式或强改密码会话、expiresAt、nextAction | auth.mode 允许 local；统一失败信息、IP/用户名速率限制 |
| POST /starter/auth/change-password | currentPassword、newPassword；正式或强改会话，完成后重新登录 | 当前账号本人；OIDC-only 拒绝 |
| POST /starter/auth/logout | 撤销当前会话，Cookie 精确 Origin，失效 Cookie 亦可清理 | 无业务返回，幂等 |
| GET /starter/auth/oidc/providers；现有 /:provider/start、callback | 配置白名单；callback 完成 prebound/JIT | 登录流程约束，第 5 节 |
| GET/POST /starter/platform/accounts；GET /starter/platform/accounts/:id | 平台列表可按用户名精确过滤；GET详情；POST username/displayName/credential（local临时密码、external精确provider/sub数组，可在mixed下同时建立） | platform.accounts.read/create |
| PATCH /starter/platform/accounts/:id | displayName、enabled、version；不能变 username/ID/凭据；启停保护并撤会话 | platform.accounts.update |
| POST /starter/platform/accounts/:id/reset-password | temporaryPassword、version；仅已有本地凭据账号，返回无密码 | platform.accounts.resetPassword |
| POST/DELETE /starter/platform/accounts/:id/password-credential | POST temporaryPassword/version/reason，明确启用本地登录；DELETE version/reason，仅撤本地方式；不删除账号 | platform.accounts.manageIdentities；POST还需resetPassword，mode必须允许local；删除最后可用方式409，撤会话并审计 |
| GET/POST/DELETE /starter/platform/accounts/:id/identities[/:bindingID] | 精确 provider/sub；关闭绑定需 version；不支持换绑到另一个账号 | read / manageIdentities；写还需 accounts.read；删除最后可用登录方式返回409 |
| GET/POST /starter/platform/tenants | POST displayName、initialOwnerAccountId、reason；返回完整租户版本 | platform.tenants.read/create |
| PATCH /starter/platform/tenants/:id | displayName、enabled、version；保留最后所有者 | platform.tenants.update |
| POST /starter/platform/tenants/:id/owners | accountId、reason、tenantVersion；原子加入/恢复成员并新增固定所有者分配，可指派自己 | platform.tenants.assignOwner；治理例外 |
| GET/PUT /starter/platform/accounts/:id/assignments | GET 平台角色集合及 assignmentVersion；PUT roleIds、assignmentVersion，只能固定管理员角色，不能改自己 | platform.assignments.read/manage |
| GET/PATCH /starter/tenants/:tid | GET 租户 ID/显示名；PATCH displayName/version | tenant.read/update |
| GET/POST /starter/tenants/:tid/members | POST 完整 username；只返回该账号 ID/显示名的最小结果，并原子加入；重复409 | members.read/manage |
| POST /starter/tenants/:tid/accounts | 新账号 credential + displayName + username，可附 roleIds；开户/绑定/加入/初始分配同事务 | accounts.create + members.manage；附角色再需 assignments.manage |
| PATCH/DELETE /starter/tenants/:tid/members/:mid | PATCH enabled/version/assignmentVersion；DELETE 带同版本删除成员与全部分配 | members.manage；恢复或删除分配需 assignments.manage，执行第3节边界 |
| GET/POST /starter/tenants/:tid/roles；PATCH/DELETE /roles/:rid | name、description、permissions；修改/删除带 version；builtin 只读 | roles.read/manage 与完整矩阵边界 |
| GET/PUT /starter/tenants/:tid/members/:mid/assignments | roleIds、assignmentVersion、memberVersion；一次原子替换 changed 项，不能本人 | assignments.read/manage |
| GET /starter/platform/audit；GET /starter/tenants/:tid/audit | 受限事件类型、resource、时间筛选；无密码/token/外部原始声明 | platform.audit.read / audit.read |

不增加全局模糊“找人”接口。租户侧精确添加失败统一“无法添加该账号，请核对完整用户名或联系平台管理员”；不区分不存在、已全局停用、外部绑定状态；已是本租户成员可以409明确提示。精确匹配本身仍会暴露有限存在性，接受这个组队必需代价，限制调用频率、记录异常，不宣称零枚举。tenant/member/account/role ID 均由路径选取并再次查归属。

roles 删除要求无分配（包括暂停），否则409列出本租户受影响者；管理员先批量撤掉相关分配。平台账号没有硬删除 API；全局账号显示名修改只平台或本人（本人资料接口可后续补充），租户管理员不能改影响其他租户的全局信息。绑定关闭后若该账号仍有本地或其他有效配置 issuer 方式才允许；本地 last-admin/owner 保护也检查可用登录方式存在，但不声称远端人员一定启用。

## 7. 页面清单

继续用 `web/src/view/starter` 和现有模块注册；平台与租户在共享布局下分组，不新建另一套前端框架。

| 页面 | 核心操作与必要反馈 |
| --- | --- |
| 登录 / 首次修改密码 | 按模式显示入口；受限会话只显示改密；成功后重新登录。 |
| 平台 · 账号 | 在线创建、查看状态与登录方式、改显示名、停用/启用、本地临时密码重置、精确外部绑定；平台管理员分配放账号详情。明确外部密码去 Keycloak 管。 |
| 平台 · 租户 | ID/显示名/状态、首位所有者、开租户、指派所有者/自己加入，展示影响与原因输入。不能在此查看业务数据。 |
| 平台 · 审计 | 账号、租户与指派追踪；指派记录链接回租户/账号，不泄漏租户业务。 |
| 租户选择 / 无权限 | 多租户选空间；无成员或无业务权仍可进入自己的账号信息和获准管理入口。 |
| 租户 · 成员 | 精确用户名添加、当前租户开户、启停/移除、分配角色；显示所有者、“你”、登录方式的最少信息、“由平台指派”与追踪。自身分配控件禁用并说明。 |
| 租户 · 角色与授权 | 同一矩阵展示业务和管理键、范围；自定义角色 CRUD、成员角色集合、变更影响。内置所有者只读；本人持有角色的权限编辑禁用。 |
| 租户 · 设置与审计 | 显示名修改、治理与业务事件；权限受 tenant.update/audit.read。 |

页面隐藏按钮只是可用性，服务端独立检查；冲突保留草稿供核对，未知提交结果不自动重放。密码字段提交后清空、不回显、不下载包含密码的计划文件。

## 8. Schema 草案与迁移建议

独立 [SQL 草案](identity-schema-draft.sql) 使用 PostgreSQL 与 SQLite 共有语法；UUID 在服务生成，不依赖数据库扩展。时间由服务以 UTC 写入；SQLite 每连接开外键。SQL 不带 DROP、seed 或 AutoMigrate，不应直接当真实迁移执行。

| 对象 | 拟用表 | 主要约束 |
| --- | --- | --- |
| 账号/本地凭据 | starter_accounts、starter_password_credentials | 账号 ID/规范用户名唯一；密码 hash 单独存，must_change 与 expiry；无密码行即无本地登录方式。 |
| 租户/成员 | starter_tenants、starter_tenant_members | 真租户 FK；每租户账号唯一，成员 ID 不复用；分配集合 version。 |
| 角色/矩阵 | starter_roles、starter_role_permissions | tenant_id 空只允许固定平台管理员；租户内名称、builtin 唯一，权限范围形状检查；编译目录进一步限制键。 |
| 分配 | starter_platform_assignments、starter_tenant_assignments | 同一个“分配”概念的两种物理表，避免 NULL 多态 FK 绕过；平台复合 FK 强制 platform 角色；租户复合 FK 同时绑定成员/角色的 tenant。 |
| 外部身份/会话 | starter_external_identities、starter_sessions、starter_oidc_flows | issuer/sub 唯一，关闭保留；会话身份不可改；本地/OIDC/强改会话形状检查。 |
| 锁与初始化标记 | starter_identity_settings | 固定 singleton 行，带初始化完成时间；仅内部锁/配置，不是新的授权对象。 |
| 治理审计 | starter_identity_audit_events | actor、目标、tenant、source、reason、before/after 的脱敏结构；无账号/成员 FK，移除后仍可追溯。业务 audit 原表保留。 |

SQL 中成员保存 platform_appointed_*，分配也有 platform/operator/tenant 来源；应用保持平台来源不能被普通编辑擦掉。唯一索引/外键可阻止跨租户角色分配；不能靠 CHECK 保证跨行最后所有者或“不改自己”，这些必须由锁内事务服务保证。密码长度/复杂度、编译 key 白名单、内置矩阵不可改、绑定不可转移也属于服务边界。数据库写凭据只交给受控服务/迁移，不能把任意 SQL 操作者纳入应用授权保证。

### 8.1 推荐：追加一次破坏性迁移，旧开发库重装

保留已发布迁移原字节与 ledger checksum，在实施当时的末尾追加一个新迁移；当前基线末尾为0011，因此可能是0012，以实际合并基线为准。该迁移建新表并删除旧授权/开户证明/旧会话表；**没有旧授权自动翻译或双读兼容**。

- 迁移前显式离线工具检查：若旧账号/授权/业务表存在任何实际数据，拒绝执行并说明“请备份并重建专用开发库”；不能把旧权限静默丢掉后让业务数据失主。用户已同意旧开发库重装，不等于授权删除不明数据库。
- 全新安装会先执行历史链，再追加迁移删除空的旧表；这有短暂冗余，但遵守 append-only。旧 ledger 仍真实记录原 checksum。迁移后 production startup 检查新 catalog，不启动 seed。
- 移除旧 `starter_access_*`、`starter_memberships`、`starter_membership_managers`、历史 `starter_platform_admins`、`starter_account_provisions`、旧 `starter_identity_bindings/starter_oidc_sessions/starter_oidc_flows`；旧 `sys_users/jwt_blacklists` 在新账号/会话链上线后删除。业务表、业务 audit 与 migration ledger 保留定义。最终 DROP 顺序在真实迁移前基于 FK catalog 核对，本草案不执行删除。
- install/migrate 与 init 分离；init 创建内置平台角色和第一个分配，开租户事务创建内置所有者矩阵。新模块显式安装更新所有者矩阵并写审计/版本，不能生产启动补权限。
- 不迁移旧业务数据。未来若确有保留需求，须另做显式 account/tenant/owner 映射与 backfill 验收，不复用旧管理员身份猜测归属。

**备选**：重写为干净的新 migration 链，修改根“迁移只追加”规则，并明确这是新发行线、禁止原 ledger 升级。优点是新安装简洁；代价是历史证明/脚本/下游演进约定重做，误连旧库风险更大。本期推荐追加方案，待 C2 确认。这里“破坏性”指新迁移对空旧结构的替换，不授予自动删除非空数据库权限。

## 9. 审计事件与威胁模型

事件至少包含 eventId、UTC 时间、actor（或 operator:init）、认证方式、tenantId（平台为空）、action、resourceId、requestId/traceId/spanId、source、reason、脱敏 before/after。Keycloak sub/issuer 仅在有权身份审计里可见；租户审计不泄露其他绑定/邮箱。业务正文、password/hash、cookie/token、PKCE verifier、client secret 不入审计；成功密码变化只记“已设置临时凭据/已改密”。治理事件保留完整权限矩阵和角色 ID 变更，便于追责。

| 类别 | 必备事件 |
| --- | --- |
| 初始化 | identity.initialized |
| 账号 | account.created/updated/enabled/disabled；password.temporary_set/changed；identity.bound/closed；account.jit_created |
| 租户 | tenant.created/renamed/enabled/disabled；tenant.owner_appointed（含平台指派原因/本人标记） |
| 成员 | member.added/disabled/enabled/removed |
| 角色与分配 | role.created/updated/disabled/enabled/deleted；assignment.granted/revoked；builtin.catalog_updated |
| 会话 | session.login/logout/revoked；强改会话建立与完成；登录失败、未知绑定、IdP故障另入脱敏安全日志，不含原始 token |

同一复合操作记录父事件与必要子事件，全部同事务。平台来源既写全局治理事件，也供该租户审计检索（同一 event tenantId 可索引，无需两份不一致副本）。JIT 创建与身份绑定同事务，Cookie 只在提交成功后发出。

| 威胁 | 防护与验收重点 |
| --- | --- |
| 权限提升 | 完整旧/新矩阵 ≤ actor E；管理键不代替可授边界；禁止本人分配及本人持有角色矩阵变更；暂停后恢复重验全部角色；DTO 拒 forged scope/profile/builtin。 |
| 跨租户 | tenant FK 与复合分配 FK；实时成员；授权后分页；Decision 前读/写复用；别租户 ID 返回范围外，不能凭角色 ID 越界。 |
| 平台越权 | 平台角色不参与 tenant Guard；指派所有者只能专用入口、原因、持久来源和租户可见审计；凭据重置/身份绑定的全局代管能力同样审计。平台管理员是受信任的身份管理者，能通过重置本地密码影响账号，不能声称“绝不可能代入租户”。 |
| 账号枚举 | 无模糊搜人；完整用户名才添加；统一失败、限流；平台可见账号目录属于授权能力。首次密码登录真假用户做等价失败处理。 |
| 外部身份劫持 | issuer/sub 唯一、issuer配置白名单；禁止 email/用户名自动关联；绑定不可转移；state/nonce/PKCE；JIT无授权；外部角色忽略；禁止直接外 token；Cookie 无效不回退。 |
| 并发撤尽所有者/管理员 | 所有治理写同锁后重读、提交后计数、version与审计同事务；PostgreSQL barrier 两连接竞争证明至多一个成功，SQLite实际写事务证明不产生零人。 |
| CSRF/会话窃取 | HttpOnly/Secure、Cookie写精确Origin；本地显式header；会话hash/加密access token，短TTL；改密、解绑、停用撤销。 |
| 管理员已撤权仍提交草稿 | 提交时锁内重算全部权限，不信任 capabilities/前端预览；角色/成员/集合 version 冲突，失败不写成功审计。 |
| 临时密码滥用 | 凭据仅限改密、短期到期、密码12–72字节且bcrypt保存、不回显；首登完成前无业务；管理员可知初始密码是代管的明确边界。 |
| IdP故障/外部最后所有者失效 | fail closed；本地计数不假装知道远端状态；平台显式指派恢复，建议多位持有人；mixed本地可用性与企业离职语义明确。 |

## 10. 实施时需要改写的契约与文档

本阶段不改以下现行规则；确认后实施要一次更新，不在代码里保留旧语义：

| 位置 | 改写内容 |
| --- | --- |
| 根 AGENTS.md / AGENT.MD | membership 上限改为“启用成员是租户门槛”；删除 Manager/profile/generation/离线行政委派，写入本人不可变分配、完整矩阵边界、显式平台治理例外及最后所有者。保留单快照、事务审计、离线迁移、完整交付验证。 |
| 根 README / README-en、docs/starter/README、operations | JSON account/access bootstrap 改 init + 平台开户/开租户 + 团队流程；模式配置、临时密码、离职处理；删除 retired CLI 的可执行说明。 |
| architecture / members / roles / account-provision / oidc | 五概念、真实租户、两层权限、暂停恢复、线上开户与绑定、模式/预绑定/JIT、无外部同步及治理例外。account-provision 改为账号生命周期手册，不继续介绍旧计划。 |
| aiDoc/modules/starter-boundary.md、aiDoc/frontend-backend/starter-contract.md | 新服务/DTO/Principal边界；新capabilities协议与API；不含profile/Manager/代次/preview hash。 |
| schema-lineage / legacy-schema / legacy-data-inventory | 新追加替换迁移、空旧结构条件、非空拒绝、明确无数据兼容与后续显式映射。 |
| generator / testing / production-delivery / evolution / handoff | 新建fixture、固定28/14语义映射、session/配置/DB最小权限、下游安装演进与回滚限制、真实Keycloak证据。 |
| contracts/access 样例及现有 plans | 旧plan不再是支持路径；移除生产文档入口。历史证据保留历史标识，不篡改旧报告宣称新语义已通过。 |

退役平台、plugin、在线工具、旧 Casbin 路由继续不注册。本设计的新平台 API 只注册本文的有限身份治理能力，不恢复上游管理产品。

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

另外新增独立管理专项：唯一授予规则的正反例、跨角色并集可授、完整旧/新矩阵、本人分配/共享角色、停用恢复/移除、跨租户FK、最后管理员/所有者、账号全局停用涉及多租户、平台指派自身及持续来源、精确用户名枚举、临时密码强改、模式切换、全流程审计回滚。28/14 不覆盖这些新风险，不能以数量未变宣称已验收全体系。

### 11.3 本地 dev 与 disposable Keycloak/CI

- `server/internal/starter/e2e`、`testfixture`、`runtime/*test.go`、`access/*test.go`、`localauth`、`externalauth`、`migrate`、starterctl fixtures 全面换模型；业务模块仍使用注入Guard与同一Decision，不在各模块复制新授权规则。
- `web/tests/members.spec.js`、`roles.spec.js`、`oidc.spec.js` 及 provisioning 用例改为真实平台在线开户、开租户、团队授权；保留本地密码与OIDC绑定到同一账号后同权、外部管理员不授权、本地即时撤权、Origin与无回退控制。provisioning 不再写手工account/access计划。
- 一次性 Keycloak realm/client/user 仍由 runner 按精确 owner 创建/清理。每个 live case 独立 Dataset/persona/realm/client，随机凭据只在私有文件，不从外部 issuer/生产导入。禁止长期服务和复用用户预览；端口由 runner 在保留端口外分配。
- 开发 local 模式不依赖容器；需要OIDC再启动专属 disposable Keycloak。业务 client 保持 confidential + Standard flow + S256，禁用 password grant，显式aud mapper；Admin API凭据仅属于测试控制面，用于停用/删除外部用户，不进Starter运行配置。
- 增加 local/oidc/mixed 三模式的登录入口和路由拒绝，prebound未绑定拒绝、JIT开关/并发/零授权/关闭身份不复活、多issuer同sub、真邮箱与用户名碰撞、external-only无本地重置、mixed离职边界。新建账号/绑定/分配失败的审计回滚在Go与PG验证。
- 固定镜像digest新增：Keycloak停用、删除、用户logout、realm sign-out、token撤销分别测已发token下一请求与时间；上游故障503、无JWT回退；短TTL到期；Starter退出不等于SSO退出。记录实际失效时效，不通过弱化断言掩盖语义变化。
- production strict-TLS 与 development OIDC 分开交证据；重跑安全Cookie、Origin、加密access token、真实IdP停止。仅OIDC无法登录时仍不回退。首版不增加Admin API/SCIM/group mapper/事件监听的“伪通过”测试。
- 生成模板、模块重放、fixed verifier、receipt mutant 与 catalog检查、最小PG权限/备份恢复、两应用evolution都随schema和auth变化更新；保留代码独立测试方向，不能让模板自己认证自己。

本阶段验证只做文档diff/相对链接/路径一致性；SQLite内存执行SQL草案为辅助约束核对，不算实现验收。不运行服务、完整verify、PG或Keycloak。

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
| AC01 | 空库init一次建立首位平台管理员；并发/再次init不能接管；mode分别可用，密码不入计划/日志。 |
| AC02 | 平台页面全流程在线开户、开租户、选首位所有者；失败审计回滚，无无主租户/半开户。 |
| AC03 | 真租户ID/显示名与账号完整用户名可用；无角色成员无业务权，平台无成员不读业务。 |
| AC04 | 创建/编辑/分配完整矩阵不超过本人有效并集；超键、超范围、跨层或跨租户拒绝。 |
| AC05 | 本人分配变更、本人成员启停/移除、本人持有角色矩阵变化拒绝；所有者无需第二管理员即可管理全租户。 |
| AC06 | 平台指派所有者（含自己）必须走专用入口；原因/来源/审计与租户标记保留；普通租户Guard无平台旁路。 |
| AC07 | 最后启用所有者/平台管理员不能被并发撤尽；账号停用跨多个租户原子检查；PG与SQLite均有证据。 |
| AC08 | 停用暂停全部分配、启用恢复且重验可授范围；移除删除分配，重新加入不复活；无generation。 |
| AC09 | 租户开户只新建全局账号并加入本租户；不能重置/改绑/停用已有全局账号；完整用户名添加、限流与统一失败。 |
| AC10 | 临时密码只能改密、首登强改、到期与重置撤会话；正式会话/受限会话不可混用。 |
| AC11 | local/oidc/mixed配置和路由严格一致；external-only无本地回退，切模式不自动产生凭据。 |
| AC12 | 精确issuer/sub绑定、预绑定默认、可选JIT仅新账号零授权；邮箱/用户名碰撞绝不关联；并发JIT只一账号；外部角色不授权。 |
| AC13 | 外部Cookie每请求introspect且live-account；异常503/失效401，无JWT回退；直接外token拒绝；Origin/PKCE/nonce/state/TLS通过。 |
| AC14 | Keycloak停用/删除/logout实际时效有固定digest证据；mixed本地不随外部停用的边界明确；Starter退出不影响全局SSO。 |
| AC15 | AuthorizeAll同SQL快照、单Decision、分页前scope、requiredKeys交集；原固定28项与独立14项逐项通过，snapshot/owner/missing-read/missing-role变异体仍失败。 |
| AC16 | 所有治理/业务变更与相应审计同事务；版本冲突不丢更新；日志/审计无凭据或业务正文；平台身份代管可追踪。 |
| AC17 | 追加迁移保留历史checksum，对非空旧数据拒绝；新空库两种数据库安装成功；启动不建表、不seed；最小PG权限/备份恢复通过。 |
| AC18 | 前端平台账号/租户、租户成员/角色授权及模式登录可用，键盘和读屏可操作；文档/生成/离线工具不再依赖旧计划。 |
| AC19 | 退役legacy/plugin/在线生成路由全身份继续未注册；新平台有限API不恢复上游产品。 |
| AC20 | 完整verify、适用PG/Keycloak/strict-TLS/生成/delivery/evolution与精确HEAD CI/starter-gate通过，独立源码review；未覆盖项、风险、SHA与证据逐项报告。 |

以上是后续实现标准，本阶段不声称已满足。设计阶段D01–D06见需求记录。

## 13. 待用户确认的决定

用户已经确定的五概念、两层、在线开户/开租户、暂停恢复、无旧兼容等不再重复作为开放问题。以下选择会影响实施边界：

| 决定 | 推荐 | 代价 / 其他选择 |
| --- | --- | --- |
| C1 平台指派与自分配例外 | 保留init、开租户和显式指派固定所有者的治理例外；指派自己有原因、标记、审计 | 日常“不可改自己”需明确例外；若要求绝对无例外，就不能由平台自行成为所有者，必须改产品要求。 |
| C2 迁移方式 | 追加替换迁移、非空旧数据拒绝、专用旧开发库重装 | 历史空表先建后删；重写链更整洁但需改append-only契约与发行线，不推荐。 |
| C3 OIDC权威与在线开户 | Starter管应用账号/授权，Keycloak管外部凭据；不代理Admin API | OIDC开户前要先在Keycloak建人；若要求一个页面同时建外部人，需追加可靠任务与补偿。 |
| C4 首次OIDC登录 | 默认prebound，提供按provider显式开启的JIT，JIT永不自加成员/角色 | JIT会产生待加入账号与随机完整用户名；若更强调最小范围，可首版只做prebound。 |
| C5 外部组与生命周期同步 | 首版无group/role映射、SCIM、事件/对账；逐次introspection，保留人工清理与本地暂停 | mixed本地方式不会随外部停用；强一处离职应选oidc，自动全停另案。 |
| C6 绑定与资料 | 平台在线绑定；租户仅绑定新建账号；先不做自助绑定/跨账号改绑；外部资料只做来源快照 | 误绑与账号合并需人工核实；显示名不随外部自动覆盖。 |
| C7 会话与退出 | 本地也改为opaque x-token；受限改密会话；默认仅退Starter，暂不做SSO/back-channel logout | 需改本地登录协议与fixture；换来统一撤销，不保留JWT黑名单；仍保留外部加密token及introspection。 |
| C8 管理写并发与平台角色 | 首版单治理写锁、固定平台管理员，不做自定义平台角色 | 管理写吞吐较低、平台不能做细分运维角色；以后有需求再按租户锁与平台角色扩展，不提前增加概念。 |

本阶段提交后停止，等待用户确认上述决定或修订；未确认不进入实现。
