# 008 实施决策（M0，源码实施前冻结）

执行合同：008-starter-product-experience.md，SHA256 `6d25f384c82abeaf807da98bf381b3e0fb17b421d6b6dbbadbc6b0cf6e609aa1`。
基线 `87e8517466993610b8827510055b70958ef173b5`，origin/main `1ea5afe5`，依赖 PR23 `3cb14fd4`。
范围、排除、PX01–30、权限矩阵完整继承执行合同，不缩减。唯一 Worker，无子 agent；独立审查由父安排。Draft PR base=feat/starter-default-experience，并披露相对 main 的累计范围。禁止 Ready/merge/deploy。

## D01 查询与响应

GET 原列表路径；保留 limit=20（1–100）、offset=0（0–100000）。新增 q（默认空，最多100 Unicode码点、UTF8、无控制符、两端无空白，UI提交时trim）；只搜索显式声明的普通string字段，customers仅name。字面子串匹配（%/_不是通配）；SQL值参数化。sort默认id，customers允许id/name/updatedAt/createdAt；direction默认asc，只接受asc/desc。SQL列来自编译映射；非id排序后追加同方向id，稳定分页。

生成模块只对manifest query.search中string非enum字段搜索；query.filters中enum/boolean字段接受filter.FIELD=单个合法存储值（boolean仅true/false），过滤AND，空值不传；query.sort白名单。拒绝未知/重复参数、非法数值/字符/排序/字段，HTTP400；service直调同样校验。tenant身份仅来自现有路径与验证后context，绝不从query推导。

新增顶层meta：`{limit,offset,hasMore}`，data保持数组；单次授权Decision scope + filters + sort后读取limit+1裁掉末条，无count/total。现有List(ctx,tenant,limit,offset)作为受限默认调用入口，委托Query（不得重复授权）；HTTP走Query。hasMore只基于授权数据，offset边界不再下一页。列表显示真实起止位置，无假总页数。HTTP默认无新增参数兼容。

URL保留tenant,q,sort,direction,offset与已声明filter.FIELD；非法URL query显示可恢复错误/重置入口，不静默改变身份。搜索显式提交回offset0。详情path=MODULE/:id，hidden/navOwner归属列表；详情链接携带受限列表query，返回构建同模块列表URL，不接受任意returnURL。GET单条仍由原read鉴权；无权限403、范围外/删除404，不查询外部owner目录。详情编辑成功刷新自身，保留原返回状态。

## D02 表单、错误与共享接口

继续使用session/viewEpoch、useDirty、usePageLoader、useModalPause、PreviewVersion；不重写状态机、不自动重放写入。FormActions提供真实flex gap/换行与默认slot；ListToolbar提供具名search区域与显式submit插槽；Feedback/EmptyState按实际消费者状态复用，至少两个消费者后才算PX15。公共组件不处理授权或身份。

错误保留code/data/msg，追加error=`{key,field?,params?}`（安全有限参数）。key集合invalid_request,invalid_field,unauthenticated,forbidden,not_found,conflict,unavailable,internal；字段仅DTO白名单。关联ID读取服务X-Request-ID；未知错误使用本地通用文案+ID，不直接展示SQL或原始msg。400字段校验独立在service进行，HTTP结构拒绝无field。409保留草稿与旧version，显式读取当前版本用于对照；必须用户重新确认后才能采用新版本。网络写失败标unknown并锁写，显式刷新确认，不因语言切换写重放。读失败可显式重试，不能呈现为无数据。

焦点由组件公开API/变量与自有根class承担；移除全局对EP内部input额外outline。原生控件保留focus-visible；forced-colors须有outline替代。表单标签for/id、help/error描述关联；submit才校验并聚焦首个失败字段，不用禁用空表单按钮替代反馈。

## D03 中英文与格式

zh-CN/en-US完整同key资源，默认zh-CN。显式本地键starter.locale优先；无偏好时navigator.languages首个支持语言，非法偏好回默认。使用静态文本+受控插值，不使用HTML翻译。组件库locale、document.lang和标题响应语言；不得以locale作为路由key重挂载/重登录/清草稿。资源校验对两份key集合、插值参数一致性失败；未知业务枚举显示原值与未知提示，不能选成合法值。

