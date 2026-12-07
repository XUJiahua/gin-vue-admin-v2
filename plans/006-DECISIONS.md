# 006 最小接口决策（实施前）

基线：8855674f77adacb8b04f71dedb8a0e013ca4f112，当前隔离worktree；范围、排除项、DX01–DX12、权限矩阵和无生产schema变更沿006契约。所有AC初始未通过。

1. 唯一当前manifest添加 `fields[].enumLabels: { stableKey: caption }`，枚举必须完整一一映射；非enum不允许labels。caption沿现有label的1–60字符纯文本校验（禁控制符、模板/HTML分隔符），允许中文、引号、&。不按caption存储/授权。`displayField?: string`只能指向已声明的非enum string；省略保留ID回退。无兼容reader。保持starter-crud/v1及bundle/v3：新增展示元数据、不改API/SQL/policy或receipt结构；当前tools/fixtures一起更新，旧缺标签manifest不再接受。
2. enum captions静态编译到Vue，不再依赖wrapper props；未知值保留原值和明确提示。主字段排在ID前；ID用原字节可展开和复制、live反馈。表单采用公开label-position=top及流式按钮，dialog宽度受viewport限制；不修改私有ElementPlus DOM样式。
3. `pages[].navOwner?: pageName`仅hidden页可指向同module的visible无参数页；禁止自指/链/环/跨module。页面自己的entry授权不变；owner仅在其可进入时提供导航位置/breadcrumb链接。
4. 安装工具拟定 `python3 scripts/module-install.py plan --repo REPO --candidate CANDIDATE --verification REPORT --out NEWDIR` 和 `doctor --repo REPO --plan PLAN`。只读源码/受验candidate，输出确定性plan与git可审阅patch；不实现apply，不访问DB、不执行SQL/grant/role。结构不匹配拒绝，授权/DB标unknown。完整source/candidate hashes与五处接线分别记录，PG建议独立文件。
5. 新质量回归命令拟定 `node scripts/test-e2e.mjs --suite module-quality --source FULL_SHA`；该suite须实施后才可运行，不计入固定28+14。

## 资源与验证

owner starter-default-experience-11my3o3u；state `~/.local/state/starter-default-experience-11my3o3u`，专属scratch必须operator预置<=8GiB tmpfs，root guard保持5GiB。31701–31719/25501–25509已用ss核空闲；尚未启动任何服务/数据库。不读取父operator私钥。

先运行 `(cd server && go test ./internal/starter/modulecontract ./internal/starter/generator ./internal/starter/verifier)`，双生成逐字比较及当前workorders精确重放；随后state/lint/build、preview.test、005Environment browser suites、PG/race/Keycloak/verify/delivery/fresh/evolution/deps依契约逐项记录，未执行不得标通过。新增工具命令属设计接口，实际help可明确细化并记录。
