# 身份体系替换复盘

状态：active；2026-12-10。关联[需求记录](starter-identity-tenancy-redesign.md)、[设计](../../../../docs/starter/identity-design.md)、[PR #41](https://github.com/XUJiahua/starter/pull/41)。范围是可执行的改进，不替代验收结果。

| 缺口 | 本次处理与后续动作 |
| --- | --- |
| “本地完成”的含义不完整 | 自写identity-journey不能代替仓库原有e2e及Linux生产制品/delivery。首轮17个job失败；次轮先报8个、fresh-verify结束后最终9个。把私有适配器、累计分批通过与完整lane结果分开报告。本轮用户要求推送前在独占Linux容器运行实际workflow命令，覆盖十个lane及原生产制品、TLS、backup/restore和下游；命令纳入testing.md。通用make verify-linux入口另立任务，不用专有容器成功冒充与AMD64托管runner完全一致。 |
| 模型替换残留 | 旧/me.memberships、capabilities布尔、starter_session Cookie名、sys_users启动检查、34字节测试密钥均曾残留。已加退役守卫进入现有验证入口；负控读取设计清单/历史SQL，不豁免当前源码。Cookie名/密钥长度从产品单一来源引用。模型替换必须扫HTTP投影、页面、启动/就绪、fixture、生成/下游、日志脱敏。 |
| 测试脚本低级错误 | Fetch ok属性、重复选择器、Keycloak忽略自定义ID、错误health路径、漏验readyz造成反复。把服务身份、创建Location、实际页面内容和失败状态作为断言。单独任务：测试脚本启用// @ts-check和tsc --noEmit并纳入lint，不在本PR新增TypeScript依赖。 |
| CI公开日志缺少失败细节 | 现有阶段日志/result可定位用例但无法知道失败断言；不得声称已复现未知断言。单独任务：公开脱敏失败摘要（用例/断言位置/安全错误枚举），继续把凭据、原始响应与trace保留私有。 |
| 审批与模式 | auto沙箱导致大量逐条审批，模式切换只对新一轮生效。长任务开始先核对有效权限；full-access仍执行精确归属、端口与凭据规则，不把“无需审批”理解为无边界。 |
| 编排与冻结 | PR过大，应按schema/授权、身份协议、UI、fixture/交付分解可审查批次。独立端到端验收应在候选冻结前覆盖原有套件和生产路径；候选/预览冻结过早则容易把开发证据误称最终验收。状态指令用“不改PR状态”；仓库所有者已标记ready时保留人的决定。 |
| 干净构建被本地产物掩盖 | 新增PG角色测试误把静态前端嵌入当作前提。普通backend未设置DSN会跳过该PG专项；本地带DSN专项确实执行，但忽略目录残留的release资产掩盖了干净CI失败。改为关闭测试配置的静态UI而保留真实HTTP就绪/权限正负控；最小复现与修复验证须在git archive干净源、仅README嵌入占位下执行。不能用“工作树干净”代替“构建输入干净”。 |
| 快照窗口包含预期写入 | preview integration在真实浏览器登录之前取数据库基线；登录事务必然新增会话和审计。把基线移到真实draft-ready屏障之后，明确一笔登录、零业务写，再检查刷新/恢复/重置旧库全表不变。健康、就绪、普通读取另验证不写库，不能排除会话或审计表来换绿。 |
| macOS适配散落 | 集中到[测试文档](../../../../docs/starter/testing.md#macos-本地说明)，保留来源SHA/工具链/镜像身份及未覆盖项。Vite私有快照必须显式cacheDir；不安装包、不改共享node_modules，不用临时成功替代Linux全量结果。 |

补充Linux容器经验：用写时复制的fuse-overlayfs，不能用vfs完整复制多份浏览器根文件系统；Docker Desktop VM的statfs不代表Mac物理剩余空间，验收入口需同时预检并监控宿主磁盘。本次在空间逼近阈值时按精确测试PID取消、经既有cleanup恢复，保留为环境中断记录后重跑。tmpfs上的pnpm会使用独立store，磁盘cache已热不等于浏览器准备不用网络；TLS下载失败先做相同锁文件/同类tmpfs最小检查，不改产品或放宽断言。

后续独立任务：Docker Linux lane入口；测试脚本静态类型与lint；CI脱敏失败摘要。三者当前均为待排期，本PR不扩展实现。
