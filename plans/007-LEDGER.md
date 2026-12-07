# 006+007 累计实施与验收台账

## V1 冻结

- 实际006父提交bd5336d3fe696c28ad2e0784d6c4388d1184dcff；开始007前git status仅父写007契约untracked。未reset/覆盖006。007原文件长度/hash已实际核对；参考原型commit/hash、已查看图片见007-DECISIONS。
- 006历史结果继续见006-LEDGER：最新qualitytasks8/8+cleanup、独立28+14与plan/doctor通过；native三档14→28与真实unknown PATCH400在旧006 Build单列；完整verify首次失败保留；真实Orca原生HTML校准有非静音录音，产品读屏未通过；最终CI/Keycloak/strict/delivery等仍待最终HEAD。
- 007指导工具首个镜像下载超时、官方npm/pnpm下载仍未成功；保留task私有cache/log，未开始007前端编码。只终止精确本任务挂起命令，不操作他人资源。
- 保护字节初值：BottomInfo09b479e0b68faaf12a69369f463d66fac66f698ccc709680a19e4f94895f6c0f；openDocument001068112885228707497c6c437c8edee801037451c44061cd03c009b6501f77；LICENSE25e83ca2ef06529725e603261ffac6dd522a1fadbf65351ce4027da9b85de40a。

## 累计26项AC（分项最终验收尚待）

|AC|责任验收内容|当前状态|
|---|---|---|
|DX01|完整中文caption/displayField、双生成/严格拒绝|006定向通过；最终007扩展待验|
|DX02|原样生成实际CRUD/caption、unknown单列|006实际通过；最终Build待验|
|DX03|320/390/桌面native200长表单|006实际字体/任务通过；最终视觉待验|
|DX04|名称/ID键盘展开/精确复制/自身名|006实际通过；最终组件待验|
|DX05|合法navOwner/侧栏/面包屑/负例|006单元与live通过；最终待验|
|DX06|深链/权限/dirty/迟到/实际读屏|006live通过；产品Orca pending|
|DX07|只读确定性plan/hash/审批分离|006通过；最终工具待验|
|DX08|新下游verify/install/doctor/默认403/role UI|0068case通过；最终下游待验|
|DX09|漏项/hash/path/structure拒绝|006工具负例通过；最终待验|
|DX10|两形状/现有五页/当前receipt/security mutants|006部分通过；最终全量待验|
|DX11|PG/race/Keycloak/minPG/恢复/全部原门禁|006部分运行；最终完整待验|
|DX12|同HEAD CI/文档/独立双轴review|待最终交父|
|VIS01|V2/品牌/关于全文/LICENSE/保护字节|来源已核；实现待验|
|VIS02|全消费者chrome与真实context|待实施验收|
|VIS03|统一图标/名称/44px/focus/forced-colors|待实施验收|
|VIS04|真实列表/详情层级与父视觉review|待实施验收|
|VIS05|原样生成tones/labels/display/严格拒绝|待实施验收|
|VIS06|ID精确复制/失败回退/长名|待最终组件验收|
|VIS07|navOwner/路由/标签/权限|待最终Build验收|
|VIS08|全部persona/错误/dirty/认证恢复|待最终Build验收|
|VIS09|1440/390/320/native200/明暗/forced-colors|待最终Build验收|
|VIS10|原生校准后实际Orca/录音|原生校准有通过；产品pending|
|VIS11|登录/业务关于/滚动/关闭/焦点/草稿/preview|待实施验收|
|VIS12|loading/空/无权/网络/409/unknown分层|待最终Build验收|
|VIS13|同HEAD全门禁/starter-gate/provenance|待最终验收|
|VIS14|文档/旧字节/双轴review/无merge部署|待父review|

## V2/V3 第一实现检查点（未最终验收）

