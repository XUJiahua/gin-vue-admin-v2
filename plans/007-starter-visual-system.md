# 007 Starter 企业应用视觉系统：V2 到生产的设计与实施契约

2026-12-07。状态：用户已确认 V2，授权依据本方案实施；本文不是实现或验收通过报告。

## 1. 目标、基线与交付方式

目标：现有 Starter 页面与新增模块默认获得 V2 的视觉层级、公共操作、响应式与可访问体验。业务只声明展示元数据、提供实际字段和动作，不再逐页重建应用外壳。继续 Go/Gin/GORM + Vue 3/Element Plus，不实施 Next.js/React 迁移。

已批准视觉来源：独立原型分支 `prototype/starter-visual-study`，固定提交 `e9c589ccc452e66b56ed42a8072ba67917058085`；文件 `/home/jiahua/.paseo/worktrees/11my3o3u/starter-visual-prototype/web/prototypes/inspection-visual.html`，37724 bytes，SHA256 `20a51ba5a55dc37c49e458b4a198bc31df7ba60a0522cb389561f92a123f6e7a`。B 版本为方向，A 为对照。V2 的截图和交互记录在同目录 `screenshots/v2-*` 与 `plans/visual-study.md`。原型是内存演示，不含真实身份、权限或 API；其测试不能当生产证明。公网隧道此前 429，不承诺现成公网地址。

实现承接已从 origin/main `8855674f77adacb8b04f71dedb8a0e013ca4f112` 隔离创建的 `starter-default-experience` worktree、`feat/starter-default-experience` 分支。006 最新已核检查点 `48525d85b3d9a7dbccea3c4a81297f3f6b0148c2`；Worker 可能继续推进，开始007前记录实际父提交及diff，不重置或覆盖006。006已有12项DX验收继续有效，未完成项如实保留。

同一 Paseo Worker 顺序执行006→007，当前命令自然结束后进入007；不让两个实现者并改布局/模板。交付一个006+007累计 Draft PR，最终同一HEAD完整验证，再由父安排独立Standards/Spec双轴review。中间结果不套用最终HEAD，不逐里程碑重复完整CI。没有自动合并、部署或域名变更授权。

## 2. 产品体验与范围

沿V2实现：

- 页面标题/说明/主操作层级明确，正文有稳定的留白、边界和可读密度。
- 列表以业务名称/编号为主体，标识为辅助；枚举有真实中文标签，状态文字配适度色调。
- 详情按已有业务字段分组，主要内容与元信息区分，窄屏单列；保留语义标题与明确返回路径。
- 辅助操作使用一致线性图标，hover和键盘focus均有提示；关键业务动作仍有文字。
- 普通业务画面不铺设长篇声明；品牌持续可见，关于入口可直接打开完整原文、链接与许可证。
- 桌面、390/320px、浅/深色、forced-colors、原生200%文字放大与键盘均可完成任务。

必须保留真实能力：当前租户、本人账号、面包屑、标签导航、刷新权限、退出与认证未知态恢复、PreviewVersion、无权限与撤权反馈。不能因原型缺少这些控件而删除生产能力。

消费范围：工作台、projects、workorders、customers、attachments、members、access角色与授权页，以及登录页的公共品牌/主题/关于呈现；离线生成模板与新的原样生成下游必须获得同样默认体验。各页只用自身真实字段与动作；不要求人为增加详情路由或领域状态。

非目标：新搜索API、全局数据统计、看板/工作流、批量操作、个性化在线菜单、全新权限模型、跨租户名字目录、前端框架迁移、在线主题编辑器。没有真实查询支持就不显示假搜索框；不能把当前分页筛选/行数冒充全库筛选/总量。巡检完成/风险等领域语义不进入通用底座。

## 3. 结构与公共 Interface

使用小而实际复用的模块，保留现有业务与状态层。视觉层不读取token、不自己加载membership、不执行权限推断。Seam放在现有应用布局、PageContainer、EntityId和生成视图。

