# 006实施台账

基线8855674f，用户已授权五项建议实施。初始状态：契约已建立，无本轮源码/测试结果。由Worker先补M1接口决策/资源归属/精确命令，再实施。

## M1 开始（2026-12-07）
- 已读AGENT.MD/AGENTS.md、Starter README/architecture/operations/oidc、边界/API/generator文档及006初始契约。
- `git status --short`：仅两份父写006文档untracked；branch feat/starter-default-experience，HEAD=8855674f完整SHA匹配。
- `list_hosts` self=srv_pIa8PvOvdsHF；list_agents labels确认父6d315e50-98a4-4154-a4c3-d6b90ab77bf8在同server。已notifyOnFinish:false报告专属scratch/PG资源需求，继续源码工作。
- `df -h . /tmp`：约6.0GiB可用；state未预置。shell Go1.25.7、node24.22.0、根目录pnpm11.11.0，仓库内工具链待精确核对，不据此启动heavy checks。
- 最小接口、scope/12AC/权限/schema/资源/验证命令见006-DECISIONS.md与实施契约。当前DX01–DX12均未验收。

## M1/M2/M3累计进度（未最终验收）
- `(cd server && go test ./internal/starter/modulecontract ./internal/starter/generator ./internal/starter/verifier)` exit0（三包）；枚举缺/多key、控制/过长/markup标签及主字段非法引用新增严格拒绝测试。
- 用startergen在本任务state生成m1-candidate-a/b；`diff -r` exit0。9文件重放，SQL比较相同后保留。M2反馈修订后另存m2-candidate，非覆盖原候选。
- `node --test web/tests/unit/modules.test.js` 5/5，无skip；`node --test scripts/preview.test.mjs` 35/35，无skip（preview-test-attempt1.log）。
- 指定专属HOME/BUILD_HOME/TASK的read-only preview-setup exit0，父operator预置8GiB cap tmpfs，未提权/借资源。
- 通过0600 connection.json受控wrapper读取专属PG DSN，执行合同Go race命令 exit0，36包输出；m1-pg-race-attempt1.log保留。该运行在self展示新增前启动，不能冒充最终HEAD结果。
- `python3 scripts/module-install.test.py` exit0，1个综合结构测试：14个文件分别遗漏+Routes/Catalog分别遗漏、确定性/只读、patch check/apply、候选篡改/额外文件/symlink/path/未知接线拒绝。合成verifier报告只测工具行为，不是28+14真实证据。
- 新增self展示仅按context Principal的本地UUID读live自身username/nick_name，不改认证/角色；`go test ./internal/starter/runtime ./internal/starter/localauth ./internal/starter/projects` exit0（m2-self-test-attempt1.log）。
- 首次`pnpm run test:state`13/13 exit0；后续lint因并行依赖安装尚未完成出现eslint not found exit1，m2-lint-attempt1.log保留，build未执行。下载使用本任务tmpfs独立store/virtual-store，不复用004/005缓存；安装仍在进行。
- modern-web-guidance沿父已有search检索，已读取所用forms/form-factor-adaptation/breadcrumbs/accessibility原文；遵循上方label、流式空间、native details与live反馈。breadcrumbs当前非链接依用户契约优先于guide的current link建议。未声称native200/Orca通过。
- 新suite module-quality明确embedded layer，320/390/1280真实CRUD、caption与键盘展开/复制检查已接线，尚未执行。fixed28+14未改。
- 安装source preflight新增`doctor --stage source`，应用前精确commit+全source hash且clean校验，避免git apply的上下文匹配被误认为source hash检查。
- `m1-workorders-verify-attempt1.json`真实失败0/28+0/14：在新增preflight/verify脚本尚未commit时误启动，clean guard正确拒绝；保留原报告。修正为先commit再用新report重跑，不改guard。
- m1-workorders-verify-attempt2在6f8068fe源码实际28/28+14/14，但Vue检查仍因eslint未完成安装失败；整体status=failed，未重标绿。
- 新的有限qualitytasks fixture显式长中文标签/特殊普通文本caption/displayField，与无enum numeric/boolean的inventory第二形状分开；验证脚本复用starter-app/独立verify/plan/git apply/doctor/005Environment，generated列表原字节不修改，详情仅模块本地静态贡献。命令`python3 scripts/verify-default-experience.py --out NEW_PRIVATE_DOWNSTREAM`；native200/Orca仍必须另外真实运行。
- CI delivery已显式接`module-quality`复用共享embedded artifact；新下游stocktasks安装改走工具，保留现有domain command/安全fixture。
- 细化caption声明：非enum连显式空map也拒绝；工具碰撞测试分别确认source mismatch和真实installed collision（非单一前置失败掩盖）。定向Go两包和工具结构测试exit0（m3-tool-test-attempt3.log）。
- db70ca6f首轮真实module-quality失败：新测试错误地对ElementPlus combobox input断言textContent；实际input空textContent，选中caption在可见文本span。修正本轮新测试为可见caption定位，未改旧测试/产品预期。run de8d5c78-6f90-4af4-8f33-f433bf11b4aa原case结果/trace与cleanup成功保留。
- 首轮qualitytasks新下游独立28+14通过，但安装plan正确拒绝starter-app产出的untracked starter.base.json（真实source未clean）。两个下游流程现在先单独commit foundation metadata建立可核baseline，再独立verify/plan；不放宽clean guard。原downstream/日志保留。

