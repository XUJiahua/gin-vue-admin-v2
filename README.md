# Agent-native Enterprise Starter

基于 [gin-vue-admin](https://github.com/flipped-aurora/gin-vue-admin) 的独立企业应用 Starter，
使用 Go/Gin/GORM 与 Vue 3/Element Plus。提供项目、工单、客户、私有附件、成员管理五个模块，
统一工作台、代码声明导航、动态业务角色、实时租户边界和事务审计。

开发定义 permission keys 与服务端检查；运行时配置业务角色矩阵和用户角色。membership 限定 tenant/owner 上限，成员管理另需独立 Manager 委派。登录不会自动授权。
账号通过离线计划创建，模块通过 Git 和离线生成器交付。生产交付是嵌入 Vue 的 starterd；
本地开发是 starterdev + Vite。静态“角色与授权”入口统一管理平台与租户作用域；没有在线菜单配置、插件安装或在线代码生成后台。

## 本地启动

要求 Go 1.26.10+、Node 24、corepack/pnpm 10.34.8、Python 3。以下命令只操作新建的临时 SQLite 数据库。
克隆本仓库后，从仓库根目录使用 bash 执行：

```bash
cd web
corepack pnpm install --frozen-lockfile
cd ..
export STARTER_DEV_ROOT="$(mktemp -d "${STARTER_DEV_DATA_PARENT:-${TMPDIR:-/tmp}}/starter-dev.XXXXXX")"
export STARTER_DATABASE_DSN="$STARTER_DEV_ROOT/starter.sqlite"
export STARTER_JWT_KEY="$(python3 -c 'import secrets; print(secrets.token_hex(32))')"
(cd server && go build -o "$STARTER_DEV_ROOT/starterctl" ./cmd/starterctl)
"$STARTER_DEV_ROOT/starterctl" install -driver sqlite
cat > "$STARTER_DEV_ROOT/first-account.json" <<'JSON'
{"format":"starter-account-provision/v1","uuid":"10000000-0000-4000-8000-000000000001","username":"firstuser","nickname":"First user","mode":"local-password"}
JSON
"$STARTER_DEV_ROOT/starterctl" account-check -driver sqlite -plan "$STARTER_DEV_ROOT/first-account.json"
```

检查输出的 subject、username、mode 与 planSha256，并阅读 contracts/access 下两个示例计划的完整角色/委派范围。
以下段落只用于此临时数据库的首日初始化，读取密码并按精确 SHA 显式应用三个计划：

```bash
read -r -s -p 'New account password (12..72 bytes): ' STARTER_ACCOUNT_PASSWORD
export STARTER_ACCOUNT_PASSWORD
plan_sha=$(sha256sum "$STARTER_DEV_ROOT/first-account.json" | cut -d ' ' -f 1)
"$STARTER_DEV_ROOT/starterctl" account-apply -driver sqlite -plan "$STARTER_DEV_ROOT/first-account.json" \
  -plan-sha256 "$plan_sha" -password-env STARTER_ACCOUNT_PASSWORD
unset STARTER_ACCOUNT_PASSWORD
# These finite example plans name the exact account, namespace, role keys and delegation ceilings.
cp contracts/access/local-example.json "$STARTER_DEV_ROOT/tenant-access.json"
cp contracts/access/platform-example.json "$STARTER_DEV_ROOT/platform-access.json"
for access_plan in "$STARTER_DEV_ROOT/tenant-access.json" "$STARTER_DEV_ROOT/platform-access.json"; do
  "$STARTER_DEV_ROOT/starterctl" access-check -driver sqlite -plan "$access_plan"
  access_sha=$(sha256sum "$access_plan" | cut -d ' ' -f 1)
  "$STARTER_DEV_ROOT/starterctl" access-apply -driver sqlite -plan "$access_plan" -plan-sha256 "$access_sha"
done
(cd server && go run ./cmd/starterdev)
```

保持该终端运行。在另一个终端从同一仓库启动前端：

```bash
cd web
corepack pnpm exec vite --host 127.0.0.1 --port "${STARTER_WEB_PORT:-28180}" --strictPort --mode development
```

打开 http://127.0.0.1:28180/#/starter，使用 firstuser 和刚设置的密码登录。选择 example 租户，
打开项目管理，新建、修改与删除；客户、工单和私有附件同样限本人数据。
角色与授权页可创建业务角色、编辑矩阵、预览持有人影响、分配给其他有效成员；成员管理可创建和停用成员。
此例由显式离线计划同时审批首位行政角色、Manager 与本人业务角色，不存在默认超级管理员。
管理员不能在线给自己新增业务权限；先向另一位有效账号明确分配行政角色，再由第二管理员审批。
平台角色不绕过 tenant membership，重新启用成员不会复活旧角色绑定；需显式重新审批。
不要将此临时开发配置用于生产。

## 开发与交付

- [操作手册](docs/starter/operations.md)：迁移、开户、授权及测试。
- [架构](docs/starter/architecture.md)与[OIDC](docs/starter/oidc.md)：认证与租户边界。
- [离线生成](docs/starter/generator.md)：manifest、精确重放和固定28项验收。
- [生产交付](docs/starter/production-delivery.md)：`make build`、最小 PostgreSQL 权限、备份恢复。
- [底座演进](docs/starter/evolution.md)：独立下游应用和升级验证。
- [贡献规则](CONTRIBUTING.md)与[Agent 规则](AGENTS.md)。

验证：`bash scripts/verify.sh`。PostgreSQL、Keycloak、下游安装、delivery 与 evolution 需要手册所列的一次性环境。

## 许可与上游

版权所有方：flipped-aurora 开源团队；版权持有公司：北京翻转极光科技有限责任公司。
项目当前许可文本见 [LICENSE](LICENSE)，上游出处见 [软件著作权证书](https://www.gin-vue-admin.com/copyright.pdf)。
许可证、署名、授权提示、上游名称/Logo/链接及界面浮条按用户明确任务维护，不设项目级不可修改或必须展示保护；见[维护规则](aiDoc/relations/licensing-and-branding.md)。
上游[商业产品与支持](https://plugin.gin-vue-admin.com/license)是独立信息，不作为本 Starter 界面调整的默认审批条件；本项目文档不构成其授权版功能承诺或外部法律结论。

### 独立预览与验证环境

预览管理器使用真实嵌入 Vue 的 starterd、独立 PostgreSQL Dataset 与既有本地角色。
先创建持久私有 state 目录（registry、最终制品、Dataset），再由有 `CAP_SYS_ADMIN`
的 operator（或 CI 的 sudo setup 步骤）在源码外预置专属构建 tmpfs。构建目录不超过
8GiB；普通 manager 不提权、不 mount、不改宿主信任或 DNS。示例构建路径必须是
你新建且拥有的空目录，不能替换其他 workspace 的挂载：

```bash
preview_state="$HOME/.local/state/starter-preview"
PREVIEW_OPERATOR_STATE="$preview_state" python3 - <<'PY'
import os,stat
from pathlib import Path
p=Path(os.environ['PREVIEW_OPERATOR_STATE'])
if not p.exists():p.mkdir(parents=True,mode=0o700)
s=p.lstat()
if p.is_symlink() or p.resolve()!=p or not stat.S_ISDIR(s.st_mode) or s.st_uid!=os.getuid() or s.st_mode&0o077:
    raise SystemExit('state owner/mode mismatch; no chmod or reuse performed')
PY
preview_build="$(mktemp -d "/dev/shm/starter-preview-build-$(id -u)-XXXXXX")"
sudo mount -t tmpfs -o "size=8G,mode=0700,uid=$(id -u),gid=$(id -g)" "starter-preview-$(basename "$preview_build")" "$preview_build"
export STARTER_PREVIEW_HOME="$preview_state"
export STARTER_PREVIEW_BUILD_HOME="$preview_build"
node scripts/preview-setup.mjs --json
make preview ARGS='up --fixture roles-basic'
make preview ARGS='status --json'
```

setup 检查不安装软件、修改 registry 或提权；缺挂载、剩余空间不足、错误 owner/权限
或工具链不符均明确失败。只有构建 scratch 在 tmpfs；精确源码快照、最终制品、registry
与 Dataset 在持久 state 中保留。停止保留 Dataset，销毁须给出实例与 allocation 两个 UUID。
完整权限、资源清理和显式测试命令见 [预览手册](docs/starter/preview.md) 与
[验证分层](docs/starter/testing.md)。dirty 预览结果不等于 exact-head CI，公网未配置不宣称公网通过。

CI 还须由证据 operator 在仓库 Actions Variables 配置
`STARTER_PREVIEW_EVIDENCE_PUBLIC_KEY`（RSA3072+ 的 SPKI 公钥）。私钥仅在 operator 的
0700/0600 私有目录保管，不进入 GitHub、应用或构建。cleanup 后的 raw log/result/trace
以加密 artifact 保留七天；密钥生成、下载与本地解密步骤见[预览手册](docs/starter/preview.md)。