```text
静态模块/最终capabilities/租户会话状态（现有）
                 ↓
Application Layout：品牌 / 实际上下文 / 导航 / 标签 / 工具 / 关于
                 ↓
PageContainer：标题说明 / 主操作 / 可选真实筛选 / 内容与反馈
                 ↓
共享 tokens、IconAction、StatusBadge、EntityId、普通Vue业务内容
                 ↑
离线 manifest → 确定性模板 → 同样的默认页面
```

### 3.1 Tokens 与页面结构

新增一份作用于Starter根的语义样式，建议 `web/src/style/starter-application.scss`。token 使用 `--starter-*`，与既有Element主题变量联动：page/surface/raised、text/muted/border、accent/focus、有限status tone、space/radius。文字使用rem、unitless行高；布局使用自然高度、可换行的flex/grid和逻辑属性。禁止为视觉恢复固定64px顶栏、大量绝对定位或全局私有Element DOM覆盖。

建议基准：正文约0.875–1rem，标题1.5–1.75rem，节标题1.0625–1.125rem，行高1.5左右；4/8px节奏换算rem，面板约0.75rem圆角，边界清晰且阴影克制。具体颜色、比例和密度以V2实际截图和生产长文/上下文适配为准，须记录差异原因。长标题、提示与按钮不靠硬截断才能排下。

复用现有 `PageContainer(title, description, notice)` 与 `#actions/default`，按真实消费者增加可选filters区；旧调用无需无效占位slot。可增加轻量 `InfoSection(title, description, default)`，仅当至少两个真实详情消费者需要相同标题/分组语义时建立。不造通用CRUD配置器或只透传class的多层包装。

### 3.2 IconAction

建议 `web/src/components/starter/IconAction.vue`。Interface只接受明确icon、必需label、disabled/loading，以及确实需要的pressed状态，输出click。以原生button或公开el-button封装统一44px以上触摸目标、focus-visible、hover/focus提示、loading/disabled表现。label为普通文本，不能由组件猜动作或权限。

优先静态导入已安装 `@element-plus/icons-vue`，不加图标库/CDN，不扫描整库。SVG使用currentColor并从可访问树隐藏；按钮本身有准确名称。主题名称随下一操作改变；导航开合名称与expanded同步；disabled不丢失必要原因。title不是唯一提示，tooltip不能遮挡操作或只支持鼠标。

图标化：主题、关于、移动导航、折叠、复制、已有搜索/清除、刷新权限等辅助动作。退出可使用明确可访问名称及提示；新建、保存、取消、删除/终态确认等关键动作保留可见文字，状态与权限原因不只显示图标。图标按钮不持有业务授权、router或会话逻辑，原事件处理保持。

### 3.3 枚举与标识

复用006严格 `enumLabels`/`displayField` 与EntityId，不引另一套运行时manifest解释器。StatusBadge接受 `label` 与有限tone（neutral/info/success/warning/danger），始终显示文字；未知值显示“未知状态：原值”等明确文本，不自动写回/选中合法选项。

为使新生成模块无需wrapper获得同样能力，可在当前离线字段声明增加可选 `enumTones` 静态映射：key只能来自该字段Enum，value只能来自上述有限tone，未声明统一neutral。enumLabels仍按006完整性校验；tone不推断领域状态、权限、可写性或排序。映射不接受HTML、CSS、class名或表达式。若调整当前规范版本，生成、receipt、锁、固定验证一起更新，仅一种当前格式，不添加兼容reader。字段在API/SQL中仍用原稳定值，无DDL。

displayField优先显示已有名称/编号；EntityId提供紧凑摘要、键盘可展开的完整值与真实完整复制。保留复制失败时可选文本与status反馈；长ID/长名/空名有稳定回退，不新增任意账号查询。业务名和身份标识不能相互替代授权语义。

### 3.4 列表、详情、表单与反馈

表格保留table/th/表头关系、实际分页与完整数据能力。主体字段有阅读优先级，辅助ID/时间适度弱化但可读取。操作列一致，危险动作有原确认，不因图标化把点击热区挤小。窄屏优先换行/合理列布局，必要二维表允许标注且可键盘滚动的横向区域；不得把重要字段无入口隐藏，也不维护两份同时可聚焦的桌面/手机DOM。

