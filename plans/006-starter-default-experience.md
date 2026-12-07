# 006 Starter 默认成品与模块接入改进：实施契约

2026-12-07。用户要求实施004/005实验后的五项建议。实施基线/Planned at：`8855674f77adacb8b04f71dedb8a0e013ca4f112`（origin/main，PR22已合并）。独立worktree `starter-default-experience`，分支 `feat/starter-default-experience`。状态：授权实施，尚无本轮实现/测试通过结论。

## 目标和事实

目标：新增模块默认有可读的枚举/业务名称、可用的大字表单、完整的导航归属，并能在落库/授权前检查安装是否接全。不是构建新的在线菜单、任意表单或工作流框架。
004 A0原样生成9/10，UX12英文枚举FAIL；A0-supp1实际原生200%下90px表单label挤叠/下溢但原任务完成验收PASS。H1隐藏同级详情无侧栏当前项，H2用可见静态详情入口合法修复，38/38、共享核心0修改。前两者是默认成品缺口，隐藏详情归属/友好标识/安装工具是减少接入成本。005已解决持续预览和失败诊断，不重做生命周期。
源码依据：modulecontract/manifest.go Field只有Enum值，templates/view.vue.tmpl57–68已有可选enumLabels props但默认回退值，30行固定label90px、16行完整标识220px，EntityId.vue1完整值，registry.js平级pages/hidden、ApplicationNav只RouterLink实际匹配。004安装diff实改五处：runtime-grants.sql、cmd/starterd/config.go、config/starter.go、modules/registry.go和web/modules/index.js。

## 范围、非目标、文件边界

1. 离线manifest/静态展示声明的枚举显示名称与主显示字段；确定性生成、校验、规范manifest/receipt/当前固定验收同步。
2. 生成页/公共表单布局大字/窄屏改进；友好主体/资源展示、完整可访问ID展开复制。优先复用现有Vue/ElementPlus和PageContainer/EntityId。
3. 静态module/page声明中有限详情导航归属、侧栏当前位置、面包屑一致；沿现有router/session/context/dirty guard。
4. 离线安装plan/审阅patch与read-only doctor，真实新下游安装验证；禁止另一套runtime manifest解释器。
5. 默认生成产品UI回归、文档/CI显式接线和原安全门禁回归。

允许：server/internal/starter/{modulecontract,generator,verifier,modules}、cmd/startergen/verify离线CLI、当前contracts/modules示例、web/src/starter/{modules,navigation}/layout导航与面包屑、components/starter、生成/参考业务页的展示、当前self身份投影（仅确需友好显示且不改认证语义）、scripts离线安装/一致性工具与新fixture/显式suite、相应tests/docs/Makefile/CI、plans本任务台账。现有普通页面要证明公共改进真实消费者，勿另造孤立demo组件。新增普通文件可按职责放入这些目录，不固定文件数。

不允许：新增业务/用户/授权schema、改变tenant/owner/AuthorizeAll/委派/last-admin规则、自动grant/Manager、外部role/email自动绑定、旧产品兼容路径/在线菜单/新前端框架、新通用工作流、恢复被退役功能、改历史SQL/checksum/Go module/LICENSE/品牌/web/openDocument.js。不能修改004/005私有资源、冻结证据、测试预期。业务状态流转/服务器时间/领域校验仍属业务；不做第二个大规模独立研究实验，本轮新模块仅作有限产品回归fixture。没有真实部署/DNS/宿主信任或主线合并授权。

## 设计约束：实施前先落决策

### 展示声明

为enum稳定key添加明确展示标签；实施者在PREVIEW类似本轮DECISIONS里先写最小字段形状，再编码。可用每字段enumLabels映射，但必须验证只含真实enum值、标签有界普通文本/无控制字符，明确完整性与缺项策略；当前示例更新以显式完整caption验证默认成品，不依赖wrapper/调用端props。标签不得改变API/DB值或DTO校验，不按label授权、不执行HTML/表达式。保持未知值可识别且不可静默选成合法值。选填主显示字段只能指向已有声明的合适字段；无声明保留明确稳定回退，不猜业务语义、不引任意格式化脚本。

优先扩展唯一当前离线契约，是否需版本标记变化由实际契约决定并说明；不为兼容而新增双reader/major选择枝，不把原九文件计数当安全不变量。确定性、精确重放、完整hash/路径清单、篡改拒绝必须仍成立。升级后的tools/fixtures/verifier一起在当前契约验收，历史结果不重标新版本。

### 标识与表单

业务主名称/编号优先；ID可紧凑显示但有键盘可达的完整值/复制反馈，真实复制仍原字节；不能只靠悬浮tooltip/颜色，长值不会撑破页面。本人displayName/username可从既有live账户可信self投影获取，不能为美化新增跨tenant任意用户名查询，不能以显示名替换身份或增加授权数据可见性。无名/长名/空值有回退。
表单长中文标签/错误/unknown提示/按钮在320/390与原生text-only200%无交叠、裁掉或不可达；真实字体14→28等几何证明而非deviceScaleFactor/rootCSS注入冒充nativezoom。使用公开ElementPlus接口，优先流式/上下标签，不靠私有DOM选择器或任意globalCSS破坏其他页。错误/成功/复制反馈可读屏，tab/focus返回正确。

