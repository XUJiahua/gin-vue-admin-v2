# 010 CI 吞吐优化：独立并行、纯文档快速门禁与失败关闭

2026-12-08。用户已明确要求由一个Paseo Agent完成CI优化。唯一实施Worker，父负责协调/独立审查；不创建子Agent。

## 基线与目标

从origin/main创建独立worktree starter-ci-throughput，分支feat/starter-ci-throughput，初始固定main `a11b8f8c02fdd50be93b2b35e789a72e34faf85e`（规则PR27已合并）。PR25仍Draft、head78ed7c72，不自动合入或借其未合并功能。若实施中main更新，普通merge并记录真实差异，不rebase/force push或重写旧证据。

当前17-job工作流job级已有并行，瓶颈是delivery内部质量→生成默认产品→生产恢复→fresh大段→失败留存串行。参考运行47880401443/47880417387耗时约30/41分钟；前置独立段分别串行7分46秒/10分46秒，fresh段约16.5/23.6分钟。它们属于PR25产品树，仅作估算，不直接冒充当前main的同树基线。当前main代码的PR27 run47968099580是优先可比基线；冻结实际graph、case ID、命令、环境/缓存与时长后再改。

目标：先拆独立delivery关键路径，再让fresh准备/构建一次、完整verify、PG、OIDC、deps、失败留存各在可独立分支运行。开发者完整verify.sh入口保留，可将fresh完整verify保留为一条分支，不强求拆解其所有内部步骤。纯文档采用真实快速校验路径，workflow仍产生必需starter-gate。减少feature push+PR重复整套运行，保留有效PR和main push检查。

性能预算：完整关键路径争取减少至少20%，日常完整CI参考目标20–25分钟；文档lane执行参考1–3分钟（runner排队另列）。这是待实际对照验证的目标，不是SLA；不能靠删case/降低断言/少跑环境达标。若未达标继续合理优化或报告有证据的资源限制，不伪称成功。

## 范围与排除

允许修改.github工作流/composite、有限CI分类/聚合/阶段准备工具、与拆分直接相关的现有验证orchestrator、必要回归与维护文档。保留Environment/Process统一生命周期，不建立第二套supervisor。

不改业务HTTP/服务/权限/schema/生成契约语义，不合并PR25或009，不更换框架、不增加业务功能，不依靠新增付费服务或扩runner额度。不要把当前任务混入规则PR27或008已签收源码。不读node_modules实现。

## 执行顺序

M0：先读仓库规则与starter README/architecture/operations/testing/production-delivery，写010-DECISIONS/LEDGER，冻结实际main graph/全部suite-case身份/分母/命令/基线测量。分清旧69、固定28+14及该基线是否支持query12/noenum/subset；不存在的功能不伪造，已有适用测试不减少。

M1：明确变更分类、各lane的真实工作清单与gate语义，先做有限CLI回归及实际YAML/actionlint检查。

M2：共享release只构建一次，质量/生成形状/生产恢复并行；fresh源与制品准备一次后，各消费者以校验过的只读公共准备产物工作，每job独立Dataset/账号/PG/realm/CA/state/port及日志。真正依赖仍用needs。不用后台&挤同一runner共享目录/锁/DB。

M3：实际GitHub full lane、实际docs-only派生Draft控制PR、真实失败gate控制与清理证据。正式PR因workflow/scripts自身改变必须走full。临时控制PR标TEST ONLY/DO NOT MERGE，记录独立base/head/event，保留证据后可关闭，不合main。不得用workflow_dispatch参数强行宣称docs-only；manual默认full。

M4：同业务树时长与排队/冷暖缓存分开测量、全case与命令覆盖映射、encrypted诊断闭环、最终固定head/CI与独立审查；只交Draft，不Ready/merge/deploy。

## 编号验收CI01–CI20

