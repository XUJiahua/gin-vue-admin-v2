# 008 Starter 产品化：完整模块体验、中英文与可工作的默认页面

2026-12-07。状态：用户已授权实施；本文件是执行契约，不是验收报告。

## 1. 目标与固定基线

用户目标是现代、精致、开箱即用：新增普通业务模块后，用户无需开发者手工补基本页面，即可查找、查看、创建、修改和处理失败。不能再以安全用例通过、截图存在、独立演示详情页通过，声称默认生成器已交付完整体验。

远端 main：`1ea5afe5a480b5b55e2ab4cbb1fd01edcdcc855b`。PR23 尚 OPEN/Ready，head `3cb14fd4ba6913f88b8980831f4a42cf3ea4c56e`，没有合并授权。父已从 origin/main 创建隔离 worktree `/home/jiahua/.paseo/worktrees/11my3o3u/starter-product-experience`，分支 `feat/starter-product-experience`，再本地合并 PR23 固定 head，形成实施基线 `87e8517466993610b8827510055b70958ef173b5`。本地接入依赖不代表合并主线。后续 Draft PR 先叠加 PR23 分支，正文同时说明 main 与依赖；PR23 外部合并后再正常整合/改目标，不 squash、reset 或篡改旧证据。

消费方首先是实际 customers 模块；全新临时生成模块另含 string/enum/integer/boolean，证明能力来自模板。沿用 V2 原型 `e9c589ccc452e66b56ed42a8072ba67917058085` 的企业视觉方向，原型仅作参照，不是后端/权限/生产证明。

原006/007范围与验收作为历史保留。本轮明确新增详情、查询、国际化、表单/异常产品化要求；不将这些错误地宣称为旧测试覆盖。预计35–55工程人日是估算，不是 Agent 完成时间承诺；按可验收里程碑推进。

## 2. 已核实的问题与入口

- `web/src/style/starter-application.scss:71` 对内部 input 添加 focus-visible，叠加 Element Plus 组件焦点框；79行清零按钮 margin，但表单 actions 没有统一 gap。
- `web/src/view/starter/customers.vue:17` 名称是 span；只有编辑/删除，无默认只读详情入口；生成 `templates/view.vue.tmpl` 同样如此。
- `web/src/App.vue:6` 固定 zhCn；公共页面/错误/图标 accessible names 写死中文，enumLabels 仅一份静态 caption，不是 i18n。
- 默认生成服务 `templates/service.go.tmpl:73` 仅 limit/offset，按 id 排序；列表缺少真实服务端搜索、筛选、可选排序，不能只筛当前页冒充全库查询。
- `web/src/starter/page.js:21` 已有409保留输入、写结果未知与迟到响应隔离，继续使用；需补字段/请求关联与可恢复操作，不能改为自动重试写入。
- 默认列表固定列/宽表，日期原文与附件 bytes 未产品化；现有 tokens、EntityId、StatusBadge、PageContainer、StarterViewport 复用并深化。
- 007详情验收来自手写临时 fixture，不等于生成器默认详情已交付。本轮详情不得依赖手改生成文件。

必读 AGENT.MD/AGENTS.md、docs/starter/{README,architecture,operations,frontend-application,generator,roles,visual-system,testing,production-delivery}.md 与 aiDoc/frontend-backend/starter-contract.md。身份边界涉及处读 oidc.md。维护现有上下文、epoch、dirty、modal pause 和 PreviewVersion，不并行重写状态机。

## 3. 范围与明确排除

本轮包括：用户所报焦点/按钮问题；默认只读详情与可分享深链；中英文；一致公共交互组件；实际服务端查询列表；字段验证/错误定位；状态恢复；日期/数字/文件大小；桌面/窄屏布局；有限模块声明/确定性生成/安装检查；内置模块迁移；新独立下游和真实体验验收。

