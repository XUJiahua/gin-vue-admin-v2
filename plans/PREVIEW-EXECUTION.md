# 005实施执行契约

用户明确要求一个新的Paseo Agent实施完整005方案。worktree从origin/main b1fe4e6f创建；设计来自17f1e0c。

范围：005四里程碑和20AC全部实现。环境/Build identity、私有Dataset/preview生命周期、TLS/OIDC、显式E2E projects与fixture/证据、CI接线、文档与真实验证。
先补实际scope/exclusions/20AC映射、具体命令、资源所有权与既有case迁移表。已授权private reversible工作，不因例行实施重复征求确认。
排除：真实部署/主库、合并main/直pushmain、改变角色/tenant-owner/审计业务语义、外部role同步、替换Go/Vue或删版权品牌、修改004巡检实验基线/oracle/业务代码。
本设计不新增业务schema；只在管理器明确拥有的临时库离线安装/fixture/授权。app不持owner/IdP管理凭据；registry/result为宿主私有文件。
权限矩阵和20编号AC以005第14–15节为准。生产HTTP不运行环境管理器、迁移/seed、Docker或operator。
基线和最终gate分别记录；mock/live/dev-fixture/artifact/human结果分开，不skip适用断言或编译错误冒充mutant检出。

四里程碑：1环境与制品；2Dataset和持续预览/真实TLS-OIDC；3现有测试等价接线；4下游/恢复/完整CI与交付。中间本地定向验证，最终累计一个Draft PR，不每阶段重复全CI。
资源label task=starter-preview-e2e-11my3o3u；建议新端口31601–31604实例，31632PG，31690Keycloak，31680TLS（使用前核实）。默认2槽位/构建串行，临时资源上限与源归属按设计。
严禁占巡检实验25442/25443/28190/28280/28287/28288/28289/28380/28388，严禁触其根/home/jiahua/.paseo/experiments/module-experience-11my3o3u或两个inspection工作区。不停其他workspace服务，不清共享cache。

验证：005第16节+完整scripts/verify.sh、独立PG全race/Keycloak/生成mutants/delivery/fresh/current evolution/dependency门禁；新preview manager真实进程/并发/ownership/取消/低磁盘与明确20AC证据。未来命令尚不存在不是已通过。
产物：实现代码/fixture命令/文档/20AC结果表/真实命令和来源SHA/证据索引/累计Draft PR与exact-headCI；独立review由父协调，Worker不自评通过、不创建其他Agent。最多两轮代码review修复，不合并/部署。
工作台账plans/PREVIEW-LEDGER.md，里程碑通知notifyOnFinish:false，最终final由Paseo通知父。严禁双向notify循环。