1. CI01：实施前记录scope/exclusions、权限/schema、实际graph/测试清单、关键路径、比较基线与预算，提交M0。
2. CI02：release共享制品单次构建，所有消费者验证Source/Build/binary SHA/manifest/mode，不使用未知下载目录或改写制品。
3. CI03：当前支持的质量/生成形状/生产恢复可实际并行；分母、service/HTTP安全断言及真实浏览器任务不减少。
4. CI04：fresh源与构建只准备一次，可供独立完整verify/PG/OIDC/deps/留存分支消费；不重复准备同产品只为给新增job凑数。保持下游Source与root分列。
5. CI05：跨job准备包只含安全源/receipt/manifest/显式fixture契约，不含PG/身份/IdP凭据、CA私钥、cookie/profile或私有state；每消费者重新建立自己的Environment与Dataset，不能共享可变DB/realm/registry。
6. CI06：产物缺失/损坏/source mismatch/路径或mode异常均拒绝；不能为跨job复用放宽现有artifact验证、迁移准备与startup guard。
7. CI07：文档lane只接受有限明确文档白名单。server/web源码、脚本、workflow/composite、contracts、锁文件、schema或分类器自身变化均full。未知路径、非UTF8/特殊路径、symlink、危险rename/delete、缺base、解析/网络错误默认full或明确失败，不能落docs。
8. CI08：PR使用准确base/head，push正确处理before及全零/缺对象，manual默认full；base更新不能错误沿用旧分类。修改PR正文不应重复启动整套验证。
9. CI09：文档lane实际运行文档/差异/规则一致性等合适检查，正确形成必需gate；报告只称文档验证通过，不能把未执行业务测试称passed。不得用paths-ignore让必需check永远pending。
10. CI10：gate按已验证lane声明精确预期工作清单，所有active job必须success；failure/cancelled/skipped/missing及未知lane/inventory均非零。inactive job仅因该lane明确不适用时可跳过且标明未执行，不能泛化取消原skip/missing保护。
11. CI11：回归检验真实workflow jobs/needs与声明匹配，分类边界及failure/cancelled/skipped/missing/缺report反例有效；不能只写镜像实现的恒真测试。
12. CI12：CI实际证明正常full全覆盖通过、docs派生PR真实fast lane、故障控制job失败时gate也失败。正常结果与test-only负例来源/event/预期分开，不伪造旧CI或把故意失败转绿。
13. CI13：原live/mock/fault/strict/native类别与每个case身份保持；root与fresh/生成形状/retention内层失败外层成功严格分开。源码重命名/报告聚合不能造成漏case或分母缩水。
14. CI14：所有并行分支成功/失败/取消均精确cleanup，不能取消仍有使用者的shared job资源；失败raw/trace/服务日志进入owned私有family并在cleanup后保留。
15. CI15：加密上传继续只用公钥；每job独立安全artifact命名/manifest，门禁失败仍导出，普通artifact不含secret；至少一条真实失败诊断经CI下载/解密逐hash验真（父operator解密可请求，不读其key）。
16. CI16：缓存只用于可校验的依赖/工具/浏览器内容，key含实际OS/arch/工具链/锁文件版本；不缓存node_modules绝对路径布局、活DB、CA/secret、session、私有状态或runner锁，不清共享缓存换空间。
17. CI17：避免同PR同head被feature push与pull_request重复跑整套，保留main push与PR应有检查/准确来源；不靠取消已失败run改写历史。并行度有限，实际runner排队单列。
18. CI18：基线与候选无业务变更，记录实际job/step耗时、关键路径、总wall/排队、缓存/runner条件；文档与full各有新真实记录，收益如实，无单次样本p95或线性加速承诺。
19. CI19：文档说明新DAG/lane触发、必需gate、清单/本地完整验证等价、证据与恢复方法；变更脚本与实际YAML核验通过，业务安全/迁移/Go module/技术栈保持。
20. CI20：最终固定head、所有适用CI/真实负例/proof/source哈希、Draft PR与独立review齐全；原失败保留，最多2轮自动返修，只有父安排审查，合并另待用户授权。

## 资源、权限与验证

权限矩阵/schema：不新增生产账号/role/API/DB字段/grant。仅控制一次性CI测试资源；上游Go module及业务不动。GitHub默认最小contents read，若确实需要权限必须记录具体用途，不能为了测速扩大仓库写权限。

owner=starter-ci-throughput-11my3o3u，私有state建议 ~/.local/state/starter-ci-throughput-11my3o3u（0700/0600）。正常开发先跑必要分类/gate/actionlint/轻量工具测试；完整CI才证明并行效果，不能用本地并发截图代替。需要本地embedded测试时按005协议申请自己的capped build tmpfs<=8GiB和持久state，>=5GiB guard不降低，不能自行mount/提权。端口建议32340–32379、PG25560–25569，真实探测后登记。

不借008/009/旧005–007私有CA/PG/cache/key，不动31941/31942/31943、用户31920/原型31850及其他workspace。公开官方镜像按真实digest可复用。禁止docker prune、改全局proxy/trust、宽泛kill。

工具链Go1.26.10+、Node24、corepack pnpm10.34.8；使用官方文档和项目公开API。失败命令/exit/Source/Build/run/event/分类及cleanup私有保存；普通输出不打印凭据、Playwright fill参数或error-context。

当前公共诊断公钥可继续由CI变量提供，operator私钥只在父手中。Worker本地加密回归可新建自己的测试key，不得读取或复用其他任务的私钥。若需要父解密，给精确artifact ID/run/head/ZIP SHA与需要的安全问题，独立工作继续。

## 交付

唯一实现Worker持续完成上述范围，不创建子agent/reviewer，不自审APPROVE/Ready/merge。小里程碑可本地提交，避免每个中间head触发整套CI；最终正常PR与测试控制各按真实用途运行。无需每个常规选择询问用户。资源确实缺失报精确需求，同时继续不依赖该资源的工作。持久LEDGER写Agent/workspace/branch/head/命令结果/CI/覆盖与风险；父独立审查后最多2轮返修。
