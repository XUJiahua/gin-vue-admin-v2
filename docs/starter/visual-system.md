# Starter 视觉系统维护

Starter沿Vue3/ElementPlus实现已批准V2的层级。参考固定提交e9c589ccc452e66b56ed42a8072ba67917058085；原型只作视觉来源，内存数据、研究切换与假搜索不进入生产。当前账号、tenant、面包屑、标签、权限刷新、退出、认证未知恢复及PreviewVersion仍由原controller提供。

以下记录007阶段已有制品的布局与展示实现，不是后续必须保留版权浮条、原声明文案或品牌位的约束；当前规则已取消这些项目保护，后续按用户需求修改。历史哈希与当时验收结果不回写。

现有应用与登录共用StarterViewport：现有构建版权标识保持原DOM、文字、链接和指针行为，组件只读测量其实际固定区域，并让应用在剩余高度中自然滚动。ResizeObserver随字体放大后的真实标识高度更新留白；正文末尾padding不能保护中间行，因此不以它修复遮挡。普通焦点滚动会把整个动作带回安全视口；屏幕外内容由标准滚动区域裁定可见部分，不修改版权或拦截指针。按钮的高度/留白只作用于公开el-button和自有控件，避免改变EP内部关闭按钮的尺寸。

`style/starter-application.scss`只在`.starter-application`内提供语义tokens和Element公开变量；header自然高度，不以固定顶栏或隐藏页面横溢修复布局。PageContainer有标题、说明、actions和实际filters slot。辅助动作使用IconAction（必需label/静态icon，至少44px，hover和focus提示）；关键业务动作保留文字。StatusBadge只接label和五种有限tone，状态含义来自业务声明，不从颜色推断。EntityId默认显示首8/尾6的紧凑摘要，键盘展开完整值并复制原字节；浏览器拒绝复制时提供已聚焦、全选的只读原值文本框。

桌面列表保留完整语义table与具名键盘滚动区域；008的customers在窄屏使用名称、联系方式、时间与实际允许动作的语义卡片，所有字段由真实详情链接访问，不能以横滚作为唯一手机体验。两种呈现消费同一授权查询结果，仅当前视口的呈现进入可访问树；不产生第二份请求或跨上下文缓存。RowActions统一有间距的动作及合理目标宽度，EntityId默认摘要与复制同排，展开保留完整原值，不固定行高或裁掉大字内容。详情按实际字段使用普通Vue分组，不建立通用CRUD/工作流解释器。当前只有有限下游详情fixture需要分组，未建立无实际复用的InfoSection。

关于与许可从登录/业务公共chrome可达，使用原生dialog.showModal；浏览器负责背景隔离、Esc与焦点返回。打开仅本地展示，不请求身份、不导航或改变epoch。PreviewVersion在about、drawer、业务表单及确认框期间暂停轮询，原dirty/auth保护仍在。其完整内容包含未改BottomInfo、原文件头、V2声明及全部资源链接，根LICENSE以raw import原文随构建打包，离线可读。

007原声明展示迁移的历史验收记录：BottomInfo SHA25609b479e0b68faaf12a69369f463d66fac66f698ccc709680a19e4f94895f6c0f；web/openDocument.js SHA256001068112885228707497c6c437c8edee801037451c44061cd03c009b6501f77；根LICENSE SHA25625e83ca2ef06529725e603261ffac6dd522a1fadbf65351ce4027da9b85de40a。三者字节未改；完整原文来源在dialog明确标明，保持品牌/logo与原链接，不产生新的法律判断。构建已有版权输出不被本层隐藏或绕过。

验证（精确Source/Build/run结果见任务台账；命令本身不代表通过）：

```sh
(cd web && corepack pnpm run test:state && corepack pnpm run lint:starter && corepack pnpm run build)
node scripts/test-e2e.mjs --suite module-quality --source FULL_COMMIT
python3 scripts/verify-default-experience.py --out NEW_PRIVATE_DOWNSTREAM
node scripts/verify-native-default.mjs --help
node scripts/verify-native-default.mjs --artifact PRIVATE_MANIFEST --repo DOWNSTREAM --out NEW_PRIVATE_REPORT
# 仅使用operator提供的本任务私有Pulse server/sink/source/库路径；不继承其runtime覆盖XDG。
node scripts/verify-native-default.mjs --artifact PRIVATE_MANIFEST --repo DOWNSTREAM --out ANOTHER_PRIVATE_REPORT --orca
```

module-quality包含原3档真实CRUD/ID及原6项视觉任务，加R1新增access安全视口/焦点命中1项，共10项（原9项保持）（包含单列的剪贴板拒绝/异常展示负例），独立于固定28+14安全套件；新下游qualitytasks9case为7normal-live+2fault-injected-live，新增合法constructor key缺省tone的真实CRUD/详情回归，原8项保持。静态caption/tone映射只读取自有key，缺省tone统一neutral。原生Firefox实际textZoom=2、fullZoom=1与14→28等几何另记；CSS字体放大与DSF不能替代。Orca先原生HTML校准，再核实际SPEECH OUTPUT和非静音monitor录音，正常结束后读取已刷新的完整日志。读屏使用本任务私有Orca配置，显式选择实际可用的Mandarin（latin as English）语音并核实际输出中的cmn，不能把默认英文音频或非静音本身当作中文朗读通过。mock/fault/live/strict/native/人工review分开，不以截图存在或ARIA树代替任务。

008共享语言层使用zh-CN/en-US有限文本资源；LanguagePicker不改变session/viewEpoch、tenant或输入值。组件库locale/document.lang同步，字段错误/公共反馈不依赖服务器原始msg。ToolsDisclosure在窄屏集中低频工具，账号/tenant/品牌/preview仍可见，展开暂停预览提示轮询；桌面工具保持原位。关于的原文及链接完整保留，原文标注自身语言。完整逐模块迁移与native/Orca证据仍按008账本单列，不以此文档声称验收完成。