- 本人独立执行modern-web-guidance五个search（accessible icon buttons / confirmation modal dialog / responsive data table / dark color theme / accessible form labels）均exit0；retrieve并完整分段读取icons/dialog/responsive-table/form-factor-adaptation/dark-mode/color/accessibility/forms/navbar/copy-button，共2741行，私有007-web-guides.txt。原npm镜像/代理下载超时与残包保留；官方registry直连完整包1.0.3成功。无新依赖/框架。
- 编码前微调关于为native dialog，原因/接口已更新DECISIONS；tokens/Header/PageContainer/IconAction/StatusBadge、实际工作台/五业务页/access/登录接入；不改变controller或权限语义。modal展示状态仅暂停PreviewVersion轮询。完整LICENSE用root raw import，原BottomInfo与文件头原文保留。
- `go test ./internal/starter/modulecontract ./internal/starter/generator ./internal/starter/verifier` exit0（三包）；严格拒绝非法/未知tone key、非enum空map，五种tone与部分/省略声明合法。007-go-attempt2/3.log。
- workorders双生成a/b逐文件字节一致；c在新增只写列表提示后再次生成，当前生成Vue由c原字节同步。历史SQL与三保护文件从8855674f读取逐字比较15/15相同。当前manifest与qualitytasks示例增加显式tone，API/SQL稳定key未改。
- 第一轮页面接线把v-else放在新的wrapper内导致lint/build失败；007-lint-attempt2与build-attempt1原件保留。修正条件归wrapper，不改权限/预期；007-lint-attempt3/4及build-attempt2通过。
- 当前定向批次逐命令留json/exit：007-go-attempt3三包exit0、007-install-tool-attempt1综合负例exit0、007-state-attempt2 13/13、007-lint-attempt5 exit0、007-build-attempt3 exit0。均在908ccab0+未提交实现上运行，不冒充最终HEAD。新视觉suite5case加原质量3case=8，尚待真实embedded。
- 006 Orca attempt8仍整体failed，原生校准/表单/导航/复制实际SPEECH OUTPUT已在结束后日志和非静音7433836bytes WAV中核见；失败是尾部debug stream未及时flush。新harness在优雅结束reader后核最终所需SPEECH OUTPUT，不把实际朗读换ARIA树；下一次运行仍待。

## 真实embedded首轮及修正

- c745bfc5a856ba8e21a8f877863842eae4e2eac4；首次CLI用短SHA被immutable guard拒绝，007-module-quality-attempt1 exit1原件保留。第二次用完整SHA，run58b2f708-d2a0-42fb-81d6-5553247d8371，SourceHash fc1f376dafef5972a9b0ded72490773dcc786f5055a4f1f9e8b2e58a4d0a3207，Build66590451-0614-4e0d-9a00-6806b9deef1e，artifact c08d74a6a0442ab511355e934096790bee21945c43fb6975188a0397f398e187。
- 8项中4 passed/4 failed，全部cleanup success：原3档默认生成CRUD/ID通过；登录关于在认证端点失败时完整原文/链接/LICENSE、焦点返回通过。三个新视觉case因实际44px门槛失败（2.75rem在本仓库14px根字体下仅38.5px），未降低断言，改max(44px,2.75rem)并把正文/Element字号明确为1rem=14px。另一个消费者case误用未声明的/starter/路径，改用真实canonical /starter入口，不改router。
- 320真实表单截图已实际查看；主画面BottomInfo已迁入关于，原构建的短版权浮条仍可见。本层未隐藏/绕过其输出；如该浮条造成最终任务遮挡须单独记录实际来源/边界，不用CSS掩盖。
- 新native harness沿实际IconAction的aria-label定位刷新，加入原生200%关于的完整LICENSE、几何、End键滚到底与Esc焦点返回；Orca加入实际关于关闭控件朗读/返回。尚待新Build运行。
- 新fixture原有8case保持分母，深链dirty case加关于前后草稿/URL保持。结果分类显式补齐本轮两个fault-injected-live标题及登录端点故障case；PR22原normal/fault/live分类与私有加密上传代码不动。
- 修改后preview35/35、lint exit0、build exit0（007-preview-attempt1/lint-attempt6/build-attempt4），无skip；本批是c745bfc5+修改，不冒充最终HEAD。

## 第二轮实际结果与截图发现