详情使用普通Vue布局：标题与明确返回、重要状态/主动作、业务内容、辅助元信息。只在真实字段存在时显示时间/owner等。复用006navOwner/current语义、原深链/query/tenant/dirty/viewEpoch。不得把V2内存路由/浏览器历史技巧复制到生产旁路。

表单沿006上下label和自然高度，错误/帮助文本在相关字段附近，按钮可换行。打开/关闭表单、409保留草稿、临时网络失败保留、撤权清数据、迟到响应隔离均沿原控制器。Loading/空数据/无权限/失败分别表达；copy、保存等反馈可宣布。不能为了布局把403改成空表或吞错误。

### 3.5 应用工具与“关于与许可”

在公共布局提供info图标入口，名称“关于与许可”；登录入口也可到达。打开只改变本地dialog状态，不请求认证/角色数据、不导航、不清草稿、不增加viewEpoch。关于、导航抽屉、确认框等打开时暂停PreviewVersion自动切换，关闭后遵守原dirty/认证保护。

将原完整版权/公司/团队/许可证/商用提示文字与全部链接保留在dialog内，保留可见品牌/logo；从V2复制的声明区需逐字/链接核对。受保护的 `web/src/components/bottomInfo/bottomInfo.vue`、`web/openDocument.js` 与根LICENSE保持字节不变；可把未改BottomInfo作为关于内容消费者，并完整补齐V2原声明内容。许可证可作为本地静态完整文本打包，明确来源且校验与根LICENSE相同，不依赖网络加载或富文本注入。

这是可审计的展示重组，不删除/改写/弱化原声明，不给出新的法律判断。仓库记录展示迁移、原文字/hash和新入口；关于不可因无数据权限、离线或登录状态不可用而消失。若内容来源冲突，保留两者并明确来源，不自行裁掉“不美观”句子。主画面无原长footer和空占位。

使用已有ElementPlus公开dialog或原生showModal机制，选择一种；确保命名、背景隔离、初始焦点、Esc/顶部/底部关闭与返回invoker。长文在320px/原生200%可滚动到底，关闭始终可达；不自行叠加第二套焦点陷阱。打开关于前后的表单值/主题/tenant/筛选与导航状态保持一致。

## 4. 权限矩阵与schema

|主体/场景|允许的变化|保持的硬约束|
|---|---|---|
|业务用户、own/tenant|读取既有授权数据的新版展示和原合法动作|E(keys)与membership交集、owner与版本、同事务审计不变|
|只读/只写/无read用户|符合实际capabilities的入口和准确反馈|不因导航/图标/样式新获读写；不为只写强行读取列表|
|零数据Manager/platform无tenant|原管理入口/矩阵/预览完整可用|独立Manager/profile/委派上限/last-admin，不推导业务权限|
|未登录/认证未知|登录恢复、主题与关于静态内容|不解锁受保护动作，不重放密码/SSO，不无效cookie回退|
|生成/安装工具|新增纯展示元数据、确定性产物和有限安装报告|不执行SQL/seed/grant，source/receipt/路径检查不放宽|

生产schema无变更，不新增业务字段/表，不修改历史SQL/checksum。临时下游fixture的自身迁移、有限权限与seed仍须显式且仅属本任务。禁止修改认证/业务授权服务或新增names目录；若验证发现真实非视觉缺陷，单独记录因果和范围后处理，不借视觉任务重构核心。

## 5. 文件落点与执行顺序

允许文件：上述公共样式/模块，`web/src/view/layout`、`web/src/view/starter`及登录公共chrome，`server/internal/starter/{modulecontract,generator,verifier}`当前展示契约/模板，当前contracts示例，UI/工具测试、显式fixture/suite、必要CI调用与维护文档。不是要求每个目录都改；新增模块必须有实际消费者。