### 导航归属

声明一个有限parent/navOwner关系即可，不实现在线树编辑或通用表达式。校验目标存在、同module、无环/自指、合理hidden/visible关系、重复与非法引用拒绝。隐藏详情自身的权限独立检查，不从owner继承read/create；归属指向无权可见入口时不显示可绕权限链接。侧栏当前位置/面包屑/工作台入口与标签title应同源，breadcrumb current不可冒充链接，ARIA当前页/位置语义与实际route一致。不得为了高亮强制显示无ID详情常驻入口，不复制公共chrome。合法深链/无效ID/刷新/原生Back、切tenant/撤权/dirty取消/慢响应继续经已有guard，无特判绕过。静态声明仍编译进本地，不从后端下载脚本。

### 安装plan与doctor

明确三个阶段：generated≠installed≠authorized。离线工具从受验receipt/candidate+当前clean源码生成可审阅plan(JSON、完整source/candidate hash、预期变更/未完成项)与有限patch，doctor读源码/计划核Routes、Catalog、允许模块/启用配置、前端descriptor、迁移冲突与最小PG grants/key清单是否齐全。有限当前结构不匹配应明确拒绝或报待人工，不regex静默覆盖未知改动。
新增key/委派profile/实际role分配只报告待批准；doctor不能把有membership/Catalog当已授权，也不能因正常未授权误报安装坏。仅有静态信息时真实DB/授权状态标unknown/待验证，不能伪造live检查。
计划生成/read-only doctor不得访问DB或修改源码。patch只允许当前明确生成新文件和必要接线，不覆盖公共框架/任意路径/符号链接、别的模块或手写演进代码，不覆旧迁移。实际应用可用受审阅patch/既有机制，无需另造任意apply引擎；如提供apply必须精确plan SHA/source前置hash、防stale/冲突、仅allowlist且失败不部分写入。绝不执行SQL/seed/role/grant，不自动扩大runtime权限。PG grant建议与授权建议必须可单独审阅，不能default privileges。

## 权限矩阵与schema

|主体/工具|允许|禁止|
|---|---|---|
|业务用户|原E(key)∩membership允许的数据/动作、合法名称与完整ID|因菜单归属/displayName/label得到数据或操作权限|
|read-only/own/零数据manager|原动作投影与各自合法入口|因显示/安装得到写权限或跨owner数据|
|安装plan/doctor|读当前本地源码/候选，向新输出目录写有限计划/patch|访问生产DB、执行DDL/seed/给role/Manager授权、直接pushmain|
|operator|现有审阅account/access/migration/grants离线流程|将owner/IdPadmin注入app、跳过明确审批|
|app|现有最小PG及同事务审计|启动迁移/seed/工具执行、角色旁路|

Schema：无生产业务表/迁移变化。新fixture模块只在临时下游添加自己的追加SQL，真实最小grants和显式有限授权；所有历史SQL字节不变。展示字段来自既有资源，自有账号投影不新建隐式目录服务。

## 编号验收（全部必须分别留证，不以截图存在代替任务）

1. DX01：新manifest完整声明中文/含特殊普通文本enum标签与主字段，生成两次逐字相同；未知/缺项/多余key/非法标签/字段引用按已定策略严格验证。API/SQL仍稳定原key；28+14分母及行为不放宽。
2. DX02：全新生成页保持原样，无wrapper/手改源码，实际embedded列表/创建/编辑都用声明caption；未知值明确且不自动改写，unknown异常回包单列fault-injected-live。已知值真实CRUD，不用mock证明。
3. DX03：默认生成表单/公共消费者320、390、桌面与原生text-only200%、长标签/错误/unknown文本，字段/标签/取消保存不交叠/裁剪、任务可完成；留字体/几何、截图与真实键盘结果。
4. DX04：名称/编号为主、ID可键盘展开/复制，粘贴精确完整值/反馈可宣布，长ID/名称与缺失回退正确；本人显示友好且不新增跨租户名称数据。不能只视觉截断丢值。
5. DX05：静态隐藏详情归属合法父入口，侧栏当前位置/面包屑/标签正确，无无ID常驻详情菜单；无效/自指/环/跨module/未找到owner与重复声明明确拒绝。
6. DX06：真实详情深链、刷新、原生Back、无ID/非法ID、无权read/create、撤权、tenant/dirty取消/迟到响应，URL/数据/标签/tenant仍一致；归属不增加权限；真实读屏验证label/导航与焦点返回，不能用ARIA树替代Orca。
7. DX07：安装plan只读且确定性，包含完整source/candidate hash/最小接线和PG grant建议/新key待审批；生成plan前后源码和DB未变，不连接生产/不bootstrap。
8. DX08：从全新下游原样生成candidate→独立verify→审阅安装patch/显式应用→doctor安装通过→真实build/embeddedUI/实际动作；新增key默认403，独立manager显式role UI授权后成功，角色/租户边界仍成立。不得手改共享auth/Layout/runner。
9. DX09：每个接线漏项（Routes/Catalog/allow-config/enabled/frontend/SQL-grant）、错hash/碰撞/未知公共结构/非法路径或符号链接/其他module覆盖均明确拒绝或精准diagnostic；不能check总是返回0。范围外授权标unknown，不伪装已经生效。
10. DX10：两个有限声明形状、现有workorders/五页和current生成契约更新一致，生成升级/receipt/refusal/security mutants仍行为拒绝；旧历史结果和SQL字节不变。无双兼容reader/测试skip/改预期换绿。
11. DX11：沿005Environment+显式suites真实PG、独立persona、password/OIDC同Principal授权不变、minPG与整库恢复，保留原backend race/PGbarrier/Keycloak/28+14/mutants/完整verify/delivery/fresh/evolution/deps。新增UI质量项单列，不揉进固定28+14。
12. DX12：最终同一HEAD全部适用CI/starter-gate成功；独立Standards+Spec审查与最多2轮修复；README/生成/前端/安装工具手册精确命令重放。PR Ready但不自动merge/deploy。报告明确人工/公网/平台与其他未覆盖点。