公共资源置web/src/starter/locales；静态模块资源由manifest编译入普通Vue/JS，不加生产manifest解释器。Intl date/number，输入仅RFC3339时间戳，展示用户浏览器resolvedOptions.timeZone并明确标明；完整ISO可通过time datetime/title取得。数字不回写本地化字符串；filesize以1024进制KiB/MiB，原bytes可获取；空值显示本地化缺省。

## D04 唯一当前离线格式

本轮提升为starter-crud/v2、starter-bundle/v4、startergen/v4（policy仍tenant-permissions-v1）；所有fixture/verifier/installer/receipt/lock/docs同步，不保留旧reader。旧migration原字节不变。

manifest保留字段类型/边界，新增locales（zh-CN/en-US各含label、fields每字段label/help、枚举完整labels）、query（search/filters/sort引用字段）、presentation（columns有序字段、groups=[{key,fields}]）。所有字段恰好出现在一组，columns不可重复/未知，displayField仍非enum string；详情默认显示全部字段+系统标识/version/时间，不能关闭；只有有限静态声明，无CSS/表达式/权限元编程。未知key/引用/值、重复JSON键、源码/路径碰撞全部拒绝。生成详情与列表/表单不需手改，确定性双生成；安装器不连接DB、不grant/seed。丰富模块与无enum模块各做独立28+14验收及真实embedded流程。

## D05 权限与最小schema

完全继承合同权限矩阵：未认证拒绝；read按E(read)与membership上限；update/delete复用read+动作同快照交集Decision；create无read可显式创建但不强读；管理profile/Manager无业务旁路；撤权/换上下文丢弃旧响应。DTO tenant/owner由service赋值，version/审计事务不变。

本轮初始schema影响为零：不新增偏好/业务表、不改历史SQL。查询先测60与10000条；如需索引另以追加迁移记录EXPLAIN证据、权限和接受标准后执行，不自动迁移。生成新模块迁移/显式seed仍按当前离线流程入库。

## D06 性能与验证预算

同设备/工具链记录60和10000行，授权own/tenant各首次与重复20次，报告median/p95/SQL plan，不把环境值当通用SLA。初始预算：10000行分页查询p95不得超过基线2倍且目标<500ms；资源差异需记录；新增双语言gzip JS增量目标<=50KiB，初始整包及路由切换分别实测；交互不得引入同步全库客户端过滤。超预算须分析闭环，不调阈值换绿。

所有原69、28+14和历史失败证据保留；新product用例单列normal-live/fault/mock/native/manual。每次记录controller/source canonical+physical hash、Build/artifact/run/Dataset/exit/cleanup。不以help、发现数或截图存在当通过。最终同HEAD verify、PG/barrier/mutants、Keycloak/strictTLS/delivery/fresh/evolution/deps全部需要，原生Firefox200%与Orca真实输出单列。

## D07 保护字节

短固定浮条是本仓库保留约束与V2差异，不宣称Apache法律要求浮条。品牌/原文/链接可达、About返回焦点；不隐藏/覆盖。

