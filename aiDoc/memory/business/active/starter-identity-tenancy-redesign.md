# Starter 账号、租户与授权重设计

## 基本信息

- 提出日期：2026-12-10
- 当前状态：`active`；设计阶段，等待用户确认后才实施。
- 需求类型：身份、租户、授权与 OIDC 设计；优先级高。
- 基线：PR #40，`eff01b57f6d4a77cf9a967d0da818e11fb1e15d5`；既有独立 worktree 的 `feat/identity-tenancy-redesign`。用户明确指定沿用，不另从 main 分叉。

## 用户原始意图摘要

用账号、租户、成员、角色、分配五个概念，替换离线计划及 Manager/profile/成员范围上限/generation；平台页面能开户、开租户，租户在线组队授权，并明确 Keycloak 串联方式。

## 影响范围与排除项

- 本阶段只交付 [设计](../../../../docs/starter/identity-design.md) 与其 SQL 草案，登记需求并本地 commit；不推送、不开 PR、不进入实现。
- 不改运行代码、真实迁移、现行安全约定或验证执行；不启动长期服务，不使用用户保留的 18888–18890、28180–28185 端口。
- 后续涉及 Go/Gin/GORM、Vue/Element Plus、schema、离线初始化、生成器与独立验收；保留上游 module 名称。不提供旧授权兼容或生产数据自动导入。

## 已确认约束

- 两层；平台管理员、租户所有者内置，租户自定义角色；同层只能授出本人具有且范围以内的权限，不能改自己的分配。
- 平台不隐式读租户业务；显式加入/指派必须审计并在成员页标记。最后平台管理员/最后启用所有者受并发保护。
- 租户管理员可创建全局账号，仅加入当前租户；精确用户名添加成员。临时密码首登强改，无邮件邀请。
- 成员停用暂停分配，启用恢复；移除删除分配；业务 own/tenant 与 requiredKeys 保留。
- 不按 email/username 自动绑定，不信任外部角色，不接受外部直连 token，逐请求 introspection，无效外部 Cookie 不回退。

## 设计验收与权限、schema

- D01：核对指定文档与代码，列出事实偏差并提供路径依据。
- D02：设计覆盖五概念、权限矩阵、授权、保护、流程、API、页面、审计、威胁模型与编号实施 AC。
- D03：比较 OIDC 来源、模式、首次登录、在线操作、生命周期、外部映射、会话、多 issuer、dev/CI，并给出推荐与代价。
- D04：交付不在真实迁移目录的 PostgreSQL/SQLite SQL 草案，说明数据库约束与服务事务边界、破坏性追加迁移选择。
- D05：列明需改写契约、固定 28/14 项与专项验收；列出待确认决定。
- D06：文档检查通过后本地 commit；不推送，停止等待确认。
- 权限矩阵、schema 影响、实施 AC 与验证命令集中见设计文档，不在此复制另一套标准。

## 当前进展

- 已读取指定文档，核对 accountprovision、access、members、externalauth、localauth、runtime、schema 与独立验收；设计与 SQL 草案已交付，待用户确认，不实施。
- 本阶段按纯文档选择验收：`git diff --check`、本地 Markdown 相对链接/路径一致性检查；草案在内存 SQLite 开 FK 执行并检查关键约束（只是设计辅助，不是运行时验收）。
- 检查结果（均退出0）：`git diff --check`；`python3 -` 检查新文档空白/相对链接/引用源路径/代码围栏、20项实施AC与8项决定；`python3 -` 内存SQLite执行13表DDL、12项非法写入拒绝、停用保留分配/显式删除两项阳性与FK一致性。未保留数据库或新增测试脚本。提交前另运行`git diff --cached --check`。
- 运行时、PostgreSQL、Keycloak、完整 `bash scripts/verify.sh` 均未运行；本次为文档提案，SQL不在真实迁移目录，不改变执行行为。兼容两种数据库的DDL仅实跑SQLite；PG可执行性与事务行为待实施专项证明。不启动服务，无CI/PR链接。
- 事实补充：历史platform_admins表仍存在；旧binding允许撤销自己；旧matching-email浏览器证据实际为同名未绑定拒绝。其余用户背景与代码一致，详见设计“事实核对”。

## 后续待办

- 等用户逐项确认设计末尾的决定；更新同一记录后方可实施。
- 实施必须使用一次性数据库、完整 verify 及 PostgreSQL/Keycloak/生成/delivery/evolution 专项，精确最终 HEAD CI/starter-gate 与独立源码审阅。
