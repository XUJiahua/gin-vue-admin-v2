# 008-B 实施决策（M0，源码前）

2026-12-08。执行合同 `008-branding-and-login-update.md`：7953 bytes，SHA256
`633e85dd4d34e361f5529d1543aa14dcfb1f654c92f4dc578c9a3838fa148503`。
BX01–18全部继承，不缩范围。唯一Worker；父安排最终Standards/Spec/视觉，最多两轮新功能返修。

## B01 基线与历史

- 原已签收008：`78ed7c72b6ac36fb5f3329f5a3e37d8a5539124e`，tree
  `6ee2a82badfb648f2f28f3debba11aa029312f48`，旧30AC/R1/批准/证据保持。
- `ls-remote`与fetch实测main为规则PR27 merge
  `a11b8f8c02fdd50be93b2b35e789a72e34faf85e`，tree
  `78a9bfe8cf19b7c556ac41146e0e36bc2d8e0f8a`；共同祖先main867。
- 原分支正常merge产生 `a070daf102b445f020f960248193bb749759d010`，tree
  `9a4958a6d6303530e224002b6078b734364bd7a0`，无冲突，仅合入13份规则Markdown。
  不rebase/force push，不改其他worktree；78仍为祖先。原合同原字节不回写。
- 最新规则允许维护许可证/署名/品牌/浮条；旧PX24/D07/15文件清单是历史证明，
  不锁住本轮UI。历史SQL/checksum、身份/权限/事务及证据完整性继续保留。

## B02 范围、排除与权限/schema

本轮只处理生产浮条接入、专属留白、公开应用品牌、实际Logo/title/favicon/副标题消费者、
About与相关构建/console入口、展示/原生回归与当前维护文档。沿既有Vue3/ElementPlus与V2层级。
不新增API、DB/schema/index、permission key、账号/profile/member/Manager授权；
不改Go module、gva主体ID、JWT audience/issuer、read依赖、version/audit、查询语义。
不引入React/Next/CMS/品牌后台或动态生产配置解释器，不全仓替换gva字符串。
根LICENSE不重新选版本；未被当前应用引用的旧资产/文件不为清仓而删除。

| 身份/场景 | 本轮可变呈现 | 不变边界 |
|---|---|---|
| 未登录/只读/普通/Manager/platform | 同一公开品牌及About | 原认证、membership/逐key权限与管理委派 |
| zh/en、主题、缺图 | 名称/副标题/Logo/fallback | 不改session/tenant/dirty/epoch或重放请求 |
| 写入409/网络/5xx | 现有安全反馈 | 草稿/版本显式确认/unknown锁写及不自动重放 |
| operator/生成器 | 显式新应用品牌源码 | 不自动迁移、seed、grant或生产配置写入 |

## B03 有限品牌声明

采用一份普通源码 `web/application.json`（`starter-application/v1`），由Vite构建和普通Vue
静态import共同消费，不从API/query/localStorage解释品牌。

- `name`：完整zh-CN/en-US普通文本，1–120 Unicode码点；默认“企业应用 / Enterprise App”。
- `subtitle`：两语言普通文本，允许空；默认与当前企业业务应用相符，禁止沿用硬编码英文营销句。
- `logo`：`light`/`dark`两条显式同源public静态路径或空。空/加载失败回中性图形，不回GVA。
- `favicon`：显式同源静态路径，空时采用随源码提供的中性mark。
- `about`：两语言普通文本，描述当前应用，不硬塞BottomInfo/源码头/商业营销。
- `links`：最多6个显式label双语+href；仅同源路径或无userinfo的HTTPS，默认空，
  普通链接只在用户激活时访问，不加载远端HTML/字体/追踪。拒绝脚本/data/协议相对URL。
- 未知key/缺语言/控制字符/不合法路径拒绝；素材在build验证存在。真实加载失败另以实际404
  fault验证；不因校验可合成而声称真实自定义品牌已通过。

品牌公共呈现由实际登录与业务两消费者复用。文案一律Vue文本/安全HTML转义；
无`v-html`品牌解释。Logo预留明确宽高；邻接名称时图形为装饰，独立图形须有正确名称。
路由标题为页面标题与应用名的有限组合，fallback为应用名；初始HTML也由同一声明生成。
favicon默认/定制与两语言app名称有真实新embedded证据。