| 路径 | SHA256 |
|---|---|
| `LICENSE` | `25e83ca2ef06529725e603261ffac6dd522a1fadbf65351ce4027da9b85de40a` |
| `web/openDocument.js` | `001068112885228707497c6c437c8edee801037451c44061cd03c009b6501f77` |
| `web/src/components/bottomInfo/bottomInfo.vue` | `09b479e0b68faaf12a69369f463d66fac66f698ccc709680a19e4f94895f6c0f` |
| `server/internal/starter/migrate/sql/0001_projects.sql` | `6edf6628d76aec2531906fef0c892066fa4f9a8b1350a2687e5536b5b3e653e5` |
| `server/internal/starter/migrate/sql/0002_external_identity.sql` | `9cd87465246491cd6862714343c6acf0d199bc3860aa8e335ab49fa395ba8a48` |
| `server/internal/starter/migrate/sql/0003_workorders.sql` | `41a598541a4e89153ed07d12318d5b8067de883cd8cd57721e8f2afc9cd07afe` |
| `server/internal/starter/migrate/sql/0004_platform_admin.sql` | `36c114d347758bf020f2a9369c8508fdd3cd0a8e885ce008f409304f67c1571a` |
| `server/internal/starter/migrate/sql/0005_membership_management.sql` | `95f8ebac426adae69184c0d21c2201eeacaaefa32e985f2217ac80eddbf51ed2` |
| `server/internal/starter/migrate/sql/0006_attachments.sql` | `a5423781501c9d26bf7b9a9090365a8b0593d1336e9ab1e5baa543adde2c4be5` |
| `server/internal/starter/migrate/sql/0007_account_provisions.sql` | `83a9af86711d78afa2bdbbaec1e0cc48c200ed4891135f0dfff95101d6f9dc58` |
| `server/internal/starter/migrate/sql/0008_customers.sql` | `798dc0b247d8029ea257b0aea902819d8237b6b731c0d477521a24d4ce0df309` |
| `server/internal/starter/migrate/sql/0009_audit_request_context.sql` | `8f3096e116dd24141821ad24f57232a517cecd3c53878399c6f18ccd59fa39d4` |
| `server/internal/starter/migrate/sql/0010_access_roles.sql` | `90d513b1547b04a0151d1965ed3fdc875cbca3cc9057cd351c6c39b8c7417266` |
| `server/internal/starter/migrate/sql/v2/0001_accounts_postgres.sql` | `cb0c40e000abc96fed5b2a3a44d55ef1fc0cd0cec22d68831a1eda55ae81ad2b` |
| `server/internal/starter/migrate/sql/v2/0001_accounts_sqlite.sql` | `32b35afe916141da415bc9b419d507f9fa547e3222e892c9eb295efa3dc5ee85` |

## D04a 生成声明落地细化（M4源码前）

locales每语言追加groups={groupKey:caption}，用于已授权字段分组的可翻译标题，避免将内部key暴露给用户。zh-CN的label/field.label/enumLabels必须与原显式caption一致，重复声明不允许漂移；en-US独立完整。help为1–240字符普通文本；两语言字段/分组/enum key精确覆盖。query对象和presentation对象必填，即使没有可搜索string或enum也显式声明空数组；sort至少id。columns可为全部字段的有序子集，所有字段仍在详情/表单且分组恰好覆盖一次。无enum的inventory保持纯integer/boolean，查询filters可有boolean，不伪造string字段。格式升级不引入旧reader。

## D04b 一致边界与兼容标记（M4）

现有生成器允许12×2000 Unicode码点，却把HTTP body固定4096 bytes，不能接受其自身声明边界。新HTTP adapter按静态字段编译 `8192 + 12×sum(string.maxLength)` bytes上限（最坏约290KiB，覆盖显式JSON Unicode escape与字段键），不接受无界body；服务与前端仍按Unicode码点验证，native maxlength若使用取2×码点上限以免截断合法代理对。此变更只调整有限DTO大小，不改变身份/权限/字段白名单。foundation JSON形状仍v3，兼容major提升4，与crud/v2同步；未知/旧模块格式拒绝，无历史reader。

## D01a 跨SQLite/PostgreSQL的相同文本匹配

统一使用区分大小写的字面子串，SQLite instr/PostgreSQL strpos，值仍参数化且列为编译白名单；避免LIKE在两个数据库上大小写语义不同。%/_/!都是普通字符。该规则同时供customers与生成模块，不增加查询字段或权限；UI明确提示。SQL scope与所有过滤先于limit+1，仍无count。

## D19a 报告与安装当前格式

原28+14不变，新增独立query12（匿名/own hasMore/跨页/稳定tie/严格参数/字面搜索或禁用/声明过滤或拒绝/tenant metadata/撤权/授权存储失败/服务直调/版本审计回滚），无skip；verification/v2报告绑定crud/v2、bundle/v4、generator/v4、module、candidate hash和baselineCommit。安装plan/v2只读检查每个已知check的pass，不只看汇总数字；旧/未知格式、缺check、skip、其他module/source报告拒绝。结构单测可显式合成报告，但绝不作为实际安全通过证据；报告不是签名凭证，仍需可信独立verifier执行及人审diff。

