# 可选隧道（009 实施中）

尚未完成安装/启用验收，当前不能部署成可用隧道产品。独立验收状态见
[合同](../../plans/009-starter-tunnel-module.md) 与 [账本](../../plans/009-LEDGER.md)。
高级模块接入流程见 [advanced-modules](advanced-modules.md)。

控制台、应用网关与内网上游是不同边界。公网 Origin/Host 来自 operator allowlist
和已授权/versioned 应用绑定，不能由请求 Forwarded/X-Forwarded-* 选择。
内网上游 HTTPS 使用其固定目标名验证 CA/SNI；公网 HTTP Host 与 Origin 保持应用
的公网地址，让边缘 Starter 的独立 OIDC 回调及 CSRF 校验按部署公网 base 工作。
Cookie 按 hostname 隔离，换端口不构成隔离；中控与应用不能共用 hostname。

## 控制台身份 Cookie profile 的切换

受信任 runtime 的有限 control profile 使用 `__Host-starter_control_session` 和
`__Host-starter_control_oidc_flow`（development 去掉 `__Host-`）。边缘 Starter
保留标准 session/flow 名，网关使用独立保留名。profile 不从客户端选择。
标准 profile 名称和原 hash 保持兼容；control 的 hash 加域前缀，改名旧 cookie/flow
不能跨 profile 使用。已知但不属于当前 profile 的外部 session cookie 返回认证失败，
不会回退到有效本地 JWT。这是对新增保留名的明确拒绝边界。

每次启用/停用 control profile **之前**，操作本部署专用数据库，不操作边缘或其他任务：

1. 停止本部署的所有 HTTP 实例和 worker，确认没有在途授权码交换。
2. 备份并确认使用 operator DSN；用新构建的离线工具执行：

   ```sh
   # STARTER_DATABASE_DSN 由本部署 secret 环境提供；不写在参数或报告。
   starterctl identity-sessions-reset -driver pgsql -ack-stopped
   ```

3. 检查结构化 revokedSessions/revokedFlows/auditId 和 gateway 结果。该命令在同一事务内删除
   两个 profile 的所有本地 OIDC session、pending flow、隧道 entry 票据与网关 session
   （包括本地 JWT 的加密引用）并写审计；任一步失败全部回滚。
   不删除外部绑定、账号、本地角色或 membership，不结束 IdP 的全局 SSO。
   设备、凭据与站点数据保留。运行命令前需已离线安装本版本迁移。
4. 再切换 profile 并重启。登录/回调/退出入口清理实际存在的 inactive profile
   session/flow Cookie；旧会话与在途 flow 必须重新登录，不能继续或通过改名恢复。
5. 恢复任何包含会话的备份后，也先在独立恢复目标执行相同步骤再启动，避免恢复旧授权。

`-ack-stopped` 是 operator 对停机事实的明确确认，不是进程探测。DB table lock 只能
保护本事务，不能阻止仍运行的旧授权交换在提交后插入会话。工具不会在 HTTP 或
应用启动时自动清表。隧道管理/网关的整体切换与数据保留门禁仍待实施验证。