## B04 停止producer而非掩盖

公开调用与发布者README已定位 `gva-vite-svg`/`svgBuilder` 的生产下标路径；
`AddSecret`只设置global值，不是可接受的授权伪造入口。
将其替换为项目内有限、确定性的Vite静态SVG sprite插件，保留当前7个本地SVG的basename
symbol ID/相对静态资产能力；排序稳定、重复ID/不合法SVG拒绝，静态源码不变时可重放。
不读node_modules实现，不patch第三方混淆代码，不按文案删DOM，不加遮盖CSS。

同时整理本应用实际接入的非必要开发warn-overlay插件`vite-check-multiple-dom`（Vite+client
两个公开入口）与上游marketing banner/console。保留Vue本身的warn/错误及业务图标注册。
依赖移除同步package/lock；不为图标添加远端运行依赖。未引用的openDocument/BottomInfo
不当作浮条producer，不批量删除其源文件。

StarterViewport移除专属brand-clearance/按文字扫描/MutationObserver/ResizeObserver；
保留100dvh业务滚动port、合理scroll-padding与焦点可见。About保留原生showModal、
可见关闭、Esc/浏览器焦点返回、modal pause/无请求；内容改为当前应用声明。

## B05 验证及旧→新映射

原69身份/28+14/query12与业务、安全分母保持。当前冻结69没有“版权必须存在”命名项；
其中语言/辅助名称断言若随公开About名称变化，标题/ID不变且逐项说明选择器适配。
额外module-quality中`real chrome, icons and about preserve context at WIDTH`的About原文/
固定href/pre顺序断言改为当前应用内容与原交互行为；
`access actions remain above the untouched fixed build notice during focus and scrolling`改为
无浮条的完整视口及实际动作中心命中。原native的brand节点/brandTop依赖改为viewport边界。
会提交独立旧→新case/标题/目的/断言映射；新旧发现ID与执行ID按真实结果分别记录。
不得称旧copyright-presence在新头仍通过，不删除安全断言换绿。

| AC | 必需证明（全部按本轮Source/Build） |
|---|---|
| BX01 | 本决策/台账/新合同先于源码提交、merge provenance、权限/schema与资源登记 |
| BX02 | 真embedded登录/业务/延迟/换页/主题/退出后无注入与固定下标；非Vite dev |
| BX03 | 源码无专属扫描/clearance；真实底部滚动及中心命中，无空带/遮罩 |
| BX04 | 默认中英文+真实自定义品牌独立Source/Build，缺图404/无Logo中性回退 |
| BX05 | 初始HTML/路由/fallback/favicon/辅助名称/登录副标题同声明 |
| BX06 | zh/en、长名/缺图/空Logo、light/dark/forced-colors实际任务 |
| BX07 | 有限声明拒绝反例、登录/业务真实复用，无远程HTML/脚本解释 |
| BX08 | 新About实际文本，Esc/两关闭/滚动/焦点返回/无网络/暂停preview |
| BX09 | 7 SVG实际sprite与图标、静态资产、离线可重放build/锁文件；无自动外链 |
| BX10 | 原单焦点/gap与两消费者danger四状态>=4.5、forced-colors重验 |
| BX11 | 1440/1280/390/320列表/详情/表单真实操作；Firefox原生textZoom2/full1 |
| BX12 | 新Source实际Orca校准/应用名/字段朗读及非静音WAV，不拿ARIA树代替 |
| BX13 | Go module/身份/角色/tenant/owner/version/audit及schema字节/行为回归 |
| BX14 | rich/noenum/列子集/自定义品牌和fresh/evolution公共壳、九receipt及独立验收 |
| BX15 | 旧→新映射、真实发现/执行分母与替换断言说明，原失败完整保留 |
| BX16 | 固定SHA/canonical+physical/Build/binary、全新预览/稳定截图，不重标78 |
| BX17 | 完整verify/PG/barrier/mutants/IdP/TLS/minPG restore/fresh/evolution/deps/CI |
| BX18 | 父独立Standards/Spec/视觉、最多2新轮；Draft PR，不Ready/merge/deploy |