- d2a9aec95a97e571f3dc4eb1e7ac15e07516fa71，run043ecccd-5ab0-439f-82f8-d6aaa256e37b完整8/8 passed，全部cleanup success。新增关于原文/LICENSE/三种关闭/focus、三个尺寸明暗与forced-colors、44px门槛、真实全消费者以及modal暂停preview轮询通过。该版本仍不是最终源码。
- 已实际查看1440 light列表、390 dark列表、320 dark关于截图，发现桌面移动按钮因自身scoped样式specificity仍显示，以及Esc后已隐藏close控件的tooltip残留。修正自身公开class优先级；关于close控件随opened销毁，showModal前nextTick完成autofocus，不增加手工focus trap。测试保留focus返回断言并补闭合后无close tooltip。
- 窄屏空表提示在宽表中央被视口截断，改为表格外自然宽度的真实loading/empty/error分态；有数据才显示具名表格滚动区。表格通过公开style明确既有列最小宽度之和，避免外层与表格内形成两级水平滚动。生成宽度只在离线契约方法计算，不增加runtime解释器。
- 新EntityId复制失败保留可宣布消息并聚焦只读、全选的原ID文本框；新case用真实Chrome clipboard-write denied，再键盘复制/粘贴核原字节。超长/缺失ID及空主名只在真实GET后的fault-injected-live回包中检查，不当正常API/DB证据。module-quality当前分母9（7normal live+2fault），新的第9项尚未运行；旧8/8不重标新分母。
- Enum caption追加拒绝Unicode格式控制符（含双向文本控制）；原本的中文、引号、&普通文本仍合法，无API/SQL变化。定向Go三包exit0；lint/build最新exit0（007-go-attempt4、007-lint-attempt9、007-build-attempt6）。preview新增当前fault标题分类回归，总36/36通过；PR22原分类和私有上传机制保持。
- gh默认解析upstream导致只读variables查询403；改显式目标XUJiahua/gin-vue-admin-v2，实际存在STARTER_PREVIEW_EVIDENCE_PUBLIC_KEY配置名，仅查询名称、不读取私钥。`verify-delivery.py --help`不是支持入口，未配置env时KeyError终止，未启动环境/DB；实际最终命令按现有operations执行，不把此help失败算delivery结果。

## 新下游与真实辅助技术

- e0d190c7下质量suite run e3477499-fd35-4f62-812c-f1b425aff9bf：7/9 passed，全部cleanup success；Build75d57e21-3ccf-4f4f-8fd2-f108c9484288，artifact980bc03aa0cca45ffba4b476c268e0ad42e1a401af43b012cd530341b526ead8。两项失败为新测试的边界：登录route已有captcha/providers异步初始化被计入About请求；CDP省略browserContextId落在default context。原trace已核仅路径；新测试先settle bootstrap，且Target.getTargetInfo取当前context精确deny，保持About零请求与真实clipboard拒绝断言。
- 用独立、无DB的本任务localhost31718浏览器能力校准，Chrome真实当前context结果write=denied/read=granted/writeText=NotAllowedError，原生键盘复制/粘贴原字节成功；这是浏览器前置校准，不当产品通过。官方Browser.pdl确认省略context使用default；无读node_modules实现。
- 007-default-downstream-attempt1完整passed：foundation e0d190c7d30ee51cc5f6db692021e3cf8eea09c1→application46ec1b0e854e14eb867aa95afebe8788f10d82a7。双生成逐字一致、独立28/28+14/14、plan/source preflight/git apply/doctor、原样generated列表与8/8实际case（6normal-live+2fault-injected-live）全通过且cleanup success。run1ae0f883-e0aa-482d-854e-4b7c5d4e4f6e，SourceHash52fbee0244c81e0148f2afff684df828757a8fd30b6e8eb2a1047de8b8610d91，Build62305be1-a964-48d5-883f-01f0658dada3，artifact3bcef19cfc89bc2ed2f00314e66ec2755962c05dc2ba8260ebf068186a79b79d。
- 对上述不可变Build运行007-native-attempt1：真实Firefox fullZoom1/textZoom2、14→28校准通过，但1280首档label/input几何拒绝（Select内部透明输入框被公共input minheight放大至77px、越过label）。已实际查看截图，原fail和几何保留；不改断言，移除对Element内部input的宽泛高度，只给自有native控件与按钮设置目标。390/320本次未到，保持pending。
- 同一Build的007-orca-attempt1 exit0/cleanup success：Orca46.1先native HTML label校准，再真实中文form label、owner导航、精确copy/live status、native关于close/focus返回；实际输出cmn Mandarin（latin as English）voice=true。逐项SPEECH OUTPUT、speech-proof、assertions最终状态与audio-proof一致passed；WAV4420320bytes/非静音PCM，SHA256069cddb11998281bcb8d2ff95d2e4c6a0163232257c5c9495d5b27e8aa57e68d。harness为e0d190c7+修改，三文件hash在result中独立记录，未冒充最终HEAD产品验收。
- Orca断言文件现仅在reader优雅关闭/日志flush及音频检查后写最终passed；显式Mandarin配置与真实语音输出核对，保留此前英文/尾部缓冲失败。未读/改宿主Pulse/Orca设置。
- 最新lint/build exit0（007-lint-attempt11、007-build-attempt7）；后续须新Build重测style修正。最终完整verify/PG/Keycloak/strict/delivery/CI与父review仍未完成。

