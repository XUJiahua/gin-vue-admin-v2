<template><PageContainer title="账号" description="Starter 账号是人员在本系统中的唯一身份；授权由租户成员与角色决定。" :notice="notice">
  <template #actions><el-button @click="refresh">刷新</el-button><el-button v-if="canCreate" type="primary" @click="creating = true">新建本地账号</el-button></template>
  <form class="identity-search" role="search" @submit.prevent="search"><label class="starter-control-label">显示名、邮箱或本地用户名<input v-model="query" class="starter-native-field" placeholder="留空查看全部账号" maxlength="100"></label><el-button native-type="submit">搜索</el-button></form>
  <p v-if="error && !opened" role="alert">{{ error }}</p>
  <el-table :data="rows" v-loading="busy" empty-text="没有符合条件的账号">
    <el-table-column label="账号" min-width="200"><template #default="{ row }"><strong class="identity-cell-title">{{ row.displayName || '未提供显示名' }}<template v-if="!wide">{{ row.enabled ? '' : '（停用）' }}</template></strong><span class="identity-cell-sub">{{ row.username || row.email || '无本地用户名与邮箱' }}<template v-if="!row.username && row.email && row.emailUnverified">（未验证）</template></span></template></el-table-column>
    <el-table-column v-if="wide" label="邮箱" min-width="180"><template #default="{ row }">{{ row.email || '—' }}<span v-if="row.email && row.emailUnverified">（未验证）</span></template></el-table-column>
    <el-table-column v-if="wide" label="状态" min-width="140"><template #default="{ row }"><StatusBadge :label="row.enabled ? '启用' : '停用'" :tone="row.enabled ? 'success' : 'danger'" /><StatusBadge v-if="row.bare" label="裸账号" /></template></el-table-column>
    <el-table-column label="操作" width="128" fixed="right"><template #default="{ row }"><el-button @click="open(row)">账号详情</el-button></template></el-table-column>
  </el-table>
  <div class="identity-pager"><el-button :disabled="busy || !offset" @click="page(-25)">上一页</el-button><el-button :disabled="busy || rows.length < 25" @click="page(25)">下一页</el-button></div>

  <el-drawer v-model="opened" title="账号详情" size="min(760px, 100vw)" class="starter-application identity-drawer" :close-on-click-modal="false">
    <template v-if="selected">
      <header class="identity-hero"><h2>{{ selected.displayName || '未提供显示名' }}</h2><div class="identity-badges"><StatusBadge :label="selected.enabled ? 'Starter 访问已启用' : 'Starter 访问已停用'" :tone="selected.enabled ? 'success' : 'danger'" /><StatusBadge v-if="selected.bare" label="裸账号：未加入任何租户" tone="warning" /><StatusBadge v-if="selected.id === ownAccountId()" label="你自己" tone="info" /></div></header>
      <p v-if="error" role="alert" class="identity-alert">{{ error }}</p>
      <section v-if="detail?.handoverTenants?.length" class="identity-alert" role="alert"><p>请先为以下租户交接所有者：</p><ul><li v-for="tenant in detail.handoverTenants" :key="tenant.id"><router-link :to="{ path: '/starter/platform/tenants', query: { detail: tenant.id, space: 'platform' } }">{{ tenant.displayName }}</router-link></li></ul></section>

      <IdentitySection title="基本信息">
        <dl class="identity-fields"><dt>显示名</dt><dd>{{ selected.displayName || '未提供' }}</dd><dt>邮箱</dt><dd>{{ selected.email || '未提供' }} <StatusBadge v-if="selected.email && selected.emailUnverified" label="未验证" tone="warning" /></dd><dt>本地用户名</dt><dd>{{ selected.username || '无本地密码登录' }}</dd><dt>账号 ID</dt><dd><EntityId :value="selected.id" /></dd><dt>创建时间</dt><dd><RecordTime :value="selected.createdAt" /></dd></dl>
        <details v-if="canEditProfile" class="identity-disclosure"><summary>编辑本地资料</summary><form class="identity-form" @submit.prevent="saveProfile"><label class="starter-control-label">本地显示名<input v-model="profileName" class="starter-native-field" maxlength="100"></label><label class="starter-control-label">本地邮箱<input v-model="profileEmail" type="email" class="starter-native-field" maxlength="320"></label><p class="identity-hint">账号首次关联外部登录后，资料改以外部来源快照为准，这里将不能再编辑。</p><div class="identity-buttons"><el-button native-type="submit" :loading="busy">保存本地资料</el-button></div></form></details>
      </IdentitySection>

      <IdentitySection title="登录方式与外部身份" description="外部身份按 issuer 与 sub 精确识别；显示名与邮箱只是来源快照，不参与身份识别或授权。">
        <ul class="identity-list">
          <li><div class="identity-row"><strong>本地密码</strong><StatusBadge :label="selected.hasLocalPassword ? '已设置' : '未设置'" :tone="selected.hasLocalPassword ? 'success' : 'neutral'" /></div><p v-if="selected.username" class="identity-hint">用户名 {{ selected.username }}</p></li>
          <li v-for="item in identities" :key="item.id"><div class="identity-row"><strong>{{ providerName(item.providerId) }}</strong><StatusBadge label="已关联" tone="success" /></div><dl class="identity-fields"><dt>Issuer</dt><dd class="identity-mono">{{ item.issuer }}</dd><dt>来源显示名</dt><dd>{{ item.displayName || '未提供' }}</dd><dt>来源邮箱</dt><dd>{{ item.email || '未提供' }} <StatusBadge v-if="item.email && item.emailVerified !== true" label="未验证" tone="warning" /></dd><dt>快照时间</dt><dd><RecordTime :value="item.profileSeenAt" /></dd></dl></li>
        </ul>
        <p v-if="!identities.length" class="identity-hint">尚未关联外部身份。</p>
      </IdentitySection>

      <IdentitySection title="所属租户与角色" description="平台只看到成员状态与是否为所有者；自定义角色名称属于租户内部，由租户管理。">
        <ul v-if="joinedTenants.length" class="identity-list"><li v-for="item in joinedTenants" :key="item.tenantId"><div class="identity-row"><router-link :to="{ path: '/starter/platform/tenants', query: { detail: item.tenantId, space: 'platform' } }">{{ item.displayName }}</router-link><div class="identity-badges"><StatusBadge v-if="item.owner" label="所有者" tone="info" /><StatusBadge v-if="!item.memberEnabled" label="成员已停用" tone="danger" /><StatusBadge v-if="!item.tenantEnabled" label="租户已停用" tone="danger" /><StatusBadge v-if="item.platformAppointed" label="由平台指派" /></div></div><p class="identity-hint">{{ item.customRoles ? `另持有 ${item.customRoles} 个自定义角色` : '没有自定义角色' }}</p></li></ul>
        <p v-else class="identity-hint">未加入任何租户。</p>
        <h3 class="identity-subhead">平台角色</h3>
        <p v-if="selected.id === ownAccountId()" class="identity-hint">不能修改自己的平台分配。</p>
        <fieldset class="identity-choices"><legend class="identity-sr">平台角色</legend><label v-for="role in platformRoles" :key="role.id" class="identity-choice"><input v-model="platformRoleIds" :value="role.id" type="checkbox" :disabled="selected.id === ownAccountId()">{{ role.name }}</label></fieldset>
        <div class="identity-buttons"><el-button :disabled="busy || selected.id === ownAccountId()" @click="savePlatformRoles">预览并保存平台分配</el-button></div>
        <h3 class="identity-subhead">加入租户</h3>
        <div class="identity-inline"><label class="starter-control-label">租户<select v-model="tenantId" class="starter-native-field"><option value="" disabled>请选择</option><option v-for="tenant in tenants" :key="tenant.id" :value="tenant.id">{{ tenant.displayName }}</option></select></label><div class="identity-buttons"><el-button :disabled="busy || !tenantId" @click="join(false)">加入（零角色）</el-button><el-button :disabled="busy || !tenantId" @click="join(true)">指派为租户所有者</el-button></div></div>
      </IdentitySection>

      <IdentitySection title="安全操作" description="以下操作都会记录操作原因并写入平台审计。只控制 Starter 访问，不修改身份提供方中的人员状态。">
        <label class="starter-control-label identity-reason">操作原因<input v-model="reason" class="starter-native-field" maxlength="500" required placeholder="例如：员工离职、忘记密码"></label>
        <div class="identity-actions-grid">
          <div><strong>{{ selected.enabled ? '停用 Starter 访问' : '启用 Starter 访问' }}</strong><p class="identity-hint">{{ selected.enabled ? '立即撤销该账号的全部会话；成员与分配保留。' : '恢复访问，原有成员与分配保留，需要重新登录。' }}</p><el-button :type="selected.enabled ? 'danger' : 'primary'" plain :loading="busy" @click="toggleAccount">{{ selected.enabled ? '停用访问' : '启用访问' }}</el-button></div>
          <div v-if="selected.hasLocalPassword && localProvision() && canReset && selected.id !== ownAccountId()"><strong>重置临时密码</strong><p class="identity-hint">系统生成新的临时密码并撤销现有会话，本人首次登录须修改。</p><el-button :loading="busy" @click="resetPassword">生成新临时密码</el-button></div>
          <div v-for="item in identities" :key="item.id"><strong>解绑 {{ providerName(item.providerId) }}</strong><p class="identity-hint">立即撤销此身份的会话；之后只能从本地账号发起双重验证重新关联。</p><el-button type="danger" plain :disabled="busy" @click="unlink(item)">解绑外部身份</el-button></div>
        </div>
      </IdentitySection>
    </template>
  </el-drawer>
  <el-dialog v-model="showPassword" title="临时密码仅显示这一次" width="min(35rem, calc(100vw - 1rem))" class="starter-application" :close-on-click-modal="false" @closed="oncePassword = ''"><OncePassword v-if="oncePassword" :password="oncePassword" :heading="false" :subject="`已为 ${selected?.displayName || '该账号'} 重置。`" /><template #footer><el-button @click="closePassword">我已安全保存，关闭</el-button></template></el-dialog>
  <CreateLocalAccount v-model="creating" @created="created" />
