# 008 执行与证据账本

状态：M0冻结；尚未产品验收。继承执行合同与DECISIONS，未覆盖不隐去。

## 基线与红例

- 合同20006 bytes/hash已核；HEAD87e85174，合同原为untracked，本次随M0入库。
- customers.vue名称span、仅编辑/删除，生成模板同缺默认详情；service.List只有id/limit/offset，无搜索/hasMore。源码检查是红例，尚非浏览器任务结果。
- starter-application.scss统一input focus-visible叠加EP；表单按钮无操作组gap；App固定zhCn。待真实键鼠/浏览器确认，不以源码检查代替PX02/03。
- node24.22.0；shell go1.25.7与pnpm11.11.0不符合门禁。Go模块已声明1.26.10，需核自动工具链。root约20GiB free，guard5GiB。
- 原69身份清单plans/PREVIEW-CASE-MAP.json、原28+14与历史报告不修改，不重标当前head。

## 逐AC证据索引

| AC | 阶段 | 计划验证 | 实际结果/证据 |
|---|---|---|---|
| PX01 | M0 | 合同/保护hash/基线审查 | pending |
| PX02 | M1 | 焦点键鼠+密码/枚举/forced-colors | pending |
| PX03 | M1 | FormActions 320/390/native200 | pending |
| PX04 | M2 | customers live详情/新标签/刷新/只读 | pending |
| PX05 | M2 | 60+记录跨页搜索/scope/tie | pending |
| PX06 | M2 | hasMore/URL往返/直链 | pending |
| PX07 | M2 | service+HTTP query负例/foreign | pending |
| PX08 | M2 | 字段错误/边界/读屏定位 | pending |
| PX09 | M2 | 真实409与unknown fault | pending |
| PX10 | M2 | 空/无结果/禁用/无权/网络/会话 | pending |
| PX11 | M3 | 双语言壳/表单草稿/EP/document.lang | pending |
| PX12 | M4 | 资源缺失/未知enum/API值不变 | pending |
| PX13 | M3 | 时区/Intl/bytes原值 | pending |
| PX14 | M5 | 长英文/ID/空值/暗色/窄屏 | pending |
| PX15 | M1–5 | 共享组件2+真实消费者/关键状态 | pending |
| PX16 | M4 | manifest非法引用/重复/碰撞拒绝 | pending |
| PX17 | M4 | 丰富模块双生成/原样embedded | pending |
| PX18 | M4 | 无enum独立28+14/embedded | pending |
| PX19 | M4 | plan/preflight/doctor/receipt负例 | pending |
| PX20 | M5 | 所有内置模块真实流程/专用管理 | pending |
| PX21 | M6 | PG/HTTP新增查询详情安全负例 | pending |
| PX22 | M6 | epoch/dirty/tenant/撤权/迟到 | pending |
| PX23 | M6 | 原roles/members/Keycloak | pending |
| PX24 | M6 | 保护hash/浮条/焦点返回 | pending |
| PX25 | M6 | 原69与新live/fault/mock分母 | pending |
| PX26 | M6 | 4尺寸生产图/人工/native/Orca | pending |
| PX27 | M6 | 60/10000性能/双语言产物 | pending |
| PX28 | M6 | 完整同HEAD全部门禁 | pending |
| PX29 | M6 | 私有失败raw/加密传输/hash | pending |
| PX30 | M6 | 同HEAD CI/父独立review/Draft | pending |

## 命令与资源

以下是执行计划，未执行的命令绝非pass。所有OUT置专属0700 state，报告/log0600；SOURCE为当次完整40位提交；最终HEAD独立复跑。专属build/PG由父operator提供，端口31940–31979/25520–25529先查占用登记。不使用004–007资源。

```sh
node scripts/preview-setup.mjs --json
(cd web && corepack pnpm run lint:starter && corepack pnpm run test:state && corepack pnpm run build)
(cd server && go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev)
# 显式STARTER_TEST_POSTGRES_DSN后跑同上Go与barrier
bash scripts/verify.sh
python3 scripts/verify-snapshot-mutant.py --out "$OUT/snapshot-mutant"
python3 scripts/verify-default-experience.py --out "$OUT/default-product"
python3 scripts/verify-fresh-application.py --out "$OUT/fresh"
python3 scripts/verify-fresh-runtime.py --fixture "$OUT/fresh" --pg-port 25520 --web-port 31940
python3 scripts/verify-evolution.py --target-commit "$SOURCE"
node scripts/test-e2e.mjs --suite app,frontend-integration,roles,members,customers,module-quality --source "$SOURCE"
node scripts/test-e2e.mjs --suite oidc --source "$SOURCE"
node scripts/preview.mjs build --source "$SOURCE" --out "$OUT/release"
node scripts/test-e2e.mjs --suite oidc-embedded --artifact "$OUT/release/manifest.json"
node scripts/verify-native-default.mjs --artifact "$DOWNSTREAM_RELEASE/manifest.json" --repo "$DOWNSTREAM" --out "$OUT/native"
node scripts/verify-native-default.mjs --orca --artifact "$DOWNSTREAM_RELEASE/manifest.json" --repo "$DOWNSTREAM" --out "$OUT/orca"
# delivery读取STARTER_RELEASE_DIR/STARTER_DELIVERY_*，先由Environment独占资源再执行
python3 scripts/verify-delivery.py
```

具体Environment descriptor/fixture实际路径及工具链补记在每次run，不假设上述占位路径已存在。deps具体命令随CI定义核对。最终报告需要正常/异常/cleanup结果与CI链接、未覆盖/风险、父Standards/Spec/视觉意见。

