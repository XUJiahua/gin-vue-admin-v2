<template>
  <PageContainer :notice="notice" :title="isDetail ? '客户详情' : '客户管理'">
    <template #actions>
        <IconAction :icon="Refresh" label="刷新数据" :disabled="!available || (loading)" @click="refresh" />
        <el-button type="primary" :disabled="!available || (loading || !canCreate)" @click="create">新建客户</el-button>
    </template>
    <el-alert v-if="error && !dialog" :title="error" type="error" :closable="false" />
    <el-empty v-if="!loading && !enabled" description="客户管理尚未启用。" />
    <el-empty v-else-if="!loading && !memberships.length" description="你还没有客户访问权限，请联系管理员。" />
    <section v-else-if="isDetail">
      <RouterLink :to="listLocation">返回客户列表</RouterLink>
      <p v-if="loading">正在加载客户…</p>
      <div v-else-if="detail" class="starter-panel">
        <h2>{{ detail.name }}</h2>
        <dl class="customer-details">
          <dt>联系方式</dt><dd>{{ detail.phone || '未提供' }}</dd>
          <dt>完整标识</dt><dd><EntityId :value="detail.id" /></dd>
          <dt>所有者标识</dt><dd><EntityId :value="detail.ownerId" /></dd>
          <dt>版本</dt><dd>{{ detail.version }}</dd>
          <dt>创建时间</dt><dd><time :datetime="detail.createdAt">{{ detail.createdAt }}</time></dd>
          <dt>更新时间</dt><dd><time :datetime="detail.updatedAt">{{ detail.updatedAt }}</time></dd>
        </dl>
        <FormActions>
          <el-button v-if="canWrite(detail)" :disabled="!available || loading" @click="edit(detail)">编辑</el-button>
          <el-button v-if="canDelete(detail)" type="danger" :disabled="!available || loading" @click="remove(detail)">删除</el-button>
        </FormActions>
      </div>
    </section>
    <section v-else>
      <search v-if="canRead">
        <el-form label-position="top" @submit.prevent="search">
          <div class="toolbar">
            <el-form-item label="查找客户名称" for="customer-search"><el-input id="customer-search" v-model="searchText" type="search" :maxlength="100" /></el-form-item>
            <el-form-item label="排序" for="customer-sort"><el-select id="customer-sort" v-model="sortField"><el-option label="标识" value="id" /><el-option label="客户名称" value="name" /><el-option label="更新时间" value="updatedAt" /><el-option label="创建时间" value="createdAt" /></el-select></el-form-item>
            <el-form-item label="方向" for="customer-direction"><el-select id="customer-direction" v-model="direction"><el-option label="升序" value="asc" /><el-option label="降序" value="desc" /></el-select></el-form-item>
            <el-button native-type="submit" :disabled="!available || loading">查找</el-button>
            <el-button :disabled="!available || loading" @click="resetQuery">重置</el-button>
          </div>
        </el-form>
      </search>

      <el-alert v-if="!canRead" title="当前授权不允许读取客户列表。" type="info" :closable="false" />
      <p v-else-if="loading && !rows.length">正在加载客户…</p>
      <el-empty v-else-if="!rows.length && !error" :description="route.query.q ? '没有匹配的客户，请调整查询条件。' : '暂无可访问的客户'" />
      <div v-else-if="rows.length" class="starter-table-region" role="region" aria-label="客户列表，可横向滚动" tabindex="0">
      <el-table style="min-inline-size: 940px" v-loading="loading" :data="rows" empty-text="暂无可访问的客户" :cell-style="{ padding: '1rem 0' }">
        <el-table-column prop="name" label="客户名称" min-width="220" ><template #default="{ row }"><RouterLink class="starter-record-name" :to="{ name: 'StarterCustomerDetail', params: { id: row.id }, query: route.query }">{{ row.name || '未命名记录' }}</RouterLink></template></el-table-column>
        <el-table-column prop="phone" label="联系方式" min-width="200" />
        <el-table-column prop="updatedAt" label="更新时间" min-width="220" />
        <el-table-column label="完整标识" min-width="220"><template #default="{ row }"><EntityId :value="row.id" /></template></el-table-column>
        <el-table-column label="操作" width="180"><template #default="{ row }">
          <el-button link :disabled="!available || (loading || !canWrite(row))" @click="edit(row)">编辑</el-button>
          <el-button link type="danger" :disabled="!available || (loading || !canDelete(row))" @click="remove(row)">删除</el-button>
        </template></el-table-column>
      </el-table>
      </div>
      <div v-if="canRead" class="toolbar"><span role="status">{{ rows.length ? `${offset + 1}–${offset + rows.length}` : '0' }} 条</span><el-button :disabled="!available || (loading || offset === 0)" @click="page(-20)">上一页</el-button><el-button :disabled="!available || (loading || !hasMore || offset >= 100000)" @click="page(20)">下一页</el-button></div>
    </section>
    <el-dialog align-center class="starter-form-dialog" width="min(40rem, calc(100vw - 2rem))" v-model="dialog" :title="editing ? '编辑客户' : '新建客户'" :close-on-click-modal="false" :show-close="!loading">
      <el-alert v-if="error && dialog" :title="error" type="error" :closable="false" />
      <div v-if="conflict" class="starter-panel">
        <p>输入已保留。请先查看当前记录，再决定是否以当前版本保存你的修改。</p>
        <el-button :disabled="!available || loading" @click="compareCurrent">读取当前记录用于对照</el-button>
        <div v-if="comparison">
          <p>当前名称：{{ comparison.name }}</p><p>当前联系方式：{{ comparison.phone || '未提供' }}</p>
          <el-button :disabled="!available || loading" @click="acceptComparison">采用此版本，保留我的输入</el-button>
        </div>
      </div>
      <el-form label-position="top" :inert="!available" @submit.prevent="save">
        <el-form-item label="客户名称（必填）" for="customer-name" :error="fieldErrors.name">
          <p id="customer-name-help">1–200 字符，不含控制字符。</p>
          <el-input id="customer-name" ref="nameInput" v-model="name" aria-label="客户名称" :aria-describedby="fieldErrors.name ? 'customer-name-help customer-name-error' : 'customer-name-help'" :aria-invalid="!!fieldErrors.name" :maxlength="200" :disabled="!available || loading" @input="fieldErrors.name = ''" />
          <template #error="{ error: message }"><p id="customer-name-error" role="alert">{{ message }}</p></template>
        </el-form-item>
        <el-form-item label="联系方式" for="customer-phone" :error="fieldErrors.phone">
          <p id="customer-phone-help">选填，最多 64 字符。</p>
          <el-input id="customer-phone" ref="phoneInput" v-model="phone" aria-label="联系方式" :aria-describedby="fieldErrors.phone ? 'customer-phone-help customer-phone-error' : 'customer-phone-help'" :aria-invalid="!!fieldErrors.phone" :maxlength="64" :disabled="!available || loading" @input="fieldErrors.phone = ''" />
          <template #error="{ error: message }"><p id="customer-phone-error" role="alert">{{ message }}</p></template>
        </el-form-item>
        <FormActions>
        <el-button :disabled="!available || (loading)" @click="dialog = false">取消</el-button><el-button type="primary" native-type="submit" :disabled="!available || loading || conflict">保存</el-button>
        </FormActions>
      </el-form>
    </el-dialog>
  </PageContainer>