## 最终证据归档接口

最终源码冻结后，逐命令exit、Source/Build/artifact、DX01–DX12与VIS01–VIS14当前状态、截图/音频hash、首次失败/cleanup、CI与父独立review结果写入本任务私有 `~/.local/state/starter-default-experience-11my3o3u/007-final-acceptance.json`，并同步累计Draft PR描述。该路径是证据归档接口，不代表文件已填完或验收通过；后续实际结果不通过改旧日志/重标旧Source取得。如此结果写入不会反复改变受测源码HEAD；如有源码修复会重新记录head及必要新验证。

## 最终前视觉/导航补强决策

7bb14c43的9case、新下游8case、native2与Orca2均已实际通过。实际查看native200的320普通/错误截图后，发现原版权浮条遮盖按钮下部；这仍是未关闭视觉发现，不能以harness绿标全部AC通过。保持浮条与保护字节，使用公开el-dialog align-center及自有class的max-block-size/overflow，使整个form滚动范围在浮条上方；不修改声明/构建插件或隐藏覆盖物。原生controller将额外检查固定覆盖物与关键按钮交叠、页面横溢，并保留正常真实列表截图。

检查标签同路径跨tenant语义：Vue Router官方Active links说明query不参与active判断（https://router.vuejs.org/guide/essentials/active-links.html），现有默认RouterLink可能同时标两个tenant tab为page。改用官方custom slot的href/navigate（https://router.vuejs.org/guide/advanced/extending-router-link.html），只以已提交route.fullPath决定该tab的aria-current；原router/dirty/session guard不变。添加实际路由回归及新下游真实tenant转换的唯一current断言，不改变任何安全断言。

确认框沿既有ElMessageBox与session stamp/dirty guard，仅通过公开customClass接入Starter tokens及同样的viewport滚动上限。原因是teleport到body的确认框不能继承页面根tokens；不重写确认逻辑或焦点陷阱，不隐藏原版权浮条。

native3新增检查在390主页面失败：resize后“新建”仍是同一个activeElement，重复focus()不会重新滚动，按钮rect在视口外。controller改为原生Shift+Tab/Tab实际重新进入该控件，再检查准确名称、视口与固定覆盖物；不让产品在resize时强行跳滚动位置。前述form/cancel环节已通过新固定覆盖物检查，完整结果仍failed并保留。

EntityId补全007明确要求的可见紧凑ID摘要：按Unicode code point取首8/尾6，中间省略；短值原样。仅摘要展示，details内完整值及clipboard仍使用原props字节；完整展开字体设为正文1rem。无新查询/授权/任意格式化表达式。真实生成CRUD case将同时核可见摘要和原完整ID复制。

868995cc实际质量suite9/9、新下游8/8及独立28+14、native4与Orca4均passed且cleanup success。下游application6e5bfeeeb2eb986c9bb3e71a2584b64b75e74355，Build170c8184-ed62-49db-8fc8-eed48712ce62，artifact242a2f14d916bc100da21d6613e394298c175e6e7d21d2c5c31731b73fbca458；harness868995cc clean。已查看320原生200%普通/未知表单，按钮清楚位于原版权浮条上方。累计verify首次exit1：preview、安装负例、backend、state/lint/build通过，app三例全部在系统Chrome启动时FATAL Socket path too long，尚未执行产品断言，原run0d20052d-0cc6-4f08-bfe6-662ae2cdb1ff保留。接下来使用已安装的Playwright默认Chromium/headless shell，不修改005生命周期或降低断言。

最后接口核对补齐移动导航label随drawer开合、退出loading随既有authBusy；只变展示属性，原退出/dirty/auth控制不变。真实视觉suite现加入窄屏drawer名称/expanded/Esc返回断言，仍为原9case分母。该提交后所有最终source与Build重新归属，不将上述旧head通过标成最终HEAD。

7cafdb11质量suite7/9，新增390/320 drawer expanded断言真实失败：label已改变，但Tooltip默认trigger接管native button后移除了调用者的aria-expanded。原run4fa79c8e-8c15-4aae-8917-bcf784bd65ee/trace保留，非环境失败。选ElementPlus公开virtual-triggering/virtual-ref接口分离提示与button，沿已有focus/hover/Esc受控visible，不读私有DOM/实现、不降低断言。官方文档https://element-plus.org/en-US/component/tooltip.html#virtual-triggering 已实际读取。此修正也保护折叠导航的调用者ARIA属性。

