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