默认不做：Next.js/React迁移、在线低代码解释器/动态菜单、全新权限体系、审批/工作流、通知中心、导入导出、通用批量写入、跨租户全局搜索、账号邀请/找回密码/管理控制台扩建、用户偏好数据库。它们是此前另列可选方向，不混入本轮。列显隐/密度只在实际列表消费者需要时做有限本地偏好；不为凑功能造配置平台。

版权：根 LICENSE、web/openDocument.js、原 BottomInfo、品牌及当前明确标识保持完整，不隐藏/覆盖/降低指针可达性。记录短固定浮条与 V2 的差异和本仓库约束，不宣称“Apache必须悬浮展示”。本轮修复交互可达与布局；移除/替换受保护标识不在授权范围。关于内原文/链接与品牌继续可达。保护文件原字节清单在 M0 冻结。

## 4. 执行结构与先后顺序

使用一名唯一实现 Worker 顺序维护公共界面和生成器，父协调独立审查；不得自己创建 reviewer/子 agent 或给自己 APPROVE。无需每个常规实现选择询问用户。任务内常规判断写 DECISIONS，继续授权范围。

M0 — 读取规则并冻结执行细节：对照本契约写 `plans/008-DECISIONS.md`、`008-LEDGER.md`；确定公共接口、查询/响应精确参数、错误格式、语言资源与 fallback、模块元数据、schema/索引、权限矩阵与逐AC测试。先提交合同与红例，后代码。记录代码出处/原69用例/现有分母映射，不改历史冻结文件。

M1 — 修复共享焦点/操作区，建立公共组件状态示例：单一焦点边界、统一有 gap/换行的 FormActions、ListToolbar、Feedback/EmptyState 的实际复用。使用公开 Element Plus API，禁止全局内部 input/button 私有 DOM 补丁。示例不是另一套应用，不添加无消费者包装层。

M2 — 将 customers 做成完整真实代表模块：实际服务端查询→深链只读详情→创建/编辑→字段错误/409/未知结果恢复→返回列表保留过滤/排序/页位置。只读用户完整可浏览。提供当前 Source/Build 的可操作预览与代表截图供父早期视觉检查，交付后继续后续里程碑，不以等待主观反馈停止独立工作。

M3 — 公共中英文体系：应用壳/登录/导航/图标命名/公共组件/状态/错误/格式化/业务字段与枚举资源统一；切换语言不重登录、不清草稿、不改tenant、权限、存储值。组件库 locale 与 document lang 同步；资源键缺失CI失败，正常未知业务值另有明确回退。

M4 — 将已稳定模式落入有限离线模块契约与模板：显式描述可查/可排序字段、默认列优先级、字段帮助与分组、详情、翻译及动作展示。当前只维护一种格式；如需格式变更，同步 generator/verifier/receipt/lock/installer/docs，不引历史 reader。生成静态 Vue/Go，不增加生产 manifest 解释器。临时全新模块不手改生成列表/详情/表单；双次生成完全一致，plan/apply/doctor 和独立验收通过。

M5 — 迁移 projects/workorders/attachments/members/access/home/login；每模块仅使用自身真实字段/权限。成员与角色页保持专用安全管理流程，不硬套普通CRUD。日期/大小与窄屏重点字段、详情/操作入口一致。工作台保留真实入口，不伪造统计/待办。

M6 — 安全与产品双验收：全新下游、反例、视觉与实际任务/中英文/原生200%/读屏、性能测量、最终固定HEAD CI与独立review。最终截图必须稳定、未被弹窗退场遮罩覆盖；人工看图不以几何/截图存在代替。只提交累计 Draft PR，不 Ready/merge/deploy。独立审查由父安排，每轮最多两轮自动修复，超出汇报真实未完成状态。

每阶段提交小而可审阅的里程碑与 SHA、命令/分类/实际失败，持续写台账；完整安全门禁放在最终稳定HEAD，必要针对性验证先跑，不为每个文字修改重复全套重构建。

## 5. 接口、安全与数据设计约束

### 查询与分页

