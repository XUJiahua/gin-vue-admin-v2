<template>
  <PageContainer title="身份提供方" :notice="notice">
    <template #actions><el-button @click="reload">刷新</el-button><el-button type="primary" @click="open()">新增身份提供方</el-button></template>
    <p v-if="error" role="alert">{{ error }}</p>
    <el-table :data="rows" v-loading="busy" empty-text="尚未配置身份提供方"><el-table-column prop="name" label="名称" min-width="130" /><el-table-column prop="issuer" label="Issuer" min-width="200" /><el-table-column label="状态" width="100"><template #default="{ row }">{{ row.enabled ? '启用' : '停用' }}</template></el-table-column><el-table-column label="会话检查" min-width="140"><template #default="{ row }">{{ row.sessionCheckMode === 'introspection' ? '逐请求检查' : '短会话续期' }}</template></el-table-column><el-table-column label="续期验证" min-width="210"><template #default="{ row }">{{ row.sessionCheckMode === 'introspection' ? '不适用' : renewalText(row) }}</template></el-table-column><el-table-column label="操作" width="96" fixed="right"><template #default="{ row }"><el-button @click="open(row)">编辑</el-button></template></el-table-column></el-table>
    <el-drawer v-model="opened" title="身份提供方配置" size="min(720px, 100vw)" class="starter-application" :close-on-click-modal="false" @closed="clearSecret">
      <form @submit.prevent="save(false)">
        <p>Issuer 创建后不能修改。停用立即撤销全部会话，身份绑定保留，可以重新启用。</p>
        <label class="starter-control-label">名称<input v-model="form.name" class="starter-native-field" required maxlength="100"></label>
        <label class="starter-control-label">Issuer<input v-model="connection.issuer" :class="['starter-native-field', { 'identity-readonly': selected }]" :readonly="!!selected" required maxlength="2000"><small v-if="selected">只读：Issuer 保存后不可更改。要更换，请新建身份提供方。</small></label>
        <label class="starter-control-label">Client ID<input v-model="connection.clientId" class="starter-native-field" required maxlength="200"></label>
        <label class="starter-control-label"><span class="identity-label-row">Client secret<span class="identity-secret-state" :data-set="!!selected?.secretConfigured">{{ selected?.secretConfigured ? '已设置' : '未设置' }}</span></span><PasswordField v-model="connection.clientSecret" :label="selected?.secretConfigured ? 'Client secret（已设置；留空保留）' : 'Client secret'" :minlength="0" :required="false" autocomplete="off" /><small>只写：保存后不会再显示。{{ selected?.secretConfigured ? '留空表示保留当前值。' : '' }}</small></label>
        <label><input v-model="form.allowJit" type="checkbox">允许首次外部登录自动创建裸账号</label>
        <p>新建账号没有租户和角色，不能接管已绑定账号；不会按邮箱或用户名关联。</p>
        <label class="starter-control-label">显示名声明字段<input v-model="form.displayNameClaim" class="starter-native-field" maxlength="100" placeholder="name；留空则不读取"></label>
        <label class="starter-control-label">邮箱声明字段<input v-model="form.emailClaim" class="starter-native-field" maxlength="100" placeholder="email；留空则不读取"></label>
        <label class="starter-control-label">邮箱验证声明字段<input v-model="form.emailVerifiedClaim" class="starter-native-field" maxlength="100" placeholder="email_verified"></label>
        <details><summary>连接选项</summary>
          <p>未手动修改时，连接测试按能力推荐 scope：有 introspection 使用 openid profile email；无端点追加 offline_access，以便申请续期。管理员可修改。</p><label class="starter-control-label">Scopes（空格分隔，必须包含 openid）<input v-model="scopeText" @input="scopeCustomized = true" class="starter-native-field" required></label>
          <label class="starter-control-label">Token endpoint 认证方式<select v-model="connection.tokenAuthMethod" class="starter-native-field"><option value="client_secret_basic">client_secret_basic</option><option value="client_secret_post">client_secret_post</option></select></label>
          <label class="starter-control-label">签名算法（空格分隔）<input v-model="algText" class="starter-native-field" required></label>
          <label class="starter-control-label">离线访问参数（仅在提供方要求时配置）<select v-model="offline" class="starter-native-field"><option value="">不添加</option><option value="offline">access_type=offline</option></select></label>
          <label class="starter-control-label">外部登录提示<select v-model="prompt" class="starter-native-field"><option value="">不添加</option><option value="consent">consent</option><option value="select_account">select_account</option></select></label>
        </details>
        <p v-if="(check?.sessionCheckMode || selected?.sessionCheckMode) === 'refresh'" role="status">此提供方没有 introspection，依赖 refresh token 续期。连接测试只验证 discovery/JWKS，尚未验证能否获得 refresh token；保存后须实际登录核实。无端点默认增加 offline_access，管理员可改。其他 IdP 仍可能有额外要求：ZITADEL 等需额外 offline_access，Google 等还可能要求 access_type=offline 和 consent；请按提供方文档配置。Keycloak 普通 refresh token 不需要 offline_access。未取得时只能使用当前短会话，到期须重新登录。</p>
        <p v-if="selected?.sessionCheckMode === 'refresh'" role="status">{{ renewalText(selected) }}；最近成功登录观察：{{ selected.renewalObservedAt ? localTime(selected.renewalObservedAt) : '尚未验证' }}。这是单次登录结果，不保证其他人员或未来续期成功。</p><label class="starter-control-label">变更原因<input v-model="form.reason" class="starter-native-field" required maxlength="500"></label>
        <el-button :loading="testing" :disabled="busy" @click="test">{{ testing ? '正在测试连接…' : '测试连接' }}</el-button>
        <p v-if="check" role="status">连接测试通过，结果有效至 {{ localTime(check.expiresAt) }}。{{ check.sessionCheckMode === 'introspection' ? '逐请求 introspection。' : '使用短会话；IdP 停用生效取决于下一次续期被拒。' }}此测试不证明 Client secret 或人员能登录，保存后仍需实际登录验证。</p>
        <p v-else-if="connectionChanged">连接配置改变后须重新测试；名称、声明字段、自动建号和原因无需重测。</p>
        <p v-if="error" role="alert">{{ error }}</p>
        <div class="identity-actions"><el-button @click="opened = false">关闭</el-button><el-button native-type="submit" type="primary" :disabled="busy || requiresCheck && !check">保存</el-button><el-button v-if="selected && !selected.enabled" :disabled="busy || !check" @click="save(true)">保存并启用</el-button><el-button v-if="selected?.enabled" type="danger" :disabled="busy" @click="disable">停用</el-button></div>
      </form>
    </el-drawer>
  </PageContainer>