禁止：替换框架、改Go module/品牌/保护文件/历史SQL、改权限或OIDC语义、重写005生命周期、放宽guard/CI/负例、更改004/005冻结结果、触碰他人服务/cache/CA/私钥。原型不整体cherry-pick到生产包，不部署A/B选择器、原型reset、内存fixture、测试态按钮或“研究说明”。

执行里程碑：

1. V1 范围冻结：006当前测试自然完成；保存实际提交、原DX结果及pending。将007设计与逐项决策写入当前worktree，更新累计任务范围与验收（006 DX01–12加007 VIS01–14），先提交契约再修改007源码。
2. V2 公共层：tokens/PageContainer/IconAction/StatusBadge/关于和真实chrome，保留所有事件与状态控制；用实际页面检验设计密度，完成定向state/lint/build。
3. V3 消费者与生成：迁移上述真实页面、当前展示声明与生成模板；全新下游列表生成文件保持原样，无wrapper/手修；通过安装plan/doctor、默认体验与真实授权任务。
4. V4 累计交付：最终源码固定后完整适用验证/CI、视觉截图及原生大字/Orca；一个Draft PR；父独立双轴审查，最多2轮源码review返修。没有新修改/失败/未解决问题不重复昂贵全量。未覆盖项不得写成全部完成。

## 6. 编号验收（额外14项，不替代006十二项）

|编号|完成条件|
|---|---|
|VIS01|V2来源commit/hash已固定；真实生产品牌保持，主区没有长footer；关于全文/链接和完整LICENSE核对通过，保护文件字节不变。|
|VIS02|工作台/五业务页/access/登录公共chrome一致；真实账号、tenant、面包屑、tabs、权限刷新、退出、预览提示可达，未复制原型假上下文。|
|VIS03|辅助按钮使用统一图标，准确动态可访问名称/hover与focus提示/至少44px目标/forced-colors可辨；关键业务按钮与状态保留文字。|
|VIS04|真实列表和适用详情有清楚主次、分组/动作与稳定间距；完整字段可到达，不伪造筛选/计数/时间/业务动作；父对桌面和窄屏实际图作视觉审阅。|
|VIS05|新下游原样生成页默认获得公共视觉、enumLabels/displayField/可选enumTones；两次生成一致，非法tone/key拒绝，28+14/receipt与安装doctor继续成立。|
|VIS06|完整ID键盘展开/真实复制一致与失败回退，长名/长ID/无名正确；不增加跨tenant查询，辅助文案不代替身份。|
|VIS07|隐藏详情的navOwner/current、深链/刷新/原生Back/无效ID和标签仍正确；无权入口与归属不增加权限，无额外常驻无ID详情菜单。|
|VIS08|只读/只写/own/撤权/零数据Manager/platform无tenant、401/403/409、tenant切换/dirty取消/迟到响应与原认证未知恢复不回归。|
|VIS09|1440/390/320px、原生Firefox textZoom200%（实际14→28等几何）、长中文/错误/未知文本、亮暗与forced-colors任务可完成；无重叠、不可达动作或非必要全页横溢。|
|VIS10|原生HTML校准通过后真实Orca执行导航、表单label、辅助图标、反馈、dialog焦点返回并留朗读/音频；环境失败须pending，不能用ARIA树或旧004记录代替。|
|VIS11|关于可从登录/业务入口打开；Esc/上下关闭/滚动到底/焦点返回正确；关于、theme、preview提示不丢草稿或绕dirty/认证保护，modal期间不自动换版本。|
|VIS12|真实loading/空数据/无权限/网络失败/冲突反馈清楚；unknown枚举故障注入与正常live独立记账，不以截图或mock证明后端任务。|
|VIS13|最终HEAD完整verify、PG race/barrier、Keycloak、生成28+14/有效mutants、minPG/整库恢复、当前下游/演进、依赖门禁及新增默认视觉suite全部适用项通过，starter-gate绿；源码/Build/artifact/各run归属清晰。|
|VIS14|README/生成/前端/视觉维护文档和scope/权限/schema更新，旧结果原字节保留；独立Standards与Spec检查累计diff及逐项AC，无未关闭实质发现；未merge/deploy，限制如实列出。|