新增查询能力须前后端一起落地，默认兼容当前有效无新增参数调用。仍采用 `{code,data,msg}` 与 data 数组、limit 1–100/offset 0–100000。M0明确并冻结受限搜索文本、可选枚举/布尔过滤、字段白名单排序与方向；固定同值的 id tie-breaker。文本长度/字符与数字范围明确拒绝；SQL值参数化，字段只从编译白名单选取。不传任意列/表达式，不任意扫描未声明敏感字段。

tenant+owner+单 Decision scope 与过滤必须先于排序、LIMIT/OFFSET、任何 hasMore/count；不能泄漏其他用户/tenant存在、总量或排序信息。需要 hasMore 或 count 时作为明确追加 metadata，data 仍数组，不把当前页长度冒充总量。M0记录准确响应并更新正式契约/调用/验收。没有总量就显示实际范围和是否有下一页，禁止假总页数。查询改变回到第一页，导航回来按URL恢复；非法query有明确回退/拒绝策略，不能被用作身份。

### 详情、表单与状态

主要业务名称是真实 RouterLink/等效可新标签打开的链接，而非蓝色span。详情使用 GET 单条与 read 权限，深链保留明确tenant；404/403/已删除分别使用当前后端语义。返回保留列表状态，直接深链无来源也有明确返回列表入口；不缓存跨tenant数据。详情显示真实字段、时间和允许动作；只读用户不靠编辑表单看数据。

字段错误具有稳定 code/field 指向、明确可纠正说明与可聚焦错误；本地验证不能替代服务端。相同校验与标签/帮助不漂移。创建/更新/删除沿已有version、DTO白名单、服务端owner、事务审计；409保留当前草稿并给出重载/对照/重新确认的安全路径，不能自动把新版本塞入旧提交。

首次空白、搜索无结果、无权限、加载、网络失败、已失效会话、只写无读、未知提交结果明确区分。重试读取可以显式进行；写结果未知不得自动重复提交或伪称成功，不因i18n重新发写请求。

### i18n 与格式化

首版 zh-CN/en-US，两份完整公共与模块资源；默认中文，用户显式选择优先，浏览器语言只在无偏好时辅助选择，非法locale回退到明确默认。只存无敏感数据的本地语言/有限展示偏好，不能借此授予权限。资源使用文本与受控插值，不 HTML 求值，API枚举/permission key/DB值稳定。

统一 date/time/number/filesize 工具，明确时间戳输入与时区展示（不把locale当时区）；保留完整时间可获取。不把服务器原错误 msg 作为唯一翻译接口，稳定错误 code+安全参数映射到当前语言，未知错误给通用文本与可关联请求ID，不能返回SQL/凭据。About/许可证原文保留，不把翻译冒充法律原文。

### 权限矩阵

| 场景 | 允许 | 必须拒绝/保护 |
|---|---|---|
| 未登录/停用/撤销账号 | 登录、语言、主题、About | 业务列表/详情/写入；外Cookie非法不得JWT回退 |
| read-own / read-tenant | 在E(read)范围查找/排序/分页/详情 | foreign tenant/owner、范围外计数/hasMore |
| update/delete 与 read 范围不同 | 按动作所有依赖同快照交集 | 不能用mutation返回/详情绕read |
| create但无read | 显式创建路径与最小合法反馈 | 不强行自动读列表/详情，不能凭创建权读取他人 |
| 只读 | 列表/详情/格式/翻译/返回 | 不出现可执行编辑/删除，服务端写仍403 |
| 撤权/切tenant/切账号/迟到响应 | 原session/viewEpoch规则 | 旧列表/详情/草稿不得覆盖或泄漏新上下文 |
| 零数据Manager/platform无tenant | 原管理入口/预览/委派矩阵 | 不能由管理角色推导业务权限或绕membership |
| operator/安装器 | 显式迁移/计划/有限fixture | UI启动/语言切换不得seed/grant/迁移 |

### Schema 与模块边界

默认无需新的业务表/账号偏好表。只有真实查询有证据需要的索引可追加迁移；M0记录具体受影响表/最小权限，历史SQL/checksum不变。不存在旧产品兼容需求，但当前生成/授权安全契约要持续验证。不得把UI任务扩成重写认证/access核心。