## 里程碑

M0：合同/DECISIONS/LEDGER提交后开始源码。M1/M2代表Source+Build预览交父早审后继续M3–M6，不等待反馈停止独立任务。最终候选固定HEAD后全门禁，最多两轮自动返修，不自审APPROVE。

## M1/M2 工作记录（dirty源码，尚非最终验收）

- repo root shell工具版本不代表模块工具链：server/go version实际1.26.10，web/corepack pnpm实际10.34.8；Node24.22.0。
- 父operator资源：独立8GiB capped build tmpfs与独立race PG17。operator证明不标为Environment运行结果。
- preview-setup首次漏设环境变量exit1（未触服务），显式专属HOME/BUILD_HOME后exit0。
- `cd server && go test ./internal/starter/runtime -run 'TestCustomer(ProductQuery|PolicyMatrix)' -count=1` exit0（3.790s）：原20子例+新增query覆盖。首次新测试编译失败（ResponseRecorder不是bytes）保留本记录，修正Body.Bytes后通过。
- 新product-experience suite独立normal-live用例3项，未运行；不减少原69，不能算embedded/原生/人工通过。
- web依赖使用本任务tmpfs store，无共享私有cache；下载慢/ECONNRESET有重试，未更换lock或registry。
- 31940–31979初查空闲，专属registry登记31940–31943（dev backend为slot+100，待启动前确认），不触31920/31850。

- 同目标customers测试加`-race` exit0（22.048s），仅SQLite/runtime，不称PG通过；list-query URL状态单测2项exit0。
- 依赖未安装完成时尝试targeted eslint exit254（eslint not found），需安装后重跑，非产品lint pass。
- dev backend 32040–32043实查空闲；Environment专属registry slots31940–31943，保持用户预览原端口。
- 本次代表实现先提交Source供clean snapshot；Build/浏览器/人工验收仍pending。字段错误与真实GET对照冲突路径新增，均需live验证。

## 早期代表成品 / 后续修正（不可套绿）

- 固定402c12f22ca25d287d6cb4a47683dcd3f4611631；Build d27233fb-c996-49dd-a904-85224554a09e，SourceHash32024e4b9f2d21b4081ea68ca98951c2e5548ec39ed8bbd2a343b59189527586，artifact c483eee9aa4b15ef8831a050800f8b751184c157f69984e4c340c87638aecb08。
- 首次Build依赖下载人为停止（仅核PID/cwd/argv的本任务安装进程），私有failure与日志保留；现有resumeBuild新log attempt成功，同固定snapshot；未将失败改绿。
- 该Build preview实例fed0c28e-b49a-48da-919f-ca614d73f8bf，owner31943，专属Dataset c339d8c5-ad5f-4e02-b236-c905ea253491；旧31920/31850未触。尚非完整体验候选。
- product-experience首轮run3d69c108-9b07-443c-84b0-fc5d3557fa74：3项normal-live中2pass/1fail，cleanup全部success。详情深链/刷新/新标签只读与字段定位pass；跨页搜索fail，raw/trace私有保存。
- 失败精确症状：搜索区域显示[object Promise]且发生空查询URL跳转；Vue将setup同名search函数当组件，缺少搜索控件。编译API已确认resolveComponent(search)，修为动态原生search元素+submitSearch，待新HEAD重跑。该证据直接确定根因，无需猜测多个假说。
- 父提前指出unknown提示无独立锁：dirty补outcomeUnknown守卫、显式人工核对/结束、真实提交后丢响应故障用例；不算父最终review轮次。输入/旧version保留；普通读可恢复，不自动重放。
- dirty双语foundation lint/state19/build曾exit0；不属于402c结果。原69用例配置显式locale zh-CN保留原中文验收环境；新增双语用例另列，分母不变。
- 新Dataset公开PG固定digest：postgres@sha256:58b1ad1807d86ca43d0e37fded9f0a899a7ab8763fa9576a63059a52de223e1b（本机RepoDigest核验），不使用race PG为生产fixture。

- 5f33ae46新run d215dfc3-6e97-4ade-82ee-f80756527b30：5例中4pass/1fail（unknown真实提交丢响应与409对照均pass，清理全部success）；查询仍fail。新增原生动态search被全局Search图标解析为img，非输入角色问题；改为ListToolbar用Vue公开h('search')生成原生节点，避免组件解析，待重跑。保留两轮真实失败，不把只读通过当查询通过。
- 并行启动Build与dev suite触发本任务build.lock unavailable，run0c90e0fd环境失败保留；改串行调度，不放宽锁。preview CLI refresh传全局Build id失败未停止旧成品，随后使用已有Environment.refresh({build:loadArtifact(...)})显式切换成功。

- 67d96500定向query run55a0eaff：原生search/输入框已存在，随后排序input点击被EP suffix SVG拦截而fail，cleanup success；失败trace保留。有限排序/方向改原生select，保持标签与完整键鼠交互；新增search landmark明确断言。不是force点击或绕API放宽入口。
- trace也确认EP内部combobox带tabindex=0，因此只移除input通用选择器不足；继续移除全局[tabindex]命中内部控件，保留自有region/main/native控件与按钮链接焦点。所有实际业务/生成表单公开根class在forced-colors提供outline替代，默认使用EP边界。