截图集合：至少桌面列表/适用详情、390/320、暗色、原生200%长表单/关于、空/失败状态与角色矩阵；按原型同任务路径记录差异。人工视觉审阅判断层级、密度与一致性，不只检查截图文件存在。原型已获确认不等于生产图自动通过。

## 7. 验证与证据

固定工具链 Go1.26.10+、Node24、pnpm10.34.8。执行前读取仓库当前help/文档，把精确命令写台账；下列是入口，不是已执行结果：

```sh
node --test scripts/preview.test.mjs
# 006 module-install/模块registry及新增展示契约负例按实际入口记录
(cd web && corepack pnpm run test:state && corepack pnpm run lint:starter && corepack pnpm run build)
bash scripts/verify.sh
# STARTER_TEST_POSTGRES_DSN只注入本任务一次性测试库
(cd server && go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev)
python3 scripts/verify-snapshot-mutant.py --out NEW_PRIVATE_REPORT
python3 scripts/verify-delivery.py --help
python3 scripts/verify-fresh-application.py --help
python3 scripts/verify-evolution.py --help
node scripts/verify-native-default.mjs --help
```

通过005已有Environment/显式suite执行真实embedded发布构建、独立persona/PG/Keycloak与当前下游。预览版source/style变化必须重新build制品再测，不沿用旧Build来声称最终UI已测；可复用同本任务不可变Build跑不同适用suite。fault-injected-live、mocked、普通live、严格生产TLS、人工native/Orca分别报告。公共CI失败诊断仍写owned family并加密持久化，不把raw/token上传普通artifact。

006本轮新增module-quality/qualitytasks/stocktasks等finitefixture可继续用；有新case则以实际最终分母为准，不能拿早期3/3或6/6冒充后来的新增分母。PG/Keycloak/strict job按实际代码影响和累计完整门禁运行，不能为视觉改名或跳过安全断言。

实施者写前端前执行modern-web-guidance search/retrieve（图标、dialog、响应表格、dark/color、accessibility等），按实际读取guides实施与引用；不借其他Agent的搜索成功冒充自己的应用。已有公开接口足够时不读node_modules实现、不引新增框架/库。

证据每项至少包含 source commit/canonical SourceHash、产品Build/artifact hash、controller身份、命令/exit、run/attempt、分类、cleanup、截图或录音hash。保留首次失败、环境错误和修正路径，不改旧结果为绿。证据归档/清理沿005严格归属，源码台账不写凭据。

## 8. 资源、风险与交接

沿006任务owner `starter-default-experience-11my3o3u` 的私有state、<=8GiB capped build scratch及独立临时PG，5GiB持久水位不降。只按精确label/PID/boot/start/cwd/argv清理自己的服务。不能借004/005缓存/CA/数据库或删除他人数据。原型31850服务保留供比对，生产Worker无需接管/停止。

当前006Orca因本机音频环境未通过，父已提供本任务私有Pulse null sink及monitor，资源proof在006state/operator-audio/session2/proof.json。这只解决环境前置，必须实际校准并重跑UI，不能自动关闭DX06/VIS10。无公网入口不阻塞本地生产构建与review，但交付必须说明公网未配置。

主要风险：公共样式影响全部页面；图标无名称/点击过小；200%真实上下文挤占空间；关于/PreviewVersion与dirty状态相互影响；改模板后安装hash漂移。分别用作用域tokens、小Interface、真实多页/窄屏/大字/读屏、modal与dirty回归、精确重放/doctor控制。视觉颜色不能改变状态或权限语义。

Worker只负责实现与自测，不创建子agent/reviewer，不自行APPROVE/Ready/merge/deploy。完成后交累计PR、固定最终HEAD、命令/CI、DX12+VIS14逐项证据与未覆盖风险，由父安排review与真实视觉核查。授权范围内的常规实现选择自行决定，遇实际越界再说明原因，不反复索要已授权确认。