## 6. 编号验收（PX01–PX30）

1. PX01：基线/依赖/保护字节/权限/schema/响应/语言/模块格式/逐AC命令在源码实施前入库；原规则与历史证据保留。
2. PX02：键盘与鼠标的输入焦点均只有一个清楚且完整的组件边界；不得删除所有focus；登录/普通/枚举/密码控件真实验证。
3. PX03：共用操作区在桌面/320/390/200%中有间距并换行，确认/取消/危险动作可辨、可键盘/触摸到达。
4. PX04：customers列表名称可打开实际只读详情，刷新/复制链接/新标签有效；只读用户无需编辑即可看真实字段。
5. PX05：搜索、过滤、排序在全量授权数据上执行；至少60条、跨页、同值tie、own/tenant/foreign/security负例验证，不依赖前端当前页过滤。
6. PX06：分页实际范围/hasMore/count如实；改变过滤回首页，列表→详情→编辑→返回恢复URL状态/合适位置，直接深链有安全返回。
7. PX07：排序/过滤参数严格白名单/边界拒绝；多tenant与foreign owner数据不进入返回及统计；服务直调和HTTP都验证。
8. PX08：表单必填/边界/帮助/分组一致；错误可定位字段、保留合法输入、读屏可宣布；服务端独立拒绝非法字段/类型。
9. PX09：409保留草稿并安全恢复，未知提交结果不自动重试；用真实服务版本竞争/明确fault分类验证。
10. PX10：首次无数据、无筛选结果、未启用、无读权限、网络失败和会话失效状态区别明确，有实际可用下一步，不伪造成功/空结果。
11. PX11：zh-CN/en-US公共壳、登录、导航、图标名称、组件库locale、document lang、帮助/错误完整；切换不重登录/清草稿/改权限。
12. PX12：业务字段与枚举翻译由有限模块资源/manifest产生；API/DB/permission稳定，未知值不被翻译成合法值，缺资源CI拒绝。
13. PX13：时间/日期/数字/文件大小统一、时区明确、原值可获取；locale切换不改时间点与业务输入语义。
14. PX14：英文长文、长字段、空值/长ID、浅深色、forced-colors、窄屏任务完整；重要字段有可达入口，不只有藏列。
15. PX15：共享组件有实际至少两个消费者、稳定接口和关键状态样例；避免传样式的空包装和生产配置解释器。
16. PX16：离线声明可限定查询/列/表单/详情/翻译；非法字段引用、未知值、重复key、路径/源码碰撞均拒绝。
17. PX17：全新丰富字段模块双生成逐字一致，列表/详情/表单原样使用；不能仅手写fixture详情或wrapper冒充默认能力。
18. PX18：另一无enum形状生成/安装/独立安全验收也通过，证明不是为单样例定制。
19. PX19：模块plan/source preflight/patch/doctor、receipt/lock/当前格式与生成器同步，未知或过期报告不能安装；无自动SQL/grant。
20. PX20：projects/workorders/customers/attachments获得实际列表/详情/表单/反馈/中英文；members/access按自身专用操作迁移且原管理安全约束保持。
21. PX21：tenant+owner、所有动作read依赖、版本与审计回滚在新增查询/详情路径有真实PG/HTTP负例；不存在平台旁路。
22. PX22：迟到响应、dirty/确认、返回、注销、换账号/租户与撤权覆盖新增页；翻译/密度/列设置不能触发越权读取或写重放。
23. PX23：角色/成员的独立Manager、固定profile、changed binding、last-admin、自提升及OIDC同一本地权限测试保持；不因漂亮界面扩大授权。
24. PX24：版权原文/链接/受保护文件与历史迁移字节保持，短浮条差异明确；控件不被其遮挡，About关闭/返回焦点有效。
25. PX25：真实embedded业务全流程通过，读/写/只读/无权限及双语言单列；原69case/28+14等分母不减少，新case明确区分live/mock/fault。
26. PX26：1280/1440/390/320稳定生产截图，人看图核对层级/间距/操作/长文；原生Firefox text-only200%与真实Orca校准/朗读/音频，不用CSS/ARIA冒充。
27. PX27：实际测量至少60条与更大fixture的查询/交互/产物开销，记录设备/工具/初次与重复、双语言开销；M0定合理预算，不承诺无环境依据的毫秒数。
28. PX28：完整verify/PG/barrier/mutants/Keycloak/strictTLS/delivery恢复/fresh/evolution/deps同最终HEAD通过；适用失败保留并闭环，不套旧head绿。
29. PX29：失败raw/trace/服务log留在受控私有family，cleanup后可加密传输并解密验hash；普通artifact不泄露凭据，原失败不改绿。
30. PX30：最终固定SHA CI/starter-gate与独立Standards/Spec/父视觉通过；AC每项proof/Source/Build/hash/边界清楚；可复用预览供用户查看，PR仍待人审批合并。

