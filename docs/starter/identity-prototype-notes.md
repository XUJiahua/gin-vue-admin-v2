# 身份与租户交互原型说明（已合并）

状态：2026-12-10，用户已确认 I1–I8，并修订 slug、抽屉与一次性密码呈现。**最终交互规则已合并到 [identity-design.md](identity-design.md) 第7.1节**；该节与第2/5/6/8节的概念、OIDC、API、SQL为后续实施依据。本文件保留原型来源、验证方式与限制，不再维护第二套待确认清单。

预览：<http://127.0.0.1:28186/>。Paseo 终端 `Identity prototype · 28186`（`73d42b6e-79ab-4365-b66c-177c072ea3ec`）保持运行，严格loopback/strictPort。禁止占用18888–18890、28180–28185。仍为一次性假数据原型：不接后端、不改server/web/src生产代码/路由/测试，不新增依赖，不进入最终PR。本地commit以prototype标记，后续只挑选设计文档提交。

## 已确认结果与来源

| 编号 | 最终规则 | 本轮原型表现 |
| --- | --- | --- |
| I1 | 平台/租户共用顶栏当前空间下拉 | 只列本人启用成员租户；非平台身份无平台入口；平台需显式加入/指派。 |
| I2 | 裸账号手动刷新 + hidden→visible自动检查一次 | 无轮询、不监听普通focus；黄色情境按钮只暂存“管理员已添加”，需刷新或切标签页后发现。 |
| I3 | 租户ID为创建前可编辑slug，创建后锁定 | 英文小写连字符；中文无法转写时tenant-6位随机串；按现有1–100位ASCII规则手改，冲突保留表单并建议新ID。列表无ID，详情显示并复制。覆盖旧版UUID只读提议。 |
| I4 | 超范围选项可见、禁用、说明原因 | 管理权限中文说明在上、原始键小字在下；统一上限只在矩阵说明一次，所有动作控件对齐，手机两列卡片。 |
| I5 | 内联开户后取消加入，保留裸账号并告知 | 开户/凭据创建与后续加入分两次提交；不会因取消加入删除账号。 |
| I6 | 成员详情使用右侧抽屉，保存授权前预览 | 复用业务详情容器形状；分配展示当前/目标角色与成员影响，角色矩阵展示逐键差异和全部持有人，支持返回修改。覆盖旧版成员模态表单提议。 |
| I7 | 连接字段改变重测，纯非连接字段不重测 | 名称/审计原因/JIT/资料声明映射不使连接测试失效；已有provider纯非连接编辑可直接保存。新增、连接变更与重新启用必须测试。 |
| I8 | 密码默认隐藏可显示，secret只显示已设置；临时密码成功后一次展示复制 | 只使用本次输入的内存值；关闭/继续/切页/退出即清空，不从账号对象、存储或API读回。开户与重置均有一次成功面板，取消加入也不保留明文。 |

本轮没有新的待用户拍板项。曾比较的独立平台站点入口、裸账号轮询、隐藏超范围选项/事后403、原子开户加入、整页成员详情等均未采用；不将这些旧备选继续列为未决事项。

## 原型情境与边界

顶部黄色条不属于产品：六种身份、local/oidc/mixed、mixed当前登录来源，以及重置假数据。切身份保留当前内存，刷新/重置恢复；源标记为`data-prototype-revision="slug-drawer-v2"`，验证脚本每次打开都检查标记，确认28186实际加载修订版。

沿用已有Vue3/Element Plus、`starter-application.scss`语义token、原生select、44px控件、28rem危险确认框。新增的 `PasswordInput.vue` 只是原型输入框/显示按钮胶水，不引入密码/认证库。原生密码输入的可访问名称与帮助文字分开，显示按钮带aria-pressed。只有用户这次输入的密码可显示；client secret旧值从未加载到表单。

样例`example.test`、密码与secret全部虚构，请勿输入真实凭据。输入`wrong`模拟本地验证失败。连接/回调/SSRF/最后所有者与防锁死均是假响应，不证明真实服务安全。一次性临时密码截图只使用脚本固定的假密码，不用于产品遥测或真实测试账号凭据留档。

成员抽屉409故障注入只用于检查保留草稿与交接提示，不声称该假数据能证明真实并发计数。真实服务的同快照授权、版本、锁与事务审计仍须实施后独立验收。可选显示声明调整不代表信任外部角色，slug不代表成员授权。

## 启动与完整验证

原型源码：[web/prototype/identity](../../web/prototype/identity/)。依赖复用已安装`web/node_modules`，本worktree使用被忽略的symlink，未安装包或改锁文件。独立Vite配置通过realpath自动识别依赖路径，没有硬编码主checkout。缓存/dist位于原型目录并忽略；生产入口/构建未接入原型。

从web目录的Paseo终端启动：

```bash
node node_modules/vite/bin/vite.js --config prototype/identity/vite.config.mjs
```

全部点击、错误、空状态和截图集中于[verify.mjs](../../web/prototype/identity/verify.mjs)，整体每次仅启动一个浏览器。只用已有Chromium1248，不下载安装，不改浏览器缓存或本机配置。脚本固定选择已存在的headless shell；可用PROTOTYPE_CHROMIUM覆盖，避免当前Playwright元数据/默认查找1228与已缓存1248的差异。

```bash
cd web
PLAYWRIGHT_BROWSERS_PATH=/Users/administrator/Library/Caches/ms-playwright \
  node prototype/identity/verify.mjs
node node_modules/vite/bin/vite.js build --config prototype/identity/vite.config.mjs --configLoader native
```

脚本覆盖原八流程/平台账号，并增加slug自动生成、手改后不覆盖、实际重复ID/建议、列表无ID/详情复制、visibilitychange hidden→visible、抽屉分配预览/返回、中文管理项/控件对齐、非连接修改无需重测/连接修改失效、密码显隐/一次展示复制关闭不可再查、取消内联开户保留裸账号。默认桌面1440，裸账号/添加成员/矩阵/成员抽屉另截390。记录页面异常、Vue警告、控制台/资源错误、非本地与API请求，以及每个截屏时页面无横向溢出。

最终证据按精确HEAD保存到 `~/.local/state/starter-ui-evidence/identity-prototype-<完整SHA>/`，含逐流程PNG、`summary.json`与`index.html`；截图不提交。本地辅助检查为独立Vite build（仅全量Element Plus单块大于500kB的体积提示）、node --check、Markdown链接/一致性、SQL草案内存SQLite15表/slug边界与FK检查。PostgreSQL只核对官方函数语法，未启动数据库或实跑PG；产品全量verify、Keycloak/真实OIDC/真实授权均未运行。

历史原型提交`7368b649`的证据为11组/42截图全部通过；不复用作本轮最终证据。新结果只以本轮SHA目录summary.json与交付汇报为准。
