<template><PageContainer :title="application.tenant ? '租户审计' : '平台审计'" description="治理与登录事件。人员只显示你有权查看的资料；时间按本机时区显示，悬停可看 UTC。">
  <form class="identity-filter" aria-label="筛选审计记录" @submit.prevent="search">
    <label class="starter-control-label">事件类型<select v-model="filter.action" class="starter-native-field"><option value="">全部事件</option><option v-for="(label, code) in auditActions" :key="code" :value="code">{{ label }}</option></select></label>
    <label v-if="application.tenant && members.length" class="starter-control-label">人员<select v-model="filter.actor" class="starter-native-field"><option value="">全部人员</option><option v-for="m in members" :key="m.accountId" :value="m.accountId">{{ m.displayName || m.email || '未提供显示名' }}</option></select></label>
    <label class="starter-control-label identity-date">开始时间<input v-model="filter.from" type="datetime-local" class="starter-native-field"></label>
    <label class="starter-control-label identity-date">结束时间<input v-model="filter.to" type="datetime-local" class="starter-native-field"></label>
    <label class="starter-control-label">对象 ID<input v-model="filter.resource" class="starter-native-field" maxlength="200" placeholder="可选"></label>
    <div class="identity-filter-actions"><el-button native-type="submit" type="primary" :disabled="busy">查询</el-button><el-button :disabled="busy" @click="reset">重置</el-button></div>
  </form>
  <div v-if="!application.tenant" class="identity-person-filter"><details :open="!!filter.actor || undefined"><summary>按人员筛选{{ actorChoice ? `：${personText(actorChoice)}` : '' }}</summary><AccountPicker v-model="actorPick" platform /><el-button v-if="filter.actor" @click="clearActor">清除人员条件</el-button></details></div>
  <p v-if="error" role="alert">{{ error }}</p>
  <el-table :data="rows" v-loading="busy" empty-text="没有匹配的审计记录">
    <el-table-column label="时间" :min-width="wide ? 150 : 110"><template #default="{ row }"><time :datetime="row.createdAt" :title="`UTC ${row.createdAt}`">{{ localTime(row.createdAt) }}</time></template></el-table-column>
    <el-table-column label="事件" min-width="150"><template #default="{ row }"><span class="identity-cell-title">{{ auditActionText(row.action) }}</span><span class="identity-cell-sub">{{ wide ? sourceText(row.source) : actorText(row) }}</span></template></el-table-column>
    <el-table-column v-if="wide" label="操作者" min-width="170"><template #default="{ row }">{{ actorText(row) }}</template></el-table-column>
    <el-table-column v-if="wide" label="对象" min-width="170"><template #default="{ row }">{{ resourceText(row) }}</template></el-table-column>
    <el-table-column v-if="wide" prop="reason" label="原因" min-width="160" show-overflow-tooltip />
    <el-table-column label="操作" width="88" fixed="right"><template #default="{ row }"><el-button @click="selected = row; opened = true">详情</el-button></template></el-table-column>
  </el-table>
  <div class="identity-pager"><el-button :disabled="busy || !offset" @click="page(-25)">上一页</el-button><el-button :disabled="busy || rows.length < 25" @click="page(25)">下一页</el-button></div>
  <el-drawer v-model="opened" title="审计详情" size="min(700px, 100vw)" class="starter-application">
    <dl v-if="selected" class="identity-audit-fields">
      <dt>事件</dt><dd>{{ auditActionText(selected.action) }} <code>{{ selected.action }}</code></dd>
      <dt>时间</dt><dd>{{ fullTime(selected.createdAt) }}<span class="identity-cell-sub">UTC {{ selected.createdAt }}</span></dd>
      <dt>操作者</dt><dd>{{ actorText(selected) }}<EntityId v-if="selected.actorAccountId" :value="selected.actorAccountId" /></dd>
      <dt>认证方式</dt><dd>{{ methodText(selected.authMethod) }}</dd>
      <dt>对象</dt><dd>{{ resourceText(selected) }}<EntityId v-if="selected.resourceId" :value="selected.resourceId" /></dd>
      <dt>来源</dt><dd>{{ sourceText(selected.source) }}</dd>
      <dt>原因</dt><dd>{{ selected.reason || '未提供' }}</dd>
      <dt>变更前</dt><dd><pre>{{ pretty(selected.before) }}</pre></dd>
      <dt>变更后</dt><dd><pre>{{ pretty(selected.after) }}</pre></dd>
      <dt>请求 ID</dt><dd><EntityId :value="selected.requestId" /></dd>
      <dt>Trace ID</dt><dd><EntityId :value="selected.traceId" /></dd>
    </dl>
  </el-drawer>