## 实施与验证顺序

M1先将最小接口决策/12AC/权限矩阵/无schema/端口与资源在本worktree计划和台账落盘，然后展示声明/生成/精确重放+定向Go测试。
M2公共排版/标识/导航，state/lint/build与真实默认生成/hidden detail/负权限UI、native200/Orca专项，不同时堆多个环境。
M3安装plan/doctor与正常/漏项/跨路径/漂移负例，新下游端到端证明。若现有结构难以稳定patch，保持安全拒绝和显式人工接线计划，不造通用代码编辑器；但须产出受审阅可应用patch供正常路径验收。
M4最终累计完整验证/CI及证据/PR，等待父安排独立review。只push有实际必要的累计head，勿每里程碑重复全CI。

精确命令按当前工具help落台账，至少：
```
node --test scripts/preview.test.mjs
(cd web && corepack pnpm run test:state && corepack pnpm run lint:starter && corepack pnpm run build)
bash scripts/verify.sh
# 专属PG，STARTER_TEST_POSTGRES_DSN仅此fixture配置：
(cd server && go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev)
python3 scripts/verify-snapshot-mutant.py --out NEW_PRIVATE_REPORT
python3 scripts/verify-delivery.py
python3 scripts/verify-fresh-application.py --out NEW_DOWNSTREAM
python3 scripts/verify-evolution.py --target-commit FULL_SHA
# 新module-plan/doctor/质量suite精确命令在M1定义；不把未来命令当已执行
```
最终执行受005明确前置条件约束；结果mock/fault/live/human/strict分层，首次失败和修复日志保留，源/制品/run/attempt/hash明确，不静默重试改绿。只有新变化/失败/未解决问题才扩大或重复验证，不为重复计数跑冗余全量。

## 资源/交接/停止条件

任务专属state建议`~/.local/state/starter-default-experience-11my3o3u`，scratch由operator按005文档独立预置不超过8GiB；不得借005/004state/CA/key/容器/cache。当前root约6.3GB可用，5GiB guard不降；优先串行、复用本任务不可变Build/受控fixture，不删任何共享cache/他人目录。主动检查资源，缺容量/挂载权限如实报环境阻塞并继续独立可做事项，不能占保留空间/假装所有AC通过。端口建议31701–31719/25501–25509，先确认空闲；只按任务label/完整PID身份停止自己的服务。

modern-web-guidance已搜索相关forms/form-factor-adaptation/breadcrumbs/navbar/responsive-table/accessibility，检索原文在`/tmp/starter-006-web-guidance.txt`（1727行），Worker在写前端前完整读取所用guides，必要时自己search/retrieve补充，按实际引用报告，不凭记忆造规则。root未在此轮应用前端代码。

若必须改业务授权/认证语义、引入schema/弱化receipt/path校验、改生产环境或删除其他任务资源才可继续，先报告实际理由与替代，不自行扩张。记录清晰设计微调可自主推进；用户无须反复审批已授权可逆工作。

所有修改在worktree，生成/临时DB只属本任务。Worker不创建subagent/reviewer、不自行approve/merge/deploy。完成提交、累计Draft PR、实际CI/current source/Build和逐AC证据后父安排双轴review，最多2轮返修。最终报告格式STATUS COMPLETE或STOPPED；STEPS逐步真实命令/结果；FILES CHANGED；NOTES含偏差/失败/未知项；不以“实现完成”掩盖未验收。
