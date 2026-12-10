# Starter UI/UX 现代化

## 基本信息

- 提出日期：2026-12-09
- 当前状态：`active`
- 需求类型：前端体验 / 生成器 / 少量后端 DTO
- 优先级：高
- 需求文件：`aiDoc/memory/business/active/starter-ui-modernization.md`

## 用户原始意图摘要

基于一次完整的账号走查，修复已接受的问题清单，并让 UI/UX 达到现代水准；前提是本项目作为赋能其他 AI coding 项目的底座。

## 影响范围

- 后端：成员列表返回显示名；业务记录返回本租户内的 `ownerDisplayName`；列表上限计数；后端拒绝撤销自身成员资格。
- 前端：共享组件、四个默认模块页面、导航与顶栏、成员与授权页、附件上传。
- 文档：`docs/starter/visual-system.md`（AI 底座 UI 规范）、`generator.md`、`frontend-application.md`、`testing.md`。
- 插件 / 模块：startergen 模板升级为 v5，不保留 v4 兼容（当前无下游依赖）。

## 涉及对象

- 模块：projects、customers、workorders（生成）、attachments、members、access。
- 接口：成员列表、业务列表 meta、业务详情 DTO、成员撤销。
- 页面：`web/src/view/starter/**`、`web/src/view/layout/**`。
- 配置：标签栏开关（应用配置）。

## 已确认约束

- UI 规范见 `docs/starter/visual-system.md#ai-底座-ui-规范`，六条约束为验收依据。
- 页面组织：组合式共享组件 + 生成器输出显式薄页面，不建运行时 schema 解释器。
- 语言只在全局入口切换，编辑容器内不重复放置（变更 011 SH08 对应验收，见 `plans/011-DECISIONS.md`）。
- 负责人在本租户成员范围显示显示名，不返回用户名或邮箱；已撤销成员显示“前成员”。
- 添加成员仍输入 ID，提交前不回显；错误与不存在 ID 结果不可区分。邀请制作为后续需求，不在本次范围。
- 列表计数设上限，超出显示“上限+”，授权过滤先于计数。
- 主导航为侧栏与面包屑；标签栏默认关闭并保留配置开关（变更原“标签保留入口”）。
- 自我撤销成员资格：前端隐藏且后端拒绝。
- 阶段 1 设计 C+：宽屏原生表格（表头排序、单一更新时间列、无 ID 列、行菜单）；300ms 自动搜索 + Enter；可寻址详情 `/<module>/:id`，≥64rem 为列表旁非模态面板，以下为整页；新建/编辑为模态抽屉；成功反馈为页面内可关闭提示，不用 toast。
- view epoch 只在视图或租户变化时推进；列表入口以 `sharedView: true` 显式开启（仅对自身监听路由变化的页面）。
- `displayField` 始终为生成列表的主列，即使 `presentation.columns` 未列出（原“列子集无名称列 + 查看详情链接”行为改变）。
- 有修改时关闭编辑器（含“取消”）先确认。
- 阶段 2：计数上限 1000，meta 新增 `count`、`countCapped`；行与计数为两条独立语句（方案 A，仅展示用，并发写入时可能差几条）。生成器与 bundle 升为 v5，不兼容 v4。
- 每阶段一个 PR，从 origin/main 独立 worktree 开发；保持 module-quality、native/Orca、28+14 固定验收通过。


### 阶段 3–6 合并交付的决策（2026-12-09 确认“按推荐”）

阶段 3–6 合为一个 PR（分支 `feat/ui-shell-members-attachments`，叠在阶段 2 之上），最后统一验收。

1. 语言切换移入账号菜单，顶栏只留租户；窄屏取消“工具”折叠。
2. 简单下拉统一为原生 select + 自绘外观；新增控件高度 token，搜索框、筛选、租户与按钮同高；租户超过 10 个时用可搜索的 `el-select`，外观同 token。
3. 侧栏分组“业务”与“管理”，由模块 descriptor 声明，生成器默认“业务”。
4. 不恢复面包屑（011 已移除；详情有返回链接与分栏面板），修订原“侧栏 + 面包屑”决定。
5. 已打开页面标签栏默认关闭，`web/application.json` 提供开关；权限变化清理失效标签。
6. 工作台由模块注册表生成卡片（名称、一句说明、“新建”入口），不显示数量。
7. 能读记录者都可看到负责人的显示名（只显示显示名，不含用户名与邮箱）；已撤销成员显示“前成员”；ID 仍可复制。
8. 显示名来自账号昵称；为空时显示“未命名成员”，不回退到用户名。
9. 自我撤销成员资格：前端隐藏，后端拒绝。
10. 授权矩阵改为网格（模块为行、动作为列、单元格选范围）；角色分配三步：选成员 → 选角色 → 预览确认。
11. 附件上传支持拖拽、进度和多选，按顺序逐个上传、逐个显示结果。
12. 仅预览 png、jpeg、gif、webp 与 PDF；服务端在预览时读取文件头判定类型，不改 schema；SVG、HTML 永不内联。
13. PDF 在新标签页由浏览器查看器打开，不内嵌。
14. 对照阶段 0 基线统一间距、字号层级与深色模式，不改信息结构。
15. 阶段 1 遗留 P2 全部纳入：详情名称重复、搜索规则可聚焦说明、窄屏双 h1、fieldmatrix CI 浏览器 lane、冲突字段级差异。
16. 一个 PR，按主题分提交。
17. 最终验收：本地预览与三宽度×浅/深色截图对比基线、全部本地检查、一次独立评审；CI 待上游修复公钥变量后再跑。
18. 中途只在安全边界发现或事实与假设不符时打断。

