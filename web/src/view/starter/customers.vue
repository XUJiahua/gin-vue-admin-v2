<template>
  <PageContainer :notice="notice" :title="isDetail ? t('customers.detail') : t('nav.customers')">
    <template #actions>
        <IconAction :icon="Refresh" :label="t('common.refresh')" :disabled="!available || (loading)" @click="refresh" />
        <el-button type="primary" :disabled="!available || (loading || outcomeUnknown || !canCreate)" @click="create" :aria-label="t('customers.create')"><span class="customer-create-wide">{{ t('customers.create') }}</span><span class="customer-create-short" aria-hidden="true">{{ t('common.new') }}</span></el-button>
    </template>
    <Feedback v-if="error && !dialog" kind="error" :message="error"><template #actions><el-button :disabled="!available || loading" @click="refresh">{{ t('common.retry') }}</el-button></template></Feedback>
    <div v-if="outcomeUnknown && !dialog" role="alert" class="starter-panel"><p>{{ t('customers.unknown') }}</p><el-button @click="finishUnknown">{{ t('customers.unknownTitle') }}</el-button></div>
    <EmptyState v-if="!loading && !enabled" kind="disabled" :message="t('customers.disabled')" />
    <EmptyState v-else-if="!loading && !memberships.length" kind="forbidden" :message="t('customers.noAccess')" />
    <section v-else-if="isDetail">
      <RouterLink :to="listLocation">{{ t('customers.return') }}</RouterLink>
      <p v-if="loading">{{ t('customers.loading') }}</p>
      <div v-else-if="detail" class="starter-panel">
        <h2>{{ detail.name }}</h2>
        <dl class="customer-details">
          <dt>{{ t('customers.phone') }}</dt><dd>{{ detail.phone || t('common.notProvided') }}</dd>
          <dt>{{ t('common.id') }}</dt><dd><EntityId :value="detail.id" /></dd>
          <dt>{{ t('common.owner') }}</dt><dd><EntityId :value="detail.ownerId" /></dd>
          <dt>{{ t('common.version') }}</dt><dd>{{ formatNumber(detail.version, locale) }}</dd>
          <dt>{{ t('common.createdAt') }}</dt><dd><RecordTime :value="detail.createdAt" /></dd>
          <dt>{{ t('common.updatedAt') }}</dt><dd><RecordTime :value="detail.updatedAt" /></dd>
        </dl>
        <FormActions>
          <el-button v-if="canWrite(detail)" :disabled="!available || loading || outcomeUnknown" @click="edit(detail)">{{ t('common.edit') }}</el-button>
          <el-button v-if="canDelete(detail)" type="danger" :disabled="!available || loading || outcomeUnknown" @click="remove(detail)">{{ t('common.delete') }}</el-button>
        </FormActions>
      </div>
    </section>
    <section v-else>
      <ListToolbar v-if="canRead" :label="t('customers.search')">
        <el-form label-position="top" @submit.prevent="submitSearch">
          <div class="customer-search-main">
            <label class="customer-search-label" for="customer-search">{{ t('customers.search') }}</label><el-input class="starter-control" id="customer-search" v-model="searchText" type="search" aria-describedby="customer-search-help" :maxlength="200" />
            <el-button native-type="submit" :disabled="!available || loading">{{ t('common.search') }}</el-button>
            <el-button :disabled="!available || loading" @click="resetQuery">{{ t('common.reset') }}</el-button>
          </div>
          <details class="customer-query-options" :open="wideViewport">
            <summary>{{ t('customers.sortOptions') }}</summary>
            <p id="customer-search-help" class="customer-query-hint">{{ t('crud.searchHint') }}</p>
            <div class="toolbar">
              <el-form-item :label="t('common.sort')" for="customer-sort"><select id="customer-sort" class="starter-native-field" v-model="sortField"><option value="id">{{ t('common.id') }}</option><option value="name">{{ t('customers.name') }}</option><option value="updatedAt">{{ t('common.updatedAt') }}</option><option value="createdAt">{{ t('common.createdAt') }}</option></select></el-form-item>
              <el-form-item :label="t('common.direction')" for="customer-direction"><select id="customer-direction" class="starter-native-field" v-model="direction"><option value="asc">{{ t('common.ascending') }}</option><option value="desc">{{ t('common.descending') }}</option></select></el-form-item>
            </div>
          </details>
        </el-form>
      </ListToolbar>

      <el-alert v-if="!canRead" :title="t('customers.noRead')" type="info" :closable="false" />
      <p v-else-if="loading && !rows.length">{{ t('customers.loading') }}</p>
      <EmptyState v-else-if="!rows.length && !error" :kind="route.query.q ? 'no-results' : 'empty'" :message="route.query.q ? t('customers.noResults') : t('customers.empty')"><el-button v-if="route.query.q" @click="resetQuery">{{ t('common.reset') }}</el-button></EmptyState>
      <ul v-if="rows.length" class="customer-mobile-records">
        <li v-for="row in rows" :key="row.id" class="starter-panel">
          <h2><RouterLink v-if="validRecordId(row.id)" :to="{ name: 'StarterCustomerDetail', params: { id: row.id }, query: { ...route.query, tenant } }">{{ row.name || t('common.unnamed') }}</RouterLink><span v-else>{{ row.name || t('common.unnamed') }}</span></h2><div v-if="!validRecordId(row.id)"><p>{{ t('crud.invalidIdentifier') }}</p><EntityId :value="row.id" /></div>
          <p>{{ row.phone || t('common.notProvided') }}</p>
          <p class="customer-card-date"><RecordTime :value="row.updatedAt" /></p>
          <RowActions><el-button v-if="canWrite(row)" :disabled="!available || loading || outcomeUnknown" @click="edit(row)">{{ t('common.edit') }}</el-button><el-button v-if="canDelete(row)" type="danger" :disabled="!available || loading || outcomeUnknown" @click="remove(row)">{{ t('common.delete') }}</el-button></RowActions>
        </li>
      </ul>
      <div v-if="rows.length" class="starter-table-region customer-desktop-records" role="region" :aria-label="t('customers.table')" tabindex="0">
      <el-table style="min-inline-size: 940px" v-loading="loading" :data="rows" :empty-text="t('customers.empty')" :cell-style="{ padding: '.5rem 0' }">
        <el-table-column prop="name" :label="t('customers.name')" min-width="220" ><template #default="{ row }"><RouterLink v-if="validRecordId(row.id)" class="starter-record-name" :to="{ name: 'StarterCustomerDetail', params: { id: row.id }, query: { ...route.query, tenant } }">{{ row.name || t('common.unnamed') }}</RouterLink><span v-else>{{ row.name || t('common.unnamed') }}</span></template></el-table-column>
        <el-table-column prop="phone" :label="t('customers.phone')" min-width="200" />
        <el-table-column prop="updatedAt" :label="t('common.updatedAt')" min-width="220"><template #default="{ row }"><RecordTime :value="row.updatedAt" /></template></el-table-column>
        <el-table-column :label="t('common.id')" min-width="220"><template #default="{ row }"><EntityId :value="row.id" /></template></el-table-column>
        <el-table-column :label="t('common.actions')" width="180"><template #default="{ row }"><RowActions>
          <el-button link :disabled="!available || (loading || outcomeUnknown || !canWrite(row))" @click="edit(row)">{{ t('common.edit') }}</el-button>
          <el-button link type="danger" :disabled="!available || (loading || outcomeUnknown || !canDelete(row))" @click="remove(row)">{{ t('common.delete') }}</el-button>
        </RowActions></template></el-table-column>
      </el-table>
      </div>
      <div v-if="canRead" class="toolbar"><span role="status">{{ t('common.records', { range: rows.length ? `${offset + 1}–${offset + rows.length}` : '0' }) }}</span><el-button :disabled="!available || (loading || offset === 0)" @click="page(-20)">{{ t('common.previous') }}</el-button><el-button :disabled="!available || (loading || !hasMore || offset >= 100000)" @click="page(20)">{{ t('common.next') }}</el-button></div>
    </section>
    <el-dialog append-to-body align-center class="starter-application starter-form-dialog" width="min(40rem, calc(100vw - 2rem))" v-model="dialog" :title="editing ? t('customers.edit') : t('customers.create')" :close-on-click-modal="false" :show-close="!loading" :before-close="beforeEditorClose">
      <template #header="{ titleId, titleClass }"><div class="customer-dialog-heading"><h2 :id="titleId" :class="titleClass">{{ editing ? t('customers.edit') : t('customers.create') }}</h2><LanguagePicker /></div></template>
      <el-alert v-if="error && dialog" :title="error" type="error" :closable="false" />
      <div v-if="!available" class="starter-panel"><el-alert v-if="contextError" :title="contextError" type="error" :closable="false" /><el-button :disabled="loading" @click="recoverReading">{{ t('shell.refresh') }}</el-button></div>
      <div v-if="outcomeUnknown" class="starter-panel" role="alert">
        <p>{{ t('customers.unknown') }}</p>
        <el-button v-if="available" :disabled="loading" @click="recoverReading">{{ t('shell.refresh') }}</el-button>

        <el-button v-if="canRead" :disabled="!available || loading" @click="inspectUnknown">{{ t('customers.inspectUnknown') }}</el-button>
        <div v-if="unknownRows !== null">
          <p>{{ t('customers.unknownCheck') }}</p>
          <ul><li v-for="row in unknownRows" :key="row.id">{{ row.name }} · {{ row.phone }} · <EntityId :value="row.id" /></li></ul>
        </div>
      </div>
      <div v-if="conflict" class="starter-panel">
        <p>{{ t('customers.conflictHelp') }}</p>
        <el-button :disabled="!available || loading" @click="compareCurrent">{{ t('customers.compare') }}</el-button>
        <div v-if="comparison">
          <p>{{ t('customers.currentName', { name: comparison.name }) }}</p><p>{{ t('customers.currentPhone', { phone: comparison.phone || t('common.notProvided') }) }}</p>
          <el-button :disabled="!available || loading" @click="acceptComparison">{{ t('customers.acceptVersion') }}</el-button>
        </div>
      </div>
      <el-form label-position="top" :inert="!available" @submit.prevent="save">
        <el-form-item :label="t('customers.nameRequired')" for="customer-name" :error="fieldErrors.name ? t(fieldErrors.name) : ''">
          <p id="customer-name-help">{{ t('customers.nameHelp') }}</p>
          <el-input class="starter-control" id="customer-name" ref="nameInput" v-model="name" :aria-label="t('customers.name')" :aria-describedby="fieldErrors.name ? 'customer-name-help customer-name-error' : 'customer-name-help'" :aria-invalid="!!fieldErrors.name" :maxlength="400" :disabled="!available || loading" @input="fieldErrors.name = ''" />
          <template #error="{ error: message }"><p id="customer-name-error" role="alert">{{ message }}</p></template>
        </el-form-item>
        <el-form-item :label="t('customers.phone')" for="customer-phone" :error="fieldErrors.phone ? t(fieldErrors.phone) : ''">
          <p id="customer-phone-help">{{ t('customers.phoneHelp') }}</p>
          <el-input class="starter-control" id="customer-phone" ref="phoneInput" v-model="phone" :aria-label="t('customers.phone')" :aria-describedby="fieldErrors.phone ? 'customer-phone-help customer-phone-error' : 'customer-phone-help'" :aria-invalid="!!fieldErrors.phone" :maxlength="128" :disabled="!available || loading" @input="fieldErrors.phone = ''" />
          <template #error="{ error: message }"><p id="customer-phone-error" role="alert">{{ message }}</p></template>
        </el-form-item>
        <FormActions>
        <el-button :disabled="!available || (loading)" @click="closeEditor">{{ t('common.cancel') }}</el-button><el-button type="primary" native-type="submit" :disabled="!available || loading || conflict || outcomeUnknown">{{ t('common.save') }}</el-button>
        </FormActions>
      </el-form>
    </el-dialog>
  </PageContainer>