- 固定345238de定向PX05 run17ad7756-7ace-4789-8419-61899fd4a69d/2acc0a88-9752-4732-9064-08be1b0cda35：normal-live1pass，search landmark/搜索/原生排序和方向/65条跨页→详情→返回offset及改查询归0通过；cleanup success。仅归属此定向case，其他case列uncovered。
- dirty公共翻译扩展：EntityId/About控制/PreviewVersion与安全error key+请求ID；保护原文保留并标lang。state20pass，曾因scanner误将动态error.前缀当完整key fail，改为有限安全错误键映射和独立SQL消息不泄露测试后通过，不放宽缺key校验。

- 固定33354efe：product-experience完整6/6pass（5normal-live+1fault-injected-live）run60493ea6，全部cleanup success；preview Build0d4cfc72.../artifact51392bf9...已显式切换，稳定4宽列表/详情/焦点图已供父早审。其canonical GitSource7ba70156ad5cb01a5543ba2d7cbfc3463c3162af4a319c36a19a082a21b582bf，physical9f715cab...；682文件内容与Git逐一相符，mode差异682。首次误用git archive tar.umask mode的证明保留为invalid-attempt1，正确证明读取git ls-tree。
- 后续dirty shell i18n：context错误仅改展示键，不改验证/epoch/授权；query更新复用同path+tenant标签保留最新URL，避免截图中重复列表标签。
- 原frontend-integration三个原始断言改为安全本地化消息（bad password / Network Error / Request failed503原文不再作为产品文案），原case标题/身份/后续凭据与调用顺序断言全部保留；旧69冻结映射文件不改。尚待此源码suite运行，不能套333绿。

## 父早期视觉 REVISE 后的实际消费者迭代

- 父已实际浏览333英文查询/分页/详情返回；意见保存在私有parent-early-33354efe/review.json，非最终批准、不计最终两轮。
- 修正公开RowActions（6实际消费者+模板）gap/最小目标宽度；EntityId默认摘要不重复完整标识前缀，与复制同一行，展开仍完整原值；表格cell padding降为.5rem，无固定row height/裁剪/缩字号。
- narrow工具使用原生details披露，desktop原位工具；登录/业务两个消费者，工具打开暂停PreviewVersion，About/退出/主题/语言仍真实可达。品牌、账号、tenant、preview留在chrome。
- customers narrow改重要字段卡片+真实详情/动作；sort/direction折叠组织，search主操作不隐藏。桌面完整table仍在；旧文档单table横滚约定由本轮用户明确授权的手机任务方案替代，待同步正式文档。
- frontend-integration在cbc24086跑27例，25pass/2fail、cleanup success：旧503 raw字符串断言与unknown恢复后启用写按钮断言不符新契约。前者改为modal内可达的本地化失败+恢复读取入口并保留form.inert断言；后者加强为unknown仍disabled+显式requestSubmit仍不重放。原case身份/分母不减，失败raw/trace保留。
- M4仅两份自有metadata源码暂存于明确命名git stash（008 owned M4 metadata work pending representative UX stabilization），待公共实际消费者稳定后原样恢复，不删排除已授权需求。

- fbe35f43新增几何/手机case首轮在桌面gap断言fail：项目root实际14px，.5rem=7px，小于8px预算；正常桌面row高度预算已过但后续手机步骤未执行。保留原trace，将RowActions gap改.75rem（10.5px），不降低断言；原生工具/查询summary/select明确max(44px,2.75rem)，不假设1rem=16px。

- 固定c51d5cb0定向新增几何/手机case run8cb4c215-a9fe-4f98-8ab7-4f13f742226b：normal-live1pass、cleanup success，桌面row<=80、gap>=8、宽高>=44、390/320英文工具/排序/详情返回实际完成。
- 专属operator提供的PG DSN通过文件读取且不打印；`cd server && go test -race -count=1 ./internal/starter/runtime -run 'TestCustomer(ProductQuery|PolicyMatrix)'` PostgreSQL exit0，私有customer-query-pg-race.log。该定向结果不是PG全量/barrier门禁。
- fbe完整frontend-integration 26pass/1fail：原窄屏CSS200压力case未先开新工具披露即找主题按钮，保留失败trace；补真实打开工具步骤，保留原暗色/溢出/任务断言。不将该CSS压力case算原生Firefox200%通过。


## M4 当前格式与默认生成源码候选（尚未最终验收）

- 父独立复核 adf68211 的英文1280/390/320、320表单和1280详情，1440实测row65.16px/buttons49×44/gap10.49，390 header140.61/首卡y419/no document overflow；实走详情返回offset20、单列表+单record tab及Tools键盘。四项早期发现对已测路径closed，非30AC批准。私有父proof parent-early-adf68211/{review,tools-keyboard-playwright}.json。保留自然时间长文行高，不硬裁。
- M4提升crud/v2、bundle/v4、generator/v4与foundation compatibilityMajor4，locale/query/presentation有限声明、完整反例；不引生产解释器/历史reader。workorders按模板重生，0003 SQL逐字断言相同。
- 新公共listquery同时供customers与生成服务，tenant/owner Decision前置不变；instr/strpos参数化字面搜索、enum/boolean过滤、编译白名单排序/id tie和limit+1。新增独立query12；原28+14保持。
- 当前dirty定向：Go listquery/modulecontract/generator/verifier测试通过；acceptance TestWorkordersQueryPolicy与customers目标测试exit0。前端lint、24状态测试、production build exit0（Vite既有native-config/大chunk警告保留）。尚非clean snapshot/同HEAD最终全门禁。
- module-install结构测试通过（合成报告明确不算安全执行）。Python14脚本测试首轮9error，原因test_starter_app夹具major仍3；同步当前4后14/14pass，未放宽reader。
- 严格readPage拒绝缺metadata/非法类型，避免把坏协议伪装最后一页；mock夹具同步真实meta。网关502也按未知写结果锁写；新增真正提交后返回502的fault-injected-live用例，待运行，原断网故障case保留。
- verify-default-experience移除手写detail/descriptor注入，rich与no-enum各独立生成/验证/安装/embedded；新增no-enum fixture。此前手写fixture历史保留，当前验收不得借用。原module-quality三宽用例改消费生成详情读取/复制完整ID，固定身份/标题/分母不减。

