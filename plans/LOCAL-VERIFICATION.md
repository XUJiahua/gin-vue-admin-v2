# 本地验收反馈周期

Base: `70c59cc97345eb4e1b2cfd01fcc42aaeb10cc2d0`，分支 `feat/local-verification-workflow`，专属 linked worktree。

范围：依次 M1 现有 verify/runner 阶段计时和真实顺序本地基线；M2 十个 dev suite 同 run 复用准备；M3 复用 setup 的环境/所需镜像检查和短失败前置。
排除：CI workflow/inventory/lane/safety、业务/auth/schema、隧道、调度平台、共享资源清理。
权限矩阵：业务权限无变化；只可创建/销毁本任务专属临时 checkout、Dataset、进程、state/scratch；不得使用其他任务数据库、CA/key、服务或执行共享 cache prune。Schema impact: none。

## 验收标准

1. 按 M1→M2→M3；真实前后本地阶段时间，明确可比性限制，失败/取消退出及失败证据保留。
2. 十个 suite 全量、原 case identity/分类/收据不变，减少重复 checkout/install/fixture 编译；live case 隔离/清理不变。
3. 昂贵测试前报告工具链、空间、显式 private disk scratch、Docker/实际依赖镜像问题；无跳过或外部生产服务。
4. 计时、multi-suite 覆盖/失败传播/复用边界、前置错误必要回归通过。
5. 干净固定候选 SHA 后一次完整 `bash scripts/verify.sh` 及适用 PG/OIDC/生成验收；失败先最小复现集中修复。
6. 一次基线+一次优化后是有目的比较；不得用 CI 时间或单 case 代替全量。
7. 专属 scratch <=8GiB、scratch/state >=5GiB guard；使用本任务专属0700磁盘目录，8GiB为阶段边界软件预算而非quota；禁止使用/请求tmpfs。
8. 交付 SHA/diff/命令/耗时/重复次数/证据/风险；本地充分通过才 push/draft PR，父端独立审查后人工决定合并。

## 验证命令

- 开发：`git diff --check`、`node --test scripts/local-verification.test.mjs`、`node --test scripts/preview.test.mjs`、`python3 scripts/module-install.test.py`。
- 只读前置：`node scripts/preview-setup.mjs --json`（专属 state/scratch）；记录 Node/Go/pnpm、Docker image IDs、资源及缓存状态。
- 基线与最终：固定干净 SHA，`bash scripts/verify.sh`，私有外部日志保存 stdout/stderr/退出码；suite 原 inventory/selection/result/index 保留。
- 最终 PG：专属一次性 PG，显式 `STARTER_TEST_POSTGRES_DSN` 下 operations.md 的 race 与 snapshot mutant；OIDC 若 runner 适用须专属 Keycloak，不用外部 issuer。生成由 verify-generated 原入口执行。

## 当前记录

M1 计时代码与回归完成，待真实基线。2026-12-08 只读资源：根盘15GiB，RAM62GiB/available40GiB；Node24.22.0，根目录 Go1.25.7/pnpm11.11.0（应从 server/web 核实项目工具链）。现有 capped tmpfs 全属其他任务，不使用。
历史（已撤销）：请求 operator 挂载 source `starter-local-verification-11my3o3u` 至 `/dev/shm/starter-local-verification-11my3o3u-capped`，size8G uid/gid1000 mode0700。父端确认 sudo 需要密码；等待明确通知后才核实/运行基线，无轮询。
当前没有真实本地全量时间；CI631秒仅线索，不计为本地数据。M2/M3 实现须在基线之后。

M1 检查：`node --test scripts/local-verification.test.mjs` 3/3 通过（包含真实 SIGTERM/withCleanup）；`node --test scripts/preview.test.mjs` 36/36 通过（本次11.755秒，仅开发检查，非全量基线）；`python3 scripts/module-install.test.py` exit0；`bash -n scripts/verify.sh`、runner语法与 `git diff --check` 通过。原始 preview/module-install 开发检查日志在专属私有 `~/.local/state/starter-local-verification-11my3o3u/`。
项目目录实际工具链：server Go1.26.10 linux/amd64，web pnpm10.34.8；Node24.22.0；Docker29.9.2；12 logical CPU。镜像/缓存冷热尚未采集为基线（本次没有运行 fixture/build/install，也没有镜像拉取）。

计时读法：stderr 的 `starter-stage/v1` start/end 成对输出，shell 顶层阶段使用 epoch 秒和毫秒差（受宿主时钟调整影响）；runner 使用 ISO 时间和 monotonic durationMs。嵌套准备/等待/case/清理耗时包含在外层 e2e 中，不能重复相加；这些是实际墙钟等待，不是 CPU 时间。固定标签与 PID 不含参数、环境或错误正文，原始失败日志/收据格式不变。`fixture-install`/`fixture-compile` 的 start 次数用于统计重复准备；十次 dev fixture 不是十次 production release build。重定向日志须位于专属0700目录，使用 umask077，保留失败原始证据。

