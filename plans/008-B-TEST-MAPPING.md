# 008-B 展示断言旧→新映射

本表改变项目已授权取消的展示要求，不改写78/8cc冻结结果，也不删除安全/业务分母。
实际caseID由固定候选runner inventory列出；同标题/文件仍按原身份核对，改名项单独列明。

| 原文件/标题或断言 | 当前要求与保留行为 |
|---|---|
| starter-visual：real chrome, icons and about preserve context at 1440/390/320 | 原标题保留；About改用当前application声明文本/可选链接，不再逐字LICENSE/BottomInfo或锁定7个上游href；保留三主题、键盘hover提示、焦点返回、preview暂停、tenant/URL不变、溢出断言 |
| starter-visual：login about is static and available when authentication endpoints fail | 原标题保留；仅About名称/内容oracle同步，仍真实阻断认证API，About不得产生请求 |
| starter-visual：all actual consumers retain fields and keyboard-scrollable tables | 原标题保留；About入口改名，原消费者/滚动区/表单行为保留 |
| starter-visual：access actions remain above the untouched fixed build notice during focus and scrolling | 改名access actions use the full viewport without a fixed build notice during focus and scrolling；版权存在/brandTop-7改为无节点、完整port/无底padding；保留每个真实动作键盘与中心命中 |
| native Firefox：版权节点brandTop、portBottom<=brandTop-7 | 改为完整viewport边界；保留真textZoom2/full1、几何/溢出、每个动作的原生激活与中心命中 |
| native/Orca：关于与许可、关闭关于与许可 | 改为关于应用、关闭关于应用；原生焦点返回/滚动保持；About文本对应实际下游声明，增加真实应用名称朗读 |
| branding.spec（新增，独立展示分母） | 2语言×4尺寸生产品牌/完整port任务8项；缺省Logo或真实404双消费者回退1项，以及真实生产7个symbol的浏览器SVG use渲染1项。实际生产、无自动外链、退出/主题/页面切换；不是原69或28+14/query12的替代 |

原69身份、安全28+14、query12和生成receipt不改。旧失败及baseline生产浮条反例留在新私有
state；断言替换不等于已经通过，执行结果由各次run/source/build单列。当前新增品牌单元4项
单列于原状态测试之外；显示层新增case不稀释原安全分母。

新增Logo回退项按实际声明生成两个有限标题：默认空Logo的live项与配置Logo实际404的
fault-injected-live项互斥，分别有独立Source/caseID；不把无Logo声明伪作注入故障。
长About的End读取等待原严格滚动底部条件。Firefox焦点完整几何条件保持，scroll-margin
改变真实产品的原生焦点滚动，不把CSS/ARIA当200%文本或读屏验收。

296 QA之后再增加1项真实延迟脚本到达的登录chrome回归，当前module-quality分母23（原22
不删除），单列fault-injected-live；工具helper等待实际details挂载再检查/打开。品牌head unit
新增辅助HTML入口回归，原状态30+品牌5=35。两实例case本身标题/ID及所有业务/ID隔离断言
保持，只修Vite主入口接缝；Orca保留原任务先后，再检查应用名并观测实际PCM完成。