</template>
<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import PasswordField from '@/components/starter/identity/PasswordField.vue'
import { identityAPI, useIdentityTask, refreshIdentity } from '@/starter/identity'
import { formatTimestamp } from '@/starter/format'
import { locale } from '@/starter/locale'
import { confirmAction, useDirty } from '@/starter/page'
import { useModalPause } from '@/starter/presentation'
const rows = ref([]), opened = ref(false), selected = ref(null), testing = ref(false), check = ref(null), baseline = ref(''), scopeCustomized = ref(false), scopeText = ref('openid profile email'), algText = ref('RS256'), offline = ref(''), prompt = ref('')
const form = reactive({ name: '', allowJit: true, displayNameClaim: 'name', emailClaim: 'email', emailVerifiedClaim: 'email_verified', reason: '' }), connection = reactive({ issuer: '', clientId: '', clientSecret: '', tokenAuthMethod: 'client_secret_basic' })
const { error, busy, notice, run } = useIdentityTask()
const localTime = value => formatTimestamp(value, locale.value) || value
function renewalText(row) { return row.renewalStatus === 'unavailable' ? '无法续期，会话到期即需重新登录' : row.renewalStatus === 'available' ? '最近登录已取得 refresh token' : '尚未通过实际登录验证续期' }
function payload() { const authParams = {}; if (offline.value) authParams.access_type = 'offline'; if (prompt.value) authParams.prompt = prompt.value; return { ...connection, scopes: scopeText.value.trim().split(/\s+/), signingAlgs: algText.value.trim().split(/\s+/), authParams } }
const fingerprint = computed(() => JSON.stringify(payload())), connectionChanged = computed(() => fingerprint.value !== baseline.value), requiresCheck = computed(() => !selected.value || connectionChanged.value)
watch(fingerprint, () => { check.value = null }, { flush: 'sync' })
useModalPause(opened); useDirty(() => opened.value && (!!form.reason || connectionChanged.value)); onUnmounted(clearSecret)
function clearSecret() { connection.clientSecret = ''; check.value = null }
async function load() { rows.value = (await identityAPI('/platform/providers')).data }
const reload = () => run(load)
function open(row) {
  selected.value = row || null; Object.assign(form, { name: row?.name || '', allowJit: row?.allowJit ?? true, displayNameClaim: row?.displayNameClaim ?? 'name', emailClaim: row?.emailClaim ?? 'email', emailVerifiedClaim: row?.emailVerifiedClaim ?? 'email_verified', reason: '' })
  Object.assign(connection, { issuer: row?.issuer || '', clientId: row?.clientId || '', clientSecret: '', tokenAuthMethod: row?.tokenAuthMethod || 'client_secret_basic' }); scopeText.value = (row?.scopes || ['openid', 'profile', 'email']).join(' '); algText.value = (row?.signingAlgs || ['RS256']).join(' '); offline.value = row?.authParams?.access_type === 'offline' ? 'offline' : ''; prompt.value = row?.authParams?.prompt || ''; baseline.value = fingerprint.value; scopeCustomized.value = !!row; check.value = null; error.value = ''; opened.value = true
}
const test = () => run(async () => {
  testing.value = true
  try { const result = await identityAPI('/platform/providers/test', 'post', { id: selected.value?.id || '', expectedVersion: selected.value?.version || 0, ...payload(), scopes: scopeCustomized.value ? payload().scopes : undefined }); connection.clientSecret = ''; scopeText.value = result.data.scopes.join(' '); scopeCustomized.value = true; check.value = result.data } finally { testing.value = false }
})
const save = enable => run(async () => {
  if (!form.reason.trim()) { error.value = '请填写变更原因'; return }
  if ((requiresCheck.value || enable) && !check.value) { error.value = '请先测试当前连接配置'; return }
  const path = selected.value ? `/platform/providers/${selected.value.id}${enable ? '/enable' : ''}` : '/platform/providers'
  const data = { ...form, expectedVersion: selected.value?.version || 0, checkId: check.value?.checkId || '' }
  if (!selected.value) data.id = check.value.providerId
  // A checked candidate is authoritative; never send the now-cleared secret.
  if (!check.value && connectionChanged.value) data.connection = payload()
  const result = await identityAPI(path, selected.value && !enable ? 'patch' : 'post', data)
  notice.value = '身份提供方已保存，运行时立即生效'; open(result.data); await load(); await refreshIdentity()
})
async function disable() {
  if (!form.reason.trim()) { error.value = '请填写停用原因'; return }
  try { await confirmAction('停用将立即撤销此提供方的全部会话，保留绑定。若导致没有可登录的平台管理员，服务端会拒绝。', '停用身份提供方', { confirmButtonText: '停用', cancelButtonText: '返回' }) } catch { return }
  return run(async () => { await identityAPI(`/platform/providers/${selected.value.id}/disable`, 'post', { version: selected.value.version, reason: form.reason }); notice.value = '身份提供方已停用，会话已撤销'; opened.value = false; clearSecret(); await load(); await refreshIdentity() })
}
onMounted(reload)
</script>
<style scoped>form { display: grid; gap: 1rem; }details { display: grid; }details label { margin-block: 1rem; }.identity-actions { display: flex; gap: .5rem; flex-wrap: wrap; }small { color: var(--starter-muted); }.identity-readonly { background: var(--starter-raised); border-style: dashed; color: var(--starter-muted); cursor: default; }.identity-label-row { display: flex; align-items: center; gap: .5rem; }.identity-secret-state { font-size: .75rem; padding: 0 .5rem; border: 1px solid currentColor; border-radius: .375rem; color: var(--starter-muted); }.identity-secret-state[data-set="true"] { color: var(--starter-success); }</style>