- 固定e0d4aa8c rich下游独立verification实际28+14+query12全pass，plan/source/patch/doctor通过；embedded run7c48bacb：9项4pass/5fail，cleanup各success，不能称M4完成。失败表单保存被固定版权条拦截；原trace与受控diagnostic保留。诊断实际320证明 submit按钮中心被attribution覆盖（未绕点击/隐藏标识）。原样式只匹配.starter-application后代，append-to-body弹窗两类在同根，导致最大高度规则未命中；修为自有公开root同元素选择器，保留版权原字节/可达性。新增rich真实65/只读/双语/409/提交后502用例待新固定头运行。一次diagnostic误用原物理mode的repo被exact-source preflight拒绝，未启动服务；随后正规checkoutSource与cleanup完成。


## M5 内置迁移候选

- 项目/附件真实Query采用同一个Decision之后的listquery，新增TestBuiltinProductQueries（各65行、跨页/同向排序、foreign owner/tenant、匿名/platform、HTTP非法参数与服务直调），与CustomerProductQuery/AttachmentPolicyMatrix定向SQLite全部exit0；PG与全门禁待固定头。
- projects/attachments获得真实GET只读详情/返回查询/手机卡片；附件保留私有content、大小bytes/摘要、上传/下载/rename/revoke。members/access完整静态资源键与动态插值，原管理权限、namespace/revision/preview/changed-binding算法未改；unknown锁住写入待显式核对结束。home/login早期公共翻译继续使用。
- 内置页定向web lint/24state/build exit0，10条静态路由；installer已知接线hash随新增内置详情同步，结构测试exit0。模板null enum保持显式unknown，其他错误类型拒绝；原多实例case继续用真实组件，接入其现在需要的真实router，help与unknown描述ID同时验证。旧69标题/身份不减少。
- 8c3c04d8 rich第二轮12项6pass/6fail，cleanup成功：409真实竞争和真实提交后网关502通过；失败含4个同名option定位冲突、dirty确认退场两个dialog重叠和query误选导航Product前缀。改为公开listbox作用域/等待确认框实际关闭/精确record名称，不force点击或放宽入口。原失败保留run210d631c。新全套仍待跑，不能拼接成绿。

- 一次诊断误将完整private error-context文本输出到工具结果，其中带当次一次性测试密码。该Dataset已cleanup，非生产/用户账号；不重复该值，后续仅提取结构化error.message，不输出page snapshot/输入值。私有原件按要求保留，不能宣称日志从未泄露。

- f2当前多family浏览器并跑时，frontend两失败trace出现静态资源net::ERR_NETWORK_CHANGED；同时rich/noenum在创建/清理各自Docker网络。后续浏览器family串行执行，不增加自动重试，不将这些原失败删掉。原generated键盘case还发现Enter在EP switch切值后触发原生form隐式submit；在模板公开switch根prevent Enter默认提交，仍由EP切值，必须新头真实复验。双实例fixture缺实际detail route，导致RouterLink setup错误；改使用真实workorders descriptor路由，保持原真实双组件/同app测试。

- f2 rich派生Source9692659ad4518f404115b5e01bca236b23edb4cc：12项8pass/4fail，最后65跨页双语/只读深链、真实409、真实提交后502均pass；3项表单退场badge重复定位和invalid错误预期用旧文案仍fail，待修后整套。noenum派生Sourceb213efaae60ac6dd6e357dfc1ddd72509251d1f5：3项1pass/2fail，原样默认只读详情通过；desktop switch `.check`命中EP不可见原生input，改真实Enter操作；手机query按URL换页后折叠，case需重新打开实际summary，保留原timeout。两形状candidate/replay一致、9文件receipt逐字证明与各28+14+12均pass，非全体验通过。
- 原生工具只读检查：Firefox/Orca/Xvfb/speech-dispatcher/Chrome现有；无pulseaudio程序。按Ubuntu公开metadata SHA256 d26b78e296e1efab12e35a2674b8e698966efd9c194cf840f7b00f8eb64e38c1下载884262字节pulseaudio16.1包到本任务native-tools，仅私有解包/专属Unix socket/null sink，不全局安装/提权/改既有声音服务。proof在native-tools/proof.json；不是native UI验收通过。

- f2定向live run31985145实际汇总：app3pass、attachments4pass、members4pass、roles4pass；workorders3pass/2fail（隐式提交与fixture路由）、frontend25pass/2timeout（ERR_NETWORK_CHANGED）、product6pass/2fail（login导航时序和502恢复入口）。本轮不把这些组合当完整69或最终新头通过。
- 误输出事件精确scope：case1d61e58a-4328-40e9-a749-705f8c99f02b、Dataset48c915bc-91e1-42b6-b5da-058885ed6930，cleanup success；私有incident-008-scope.json记录result SHA/证明路径/记录时间2026-12-07T12:23:35Z，不含密码。不轮换其他preview凭据。后续诊断在输出前对已知fixture秘密/JWT/长hex精确脱敏；不假定error.message安全。
- 当前dirty新增verifier完整raw日志私有保留，普通报告不再附Go输出尾段；CLI创建report.json.private（700/600），生成下游也保留每条完整命令日志。定向Go verifier/generator/modulecontract及web lint/24state通过；原生脚本仅语法检查通过，真实native/Orca仍pending。

