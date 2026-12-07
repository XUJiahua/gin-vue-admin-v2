# 007 实施前接口与累计范围

## R1/2：父视觉两项 P2（原始 source 498c78f0）

2026-12-07：父 Standards/Spec 对原 head APPROVE 无 P1/P2，父视觉 REVISE。保留两个独立原始测量：`007-title-diagnostic-attempt1`（child2420/Buildb702、Firefox 原生 full1/text2、14→28）和 `007-access-geometry-attempt1`（root498/Buildd826、1280×720）。标题 Range 与 close 相隔8px，排除标题遮挡；panel264/267 与 SVG 超右沿2.5px确有非必要横溢。access 第三行编辑/删除中心实际命中版权浮条，末行查看在聚焦后仍遮挡。

先验证的因果排序：① Starter 广泛 button height/line-height/padding 改变 EP 内置 close 的固有布局；收窄到公开 el-button、自有控件与无 class 原生业务按钮应消除横溢。② 如果只是截图边界，实际 scrollWidth 不会超过 clientWidth；原始测量已否定。③ 如果是根页面100vw溢出，document 会溢出；原始320/320已否定。版权问题来自正文与固定标识共用同一视口，尾部 padding 无法保护中间行，因此不采用该方案。

选择：不修改 EP 私有 DOM 样式或版权元素。公共 `StarterViewport` 只读匹配现有 body 直属固定版权文字，ResizeObserver/窗口 resize 测量其实际顶部，给自有应用滚动视口预留该底部区域与8px间距；MutationObserver 只观察 body 直属追加以支持构建标识晚到。应用及登录为两个实际消费者，头部仍自然高度，正文从初始、滚动到焦点始终处于版权上方。原生字体变大时按真实标识几何重测，不猜固定 footer 高度；没有标识时不预留。版权 DOM/文字/链接/指针行为不变，所有保护文件保持字节。普通 modal 沿原 EP 行为与 bounded 自有容器，About 仍 native modal；不改路由、dirty、tenant、权限或005生命周期。

新增回归：原生长表单每档检查 panel 无内部横溢、标题 Range/close SVG 边界、底部取消/保存/关闭中心 hit-test 与键盘；新增真实 access 1280×720 初始/滚动/逐按钮聚焦命中与版权不相交，原生200另验同场景。原9case不删不弱化，新增分母单列。原 required push cancel→gatefail 保留；最终新head push+PR两event完整运行，不取消重复event，不改gate。

最终发现接线微调（产品/授权/schema范围不变）：原始69项PREVIEW-CASE-MAP字节/身份断言保持冻结，discovery项目仅来自该已审阅清单；新增tabs mocked回归搬入显式presentation suite并在verify/CI单独执行，module-quality仍独立9项。安装工具的结构测试使用五份SHA锁定的受支持源码fixture，避免已接入其他模块的下游宿主源码污染测试基线；工具本身仍拒绝未知公共结构，不添加兼容reader或放宽安装allowlist。

合法enum稳定key可以是constructor；未声明tone必须严格neutral，不读取Object.prototype继承属性。生成器用Object.hasOwn判断静态tone映射，有限详情fixture也只读自有caption/tone。只在临时qualitytasks示例加入此合法key及完整中文caption、刻意不声明tone；新增独立真实CRUD/详情回归，原8项保持，新分母9（7normal-live+2fault）。生产workorders的API/SQL枚举不改，无生产schema/授权变化，不增加格式版本或兼容reader。

实际006父提交：bd5336d3fe696c28ad2e0784d6c4388d1184dcff。累计基线8855674f77adacb8b04f71dedb8a0e013ca4f112；同一隔离worktree/分支，单一006+007 Draft PR，不自行Ready/approve/merge/deploy。006原决策、12AC、权限矩阵和历史证据继续有效；007完整授权契约原字节保留。

## 来源与边界