字段约束文案由编译出的MaxLength/min/max/enum类型生成；自由help只补业务说明，避免手写数字与服务校验漂移。查询提示说明相同大小写规则；locale只改变呈现。


## D20 内置消费者迁移

projects与attachments复用相同有限query helper，分别仅搜索title/name且仅排序id/业务名称/createdAt/updatedAt；无enum/boolean业务字段则不造过滤。项目保持硬删除原schema，附件保留deleted_at/content私密存储/摘要/5MiB上限；不把生成service或SQL覆盖内置服务。前端沿已稳定静态模板模式接入各自API与隐藏详情；附件保留上传/下载/重命名/撤销，大小使用统一格式并保留bytes和SHA256。成员与access只迁移文本/布局/反馈及unknown防重放，不改变管理权限/委派/审批算法。仅路由接线增量同步installer当前已知source hash，不放宽未知结构。

## D05a 性能实测后追加最小索引（DDL源码前冻结）

2026-12-07本任务专属SQLite/PG fixture测60/10000条，首次+20次完整service授权查询。10000 own的name查询/排序p95：SQLite11.703ms/原id基线1.113ms（10.52倍），PG10.389ms/0.987ms（10.53倍），未满足D06的2倍预算，不能仅凭低于500ms宣称通过。EXPLAIN QUERY PLAN证明SQLite使用starter_customers_scope后临时B-tree排序；PG ANALYZE/BUFFERS证明同scope index后top-N heapsort，own命中6826 blocks。完整私有query-performance-before-index-{sqlite,postgres}.json/log保留。

按合同最小schema例外，仅追加 `0011_customer_query_indexes.sql`：

```sql
CREATE INDEX starter_customers_owner_name ON starter_customers (tenant_id, owner_id, name, id) WHERE deleted_at IS NULL;
CREATE INDEX starter_customers_tenant_name ON starter_customers (tenant_id, name, id) WHERE deleted_at IS NULL;
```

第一条支持own的相同name/id排序，第二条支持tenant；字面子串仍作授权关系内的值过滤，不能承诺任意子串都走索引。没有新表/字段/扩展/权限key，不改旧starter_customers_scope或历史SQL。仅已有offline migrator角色执行DDL；runtime角色已有SELECT无需新grant。追加catalog只读校验与迁移/恢复/生成安装/evolution按新的最大序号动态分配；旧preview数据不自动迁移/丢弃，若升新schema使用明确本任务fixture操作并保留旧生产图来源。

接受标准：重跑同夹具/相同测量与EXPLAIN、每scope先核数据边界、p95预算不放宽；旧69/28+14+query12、完整PG/恢复/evolution同最终HEAD验证。索引不能替代tenant/owner Decision、版本或审计测试。原生/浏览器交互性能另列，不把此service数据宣称浏览器时延。

## D02a 5xx写入结果保守处理（实际重复反例后）

真实服务已提交后再收到application-shaped internal500，原helper会重新开放保存，诊断在一次性Dataset确得两次POST/两条记录。HTTP500携带稳定internal key也不能证明数据库commit已回滚；503同样不作为自动解锁依据。全部5xx写入保持unknown锁，保留草稿，显式读/权限刷新不解除锁，只有既有人工确认路径恢复；400/401/403/404/409仍按明确拒绝/冲突处理，旧epoch stale响应不新建锁。此为原PX09补闭环，不改HTTP error schema、身份/权限/迁移/自动重试策略。product-experience新增独立fault-injected-live internal500一项，原lost-response/502、原69、28+14+query12分母不减。

## D00a 依赖已由父获授权合并

父2026-12-07实际合并PR23为main `867f41b2029b1178b19e9296257160c415921213`，并把仍Draft的PR25 base改main。Worker fetch后实查该main与最初本地依赖merge `87e8517466993610b8827510055b70958ef173b5` 同树 `9b6ac748e6f8ac09d371f130179d211c2dbbfbc4`、字节diff为空。保留原依赖图与契约历史，正常merge main进本分支，不rebase/force push；合入后的新HEAD重新验证，不套旧CI。