</template>
<script setup>
import { actionScope, canAct } from '@/starter/permissions'
import FormActions from '@/components/starter/FormActions.vue'
import EntityId from '@/components/starter/EntityId.vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import IconAction from '@/components/starter/IconAction.vue'
import { Refresh } from '@element-plus/icons-vue'
import { useModalPause } from '@/starter/presentation'
import { usePageContext, confirmAction, useDirty, usePageLoader, errorText } from '@/starter/page'
const { memberships, tenant, capabilities, available } = usePageContext()

import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { readListQuery } from '@/starter/list-query'
import { getCustomer, listCustomers, createCustomer, updateCustomer, deleteCustomer } from '@/api/starter/customers'
const route = useRoute(), router = useRouter()
const isDetail = computed(() => !!route.params.id)
const listLocation = computed(() => ({ name: 'StarterCustomers', query: route.query }))
const detail = ref(null), hasMore = ref(false)
const conflict = ref(false), comparison = ref(null)
const fieldErrors = ref({}), nameInput = ref(null), phoneInput = ref(null)
const searchText = ref(''), sortField = ref('id'), direction = ref('asc')
const notice = ref('')
const rows = ref([]), enabled = computed(() => capabilities.value.customers)
const loading = ref(false), error = ref(''), offset = ref(0), dialog = ref(false), name = ref(''), phone = ref(''), editing = ref(null)
useModalPause(dialog)
useDirty(() => dialog.value && (name.value !== (editing.value?.name || '') || phone.value !== (editing.value?.phone || '')))
let targetTenant = '', requestId = 0
const canRead = computed(() => actionScope('customers', 'read') !== 'none')
const canCreate = computed(() => canAct('customers', 'create'))
const canWrite = (row) => canAct('customers', 'update', row)
const canDelete = (row) => canAct('customers', 'delete', row)
async function load() {
  const current = ++requestId
  if (!available.value || !tenant.value || !canRead.value) return
  loading.value = true; error.value = ''; detail.value = null
  try {
    const state = readListQuery(route.query, ['id', 'name', 'createdAt', 'updatedAt'])
    const query = state.query
    offset.value = state.offset
    searchText.value = query.q; sortField.value = query.sort; direction.value = query.direction
    const response = isDetail.value ? await getCustomer(tenant.value, route.params.id) : await listCustomers(tenant.value, offset.value, query)
    if (current === requestId) {
      if (isDetail.value) detail.value = response.data
      else { rows.value = response.data || []; hasMore.value = response.meta?.hasMore === true }
    }
  }
  catch (err) { if (current === requestId) error.value = err.stale ? '' : err.queryInvalid ? err.message : !err.response ? '读取失败，请检查连接后重试。' : errorText(err) }
  finally { if (current === requestId) loading.value = false }
}
async function refresh() { await load() }
function page(delta) { return router.push({ query: { ...route.query, offset: offset.value + delta } }) }
function search() { return router.push({ query: { tenant: tenant.value, q: searchText.value.trim(), sort: sortField.value, direction: direction.value, offset: 0 } }) }
function resetQuery() { return router.push({ query: { tenant: tenant.value } }) }
function create() { editing.value = null; targetTenant = tenant.value; name.value = ''; phone.value = ''; error.value = ''; fieldErrors.value = {}; conflict.value = false; comparison.value = null; dialog.value = true }
function edit(row) { editing.value = { ...row }; targetTenant = tenant.value; name.value = row.name; phone.value = row.phone; error.value = ''; fieldErrors.value = {}; conflict.value = false; comparison.value = null; dialog.value = true }
async function mutate(run, target, { reload = true } = {}) {
  notice.value = ''
  loading.value = true; error.value = ''
  try { const result = await run(); notice.value = '操作成功。' + (result?.data?.id ? ' 标识：' + result.data.id : ''); dialog.value = false; if (reload && tenant.value === target) await load(); return true }
  catch (err) {
    error.value = errorText(err)
    conflict.value = err.response?.status === 409
    comparison.value = null
    const field = err.response?.data?.error?.field
    if (field === 'name' || field === 'phone') { fieldErrors.value[field] = field === 'name' ? '请输入 1–200 字符的客户名称。' : '联系方式不能超过 64 字符或包含控制字符。'; await focusField(field) }
    return false
  } finally { loading.value = false }
}
async function save() {
  notice.value = ''
  if (conflict.value) return
  const target = targetTenant, row = editing.value, nextName = name.value.trim(), nextPhone = phone.value.trim()
  fieldErrors.value = {}
  if (!nextName || [...nextName].length > 200 || /[\p{Cc}]/u.test(nextName)) fieldErrors.value.name = '请输入 1–200 字符的客户名称。'
  if ([...nextPhone].length > 64 || /[\p{Cc}]/u.test(nextPhone)) fieldErrors.value.phone = '联系方式不能超过 64 字符或包含控制字符。'
  const invalid = Object.keys(fieldErrors.value)[0]
  if (invalid) { await focusField(invalid); return }
  await mutate(() => row ? updateCustomer(target, row, nextName, nextPhone) : createCustomer(target, nextName, nextPhone), target)
}
async function compareCurrent() {
  if (!editing.value || !available.value || loading.value) return
  loading.value = true
  try { comparison.value = (await getCustomer(targetTenant, editing.value.id)).data }
  catch (err) { error.value = errorText(err) }
  finally { loading.value = false }
}
function acceptComparison() {
  if (!comparison.value) return
  editing.value = { ...comparison.value }; comparison.value = null; conflict.value = false; error.value = ''
}
async function focusField(field) { await nextTick(); (field === 'name' ? nameInput : phoneInput).value?.focus() }
async function remove(row) {
  const target = tenant.value
  try { await confirmAction(`确认删除客户“${row.name}”？`, '删除客户'); const fromDetail = isDetail.value; const saved = await mutate(() => deleteCustomer(target, row), target, { reload: !fromDetail }); if (saved && fromDetail && tenant.value === target) await router.push(listLocation.value) }
  catch (err) { if (err !== 'cancel' && err !== 'close') error.value = errorText(err) }
}
usePageLoader(load)
watch(() => route.fullPath, refresh)
onMounted(refresh)
</script>
<style scoped>

.el-select { width: min(14rem, 100%); }
.customer-details { display: grid; gap: .5rem 1rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); }
.customer-details dt { font-weight: 600; }
.customer-details dd { margin: 0; overflow-wrap: anywhere; }
</style>
