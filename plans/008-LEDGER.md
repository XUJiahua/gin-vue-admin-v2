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
