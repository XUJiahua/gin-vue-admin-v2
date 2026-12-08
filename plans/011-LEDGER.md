# 011 实施台账

状态：implemented；用户已确认首版方向，SH01–08正式验收/独立审查尚未完成。用户已授权验收通过后由父合并，本Worker不自行Ready/merge/deploy。

| 阶段 | 实际结果与边界 |
| --- | --- |
| M0 | origin/main70创建独立worktree，正常合入固定94；基线1d890，合同ec535。权限矩阵/schema/API无变更。 |
| 首个可点界面 | 2caa共享组件；before32540/after32541全新Go/SQLite开发fixture，两环境专属账号密码已交用户。1440/390/320各前后图实际查看，内容上移59.5/33/33px，无document横溢；账号Enter/Space/Tab/Escape、About版本/回焦实测通过。不是生产Build。 |
| 入口与导航 | 639 frontend30/30通过；新presentation4失败保留（旧presentation1通过）。22b修正测试的面板外点击、确认退场等待、真实抽屉导航；presentation5/5通过，新增4与原69/原frontend身份分列。 |
| 首个生产制品 | 22b Build0761dc13，真实embedded/API/PG新Dataset32542；新增生产任务链首次只因语言select同时匹配排序/方向而strict violation，未执行后续断言。定位到工具区域内语言combobox，未更改产品选择器/业务断言。 |
| 原生/辅助技术 | 22b实际Firefox fullZoom1/textZoom2，caption12.25→24.5px，1440/1280/390/320账号/退出/About/回焦通过；新私有DBus上的实际AT-SPI账号名称、push button、focusable、expanded false→true均通过。不声称Orca语音重跑。四份早期helper/preflight失败与原日志分别保留。 |
| 原生观察后的最小修复 | 320截图显示Tools曾保持打开，账号键盘打开时形成双面板。窄屏Tools只在焦点移出自身DOM时关闭；原About仍在自身DOM内，键盘/暂停规则不改。新增断言真实打开Tools→聚焦账号→Tools关闭；需新源复验。 |
| 原生稳定图二次观察 | 835原生四宽全通过且双面板已关闭；320图仍见旧About hover提示残留。账号原生按钮现在在焦点进入时调用公共IconAction命名导出的dismissActionHints，保留原tooltip hover/Escape语义，防止非IconAction入口留下上一条提示；新增真实hover提示→账号键盘交接断言。最终源/Build将重新绑定。 |
| 首次CI展示helper | 835 CI preview-manager integration失败；公开调用链发现旧helper仍用badge可见正文匹配完整Build，已改契约为小标记+status完整accessible name。仅同步三个展示断言，保留真实manager refresh、dirty聚焦草稿、无reload/无业务写/新版本提示全部断言；最终同头CI重新执行，旧失败不追认通过。 |
| 生成消费者旧展示断言 | ac5 CI default-shape首rich阶段失败；独立公开核查qualitytasks fixture仍强制已取消的shell面包屑。只把该位置断言改为无重复breadcrumb+真实返回列表href+当前详情tab/完整record身份，原case标题、刷新/浏览器Back/dirty tenant/外租户与只读断言保留；旧Orca helper同入口迁移到详情返回anchor，仅兼容维护，不宣称新Orca全集执行。旧CI实际case待父safe proof分列确认；定向生成真实成品复验后再集中CI。 |
| 依赖已合main | 父已合PR25，实际main e255782；只读fetch/merge-tree exit0且结果树与22b当前树相同，94已为main祖先。无额外主线merge/source变化或为指针移动重跑。新011 Draft PR base main，仍单独审011增量。 |

本轮所有私有资料在新owner `~/.local/state/starter-shell-simplification-11my3o3u`（目录0700/文件0600），来源/命令/失败/Source/Build在各阶段JSON；不复制旧secret、persona、CA、DB或证据。只复用同一Worker自己所有的公开内容寻址缓存与4/8GiB既有capped路径，root5GiB guard不降。首版before/after与旧008预览/PG/证据/keys均保留。

待完成：新固定候选受影响frontend/presentation、真实生产中英文分页→详情/新tab→返回/账号/About、长品牌配置/主题/窄屏、原生200焦点交接、适用完整CI与独立审查。Go/PG/TLS/OIDC/schema实现未变，无本地机械全集重跑；最终CI原安全分母照常完整执行，旧通过不冒充新源执行。