20d5bf05同样7/9失败：将实际button直接传virtual-ref仍会被组件管理ARIA。随后读取官方公开源码 https://raw.githubusercontent.com/element-plus/element-plus/dev/packages/components/popper/src/trigger.vue 确认virtual HTMLElement会被设置/移除aria-controls/expanded；未读取node_modules。改为官方文档示例的非DOM geometry virtual reference，只提供button的getBoundingClientRect和contextElement定位，提示仍由本按钮既有focus/hover/Esc控制；按钮语义完整由本组件及调用者负责。先通过既有--case精确重放390新断言，再运行完整9case，不把单例通过冒充全量。

1851ff7e：390精确case、完整质量9/9、新下游8/8+独立28+14、native7/Orca7均passed/cleanup success；Go专属PG race26测试包/10无测试包、真实snapshot barrier/mutant通过。累计Draft PR23已创建；push与PR自动双CI，push47756256167在无失败snapshot后主动取消，完整PR47756379312保留。主线PR21仅交接docs，fetch/merge-tree及GitHub确认无冲突；未更新父计划索引。

本地full-verify-attempt4与CI frontend在新增tabs测试同处失败：新增断言错误地把ElementPlus readonly combobox input.value当作选中caption。实际input为空，不代表tenant未切换；原URL/current tab独立断言继续保持。将本轮新增断言改为自有tenant-label可见文字alpha/beta，同时将新增视觉suite原“比较两次空input”改为比较真实可见tenant文字，强化保持检查，不改旧安全断言/固定分母。原本地run51f62b70-22b5-497a-be84-abf0afc29b9f及CI frontend failure/加密诊断上传success均保留，CI其余job自然收尾，不取消真实失败。仅测试/台账变化，产品源码未变；新head仍重新build/验证，不以旧Build冒充最终源。

f4c2c242 tabs精确mocked case通过，随后完整verify-attempt5 exit0：preview36/36、安装结构负例、backend、state13/13、lint/build及全部既有UI suites、workorders/inventory各28+14、owner/read-dependency/role三种有效receipt行为mutant拒绝；生成精确重放manual edits0。此head未push，不重标为最终HEAD。

旧PR CI47756379312自然结束failure：frontend新增断言、preview-manager discovery、delivery fresh结构测试三处及聚合starter-gate失败，其余13job成功，包括Keycloak/strict-TLS/PG/evolution。discovery本地case-map-attempt1独立复现TypeError定位module-quality.spec.js:4：原69清单不应加载新增artifact/persona套件。保持plans/PREVIEW-CASE-MAP.json SHA2560e0af0b1b3be9387692f5fe5568ef5109d6e4bac43d60770f27e0b2579e26744和原69身份/分母断言不变，由已审阅清单确定发现项目；新增tabs断言原样搬到presentation显式suite，verify/CI接线，结果明确mocked。新质量9项/新下游8项仍单列，不从发现声明live通过。

delivery实际生产minPG/整库恢复阶段已通过，新stocktasks build/runtime/module实际case也通过；随后其完整verify中的module-install结构测试失败，因为把下游已演进的registry复制成“受支持基础”。工具未知结构拒绝正确，不能放宽SUPPORTED_WIRING。测试改用五份新显式fixture原字节、逐份验证既有SHA；保留所有原负例断言，另在真实新下游重放该测试。原CI日志/加密诊断保留，不读取operator私钥。未改变产品源码/认证/授权/历史SQL，所有后续source/Build重新归属。

b3778314：原69/69发现映射、presentation1 mocked、新stocktasks构建及其结构unit通过；完整PR CI47759124645最终17/17 jobs success/starter-gate绿。full-verify-attempt6原512MiB race PG耗尽（SQLSTATE53100/pg_wal416MiB）保留，父operator按精确ID替换1GiB独立PG17，Worker重读v2 DSN仅注入测试；race26测试包+snapshot mutant通过，水位5%→22%。其他本地新Build质量9/9、新qualitytasks下游8/8+28+14、native8/Orca8、delivery18项最小SQL拒绝/23stores全量恢复/源及恢复6个browser case、fresh runtime/module、普通Keycloak通过。均归b377/各自child Build，不冒充后续HEAD。

实际查看b377桌面normal-live-list.png发现仍在编辑dialog淡出中，行为9/9不能代替可审阅静态图；私有007-visual-finding-b377-attempt1.json与原图/hash保留。测试补等待公开role的dialog（includeHidden确保ARIA隐藏不提前结束CSS等待），再真实键盘收起已展开ID，并用Playwright公开animations:disabled完成稳定截图。视觉suite截图同样禁用有限动画，只影响捕获、不改产品CSS/字体/原生zoom；所有原任务断言保留，需新Build重拍后实际查看。