下一步（由最新授权覆盖）：禁止创建/请求/复用 tmpfs；显式磁盘模式兼容后核实目录/容量/owner/mode，执行只读 setup；固定 M1 干净提交并记录镜像、缓存状态、空闲资源后运行一次原顺序完整基线。之后才实施 M2/M3，集中验证并固定最终候选。未运行 bash scripts/verify.sh、PG/OIDC/生成全量；AC1/2/3/4（multi-suite部分）/5/6/8 未完成，不能 push 或创建 PR。没有调用独立 Reviewer，也没有声称审查完成。

## 磁盘模式授权（覆盖旧挂载要求）

用户要求不使用tmpfs，空间不足即停；挂载请求撤销。恢复时根盘available=63,296,532,480字节（约58.95GiB）。原16GiB计划额度（scratch8+增量2+两轮证据1+保留5）为计划，非实测峰值或保证。先实施最小显式 `STARTER_PREVIEW_BUILD_MODE=disk` 兼容，再在同一disk配置下测原10suite顺序基线，之后M2/M3。默认模式及CI配置不变。
Disk必须private owned0700/realpath、拒绝内存文件系统、state/scratch分离、任务scratch用量<=8GiB和至少5GiB空闲；昂贵runner命令及verify阶段前后检查，cleanup不因budget不足被阻止。软件检查不等于quota硬上限，执行中的瞬态增长仍是风险。不得清理共享cache或他人资源。

磁盘兼容开发检查：local-verification5/5、preview36/36通过；语法/diff检查通过。此提交作为原十suite顺序基线候选，suite覆盖与执行顺序未变。新增disk兼容属于两侧共用的前置条件，不计作M2收益。

## M1 完整原顺序基线

SHA `13dd40137701e00f2484b42b05f81f0289433206`，disk配置同后续，exit0。阶段跨度862.914秒（14分22.914），preview11.915/module1.066/backend127.127/frontend-install38.959/state0.845/lint2.777/build6.524/generated192.329秒；十suite依序40.335/74.441/17.859/56.633/63.289/44.140/53.035/49.120/30.462/52.021秒。
十个独立run全部passed，58 cases/32 attempts，Dataset32个，全部cleanup成功；suite inventory/selection/result/index原件在专属state的runs下。install10次18.003秒、fixture compile10次29.426秒；嵌套prepare187.912、readiness107.111、close10.523秒不可重复相加。不是production release build计数。
原始stdout/stderr、环境、exit-code在state/baseline。现有全局依赖cache预热程度不可控，根worktree首次无node_modules；最终侧会更热，不能把总差异全部归因M2。生成workorders/inventory均28+14通过，3类policy mutants被拒；基线沿原默认临时report目录已被原脚本清理，stdout保留结论，最终将用既有report-dir参数保留原报告，此取证配置差异需注明。
M2开始：合并为现有package/common runner单次逗号suite调用；保留原顺序、分类、分母和case独立资源。无业务/auth/schema变更。

## M2 / M3 开发记录

M2 `7152cd23`：8项回归通过，真实runner控制流以依赖mock注入case/inventory/cleanup失败，后suite通过不能掩盖汇总失败；检查每suite原始selection/inventory、唯一Dataset和释放。真实startDev拒绝外来manager/run、注册漂移、源字节及fixture二进制漂移。这里只证明行为分支，不冒充浏览器执行；最终仍跑58case。
M3：现有setup复用到verify与独立runner；只检查实际suite镜像，默认不拉取；显式prepare-images单次120秒上限、详细私有日志，Docker错误不误判缺镜像，不改tag/proxy/trust。十dev suite无容器依赖，OIDC只Keycloak，artifact模块PG，strict另需既有browser镜像。格式/现有preview+module-install及本次回归、frontend state/lint/浏览器启动均在backend长测试前；未复制原测试，不加入tunnel。当前基线无业务失败，无需虚构已知失败单case；失败注入测试是控制流回归，不替代全量。

M3开发检查10/10通过（含前置错误零分配），preview36/36通过；真实disk setup+OIDC镜像inspect、Chromium启动、backend format-only、语法及diff检查通过。未拉镜像。已有基线全部通过，无待复现业务失败。

## 最终候选验证触发