</template>
<script setup>
import { isUnknownMutation } from '@/starter/errors'
import { readPage, invalidResponse, validRecordId } from '@/starter/records'
import { refreshContext } from '@/starter/context'
import RowActions from '@/components/starter/RowActions.vue'
import { actionScope, canAct } from '@/starter/permissions'
import Feedback from '@/components/starter/Feedback.vue'
import EmptyState from '@/components/starter/EmptyState.vue'
import RecordTime from '@/components/starter/RecordTime.vue'
import LanguagePicker from '@/components/starter/LanguagePicker.vue'
import ListToolbar from '@/components/starter/ListToolbar.vue'
import FormActions from '@/components/starter/FormActions.vue'
import EntityId from '@/components/starter/EntityId.vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import IconAction from '@/components/starter/IconAction.vue'
import { Refresh } from '@element-plus/icons-vue'
import { useModalPause } from '@/starter/presentation'
import { usePageContext, confirmAction, useDirty, usePageLoader, errorText } from '@/starter/page'
const { memberships, tenant, capabilities, available, contextError } = usePageContext()

import { computed, nextTick, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useWideViewport } from '@/starter/viewport'
import { locale, t } from '@/starter/locale'
import { formatNumber } from '@/starter/format'
import { readListQuery } from '@/starter/list-query'
import { getCustomer, listCustomers, createCustomer, updateCustomer, deleteCustomer } from '@/api/starter/customers'
const route = useRoute(), router = useRouter()
const wideViewport = useWideViewport()
const isDetail = computed(() => !!route.params.id)
const listLocation = computed(() => ({ name: 'StarterCustomers', query: { ...route.query, tenant: tenant.value } }))
const detail = ref(null), hasMore = ref(false)
const conflict = ref(false), comparison = ref(null), outcomeUnknown = ref(false), unknownRows = ref(null)
const fieldErrors = ref({}), nameInput = ref(null), phoneInput = ref(null)
const searchText = ref(''), sortField = ref('id'), direction = ref('asc')
const succeeded = ref(false), resultId = ref('')
const notice = computed(() => succeeded.value ? t('common.success') + (resultId.value ? ' ' + t('common.id') + ': ' + resultId.value : '') : '')
const failure = shallowRef(null)
const error = computed(() => { if (!failure.value) return ''; const { err, read } = failure.value; return err.stale ? '' : err.queryInvalid ? t('error.invalidQuery') : err.invalidResponse ? t('error.invalidResponse') : read && !err.response ? t('common.readFailed') : errorText(err) })
const rows = ref([]), enabled = computed(() => capabilities.value.customers)
const loading = ref(false), offset = ref(0), dialog = ref(false), name = ref(''), phone = ref(''), editing = ref(null)
useModalPause(dialog)
useDirty(() => dialog.value && (name.value !== (editing.value?.name || '') || phone.value !== (editing.value?.phone || '')))
let targetTenant = '', requestId = 0
const canRead = computed(() => actionScope('customers', 'read') !== 'none')
const canCreate = computed(() => canAct('customers', 'create'))
const canWrite = (row) => validRecordId(row.id) && canAct('customers', 'update', row)
const canDelete = (row) => validRecordId(row.id) && canAct('customers', 'delete', row)
function customerRecord(row) {
  if (!row || typeof row.id !== 'string' || typeof row.name !== 'string' || typeof row.phone !== 'string' || typeof row.ownerId !== 'string' || typeof row.tenantId !== 'string' || !Number.isSafeInteger(row.version) || row.version < 1) throw invalidResponse()
  return row
}
async function load() {
  const current = ++requestId
  if (!available.value || !tenant.value || !canRead.value) return
  loading.value = true; failure.value = null; detail.value = null
  rows.value = []; hasMore.value = false
  try {
    const state = readListQuery(route.query, ['id', 'name', 'createdAt', 'updatedAt'])
    const query = state.query
    offset.value = state.offset
    searchText.value = query.q; sortField.value = query.sort; direction.value = query.direction
    const response = isDetail.value ? await getCustomer(tenant.value, route.params.id) : await listCustomers(tenant.value, offset.value, query)
    if (current === requestId) {
      if (isDetail.value) detail.value = customerRecord(response.data)
      else { const page = readPage(response, { offset: offset.value }); rows.value = page.rows.map(customerRecord); hasMore.value = page.hasMore }
    }
  }
  catch (err) { if (current === requestId) failure.value = { err, read: true } }
  finally { if (current === requestId) loading.value = false }
}
async function refresh() { await load() }
function page(delta) { return router.push({ query: { ...route.query, offset: Math.max(0, Math.min(100000, offset.value + delta)) } }) }
function submitSearch() { return router.push({ query: { tenant: tenant.value, q: searchText.value.trim(), sort: sortField.value, direction: direction.value, offset: 0 } }) }
function resetQuery() { return router.push({ query: { tenant: tenant.value } }) }
function create() { if (outcomeUnknown.value || loading.value || !available.value) return; editing.value = null; targetTenant = tenant.value; name.value = ''; phone.value = ''; failure.value = null; fieldErrors.value = {}; conflict.value = false; comparison.value = null; outcomeUnknown.value = false; unknownRows.value = null; dialog.value = true }
function edit(row) { if (outcomeUnknown.value || loading.value || !available.value || !validRecordId(row.id)) return; editing.value = { ...row }; targetTenant = tenant.value; name.value = row.name; phone.value = row.phone; failure.value = null; fieldErrors.value = {}; conflict.value = false; comparison.value = null; outcomeUnknown.value = false; unknownRows.value = null; dialog.value = true }
async function mutate(run, target, { reload = true } = {}) {
  if (outcomeUnknown.value) return false
  succeeded.value = false
  loading.value = true; failure.value = null
  try { const result = await run(); succeeded.value = true; resultId.value = result?.data?.id || ''; dialog.value = false; if (reload && tenant.value === target) await load(); return true }
  catch (err) {
    failure.value = { err, read: false }
    if (isUnknownMutation(err)) outcomeUnknown.value = true
    conflict.value = err.response?.status === 409
    comparison.value = null
    const field = err.response?.data?.error?.field
    if (field === 'name' || field === 'phone') { fieldErrors.value[field] = field === 'name' ? 'customers.nameError' : 'customers.phoneError'; await focusField(field) }
    return false
  } finally { loading.value = false }
}
async function save() {
  succeeded.value = false
  if (conflict.value || outcomeUnknown.value || loading.value || !available.value) return
  const target = targetTenant, row = editing.value, nextName = name.value.trim(), nextPhone = phone.value.trim()
  fieldErrors.value = {}
  if (!nextName || [...nextName].length > 200 || /[\p{Cc}]/u.test(nextName)) fieldErrors.value.name = 'customers.nameError'
  if ([...nextPhone].length > 64 || /[\p{Cc}]/u.test(nextPhone)) fieldErrors.value.phone = 'customers.phoneError'
  const invalid = Object.keys(fieldErrors.value)[0]
  if (invalid) { await focusField(invalid); return }
  await mutate(() => row ? updateCustomer(target, row, nextName, nextPhone) : createCustomer(target, nextName, nextPhone), target)
}
async function beforeEditorClose(done) { await closeEditor(); if (!dialog.value) done() }
async function closeEditor() {
  if (outcomeUnknown.value) {
    try { await confirmAction(t('customers.closeUnknown'), t('customers.unknownTitle')) } catch { return }
  }
  outcomeUnknown.value = false; unknownRows.value = null; dialog.value = false
}
async function finishUnknown() {
  try { await confirmAction(t('customers.closeUnknown'), t('customers.unknownTitle')); outcomeUnknown.value = false; unknownRows.value = null } catch { /* Preserve the lock until explicit confirmation. */ }
}
async function recoverReading() {
  try { await refreshContext() } catch (err) { failure.value = { err, read: true } }
}
async function inspectUnknown() {
  if (!canRead.value || !available.value || loading.value) return
  loading.value = true
  try {
    // A read helps a human check the result; it never decides that a write succeeded.
    unknownRows.value = readPage(await listCustomers(targetTenant, 0, { q: [...name.value.trim()].slice(0,100).join(''), sort: 'createdAt', direction: 'desc' })).rows.map(customerRecord)
  } catch (err) { failure.value = { err, read: true } }
  finally { loading.value = false }
}
async function compareCurrent() {
  if (!editing.value || !available.value || loading.value) return
  loading.value = true
  try { comparison.value = customerRecord((await getCustomer(targetTenant, editing.value.id)).data) }
  catch (err) { failure.value = { err, read: true } }
  finally { loading.value = false }
}
function acceptComparison() {
  if (!comparison.value) return
  editing.value = { ...comparison.value }; comparison.value = null; conflict.value = false; failure.value = null
}
async function focusField(field) { await nextTick(); (field === 'name' ? nameInput : phoneInput).value?.focus() }
async function remove(row) {
  const target = tenant.value
  try { await confirmAction(t('customers.deleteConfirm', { name: row.name }), t('customers.deleteTitle')); const fromDetail = isDetail.value; const saved = await mutate(() => deleteCustomer(target, row), target, { reload: !fromDetail }); if (saved && fromDetail && tenant.value === target) await router.push(listLocation.value) }
  catch (err) { if (err !== 'cancel' && err !== 'close') failure.value = { err, read: false } }
}
usePageLoader(load)
watch(() => route.fullPath, refresh)
onMounted(refresh)
</script>
<style scoped>