精确命令（当前为执行前清单，不代表已通过；新输出目录/manifest/SHA填入运行journal）：

```sh
# cwd web
corepack pnpm install --frozen-lockfile
corepack pnpm run test:state
corepack pnpm run lint:starter
corepack pnpm run build
# cwd repo root，所有Environment使用本任务全新state/buildhome/registry/Dataset
node scripts/preview-setup.mjs --json
node scripts/preview.mjs build --source FULL_NEW_SHA
node scripts/test-e2e.mjs --suite module-quality --artifact NEW_MANIFEST
node scripts/test-e2e.mjs --suite app,frontend-integration,presentation,product-experience,roles,members,attachments --source FULL_NEW_SHA
python3 scripts/verify-default-experience.py --out NEW_RICH
python3 scripts/verify-default-experience.py --module inventory --out NEW_NOENUM
python3 scripts/verify-default-experience.py --columns-subset --out NEW_SUBSET
node scripts/verify-native-default.mjs --repo NEW_RICH_APPLICATION --artifact NEW_RICH_MANIFEST --out NEW_NATIVE
node scripts/verify-native-default.mjs --orca --repo NEW_RICH_APPLICATION --artifact NEW_RICH_MANIFEST --out NEW_ORCA
bash scripts/verify.sh
python3 scripts/verify-snapshot-mutant.py --out NEW_MUTANT
node scripts/test-e2e.mjs --suite oidc --source FULL_NEW_SHA
node scripts/test-e2e.mjs --suite oidc-embedded --artifact NEW_MANIFEST
python3 scripts/verify-delivery.py
python3 scripts/verify-fresh-application.py --out NEW_FRESH
python3 scripts/verify-fresh-runtime.py --fixture NEW_FRESH
python3 scripts/verify-fresh-browser-retention.py --fixture NEW_FRESH
python3 scripts/verify-evolution.py --target-commit FULL_NEW_SHA
python3 scripts/verify-dependencies.py --report-dir NEW_DEPS
```

Go verify/race使用父新专属DSN文件通过内存env注入，绝不打印。自定义品牌变体只改显式
品牌声明/测试静态资产，不手补生成九文件；记录其独立应用Source/canonical/physical/Build。
若需新增有限自定义品牌producer helper，会提交普通脚本及明确CLI，不改010工作流/runner接口。
完整门禁以稳定累计候选集中运行/推送；含UI源码不能走010 docs lane。

## B06 资源与并行边界

owner/state=`starter-product-branding-11my3o3u` / `~/.local/state/starter-product-branding-11my3o3u`，
0700/0600。独立8GiB capped mount为 `/dev/shm/starter-product-branding-11my3o3u-capped`；
父新PG17 race仅loopback25580，DSN在新state/operator-resources/pg/test-postgres-dsn.txt（不入Git）。
operator READY只证明资源，不证明产品门禁。guard>=5GiB不降；不mount/提权/共享清理。
新应用ports32440–32443，controls32450–32451；实际每次查空/登记；native辅助32470，display需先查空。
旧31941/42/43、用户31920/原型31850及009/010资源保持，不复用旧身份/CA/personas/DB。
仅可读复用自己核归属的公开工具/内容寻址依赖字节；所有新测试新registry/Dataset与日志。

010负责CI/workflow/分类gate/fresh安全prepared编排，008-B负责UI/品牌/build plugin/展示native
消费者；已直接对齐，无接口冲突。若公共verify-default等接口确需改，先给精确最小API并知父。
不互相覆盖或擅合PR28–30，不取消其他CI。最终私有raw/trace/音频新family加密并实际解密验hash。

## B07 Guidance

源码前实际search/retrieve完整阅读html/dialog/responsive-design/dark-mode，来源为公开工具缓存。
实现遵循图像尺寸/装饰与信息名称区分、动态viewport单位、原生showModal/可见关闭/原生焦点返回、
不把滚动锁加在html/body；不引入无消费者polyfill或动态品牌HTML。具体应用规则/原句在最终证据列明。
