# OIDC 与身份提供方

通用支持 OIDC，Keycloak 是示例；从一开始支持多个 provider，登录页分别列出。外部 IdP 管人员，Starter 管账号访问状态、租户成员和角色授权。完整设计与库选型见 [身份设计](identity-design.md)。

## 部署与在线配置

部署 `starter.auth.mode` 为 local/oidc/mixed，`allow-local-password-login` 默认为 true，作为本地应急开关，页面不能关闭。oidc 不提供开户/重置密码；mixed 支持从本地账号添加外部登录。先 local 初始化首位平台管理员并改密，在线配置 IdP、验证替代登录路径后切模式。在线防锁死不能拦截错误的部署配置或 IdP 远程停用，部署切换须验证应急账号。

生产环境变量 STARTER_AUTH_MODE、STARTER_ALLOW_LOCAL_PASSWORD_LOGIN 控制模式/开关。STARTER_OIDC_CONFIG 的严格 JSON 只包含部署级 `provider-secret-key-env`、`session-key-env`、`session-ttl-seconds`、`max-session-seconds`、`ssrf` 等；public-base 从 STARTER_PUBLIC_URL 派生，不再声明 providers，未知字段启动拒绝。默认 STARTER_PROVIDER_SECRET_KEY 与 STARTER_SESSION_KEY 分别注入 base64 编码的随机 32 字节密钥，两者必须不同。secret/外部 token 加密存 DB，密钥不进 DB、日志、镜像或前端。密钥轮换按设计受控重加密，不能直接改环境变量使已有数据不可读。

平台 → 身份提供方新增/编辑/启停，issuer 创建后不可改、全库唯一，不可删除。新增、连接字段修改、重新启用须 discovery + JWKS 测试；测试只证明连接/公钥，不证明 client secret 或人员能登录。5 分钟一次性回执绑定操作者、provider/version、连接配置、密钥和 SSRF 策略。名称、声明字段等非连接字段不重测。secret 只写不读，返回“已设置”，测试/保存后清空输入。运行时读 DB，无需重启。停用立即撤全部会话/flow，保留绑定；重新启用不复活旧会话；撤掉最后可登录平台管理员路径则 409。

所有 SDK 网络路径（discovery/JWKS/code/token/introspection/refresh）注入同一安全 HTTP client。仅 HTTPS，默认拒绝解析结果中任何私网/回环/链路本地地址，实际 socket 再检查；无环境代理或重定向，有限响应和超时。内网 IdP 须部署白名单显式允许；开发 loopback HTTP 是开发例外，不能带入生产。新增 provider 只产生裸账号，不能接管已绑定账号。

## 登录与生命周期

首次成功登录按精确 `(issuer, sub)` 默认 JIT 建 UUID 裸账号，无 Starter 用户名、本地密码、成员或角色。落在“尚未加入任何租户，请联系管理员”页，可复制显示名/邮箱/账号 ID，手动刷新并在标签页重新可见时检查成员资格。绝不按 email/username 关联现有账号，不信任外部组/角色，不接受外部 token 直连业务 API。

每次成功外部登录从已验证 ID token 更新显示名/邮箱快照，provider 可配置字段，缺失为空，邮箱按配置 verified 声明约束。外部邮箱仅在配置的验证声明明确为 true 时参与平台账号目录/添加成员的邮箱搜索；false、缺失或非布尔值不参与邮箱匹配，展示标“未验证”，仍可按显示名查找。快照仅显示和搜索，不识别身份。同 sub 跨 issuer 为不同身份，同邮箱不合并，没有 sso 随机用户名。

mixed 自助关联要求正式本地会话、近期重新验证本地密码、指定 provider、外部 state/nonce/PKCE 成功回调及原会话完成确认。已绑定其他账号则拒绝，不做在线转移/复杂合并。平台可解绑误建裸账号身份，保留 tombstone 阻止普通 JIT 再建；重新关联仍走双重验证。没有管理员手填 sub 预绑定。

有 introspection_endpoint：每个受保护请求 RFC7662 introspection，失败/inactive/身份或客户端不符即拒绝。无端点：登录验证 ID token，默认 15 分钟短会话，到期用加密 refresh token 续期；DB lease/CAS 管轮换，失败或结果未知结束会话，不重放旧 refresh token，绝对期限默认 8 小时。refresh 可不返回新 ID token，返回时仍严格验签和原身份。IdP 停用延迟最多一个短会话周期的说法，以 IdP 下一次续期确实拒绝及其传播为前提；仍签发 token 时不能承诺硬 15 分钟。introspection 也依赖 IdP 撤销语义。Starter 本地停用、解绑、撤权实时查库。SCIM/事件监听/定期对账、外部角色映射本期不做。

默认 scopes 按连接测试发现的能力推荐：有 introspection 为 `openid profile email`，无端点则增加 `offline_access`；管理员可改，显式列表不被覆盖。Keycloak 有端点路径保持最小 scope；Google 等还可能需要 `access_type=offline` / `prompt=consent`，按提供方文档配置。测试回执绑定最终 scopes，页面显示采用的推荐值。

连接测试只验证 discovery/JWKS，不能证明人员授权后返回 refresh token，页面明确提示实际登录核实。每次无端点登录在同一事务记录最近续期观察并写 `provider.renewal_observed` 审计。提供方列表/详情对缺失标“无法续期，会话到期即需重新登录”；有 token 只说明最近成功登录，不保证所有人员或未来续期。连接变更/重新启用重置，名称编辑保留。观察不参与授权；追加迁移0013，不修改0012字节。`/starter/me.externalSession` 只展示检查方式、是否可续期与到期时间；缺失时全页面即时提示，不暴露 token 或密文。

ZITADEL OP fixture 在按能力默认追加 offline_access 后验证取得及轮换真实 token，并断言旧 token 失效；显式最小 scope 的测试验证缺失提示及到期拒绝。不能以密文随机变化代替实际轮换断言。

## Cookie、退出与验收

本地会话为随机 opaque token，显式 x-token，DB 只存摘要，不接受旧 JWT 或本地 ambient Cookie。外部 Cookie 生产用 __Host- 前缀、Secure/HttpOnly/SameSite=Lax/Path=/；写请求校验精确 Origin。存在外部 Cookie（含空/重复/失效）不能回退本地 header。退出可清理失效外部 Cookie，但不回退撤销另一个本地凭据。Starter 退出不等于 IdP 全局 SSO 退出。部署须有稳定 public origin；开发显式设置 STARTER_PUBLIC_BASE_URL，例如 http://127.0.0.1:28187/api。

CI 保留一次性 Keycloak，并用 ZITADEL 成熟 OP fixture 覆盖第二 provider、无 introspection、PKCE/code/refresh/rotation/失败/并发，不自己实现 OP 协议。定向入口：`go test ./internal/starter/oidcauth ./internal/starter/oidchttp ./internal/starter/identityhttp`。浏览器 Keycloak 与嵌入严格 TLS 用 `scripts/test-e2e.mjs --suite oidc` / `oidc-embedded` 专项，不能用 mock UI 替代；资源准备见 [操作手册](operations.md) 与 [测试说明](testing.md)。