.customer-dialog-heading { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; padding-inline-end: 2rem; }
.customer-dialog-heading h2 { margin: 0; font-size: 1.125rem; }
.customer-details { display: grid; gap: .5rem 1rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); }
.customer-details dt { font-weight: 600; }
.customer-details dd { margin: 0; overflow-wrap: anywhere; }
 .customer-search-main { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: end; gap: .5rem; max-inline-size: 42rem; }
.customer-search-label { grid-column: 1 / -1; }
.customer-create-short { display: none; }
.customer-query-options { margin-block-start: .5rem; }
.customer-query-hint { color: var(--starter-muted); margin-block: .5rem; }
.customer-query-options > summary { min-block-size: max(44px, 2.75rem); padding-block: .625rem; box-sizing: border-box; cursor: pointer; }
.customer-query-options .el-form-item { margin: 0; }
.customer-mobile-records { display: none; padding: 0; list-style: none; }
@media (max-width: 50rem) {
  .customer-desktop-records, .customer-create-wide { display: none; }
  .customer-create-short { display: inline; }
  .customer-mobile-records { display: grid; gap: .75rem; }
  .customer-mobile-records .starter-panel { padding: 1rem; }
  .customer-mobile-records h2 { margin: 0; font-size: 1rem; }
  .customer-mobile-records p { margin-block: .5rem; }
  .customer-card-date { color: var(--starter-muted); }
}
@media (min-width: 50rem) { .customer-query-options > summary { display: none; } }
</style>