- D06性能红例：10000 own name query/排序p95 SQLite11.703ms（baseline1.113ms）、PG10.389ms（baseline0.987ms）；ratio均约10.5，原始exit1保留。EXPLAIN实际证据见私有query-performance-before-index-*。D05a先冻结追加0011两条partial name/id索引，未变更2倍预算或授权范围，待DDL后同夹具复验。

- e11 rich全套12/12pass、cleanup全部success，独立28+14+query12与receipt9一致、plan/source/apply/doctor也通过；controller e11aade36626bb658b73dcc841f55d967c66b582，派生应用Source b4c3893f0048ea1ac887686382fba8ddbed8b6ca，run2713bb13-e3b4-41bc-867a-51357d0f43d0。此为当前该形状正常/故障套件，不替代noenum/native/最终HEAD。
- 新追加0011后相同D06夹具SQLite/PG首次+20都满足2倍且<500ms；10000 own p95从11.703/10.389降至0.654/1.189ms，ratio0.945/0.963；tenant1.225/0.813ms。实际EXPLAIN与原红例完整保留query-performance-{before,after}-index-*。当前dirty测试证据，最终固定头还要复验；不称任意子串都可索引或浏览器性能通过。
- e11专属PG -race 的listquery+BuiltinProductQueries+CustomerProductQuery/PolicyMatrix+AttachmentPolicyMatrix exit0，日志m5-query-pg-race-e11aade3.log；尚非最终完整PG/barrier。

- 885 noenum完整3/3pass、cleanup success，9文件receipt逐字/双生成/独立28+14+query12/plan+doctor均pass；native Enter切值后0次PATCH、显式Save后1次，原两失败未重标。run0afe9203-dbce-4c34-b0d0-1e48ea2d6f4b，派生Source见default-noenum-885892a3/report.json。
- 资源追溯修正：早期固定postgres digest58b1...的RepoTag实际为PG17，故旧embedded成果均标PG17，不充最低PG16/整库恢复。当前只读官方OCI index取得PG16.16 digestce81150802644ddfac1db4da9e63be6f2a3818aa6ee98a7a28838aeea65dc37a，改默认新Dataset固定此digest，并拉取公开镜像；不触旧Dataset或race PG。Keycloak26.8.2与MCR1.61.1公开RepoDigest也明确固定，原tags/private镜像不借用。
- CI增加产品normal/fault8和noenum3，原69/28+14保持。verifier原始log在配置Environment时放runs独立private family，避免普通报告上传泄露raw；独立CLI默认私有report sibling。

- 分类结构测试首次35/36pass：新增rich提交后502标题已在用例但有限reporter清单漏项（5个标题仅4标fault）。补所有本轮明确故障title（含customers丢响应/502、roles/members提交后502），旧raw/status不改；旧private结果中漏标live的row以本台账实际操作分类更正说明，最终新头必须生成正确分类，不伪称旧raw已正确。

- 现有malformed-display原case仍保留其身份与真实Clipboard权限拒绝；手机先通过实际默认详情复制/粘贴原ID，再回列表验证异常长/空ID。模板/内置消费者增加有限display ID检查：坏ID显示完整EntityId与可纠正提示，不创建缺param的RouterLink或开写；服务继续独立验证ID，正常记录密度不增加。读取失败新增实际GET重试，与reset query和unknown锁分开；客户详情动作也显式保持unknown守卫。
- 加强生成/无enum开关Enter后的写计数0/Save后1；rich既有65案例加20×两语言生产查询/交互与资源测量附件（仍同一个case身份）。新增管理role/member各一项真实提交后502故障case，原4+4保留单列。fixture自身新context明确zh-CN，不借浏览器系统语言猜测测试文案。
- 原preview reporting结构测试的漏分类已修正，新定向36/36pass（原35/36失败原件保留），web lint/25state pass；新头完整浏览器/最低PG16/native与CI仍pending。

### M6 8be 串行复验与首次PR事件CI

- 固定 `8be94efc7196bfa04dbfae35c2ea5f2804b89ab6`：本地 run `6de90a99-a229-4897-82c9-721c766ccbfc` 串行 frontend27/27、product8/8、workorders5/5、roles5/5、members5/5、attachments4/4、app3/3 全通过，cleanup success。分类含原mock和新增真实提交后502 fault；不是全部69/embedded/native验收。私有日志 `live-cumulative-candidate.log`。同头专属PG17 `go test -race -count=1 ./internal/starter/... ./cmd/starterctl ./cmd/starterd ./cmd/starterdev` exit0，日志 `postgres-full-8be94efc.log`，不充作最小PG16。
- Draft PR25 叠加PR23固定3cb，PR23仍未合并。首次CI `47825059820` event=`pull_request` attempt1；generated失败为首次verifier缺少私有runs目录，evolution为改label漏同步zh caption，case-map为原69与新增2个admin fault未分列。修正使用明确新增标题白名单保留原69逐项身份断言，不删测试。verifier只创建当前owner0700 runs，拒绝已有不安全目录/符号链接，不自动修权限。新增CLI测试验证首次运行和拒绝行为。
- strictTLS同头0case、docker125、cleanup success，底层待诊断，不标通过。保留GitHub原run与private artifact；本地结构化索引归 `ci-8be/strict-tls.zip`。fresh工具同步两语言模块标题及现有静态操作插入点，保留unknown/ID/权限门；evolution独立报告同时要求query12全通过。所有这些修正只归后续新候选。