</PageContainer></template>
<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import EntityId from '@/components/starter/EntityId.vue'
import AccountPicker from '@/components/starter/identity/AccountPicker.vue'
import { application } from '@/starter/context'
import { identityAPI, tenantURL, useIdentityTask, personText, auditActions, auditActionText } from '@/starter/identity'
import { namespaceCapability } from '@/starter/permissions'
import { formatTimestamp } from '@/starter/format'
import { locale } from '@/starter/locale'
import { useModalPause } from '@/starter/presentation'
import { useWideViewport } from '@/starter/viewport'
const rows = ref([]), offset = ref(0), selected = ref(null), opened = ref(false), members = ref([]), actorPick = ref(null), actorChoice = ref(null), wide = useWideViewport()
const blank = () => ({ action: '', actor: '', from: '', to: '', resource: '' })
const filter = reactive(blank()), applied = ref(blank())
const { error, busy, run } = useIdentityTask()
useModalPause(opened)
const sources = { platform: '平台治理', tenant: '租户治理', business: '业务操作', local: '本地登录', oidc: '外部登录', operator: '离线运维' }
const methods = { local: '本地密码', oidc: '外部登录', operator: '离线运维' }
const sourceText = value => sources[value] || value || '未提供'
const methodText = value => methods[value] || value || '未提供'
const localTime = value => new Intl.DateTimeFormat(locale.value, { dateStyle: 'short', timeStyle: 'medium' }).format(new Date(value))
const fullTime = value => formatTimestamp(value, locale.value) || value
const actorText = row => row.actorLabel ? personText(row.actorLabel) : row.actorAccountId ? '你无权查看的人员' : row.actor || '未提供'
const kinds = { account: '账号', member: '成员', role: '角色', tenant: '租户', provider: '身份提供方', identity: '外部身份', record: '业务记录' }
function resourceText(row) { const l = row.resourceLabel; if (!l) return row.resourceId || '—'; if (l.name || l.detail) return `${kinds[l.kind] || ''}：${personText(l)}`; return kinds[l.kind] || '对象' }
function pretty(raw) { if (!raw || raw === 'null') return '无'; try { return JSON.stringify(JSON.parse(raw), null, 2) } catch { return raw } }
function query() {
  const f = applied.value, params = new URLSearchParams({ limit: '25', offset: String(offset.value) })
  if (f.action) params.set('action', f.action)
  if (f.actor) params.set('actor', f.actor)
  if (f.resource) params.set('resourceId', f.resource)
  for (const key of ['from', 'to']) if (f[key]) params.set(key, new Date(f[key]).toISOString())
  return params.toString()
}
const reload = () => run(async () => { rows.value = (await identityAPI(`${application.tenant ? tenantURL('/audit') : '/platform/audit'}?${query()}`)).data })
function search() {
  if (filter.from && filter.to && new Date(filter.from) >= new Date(filter.to)) { error.value = '开始时间须早于结束时间'; return }
  applied.value = { ...filter, resource: filter.resource.trim() }; offset.value = 0; reload()
}
function reset() { Object.assign(filter, blank()); actorPick.value = null; actorChoice.value = null; search() }
function clearActor() { actorPick.value = null; actorChoice.value = null; filter.actor = ''; search() }
watch(actorPick, value => { if (!value) return; filter.actor = value.id; actorChoice.value = { kind: 'account', name: value.displayName, detail: value.email }; search() })
function page(n) { offset.value += n; reload() }
onMounted(async () => {
  if (application.tenant && namespaceCapability()?.permissions['members.read']) { try { members.value = (await identityAPI(tenantURL('/members?limit=100&offset=0'))).data } catch { members.value = [] } }
  reload()
})
</script>
<style scoped>
.identity-filter { display: flex; align-items: end; gap: .75rem 1rem; flex-wrap: wrap; margin-block-end: .75rem; }
.identity-filter .starter-control-label { flex: 1 1 11rem; min-inline-size: 0; }
.identity-filter .starter-native-field { inline-size: 100%; }
.identity-filter .identity-date { flex-basis: 13.5rem; }
.identity-filter-actions { display: flex; gap: .75rem; }
.identity-filter-actions .el-button, .identity-person-filter .el-button, .identity-pager .el-button { margin: 0; }
.identity-person-filter { margin-block-end: 1rem; }
.identity-person-filter summary { min-block-size: 44px; display: flex; align-items: center; cursor: pointer; color: var(--starter-accent); font-weight: 600; }
.identity-cell-title { display: block; }
.identity-cell-sub { display: block; color: var(--starter-muted); font-size: .8125rem; }
.identity-pager { display: flex; gap: .75rem; margin-block-start: 1rem; }
.identity-audit-fields { display: grid; grid-template-columns: minmax(5rem, 8rem) minmax(0, 1fr); gap: .75rem 1rem; margin: 0; }
.identity-audit-fields dt { color: var(--starter-muted); font-size: .875rem; }
.identity-audit-fields dd { margin: 0; overflow-wrap: anywhere; min-inline-size: 0; }
.identity-audit-fields code { color: var(--starter-muted); font-size: .8125rem; }
pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .8125rem; background: var(--starter-raised); padding: .5rem .75rem; border-radius: var(--starter-control-radius); }
@media (max-width: 30rem) { .identity-audit-fields { grid-template-columns: 1fr; gap: .125rem; } .identity-audit-fields dd { margin-block-end: .625rem; } }
</style>