本次M1/M2/M3实现收敛，本提交冻结后仅运行一次优化后的 `bash scripts/verify.sh`；同disk根目录/工具链/58case，STARTER_VERIFICATION_REPORT_DIR指向私有optimized/generated保留原报告。私有optimized日志记录候选SHA、命令/exit-code、资源/缓存、环境身份；结果将进入同一任务/PR状态，不再为添加测量结果改写已冻结源码。
完整verify之后顺序运行专属PG race+snapshot mutant和独立dev OIDC5case；PG17/Keycloak26.8.2固定现有tag，记录实际imageID，独立Dataset/persona/realm/资源，精确清理。无生产库/外部issuer/共享活服务。默认CI模式/工作流/inventory/lane/safety未改；本地通过后才能push分支并draft PR，父端另行安排独立只读review。

## R1 第一轮集中修复

独立Reviewer对aacb059d请求修改：实际root覆盖env时预算可能检查错state；工具探测可能隐式下载。父端确认后，在改源码前核实并仅SIGTERM owned runner PID1509340（cwd/argv/SHA/进程identity核验，cancellation.json保留）。旧optimized exit1/index failed，已分配attempt全部cleanup success，registry无undestroyed，scratch仅build.lock；PG/snapshot/OIDC尚未启动。该中断候选的耗时不用于成功性能比较，已有原始证据不覆盖。
修复：budget显式stateRoot，setup解析后的root传到全部预算及execute/core.run子命令guard；同dir/双向嵌套拒绝，合法分离root可覆盖不同env home。探测仅GOTOOLCHAIN=local/GOPROXY=off且仅选择既有cached项目Go executable；Corepack网络/autoPin禁用，不改变正式build策略。冷Corepack会留下空cache/temp元目录，但无package文件/工具版本安装；不宣称完全零写入、不创建工具链管理器。operations无条件tmpfs文字已改为通用目录并链接显式disk方式。
最小回归4/4（含实际multi-suite SIGTERM后的source释放、前置失败零分配）通过；完整local回归13/13、preview36/36及真实warm setup通过，语法/diff检查通过。冻结本次修复候选后请求父端R2增量只读review，与最终verify/PG/snapshot/OIDC并行。保留基线13dd4013作唯一成功前测；后测含此次修复与更热缓存，差异不能全部归因M2。旧optimized目录不复用，新候选使用optimized-r1保留独立证据。

## 最后允许的第二轮：PATH pnpm 兼容

R2已关闭原两阻断；新增单点兼容由父端/Reviewer确认：CI通过pnpm/action-setup安装PATH工具，Corepack缓存仍可能冷。按批准范围在旧f606运行刚进入首suite准备时精确SIGTERM owned runner PID1610736，保留optimized-r1/cancellation.json与exit1/index failed；所有已分配资源清理成功，registry无undestroyed，scratch仅build.lock。两次取消候选均不计成功性能样本，未启动专项。
仅调整pnpm探测：web cwd、相同禁网/无autoPin env/signal，先PATH pnpm --version；正确10.34.8不调用Corepack；只有真实spawn pnpm ENOENT或成功但版本不符才一次离线Corepack回退。signal aborted优先；权限、guard ENOENT、命令失败、取消和timeout原样传播。pnpm命令纳入同一disk前后guard。冷缓存回归限定Corepack禁网错误原因且无包文件，允许其空元目录，避免任意启动/guard失败假通过。
最小4/4、完整local15/15、preview36/36、真实disk setup、语法/diff通过。新候选冻结后只请求Reviewer核实这一兼容补丁关闭，不扩新功能；最终独立证据目录optimized-final。原成功基线仍为13dd4013，性能比较需明确最终含两轮修复/更多预热，任何超出两轮的新阻断报告父端，不自动第三轮。

## PR32 与当前 main 的冲突整合

用户于2026-12-09授权解决冲突并合并。将 origin/main `de0bc4b4` 合入原候选 `e3a67629`。
唯一文本冲突位于 verify.sh：保留本PR阶段计时、前置检查与单次多suite复用，同时保留main新增的
product-experience，置于presentation之后；setup选择及回归同步为11个suite。无业务权限或schema变化，
不改CI门禁。历史58case/10suite与11%测量仍只描述原候选，不冒充合并后基线。
轻量验证：bash语法、local-verification/preview测试及module-install已通过，diff检查通过。
下一步固定merge候选执行完整verify，独立检查冲突保留意图，推送PR分支并等待同HEAD starter-gate通过后按用户授权合并。

整合检查另发现main运行镜像已固定digest而setup仍用旧tag；仅同步setup三个默认引用及其回归，保留browser override。
`c9f27f03`本地完整verify已exit0，11suite及生成两shape28+14/3mutants通过；该本地结果绑定c9f，
镜像小修后运行受影响回归，最终精确HEAD由完整CI starter-gate验证，不将旧SHA结果冒充新SHA。
