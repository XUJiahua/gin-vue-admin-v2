# Starter 账号、租户与授权重设计

## 基本信息

- 提出日期：2026-12-10
- 当前状态：`active`；C1–C8、G1、在线provider与P1/P2已确认；当前为设计交互原型阶段，未获产品实施授权。
- 需求类型：身份、租户、授权与 OIDC 设计；优先级高。
- 基线：PR #40，`eff01b57f6d4a77cf9a967d0da818e11fb1e15d5`；既有独立 worktree 的 `feat/identity-tenancy-redesign`。用户明确指定沿用，不另从 main 分叉。

## 用户原始意图摘要

用五个概念简化授权；外部人员由IdP管理、默认JIT裸UUID、本地凭据username、目录搜索/mixed自助关联。G1通用OIDC已确认；本轮新增平台在线provider管理、加密只写secret、SSRF/热生效/防锁死、P1仅页面配置/P2停用保留，以及设计阶段的成熟库选型核实。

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