### M6 c08 累计全门禁与CI修正因果

- `c08e111a5f1ac5c0510380e4917ee56eab0d54a2` 完整 `bash scripts/verify.sh` exit0，日志 `verify-full-c08e111a.log`；含完整backend vet/race/build/fixture、frontend状态/lint/production build及脚本声明的全部串行suite、两个形状各28+14+12、三个valid-receipt策略mutant真实拒绝（owner原28通过22；read-dependency原28全过但roles10/14；role原28全过但roles0/14）。不充作OIDC/strictTLS/native/PG16/delivery验收。
- 同c08：双应用evolution通过，各28+14+12与后续完整Go/Vue/显式schema/permission迭代，`evolution-c08e111a/report.json`；PG17 barrier+split-snapshot mutant `snapshot-mutant-c08e111a/report.json` passed。依赖 `dependencies-c08e111a` production high/critical0，完整开发moderate1保留。原69发现身份逐项一致，新增admin fault2单列，case-map run `90693454-d4b6-4a7a-9b86-82c64ff1c0c7` passed；首次并行触build.lock拒绝只算未执行的环境尝试，保留原日志。
- c08性能SQLite60 tenant p95=5.062409ms/基线1.129779ms，ratio4.48红；其余3SQLite项和4PG项通过。该次与其它Go/浏览器工作同机并发，不改预算、不套历史after绿，原JSON/log保留。最终固定候选须在记录负载下串行复测。基线87 production Vite JS gzip总468271 bytes，文件逐hash在 `baseline-87e85174-js-size.json`；不声称已比较最终制品。
- 父对首次PR事件CI `47825059820` 的17jobs独立核10success/7failure：keycloak146649099255、generated146649100023、evolution146649100061、delivery146649968979、strict-tls146649969059、preview-manager146649969765、starter-gate146652261375。父安全解密strict14/keycloak7/delivery135共156文件全部hash匹配；脱敏证明 `parent-ci-8be-private/sanitized-summary-v2.json` SHA `9b0ceac4a22e1b0258fd2bce72bb3c1a08598203e12a5b154f14c0810a86356e`，不复制原raw/secret。
- strict+Keycloak实际为旧f79公开引用not found，失败目标IdP只有pending资源、无containerId，尚未执行产品/TLS用例；各自其它已分配资源cleanup destroyed。原environment log SHA `3b2f4f27be972c26f6c6425a560fbcfec09dfe961146d1bec97bbaafbc28424e`。修为官方26.8.2真实index b12c63c23040beff917078db3d32acfefae21383dc96362cd4b47dd7a9e3ec43；本地Docker标签不作为公开registry证明。父有限operator在本任务目录校验index/amd64child/config/4layers与RootFS并导入，`operator-public-images/keycloak2682/READY.json`及真实version-check26.8.2；Worker再次inspect确认linux/amd64/publicDigest。MCR cf0也独立远端核为官方1.61.1-noble amd64 manifest，无需改pin/TLS trust。
- delivery两失败的真正首错为390/320隐藏About的boundingBox等待超时，未执行尺寸断言。原raw SHA `6fd4106f73336d6937ae6666273e4d5dc3519d004a7cdc38762ff1e5cbd76c33` / `24d7247ca369b377591a5a254f8b9dfad2a04927a2d79d4da996bd1d7fc178ac`。helper改为真实focus+Enter展开Tools，保留44px/tooltip/About三关闭方式/焦点/品牌/上下文断言；稳定列表图前真实Escape关闭Tools，未经实测不改产品About行为。fresh布尔显示改断言本地化“是”并加强实际API enabled=true；unknown描述保留help与hint共存及移除hint后help仍可达。
- 本任务两个长期pending公开pull仅在父明确要求、逐PID/start/uid/boot/cwd/argv核对后SIGINT，均exit130，`images/pending-pull-interrupt-proof.json`；不动daemon/其它进程/代理。父PG16用户进程公开OCI获取尚未READY，旧PG17证据不改标。
- verifier子目录owner/symlink拒绝再增加路径祖先真实canonical校验；精确helper反例原c08确实接受symlink ancestor（首次完整CLI外置复制因internal import setup-failed单独保留），修后CLI两项真实单测通过。目录700/日志600，没有通过放宽检查救CI。上述后续修改尚待新固定候选完整复验。

### M6 783 固定制品/PG16与独立helper修正