## 实际embedded与新下游证据
- c6677786：module-quality run6a183e16-1093-4edb-9c2a-81c1bd10bb7b，3/3 passed+cleanup success（320/390/1280，真实CRUD/caption/键盘展开复制原ID）；Build085263e4-c68b-4a11-94e7-72e99a590729。已目视320截图。选项过渡截图出现淡出残影，后续截图等待公开listbox隐藏，非改产品/预期。
- c6677786→新qualitytasks下游commit2e9d89377ce4e2d01a07103dcb44c3871dadc5e3；双生成一致，独立28/28+14/14整体通过；受审阅有限patch的source preflight/git apply/doctor通过。Build d1141e8e-2f53-49a2-be7f-50e899e76f76；run5a5eafd1-98c1-422d-b75a-8b66c19fd790 index=passed，6/6 case且cleanup成功（5 normal live；unknown单case为fault-injected-live）。原样generated列表字节未改，fixture只新增本模块详情/descriptor及显式tests。
- `python3 scripts/verify-snapshot-mutant.py --out STATE/snapshot-mutant-attempt1` exit0，报告baseline db70ca6f；专属PG DSN未输出。baseline+split-key mutant行为拒绝证据保留。
- `python3 scripts/verify-fresh-application.py --out STATE/stocktasks-downstream-attempt1` exit0；report=build-passed-runtime-pending，foundation c6677786、application25dd928ebf72a3a8c8dc86634b8671a358e94b95；真实runtime/manager module suite仍待执行。
- 原生校准独立Firefox157.0.1：WebDriver模拟键和XTest试验均仍14px，不计200%；通过自己隔离浏览器的native fullZoom=1/textZoom=2（无CSS/DSF）实际14→28px。真实UI/Orca当前未通过。原probe失败/输出均保留。
- native第一次直接以原下游workspace请求Build被exact sourceHash拒绝：字节一致但工作区文件mode0664与canonical case checkout0644不同。改用既有checkoutSource建立新的精确Build case checkout；未改fingerprint/clean guard。之前case checkout已正常清理，未把缺失目录冒充source。
- 安装doctor进一步严格化：要求精确9+5路径、migration/source map总hash，从source commit读取受支持原接线并重算after hash；拒绝空changes/foreign module/伪sourcehash/伪wiringhash。新增四类负例，工具结构测试attempt4/5均exit0；旧已产出计划不重标为新工具验收。
- 新qualitytasks source suite增加迟到真实GET回包与撤权（fault-injected-live）及独立zero-data manager在实际role UI恢复缺失read key的case，尚未执行，分母由6增至8，原6/6保留不得冒充新8项通过。
- native-live-attempt15/16以Firefox157.0.1的native fullZoom1/textZoom2及标准BiDi viewport，实际1280/390/320均28px，正常真实创建完成。此前attempt11请求390/320实际500，已明确仅桌面/500证据。所有driver开发失败仍保留：snap包装器cgroup失败、输入append默认值、focus时序、TIME_WAIT bind检查、X隐藏窗口focus等；只按完整cmdline确认停止本任务遗留785137/785253与835450/835540，未动他人。
- Firefox/Chrome Orca目前仅标题输出，不能标label/nav/feedback通过；Chrome/Orca原生HTML对照正在执行以判断环境边界。原生测量与真实读屏分开，不以ARIA树补缺。
- 当前依赖gate `dependencies-attempt1/report.json` passed：production0项，full有1 moderate、0 high/critical，完整扫描保留。
- 原生新driver将Firefox窗口最小500限制与layout viewport分开：标准BiDi仅设置layout尺寸、无devicePixelRatio override，native15/16实际1280/390/320均28px。native unknown/error专项已加入但尚未执行；Chrome/Orca现有两次label失败和两次原生HTML对照失败保留，下一次对照先加载静态原生HTML再启动Orca以排除初始化与导航竞争，仍不冒充读屏通过。
- 48525d85完整verify首次exit1：preview35/35、工具结构负例及后端vet/build/race均执行；pnpm由于初始root web的定制virtual-store元数据，在无TTY清理确认处拒绝，未进入UI/generation，不计完整通过。用相同10.34.8、专属store、CI=true恢复常规node_modules布局，非降低验证阈值。
- 代码检查发现本模块fixture详情的普通权限刷新会覆盖dirty编辑，新增仅在当前记录dirty时保留原输入/原version（权限变化仍由既有viewEpoch失效）。deep-link case新增真实refresh完成后保留输入断言；迟到回包case增加等待真实response.finished及浏览器下一帧，确保不是在释放响应前就结束断言。
- Orca对照attempt6（先native HTML后Orca）仍未宣布label。真实speechd日志显示Pulse音频设备/模块打开失败，宿主无pulseaudio binary（有parec/pactl和pipewire）。已向父operator请求task私有Pulse/null-sink/monitor资源，不借宿主用户音频、不用dummy。读屏验收保持未通过，继续独立门禁。
- m4-install-layout-attempt1 exit0（2.5s，pnpm10.34.8，CI=true，正常web/node_modules/.pnpm，仍使用006专属store）；m2-lint-attempt6 exit0。
- 父通知后续007将顺序追加到本worktree；未收到完整方案前不做007视觉编码，不为006中间head push重复CI。006全部12AC、历史失败/source/Build归属继续独立保留。
- fdcc5d1e→新下游b1ad4544bdf2545a62b4c1335892b82b026e8fd1：当前hardened plan/doctor、双生成/独立28+14与新8case均通过；run d29a0188-a205-41fc-ab85-1c47e37aa56c，Build9e8d9f07-04ff-4ee3-b650-84bb43231ebc，starterd SHA256 0b4f270dc52b1a4f10f7f05acf9957cd998a93537ddffe58587a46ffb0c77597。8项为6 normal-live+2 fault-injected-live，全部cleanup success。
- native-fault-attempt1 passed+cleanup success：产品仍为早期006下游Build d1141e8e，不冒充007。Firefox157.0.1全3档28px；320px unknown hint完整换行，实际PATCH提交unexpected_native_key并被真实API400拒绝；unknown/error截图已实际查看，键盘取消完成。fault-result.json明确分类。
- 父operator提供私有Pulse session2后，Orca attempt7原生HTML label/input校准实际通过（SPEECH OUTPUT: Orca reference field entry），parec真实monitor录音6455976bytes、PCM非静音。产品阶段因测试要求页面自动朗读标题而失败，未计UI读屏通过；改为主动focus导航后按新日志偏移检查，表单label/copy/焦点等真实要求保持。音频只继承proof中PULSE_SERVER/SINK/SOURCE及LD_LIBRARY_PATH，不继承PULSE_RUNTIME_PATH；locale仅任务子进程en_US.UTF-8。