## 7. 验证、资源与证据

工具链 Go1.26.10+、Node24、pnpm10.34.8、Playwright Chromium。先查实际版本，不用shell默认版本替代server工具链。按相应里程碑执行并记原始exit：

```sh
node scripts/preview-setup.mjs --json
(cd web && corepack pnpm exec eslint --version && corepack pnpm run lint:starter && corepack pnpm run test:state && corepack pnpm run build)
(cd server && go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev)
bash scripts/verify.sh
python3 scripts/verify-snapshot-mutant.py --help
python3 scripts/verify-default-experience.py --help
python3 scripts/verify-delivery.py --help
python3 scripts/verify-fresh-application.py --help
python3 scripts/verify-fresh-runtime.py --help
python3 scripts/verify-evolution.py --help
node scripts/test-e2e.mjs --help
```

--help是读取准确参数，不算验证通过。M0补齐实际out/fixture/source/artifact/DSN参数与本轮suite命令；全套执行必须真实记录，不把help/结构测试算浏览器/安全通过。PG必须设置本任务专用 STARTER_TEST_POSTGRES_DSN；验证28+14与有效receipt mutants不可豁免。生成产物必须有独立service/HTTP权限测试，不仅生成器自测。

新state建议 `~/.local/state/starter-product-experience-11my3o3u`0700，秘密/日志0600；任务owner同名。独立build tmpfs<=8GiB与>=5GiB水位按005预置；manager不mount/提权。父可作为operator准备专属资源。Worker先预检、持续独立实现，资源缺失报精确需求，不擅清shared cache、不借004–007私有CA/PG/凭据/构建目录、不重启未知服务。官方公共镜像可按内容hash复用。

端口建议范围31940–31979、PG25520–25529，使用前真实查占用再登记。当前用户预览31920、原型31850及其PG/tunnel/数据属于别的owner，必须保持运行，不触碰。禁止宽泛kill、docker/system prune、删除共享缓存或使用生产库。

每份证据记录controller源码与canonical SourceHash、产品Source/Build/artifact、run/attempt/Dataset、命令/工具、实际通过失败/cleanup和SHA。分清工作区物理mode hash与Git canonical hash、派生下游与底座、dirty自测与最终HEAD，旧证据不重标。终端可能含凭据，外部私有保存，不把原始secret打印到父或提交Git。

## 8. 风险、回退与交付

高风险在查询scope/响应协议、共享i18n切换与会话生命周期、模板/验收/安装一致性；每项先有有限契约及反例，再接共享层。无认证/核心角色重写；出现必须扩大此边界的证据时，记录具体问题并交父决定该部分，其余独立工作继续。

回退用独立分支/按里程碑revert与显式旧制品，不能改写migration。已前推schema不能自动启动旧binary；沿005恢复策略。没有用户合并部署授权，禁止触main/生产。

最终交付：可审查Draft PR、逐AC索引与命令、完整源码清单、稳定代表与生成模块截图/交互预览、当前CI链接、未覆盖平台/人工项、依赖告警与历史失败。里程碑只报实际完成项，不把源码review、mock或原型通过等同产品验收。