- `7838ab5267923708255959b7b43ab4dc18453725` clean Build `c57ed8c0-111f-4231-8c01-2139f0cc2569`，artifact `d5712d12fc0a55bd77792931e00b9f70c656392774620854eb0fe02f2ed7ad31`；701文件逐字Git核对，canonical `9b243bcff108f2d7b5064b14c6d0de38f5e2ce111d0e9e7b17604bc4c92a9ab2`、physical `516bdccd97b810244599935aae3c81f892ac03e5b9d7f08397a633e2c697283b`（701 mode差异），`source-7838ab52-proof.json`；保护15原件全pass。
- 同783专属PG17 full race、barrier/split-snapshot mutant通过；真实公开Keycloak dev5/5/run `5be75284-061c-4a43-8e98-8858451eade4`，cleanup全success。production module-quality全9/9/run `2769cc65-d4e8-4a42-9443-9b41b63f7ff1`，cleanup全success，含390/320真实Tools展开后About原尺寸/tooltip/三关闭/焦点断言，产品About未因测试改写。该run实际owned Dataset `e69960d2-4f22-45ca-9cc5-374db0a5ea35` 只读SHOW server_version为16.16；对应Source/Build/artifact与container精确归属见 `pg16-live-module-quality-7838ab52.json`。不将9/9充作全部原69/native/fresh/restore。
- 父PG16最终真实READY是 `operator-public-images/postgres16-v3-direct-public-cdn/READY.json`，normal postgres@ce811引用实测可解析；v2仍是原失败。父两镜像public index/child/config/layers/rootfs及真实版本证明在 `operator-public-images/READY.json`，SHA `5b865b664c5166ad9afb6ea9d8a5508df05d33e27a62eb43948ffb9a1f502c6e`。镜像READY不是产品测试通过。
- 新PR事件CI `47830144818`（783，attempt1）Keycloak已success；preview-manager原69映射已过，后续integration失败：独立preview-browser默认en-US但中文用户名placeholder固定，首错locator.fill，源码12行（未到密码定位）。安全提取只保留分类/已知locator，原件 `ci-8be/preview-manager-7838.zip`；不输出fill调用参数。中文oracle显式locale修复同时覆盖strict-seed、Firefox语言偏好和Orca context，不改产品navigator/advisory/显式偏好行为。
- preview-browser原catch error.stack会进入普通result；现在原stack只以0600写既有integration私有family的failure.log，普通结果只固定errorCode、受控phase、既有instance/Dataset关联及原log SHA，不换名公开error.message。trace/failure.log继续既有加密family，cleanup可取。此次helper修正及后续所有结果只归下一固定候选；783通过不重标。

### M6 a68 native、5xx反例与delivery定位（原失败保留）

- a68 rich `90e2d8e47f02770e1d659681f14e65235a5167e7` 12/12、noenum `d57973e86f9698faab1ae65aed26cfbb35439a16` 3/3，全cleanup success；各9文件receipt再次逐字校验、独立28+14+12全pass，`two-shape-receipts-a68bddc0.json`。rich真正制品位于run `7bd71099-8b14-4731-82aa-a48d6e409f33` 下/artifacts/c999b74d-9740-4fc8-ba41-94972dd20c09/release，artifact `f73f160e8b0b8a5ff9b4a8c5b1e01cbee3522d0a1dc2a4dc451fcf895815a44b`，不是顶层artifacts路径。
- 最初native artifact参数误指顶层，两个ENOENT属未执行browser/PG的setup failure，原log保留；在失败时段精确核owner/ctime/空目录后仅rmdir两个自己创建的空/tmp runtime，证明 `native-setup-runtime-cleanup-a68bddc0.json`。wrapper改在分配runtime之前验证artifact/源码上下文，避免同类泄漏。
- 修正artifact路径后Firefox真实14→28、fullZoom1/textZoom2校准到达1280表单；失败为harness把包裹语言select的label也要求在其内部control上方。已实际看首帧；业务4字段原上方标签断言保留，并增加完整4字段计数，包裹label按实际语义区分；标题/关闭几何消费实际公开role panel与自有heading，未改产品CSS伪造200%。Orca尚未读屏，私有Pulse缺modules目录libprotocol-native动态库搜索路径，未ready按失败记录。
- 私有audio实测：dbus-run-session外包装被TERM会遗留仍活的Pulse子进程，因此只在精确PID/start/owner/cfg归属后终止本次probe子进程；先停子进程再删runtime，原第一次pid删除竞态错误保留。v2使用直接监管的nofork私有D-Bus+直接Pulse、两socket0600、仅null sink，实际ready/两child exit0/live0，`native-tools/pulse-private-bus-probe-v2/proof.json`。Native wrapper按该真实方案关闭/等待两个直接child，不接触全局audio/bus，不扩大信任。
- internal500诊断v3 Source a68/Build817... 在真实提交后返回internal500，第二次普通Save实际POST，后台GET确2条；`runs/diagnose-internal500-082d5290-737d-4e9e-953d-1b43f1416c43/result.json` 为defect-reproduced/cleanup success，不是产品pass。前两诊断也确发生两次提交，但最后GET误用无baseURL相对URL，归诊断失败保留，不抹为绿。公开helper契约红例另留 `internal500-public-contract-red-a68bddc0.log`。新修正见D02a，product从8增9（原旧8结果保留），新增1 fault独立分类。
- a68 CI `47832357709` delivery失败于production restore drill的browser，前质量9/rich12/noenum3均已过。Worker本地同头delivery三browser病例全unexpected，安全提取为中文用户名locator.fill；独立delivery/application Playwright config尚未显式locale，因此实际en-US与中文oracle不符。保持业务断言，加locale zh-CN；原local delivery/fresh-runtime失败、raw/trace/cleanup均留oracles family，后续新头完整重跑。
- 父合并PR23与PR25 base main的新事实见D00a。Worker已fetch并独立同树/空diff核对，`main-integration-baseline-proof.json`；当前代码修正提交后正常merge，不强推、不自动Ready/merge25。

### M6 main 图谱整合与真实原生验收增量