本地strict-tls-attempt1在启动专属浏览器前阻塞>12min：宿主Docker未安装默认MCR镜像，pending docker run没有创建容器、case0。原措辞“官方镜像不存在”不准确，父operator已核官方registry HTTP200/tag存在及index digest5b8f294aff9041b7191c34a4bab3ac270157a28774d4b0660e9743297b697e48；本机inspect缺失不能证明远端不存在，旧诊断不覆盖。按boot/start/cwd/argv/uid完整身份和pidfd向本任务runner2377964发送SIGINT，沿原005 cleanup成功退出，原index/日志保留；不kill daemon/改宿主信任/借其他任务镜像。独立task镜像由父预置后重放；该中断使后续本地evolution尚未启动，CI当前b377 strict/evolution均实际通过。此处测试截图修正后重新固定最终source/Build/CI，不自行Ready/approve/merge/deploy。

241050d2稳定截图精确case通过且实际查看无dialog残影；完整质量9/9、新下游8/8、native9/Orca9、完整verify-attempt7、双应用evolution84/84、strict-tls-attempt2全部5case+cleanup、依赖audit通过。官方浏览器资源READY.json实际SHA d60f6444c40972b0c421c87179fa7dec3ec459113c6a0f3ad7f213353500a4c3，Worker实查默认tag imageId/RepoDigest为cf0daee9b994042e011bc29f20cdff1a9f682a039b43fcd738f7d8a9d3bcd9d6；是父校验官方OCI原件后docker load，不称docker pull成功。PG最终verify后仍22%/余826092KiB，5GiB guard未降。

离线实际生成反例007-constructor-tone-probe-attempt1：合法enum key constructor、完整caption、缺省tone通过startergen，但执行生成Vue中的实际enumFields/enumTone函数返回typeof=function而非neutral。此为离线JS反例，未当live证明。补Object.hasOwn，避免继承属性；示例qualitytasks加入合法constructor及caption“构造阶段（默认色调）”、不配置tone，增加独立真实PATCH/list/edit/detail与neutral断言。原8case保持，后续9case（7normal+2fault）须重新生成/独立28+14/安装/Build验证，不把早期8/8重标9/9。普通详情caption/tone也使用自有key判断。生成格式不变，仅修正静态展示回退；历史SQL与生产API值不改，当前生成参考页随模板精确重放。


## R1/2（父视觉 REVISE）

原498c78f0的PR CI47769489036实际17/17 success，但取消的同head push47769481085聚合gate146462834775因15项needs cancelled实际failure，required rollup并非全绿。原日志保存私有007-ci498-cancelled-push-gate.log，不修改gate或删除run。父Standards7d3ac7bf/Speca5165d9f原head均APPROVE，无P1/P2；父合并2项P2视觉发现，原结论不套后续源码。

只读native title诊断原始SHA6302fab5b2fccc397117b2a8d4996b6f7f748bd6a54f2f07cc849286524aaa8c；标题无交叠，panel264/267与closeSVG超2.5px。access原1280×720第三行编辑/删除中心命中未改版权DIV；末行查看聚焦后仍重叠。全部原图/raw与attempt10保留。按DECISIONS落因果/选择，再收窄按钮样式、新公共StarterViewport应用/登录实际消费。现代guidance本轮重新search并完整读取css-layout/dialog/accessibility（私有007-r1-web-guides.txt1154行），使用自然滚动/实际区域测量，不裁SVG或overflow-x隐藏问题。

增强原生harness对旧child2420/Buildb702实际重放：node scripts/verify-native-default.mjs --artifact 私有旧manifest --repo 007-default-downstream-attempt10/application --out 007-r1-native-red-attempt1，exit1/cleanupsuccess，首次1280原生full1/text2便被新panel无横溢断言拒绝（1120/1123、SVG1202.5>panel1200）。这明确是旧产品红，不是运行新源码的绿；新harness原三文件hash/dirty状态与旧制品来源分别记录。旧320独立原件仍在。源码定向state13/13、lint/build首次exit0（尚为dirty工作树结果），后续新固定head/Build需真实重验。新增root module-quality第10项为真实access焦点/版权安全视口，其原9项和全部fixed69/28+14不改；child qualitytasks仍9项。
