# Starter 账号、租户与授权重设计

## 基本信息

- 提出日期：2026-12-10
- 当前状态：`active`；设计修订阶段，C1–C8按本次用户修订已确认，G1推荐待确认；未获实施授权。
- 需求类型：身份、租户、授权与 OIDC 设计；优先级高。
- 基线：PR #40，`eff01b57f6d4a77cf9a967d0da818e11fb1e15d5`；既有独立 worktree 的 `feat/identity-tenancy-redesign`。用户明确指定沿用，不另从 main 分叉。

## 用户原始意图摘要

用五个概念替换离线计划与Manager/profile/成员上限/generation；平台/租户在线治理。用户追加确认：外部IdP管人员，oidc无开户/密码重置、默认JIT裸UUID；本地凭据才有username；全站名称/邮箱找人、mixed自助关联、首版双provider。Keycloak为集成例子，通用OIDC能力G1另待确认。

## 影响范围与排除项

- 本阶段只交付 [设计](../../../../docs/starter/identity-design.md) 与其 SQL 草案，登记需求并本地 commit；不推送、不开 PR、不进入实现。
- 不改运行代码、真实迁移、现行安全约定或验证执行；不启动长期服务，不使用用户保留的 18888–18890、28180–28185 端口。
- 后续涉及 Go/Gin/GORM、Vue/Element Plus、schema、离线初始化、生成器与独立验收；保留上游 module 名称。不提供旧授权兼容或生产数据自动导入。

## 已确认约束

- 两层；平台管理员、租户所有者内置，租户自定义角色；同层只能授出本人具有且范围以内的权限，不能改自己的分配。
- 平台不隐式读租户业务；显式加入/指派必须审计并在成员页标记。最后平台管理员/最后启用所有者受并发保护。
- local/mixed的平台与租户管理员仅创建本地凭据账号，租户开户只入本租户；oidc不开户/重置，停用只停Starter访问。临时密码首登强改，无邮件邀请。
- oidc/mixed首次外部登录默认按issuer/sub JIT裸账号，无任何租户/角色；账号内部仅UUID，username只在可选本地密码凭据。显示名/邮箱来自每次成功登录的验证声明快照，可空、仅显示/搜索，不参与身份。
- 平台看全部账号含裸账号，可按显示名/邮箱搜索并直接加租户（零角色、平台标记）；租户有权者可搜全站，UI只显示名称/邮箱/是否在本租户，提交选中UUID。旧“精确用户名添加/防枚举”决定已被覆盖，明确接受目录可枚举的隐私代价。
- 无手工sub预绑定；mixed本地用户从我的账号近期重验密码、外部state/nonce/PKCE验证，再用同一发起本地会话完成自助关联。平台可解绑误建裸账号供后续重新关联；无直接转移/复杂账号合并，不搬成员/角色。
- 首版多IdP，至少两个provider独立issuer/client/secret/callback与登录入口，测试覆盖两条路径。
- 成员停用暂停分配，启用恢复；移除删除分配；业务 own/tenant 与 requiredKeys 保留。
- 不按email/username自动关联、不信外部角色、不接受外token、不因失效外部Cookie回退。C1治理例外、C2追加替换迁移、C5无外部同步/映射、C7本地opaque与仅退出Starter、C8单治理锁/固定平台角色均按推荐确认。

## 推荐，待确认 G1

- 通用OIDC：有introspection endpoint逐请求检查；无endpoint登录验ID token、默认15分钟会话，到期refresh成功才续，失败失效；无refresh则重登，禁止因已声明endpoint故障降级。启动不因缺失endpoint失败；每provider配置claims字段，缺失可空；CI除Keycloak增加无endpoint测试OP。
- “IdP停用后最长一个周期失效”依赖下一次续期/认证拒绝及IdP传播，不是OIDC协议的通用硬保证；需实际部署证据。refresh密文、轮换CAS/租约、绝对期限（推荐8小时）和失败不放行业务在SQL/设计中均标为G1草案。
- 实施时需将AGENTS.md/oidc.md的“never skip introspection”、无refresh、只支持Keycloak强字段/RS256等约定改为能力profile；本阶段不修改这些现行文件。

## 设计验收与权限、schema

- D01：核对指定文档与代码，列出事实偏差并提供路径依据。
- D02：设计覆盖五概念、权限矩阵、授权、保护、流程、API、页面、审计、威胁模型与编号实施 AC。
- D03：落实已确认OIDC来源/默认JIT/账号与凭据分离/搜索/自助关联/多provider；G1能力分支、时效前提、CI与契约改写明确标记待确认。
- D04：交付不在真实迁移目录的 PostgreSQL/SQLite SQL 草案，说明数据库约束与服务事务边界、破坏性追加迁移选择。
- D05：更新受影响契约、固定28/14与新增专项；C1–C8标已确认，仅G1待确认，实施AC共22项。
- D06：文档检查通过后本地 commit；不推送，停止等待确认。
- 权限矩阵、schema 影响、实施 AC 与验证命令集中见设计文档，不在此复制另一套标准。

## 当前进展

- 首版设计提交为`6dcbb04baf1e9f380c80ad600fe5c323a0abe29f`。本次仅修订设计/SQL/本记录三个文件，以该提交为父提交新增本地修订commit，不推送、不实施。
- 复核`externalauth/config.go:143`附近：现行启动强制introspection端点、RS256及openid scope；session.go不保存refresh，需按G1确认后改写；新设计已补纯OIDC先JIT再以UUID init，以及解绑误建裸账号后安全重关联流程。
- 本阶段按纯文档选择验收：`git diff --check`、本地 Markdown 相对链接/路径一致性检查；草案在内存 SQLite 开 FK 执行并检查关键约束（只是设计辅助，不是运行时验收）。
- 首版检查保留历史：文档与内存SQLite13表、12项拒绝/两项阳性通过。本轮另行执行（均退出0）：`git diff --check`；`python3 -`核对空白、链接、源路径、围栏、22项AC/C1–C8；`python3 -`内存SQLite建13表，检查username已移出账号表、16项非法写入拒绝，以及裸UUID/重复资料/可空用户名、两issuer同sub、会话策略、link证明、退出级联删flow、先撤会话再解绑/重关联和跨租户FK。无文件数据库或新增测试脚本；提交前运行`git diff --cached --check`。
- 运行时、PostgreSQL、Keycloak/无endpoint测试OP、完整`bash scripts/verify.sh`均未运行；纯文档提案，SQL不在真实迁移目录。两数据库共用DDL仅实跑SQLite，不能证明JIT/关联/refresh服务逻辑或PG事务行为。不启动服务，无CI/PR链接。
- 事实补充：历史platform_admins表、旧binding自撤销、旧matching-email用例语义均已记录；本轮确认现行启动强制introspection端点与无refresh，详见设计“事实核对”。

## 后续待办

- 本轮文档检查与本地提交后停止；等待G1确认和另行实施授权，已确认的C1–C8不重复询问。
- 实施必须使用一次性数据库、完整 verify 及 PostgreSQL/Keycloak/生成/delivery/evolution 专项，精确最终 HEAD CI/starter-gate 与独立源码审阅。