- `59e2836a` 提交D02a全5xx保守unknown、显式locale和原生harness/audio修正后，正常merge main `867f41b2029b1178b19e9296257160c415921213`，形成 `4fae03ca0767bcab48ec9bb4a023fa98b1664b42`。merge前后树相同；`main-integration-completed-proof.json`。新头仍需真实复验，旧CI不迁移。
- 4fae controller + a68派生rich产品原生诊断：真实Orca五项中文校准/业务/复制/关于朗读全部通过，非静音PCM4523044bytes，cleanup success；`native-orca-4fae03ca-on-a68-rich`。仅归该旧产品Source，不是最终新头产品验收。Firefox真实200%到320视口失败：旧主题tooltip退场仍拦截关于按钮中心，`native-firefox-4fae03ca-on-a68-rich` 保留失败/截图/几何/cleanup；人工已看截图，不放宽命中断言。
- IconAction沿公开Tooltip `popper-style` 和content slot让隐藏退场层立即不接收指针；活动提示可移入、保留focus/hover，Escape关闭且不吞外层Tools的Escape，同一时刻只保留一个提示。扩充现有视觉case内的真实hover/Escape断言，不改case身份/分母。modern-web-guidance `interest-triggered-tooltips` 已完整读取，保留动作自有ARIA、不重复描述。lint通过，真实浏览器/原生新候选pending。

### M6 6ca 固定候选真实结果与下游旧 oracle 修正

- `6ca0572366d6056f58eea77b474d17b34b7b48fa` 增强native harness：320真实pointer hover主题后移至About，保留中心命中与键盘路径，再用普通WebDriver pointer click；不使用force click。该controller+同foundation rich派生 `c855361065b104c73659b2113c4c5264746f2c7e` 的Firefox full1/text2、14→28px校准、1280/390/320表单/关闭/Save/Cancel/About/access全部pass/cleanup；真实Orca五项中文校准/朗读与PCM5438600bytes非静音也pass/cleanup。最终原件 `native-firefox-6ca05723`、`native-orca-6ca05723`；显式46项诊断/截图/音频ZIP收进 `runs/native-final-6ca05723`，不含profile/凭据，仍待加密roundtrip。不是独立视觉APPROVE。
- rich12/12与noenum3/3全cleanup success，各9 receipt文件suite后逐字核、独立原28+14+query12全pass；`two-shape-receipts-6ca05723.json` 同时列controller/foundation/派生Source/canonical与physical/Build/artifact。输出目录label沿先前流水 `default-*-415c77fb` 保留，但producer实际读取6ca，report与Build为准；不篡改原流水header。原415产品9/9/race通过只归415；流水中请求旧415 build因current exact SHA guard拒绝（0产品case），随后6ca Build4994b50f-f299-4a3b-bfc1-6e0b3e3413cd实际成功，artifact6e79f186fa3046be4b345611d11fe03589d12deac40f92946ce02851bc7d7748。
- 分母文字纠正：6ca module-quality正式inventory为10项（3默认表单宽度+7 chrome/交互），10个result全pass/cleanup，run4a17cd0c-6915-4465-8577-1df11d4b0a96。此前向父/PR写9/9是计数错误，原raw/inventory不改，不代表减掉原69。原69与新增admin fault2仍独立映射。6ca PG17 barrier+split mutant、SQLite/PG8项性能预算全pass，原超预算红与EXPLAIN保留。
- 6ca完整verify长会话外层实际exit143：stdout已到最后两个形状各28+14+12和三个valid-receipt mutants全拒绝，浏览器各index全pass，但controller未写最终exit journal，不能记完整verify通过。信号根因未定，原 `verify-full-6ca05723.log`/会话143保留。独立尚等待的stage2 queue曾精确核PID/start/uid/argv/0child后SIGINT取消，真实exit130、0阶段资源；`stage2-unstarted-queue-cancel-6ca05723.json`，未以此杀其他进程。新候选必须重新完成记录终态的全门禁。
- 6ca PR CI47842844641/pull_request最终15success+delivery/starter-gate2failure。delivery已通过quality/rich/noenum/production restore，fresh4中3 live pass、1 fault-injected-live timedOut/retry0：`fresh-application.spec.js:63`仍等待旧按钮名“刷新”，尚未执行后续unknown断言。仅同步当前真实公开名称“刷新数据”，保留4原ID/标题/分母及全部后续断言；新头实际重跑，不凭locator修改称通过。
- 父operator实际解密452文件逐hash匹配，安全summary `parent-ci-6ca-private/sanitized-summary.json` SHA d76ec9bca6b91b1c99b7b9d399994778eaeea6b9e3cac005a3b1b5537bdecac5；rawSHA06db08b773fe206c1170d4ada51bde1795ec55c49f11d30e7f481d99f2082b95/cleanup success。普通结构化artifact16071785571（ZIP afd559…）与真正cipher artifact16069982882（ZIP b00fc79a32a9311be44af64328fa0796786d6fc9e65745991b92dd7f7f213d33）明确分开；下游Source590b34da229aa85ce5c97677037c20e8de258fba不混controller6ca。Worker只核安全summary，不读operator key/原raw；父已精确移除临时整包明文，cipher/envelope/原失败保留。

- `95dfa2043f0cc843f7f533a79b497691702b4127` 首先真实重建fresh并完整运行原4浏览器case：仍3pass/1fail/cleanup success，已越过刷新与unknown展示，在第75行旧全页面option locator因列表原生筛选与编辑弹层有同名选项而strict violation。rawSHA7fa6c54dcc049dfb81541ac4d1639804d9e6978efec356d69a6ef413657b1761，私有 `oracles/fresh-runtime-e550eec5-be4c-4ce1-ad4d-4bbe802b048d/browser`；不是产品通过。按编辑字段公开aria-controls绑定实际role=listbox，所有3选项可见、未知提示/读屏关系、实际PATCH与closed存储值等断言保留；不以页面同名option混配，不改4原身份。新私有有限controller已真实写producer0/runtime1终态，不再只有launcher状态；后续新候选仍需实际全套复验。