</PageContainer></template>
<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import StatusBadge from '@/components/starter/StatusBadge.vue'
import EntityId from '@/components/starter/EntityId.vue'
import RecordTime from '@/components/starter/RecordTime.vue'
import IdentitySection from '@/components/starter/identity/IdentitySection.vue'
import OncePassword from '@/components/starter/identity/OncePassword.vue'
import CreateLocalAccount from '@/components/starter/identity/CreateLocalAccount.vue'
import { identityAPI, useIdentityTask, localProvision, ownAccountId, refreshIdentity } from '@/starter/identity'
import { namespaceCapability } from '@/starter/permissions'
import { getStarterProviders } from '@/api/starter/auth'
import { confirmAction, useDirty } from '@/starter/page'
import { useModalPause } from '@/starter/presentation'
import { useWideViewport } from '@/starter/viewport'
const rows = ref([]), query = ref(''), offset = ref(0), creating = ref(false), opened = ref(false), selected = ref(null), identities = ref([]), joinedTenants = ref([]), providers = ref([]), reason = ref(''), oncePassword = ref(''), showPassword = ref(false), tenants = ref([]), tenantId = ref(''), platformRoles = ref([]), platformRoleIds = ref([]), assignmentVersion = ref(0), profileName = ref(''), profileEmail = ref('')
const { error, busy, notice, detail, run } = useIdentityTask(), wide = useWideViewport()
const platformPermission = key => !!namespaceCapability('')?.permissions[key]
const canCreate = computed(() => localProvision() && platformPermission('platform.accounts.create'))
const canReset = computed(() => platformPermission('platform.accounts.resetPassword'))
const canEditProfile = computed(() => selected.value?.hasLocalPassword && localProvision() && !identities.value.length && platformPermission('platform.accounts.update'))
useModalPause(opened); useModalPause(showPassword)
useDirty(() => creating.value || opened.value && !!reason.value || showPassword.value)
const providerName = id => providers.value.find(p => p.id === id)?.name || '外部身份提供方'
async function load() { rows.value = (await identityAPI(`/platform/accounts?limit=25&offset=${offset.value}&q=${encodeURIComponent(query.value)}`)).data }
const refresh = () => run(load)
function search() { if (query.value && [...query.value].length < 2) { error.value = '请输入至少两个字符，或留空查看全部账号'; return } offset.value = 0; refresh() }
function page(delta) { offset.value += delta; refresh() }
const created = () => { notice.value = '账号已创建为裸账号，可以在详情中加入租户'; refresh() }
async function loadSelected() {
  const id = selected.value.id
  const [account, links, joined] = await Promise.all([identityAPI(`/platform/accounts/${id}`), identityAPI(`/platform/accounts/${id}/identities`), identityAPI(`/platform/accounts/${id}/tenants`)])
  selected.value = account.data; identities.value = links.data; joinedTenants.value = joined.data
}
const open = row => run(async () => {
  selected.value = row; await loadSelected()
  const [assignments, roles, list, idps] = await Promise.all([identityAPI(`/platform/accounts/${row.id}/assignments`), identityAPI('/platform/roles'), identityAPI('/platform/tenants?limit=100&offset=0'), getStarterProviders().catch(() => ({ data: { providers: [] } }))])
  platformRoleIds.value = assignments.data.roleIds; assignmentVersion.value = assignments.data.assignmentVersion; platformRoles.value = roles.data; tenants.value = list.data; providers.value = idps.data.providers || []
  tenantId.value = ''; reason.value = ''; profileName.value = selected.value.displayName || ''; profileEmail.value = selected.value.email || ''; opened.value = true
})
function reasonOK() { if (!reason.value.trim()) { error.value = '请先在“安全操作”中填写操作原因'; return false } return true }
async function toggleAccount() { if (!reasonOK()) return; try { await confirmAction(selected.value.enabled ? '停用将撤销该账号的全部 Starter 会话，成员与分配保留。' : '启用会恢复该账号的 Starter 访问，原分配保留。', '确认账号状态变更', { confirmButtonText: '确认', cancelButtonText: '返回' }) } catch { return } return run(async () => { await identityAPI(`/platform/accounts/${selected.value.id}`, 'patch', { version: selected.value.version, enabled: !selected.value.enabled, reason: reason.value }); await loadSelected(); await load(); reason.value = ''; notice.value = '账号状态已更新' }) }
async function resetPassword() { if (!reasonOK()) return; try { await confirmAction('将生成新的临时密码并撤销该账号的全部会话，旧密码立即失效。', '确认重置临时密码', { confirmButtonText: '生成并重置', cancelButtonText: '返回' }) } catch { return } return run(async () => { oncePassword.value = (await identityAPI(`/platform/accounts/${selected.value.id}/reset-password`, 'post', { version: selected.value.version, reason: reason.value })).data.temporaryPassword; showPassword.value = true; await loadSelected(); reason.value = '' }) }
function closePassword() { oncePassword.value = ''; showPassword.value = false }
const saveProfile = () => run(async () => { if (!reasonOK()) return; await identityAPI(`/platform/accounts/${selected.value.id}`, 'patch', { version: selected.value.version, enabled: selected.value.enabled, displayName: profileName.value, email: profileEmail.value, reason: reason.value }); await loadSelected(); await load(); reason.value = ''; notice.value = '本地资料已更新' })
async function unlink(item) { if (!reasonOK()) return; try { await confirmAction('解绑会立即撤销此身份的全部 Starter 会话。保留原身份记录，普通外部登录将不能再次自动建号；须从本地账号发起双重验证关联。', '确认解绑', { confirmButtonText: '解绑', cancelButtonText: '返回' }) } catch { return } return run(async () => { await identityAPI(`/platform/accounts/${selected.value.id}/identities/${item.id}`, 'delete', { version: item.version, accountVersion: selected.value.version, reason: reason.value }); await loadSelected(); await load(); reason.value = ''; notice.value = '身份已解绑' }) }
async function savePlatformRoles() { if (!reasonOK()) return; const names = platformRoles.value.filter(r => platformRoleIds.value.includes(r.id)).map(r => r.name).join('、') || '无'; try { await confirmAction(`仅影响当前账号。目标平台角色：${names}。平台角色不会授予租户访问。`, '平台分配变更预览', { confirmButtonText: '保存分配', cancelButtonText: '返回修改' }) } catch { return } return run(async () => { const result = await identityAPI(`/platform/accounts/${selected.value.id}/assignments`, 'put', { roleIds: platformRoleIds.value, assignmentVersion: assignmentVersion.value, reason: reason.value }); assignmentVersion.value = result.data.assignmentVersion; reason.value = ''; notice.value = '平台分配已保存' }) }
async function join(owner) { if (!reasonOK()) return; try { await confirmAction(owner ? '将授予固定租户所有者角色，审计并标记平台来源。' : '只加入为零角色成员，不授予业务权限。', '确认平台指派', { confirmButtonText: '确认指派', cancelButtonText: '返回' }) } catch { return } return run(async () => { const tenant = (await identityAPI(`/platform/tenants/${encodeURIComponent(tenantId.value)}`)).data; await identityAPI(`/platform/tenants/${encodeURIComponent(tenantId.value)}/${owner ? 'owners' : 'members'}`, 'post', { accountId: selected.value.id, tenantVersion: tenant.version, reason: reason.value }); await loadSelected(); await load(); await refreshIdentity(); reason.value = ''; notice.value = '账号已加入租户，来源已记录' }) }
watch(opened, value => { if (!value) { reason.value = ''; closePassword() } })
onUnmounted(() => { oncePassword.value = '' })
onMounted(refresh)
</script>
<style scoped>
.identity-search { display: flex; flex-wrap: wrap; gap: .75rem; align-items: end; margin-block-end: 1rem; }
.identity-search .el-button { margin: 0; }
.identity-cell-title { display: block; font-weight: 600; }
.identity-cell-sub { display: block; color: var(--starter-muted); font-size: .875rem; overflow-wrap: anywhere; }
.identity-pager { display: flex; gap: .75rem; margin-block-start: 1rem; }
.identity-pager .el-button { margin: 0; }
.identity-hero { display: grid; gap: .5rem; margin-block-end: 1rem; }
.identity-hero h2 { margin: 0; font-size: 1.5rem; line-height: 1.35; font-weight: 650; overflow-wrap: anywhere; }
.identity-badges { display: flex; flex-wrap: wrap; gap: .5rem; }
.identity-alert { margin-block-end: 1rem; color: var(--starter-danger); }
.identity-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; }
.identity-mono { font-family: monospace; font-size: .875rem; }
.identity-subhead { margin: 1.25rem 0 .5rem; font-size: .9375rem; font-weight: 650; }
.identity-choices { border: 0; margin: 0 0 .75rem; padding: 0; display: flex; flex-wrap: wrap; gap: .5rem 1.25rem; }
.identity-choice { display: inline-flex; align-items: center; gap: .5rem; min-block-size: 44px; }
.identity-sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
.identity-inline { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; }
.identity-inline .starter-control-label { flex: 1 1 14rem; }
.identity-disclosure { margin-block-start: 1rem; border-block-start: 1px solid var(--starter-border); padding-block-start: .5rem; }
.identity-disclosure summary { min-block-size: 44px; display: flex; align-items: center; cursor: pointer; font-weight: 600; color: var(--starter-accent); }
.identity-reason { max-inline-size: 32rem; margin-block-end: 1rem; }
.identity-actions-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 1rem; }
.identity-actions-grid > div { display: grid; gap: .5rem; align-content: start; padding: 1rem; border: 1px solid var(--starter-border); border-radius: var(--starter-control-radius); }
.identity-actions-grid .el-button { justify-self: start; margin: 0; }
</style>