## 当前进展

- 阶段 0（规范、需求记录、截图基线）：draft PR XUJiahua/starter#36，分支 `feat/ui-guidelines-baseline`，基线源 `793c212b`。
- 阶段 1（共享 CRUD 组件与四模块迁移）：分支 `feat/ui-shared-crud`，叠在阶段 0 之上。`useCrudPage`/`StarterCrudView` 等组件见 visual-system 组件目录；projects、customers、attachments 改为薄页面，生成模板改为输出薄页面并重新生成 workorders（仍为 startergen v4 / bundle v4，版本升级留在阶段 2）；新增 `contracts/examples/fieldmatrix.json` 进入 `verify-generated.sh`；e2e、Orca/native 与下游 fixture 断言已按新结构更新，需在 CI 上确认。
- 阶段 2（有上限的计数、生成器 v5）：分支 `feat/ui-generator-v5-count`，叠在阶段 1 之上。
- 阶段 3–6（合并）：分支 `feat/ui-shell-members-attachments`，叠在阶段 2 之上；决策 1–18 全部实现（见上），阶段 1 遗留 P2 一并完成。冻结预览用于并行验收。

## PR #40 审查修复（2026-12-09）

范围：共享 CRUD 详情加载状态、附件队列的未知结果与视图生命周期、工作台测试精确定位；受影响验收中的菜单关闭与账号键盘路径、标签栏配置断言，以及注入 mocked dirty 前等待搜索导航提交。完整验收发现的详情/对照/矩阵定位同步纳入，生成组件抽屉不抢已有字段焦点，双实例菜单按各自 aria-controls 调用真实命令。
排除：业务权限模型、API、schema/迁移、生成器协议、视觉重设计；权限矩阵保持原有 read/create/update/delete 与 tenant/owner 限制，schema 无变化。

验收标准：
1. 未缓存详情请求结束前返回列表，过期响应结束后列表仍可操作。
2. 上传出现未知结果后锁住新上传，剩余队列不发送，人工确认结束核对后可重新选文件。
3. 离开页面、切换租户/会话或权限失效后不再发送队列剩余请求；不自动重试。
4. 工作台测试分别精确匹配模块入口与新建入口，frontend-integration 通过。
5. 默认关闭标签栏时执行缺席与导航断言，不 skip；开启时保留原断言；账号键盘路径包含语言选择器，附件菜单明确关闭后重开。
6. 抽屉动画完成不抢占已有字段焦点；生成双实例测试按菜单归属操作并验证各自提示/描述 ID。

验证：先运行 Node 状态回归、受影响 app/attachments/frontend-integration case 与 lint；候选提交冻结后完整 `bash scripts/verify.sh`（运行逻辑变化，适用完整本地验收），生成精确重放与权限变异随完整入口执行。使用独立验收端口，保留已有 preview；CI/starter-gate 仍须在最终 HEAD 执行。状态：修复及独立 Standards/Spec 增量复核已完成；Node 状态回归 52/52、lint、frontend-integration、未知上传/离页上传浏览器回归、只读下载及 dirty 退出取消最小复现通过；补充工单 5/5、客户体验 13/13、角色矩阵最小复现通过。完整验收按最终候选执行；结果留存在本任务私有 state `/home/jiahua/.local/state/starter-pr40-verify/`，最终 SHA、命令结果与未覆盖专项在交付回复报告。

## PR #40 CI 修复（2026-12-10）

范围：基于 PR 最新提交 `17575a4a` 修复 PostgreSQL 写入/读取表示不一致、用例清单分类和 fresh/default-product/retention 的失败；同一共享视图内确认离开后清理编辑器，保留取消导航的草稿与未知写入锁；预览刷新控制分别定位编辑抽屉与离开确认框；先逐项复现，再集中冻结候选验收。
排除：权限模型、身份流程、schema/迁移、验证门槛与日志保密策略；权限矩阵继续采用原 tenant/owner、read/create/update/delete 和 domain command 限制，schema 无变化。

验收标准：
1. PostgreSQL 与 SQLite 下，业务写入响应的时间与所有者表示与随后读取一致；生成源精确重放，完整固定权限检查不降级。
2. 原有用例 ID/分母保持，新增用例按实际 project/networkMode 显式分类，清单验证通过。
3. fresh 与默认生成应用执行真实 CRUD、只读/只写、详情/冲突、domain command 和失败证据保留；取消导航保留草稿，确认离开后关闭编辑器，Back 不再触发旧草稿确认；禁止 skip 或以环境成功替代业务断言。
4. 最终同一干净 HEAD 完整本地验收及适用专项通过，推送 PR 并跟进所有适用 CI jobs/starter-gate。

验证：开发阶段使用 PG `TestWorkordersContract/03_server_ownership`、`node scripts/preview-case-map.mjs` 以及现有 fresh/default-product 入口最小复现。此任务涉及业务运行时与 case 安全断言，最终适用完整 `bash scripts/verify.sh`、PostgreSQL race/snapshot mutant、fresh verify/runtime/retention、default-product 与 `preview.integration.mjs` 专项；实际结果、最终 SHA 和 CI 链接在交付回复记录。仅使用本任务一次性数据库与私有 state，保留现有 preview 和失败证据。

## 后续待办

- 后续独立需求：成员邀请制。

## 更新规则

- 同一需求始终维护在同一个文件中
- 新信息优先补充到对应段落，不要另起一份重复记录
- 只有需求状态变化时，才在 `active/` 与 `done/` 之间移动文件