007契约20210bytes SHA256 ca19ec090f521ebc3c96224de1f6e1d8458e01acda1aeb3eaa03c1b06acf6f0f；V2固定e9c589ccc452e66b56ed42a8072ba67917058085，HTML37724bytes SHA25620a51ba5a55dc37c49e458b4a198bc31df7ba60a0522cb389561f92a123f6e7a。已实际读取HTML/visual-study及查看A/B桌面列表、B详情1440/320、B列表390、暗色大字320、关于390大字/forced-colors320截图。原型内存状态/假搜索/研究切换不移入生产，31850不接管。

允许公共展示层、真实业务消费者、离线展示契约/模板与相应测试文档；排除认证/授权/业务schema/历史SQL、005生命周期重写、新框架、跨租户名称目录和原型内存业务。生产schema零变更；仅已有真实字段，字段/动作不因视觉扩权。

## 最小接口决策（编码前）

1. 唯一当前Field新增可选`enumTones: {stableKey: neutral|info|success|warning|danger}`。只允许Enum真实key；可部分声明，未声明neutral；非enum连空map拒绝。EnumLabels仍完整，API/SQL稳定key原字节不变；不接受CSS/class/HTML/表达式。仍starter-crud/v1与bundle/v3，原因是纯静态展示扩展，无receipt结构变化；无双reader，所有当前fixture/生成/verify同步。
2. Starter根作用域语义tokens与Element公开变量联动，rem/unitless，自然高度header/grid。PageContainer增加有实际消费者时的filters slot；不建立通用CRUD配置器。普通列表保留单份语义table，窄屏必要二维区域有名称且键盘可滚动，与原型卡片差异是保留生产完整字段与表头关系。
3. IconAction明确icon/必需label/disabled/loading/可选pressed，click仅透传；静态已有Element图标，44px目标，hover/focus提示。StatusBadge仅label+五种tone，未知状态文字仍保留。关键业务操作继续文字。
4. 关于最初拟用公开el-dialog；本人完整读取dialog/accessibility guidance后、编码前改选原生`dialog.showModal()`，浏览器负责inert/Esc/focus返回，不叠加focus trap。原有业务el-dialog不改机制。关于仅本地状态、无路由/请求/epoch变动；用未改BottomInfo和完整原声明/链接、直接raw打包根LICENSE原文。记录原文来源，不改写法律含义。登录和业务chrome共用；Esc/上下关闭/focus返回/大字滚动实测。PreviewVersion暂停由显式展示modal状态提供，原dirty/auth保护保留。
5. 保留006EntityId完整原字节、键盘展开/复制和失败选中回退；只把辅助复制换统一图标。真实消费者使用自身名称/编号；不新增名称查询。navOwner/guard/权限不变。
6. 所有公共页面（工作台/五业务页/access/登录）消费同一作用域样式和组件；无真实筛选API就不造搜索，无真实总量不造统计。至少两处真实详情需同语义才引InfoSection，否则普通Vue分组。

## 权限与资源

|主体|允许|硬边界|
|---|---|---|
|业务own/tenant、只读/只写|原capabilities内展示/动作|E(keys)∩membership、owner/version/audit不变|
|Manager/platform无tenant|原独立管理入口|不推导业务权限、委派/last-admin不变|
|未登录/认证未知|主题/静态关于/原恢复|不解锁动作、不重放认证|
|离线工具|静态展示/确定性计划|不连接DB、不执行SQL/grant/seed|

任务owner starter-default-experience-11my3o3u；仅既有任务state和8GiB capped scratch，5GiB持久guard不降；race PG25501只作一次性测试，应用按005Environment独立Dataset。音频只使用operator session2 proof指定server/sink/source/库路径，不覆盖XDG或宿主Pulse。不读operator私钥。

## 验证入口（尚非通过报告）

先定向Go modulecontract/generator/verifier与module-install负例、web state/lint/build；然后当前质量fixture/真实生成下游、原生Firefox textZoom200与实际Orca（先原生HTML校准）。最终固定HEAD运行preview35、完整verify、PG race/barrier、snapshot mutants、Keycloak、独立28+14、delivery/minPG/restore、fresh/evolution/deps与新增视觉suite；精确命令/run/Build/hash/分母/首次失败记007-LEDGER。CI需同最终HEAD starter-gate绿后交父独立双轴/视觉review。现阶段无007验收通过结论。
