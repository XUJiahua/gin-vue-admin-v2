<!-- Built-in product view follows the shared static module pattern; dedicated service and storage remain authoritative. -->
<template>
  <PageContainer :notice="notice" :title="t(isDetail ? 'crud.detail' : 'crud.title', { module: moduleLabel })">
    <template #actions>
      <IconAction :icon="Refresh" :label="t('common.refresh')" :disabled="!available || loading" @click="load" />
      <el-button type="primary" :disabled="!available || loading || outcomeUnknown || !canCreate" @click="open()">{{ t('crud.create', { module: moduleLabel }) }}</el-button>
    </template>
    <Feedback v-if="error && !dialog" kind="error" :message="error"><template #actions><el-button :disabled="!available || loading" @click="load">{{ t('common.retry') }}</el-button><el-button v-if="hasFilters || failure?.err?.queryInvalid" :disabled="loading" @click="resetQuery">{{ t('common.reset') }}</el-button></template></Feedback>
    <Feedback v-if="outcomeUnknown && !dialog" kind="error" :message="t('crud.unknown')"><template #actions><el-button @click="finishUnknown">{{ t('crud.finishUnknown') }}</el-button></template></Feedback>
    <EmptyState v-if="!memberships.length" kind="forbidden" />
    <section v-else-if="isDetail">
      <RouterLink :to="listLocation">{{ t('crud.return', { module: moduleLabel }) }}</RouterLink>
      <p v-if="loading">{{ t('crud.loading', { module: moduleLabel }) }}</p>
      <div v-else-if="detail" class="starter-detail-grid">
        <section class="starter-panel"><h2>{{ groupLabel('details') }}</h2><dl>
          <dt>{{ fieldLabel('title') }}</dt><dd>{{ valueText('title', detail.title) }}</dd>
        </dl></section>
        <section class="starter-panel"><h2>{{ t('crud.recordInfo') }}</h2><dl>
          <dt>{{ t('common.id') }}</dt><dd><EntityId :value="detail.id" /></dd>
          <dt>{{ t('common.owner') }}</dt><dd><EntityId :value="detail.ownerId" /></dd>
          <dt>{{ t('common.version') }}</dt><dd>{{ formatNumber(detail.version, locale) }}</dd>
          <dt>{{ t('common.createdAt') }}</dt><dd><RecordTime :value="detail.createdAt" /></dd>
          <dt>{{ t('common.updatedAt') }}</dt><dd><RecordTime :value="detail.updatedAt" /></dd>
        </dl><FormActions><el-button v-if="canWrite(detail)" :disabled="!available || loading || outcomeUnknown" @click="open(detail)">{{ t('common.edit') }}</el-button><el-button v-if="canDelete(detail)" type="danger" :disabled="!available || loading || outcomeUnknown" @click="destroy(detail)">{{ t('common.delete') }}</el-button></FormActions></section>
      </div>
    </section>
    <section v-else>
      <ListToolbar v-if="canRead" :label="t('crud.search', { module: moduleLabel })">
        <el-form label-position="top" @submit.prevent="submitSearch">
          <div class="starter-generated-search"><label :for="fieldId('query')">{{ t('crud.search', { module: moduleLabel }) }}</label><el-input class="starter-control" :id="fieldId('query')" v-model="searchText" type="search" :aria-describedby="fieldId('query-help')" :maxlength="200" /><el-button native-type="submit" :disabled="!available || loading">{{ t('common.search') }}</el-button><el-button :disabled="!available || loading" @click="resetQuery">{{ t('common.reset') }}</el-button></div>
          <details class="starter-generated-options" :open="wideViewport"><summary>{{ t('crud.queryOptions') }}</summary><p :id="fieldId('query-help')">{{ t('crud.searchHint') }}</p><div class="toolbar">
            <el-form-item :label="t('common.sort')" :for="fieldId('sort')"><select class="starter-native-field" :id="fieldId('sort')" v-model="sortField"><option value="id">{{ sortLabel('id') }}</option><option value="title">{{ sortLabel('title') }}</option><option value="createdAt">{{ sortLabel('createdAt') }}</option><option value="updatedAt">{{ sortLabel('updatedAt') }}</option></select></el-form-item>
            <el-form-item :label="t('common.direction')" :for="fieldId('direction')"><select class="starter-native-field" :id="fieldId('direction')" v-model="direction"><option value="asc">{{ t('common.ascending') }}</option><option value="desc">{{ t('common.descending') }}</option></select></el-form-item>
            <el-button native-type="submit" :disabled="!available || loading">{{ t('crud.applyQuery') }}</el-button>
          </div></details>
        </el-form>
      </ListToolbar>
      <Feedback v-if="!canRead" kind="info" :message="t('crud.noRead', { module: moduleLabel })" />
      <p v-else-if="loading && !rows.length">{{ t('crud.loading', { module: moduleLabel }) }}</p>
      <EmptyState v-else-if="!rows.length && !error" :kind="hasFilters ? 'no-results' : 'empty'"><el-button v-if="hasFilters" @click="resetQuery">{{ t('common.reset') }}</el-button></EmptyState>
      <ul v-if="rows.length" class="starter-generated-cards"><li v-for="row in rows" :key="row.id" class="starter-panel">
        <h2><RouterLink v-if="validRecordId(row.id)" :to="detailLocation(row)">{{ row.title || t('common.unnamed') }}</RouterLink><span v-else>{{ row.title || t('common.unnamed') }}</span></h2><div v-if="!validRecordId(row.id)"><p>{{ t('crud.invalidIdentifier') }}</p><EntityId :value="row.id" /></div>
        <RecordTime :value="row.updatedAt" /><RowActions><el-button v-if="canWrite(row)" :disabled="!available || loading || outcomeUnknown" @click="open(row)">{{ t('common.edit') }}</el-button><el-button v-if="canDelete(row)" type="danger" :disabled="!available || loading || outcomeUnknown" @click="destroy(row)">{{ t('common.delete') }}</el-button></RowActions>
      </li></ul>
      <div v-if="rows.length" class="starter-table-region starter-generated-desktop" role="region" :aria-label="t('crud.table', { module: moduleLabel })" tabindex="0">
        <el-table :data="rows" v-loading="loading" style="min-inline-size: 540px" :cell-style="{ padding: '.5rem 0' }">
          <el-table-column prop="title" :label="fieldLabel('title')" min-width="200"><template #default="{ row }"><RouterLink v-if="validRecordId(row.id)" class="starter-record-name" :to="detailLocation(row)">{{ row.title || t('common.unnamed') }}</RouterLink><span v-else>{{ row.title || t('common.unnamed') }}</span></template></el-table-column>
          <el-table-column :label="t('common.updatedAt')" min-width="220"><template #default="{ row }"><RecordTime :value="row.updatedAt" /></template></el-table-column>
          <el-table-column :label="t('common.id')" min-width="200"><template #default="{ row }"><EntityId :value="row.id" /></template></el-table-column>
          <el-table-column :label="t('common.actions')" width="180"><template #default="{ row }"><RowActions><el-button link :disabled="!available || loading || outcomeUnknown || !canWrite(row)" @click="open(row)">{{ t('common.edit') }}</el-button><el-button link type="danger" :disabled="!available || loading || outcomeUnknown || !canDelete(row)" @click="destroy(row)">{{ t('common.delete') }}</el-button></RowActions></template></el-table-column>
        </el-table>
      </div>
      <div v-if="canRead" class="toolbar"><span role="status">{{ t('common.records', { range: rows.length ? `${offset + 1}–${offset + rows.length}` : '0' }) }}</span><el-button :disabled="!available || loading || offset === 0" @click="page(-20)">{{ t('common.previous') }}</el-button><el-button :disabled="!available || loading || !hasMore || offset >= 100000" @click="page(20)">{{ t('common.next') }}</el-button></div>
    </section>
    <el-dialog append-to-body align-center class="starter-application starter-form-dialog" v-model="dialog" :title="t(editing ? 'crud.edit' : 'crud.create', { module: moduleLabel })" width="min(40rem, calc(100vw - 2rem))" :close-on-click-modal="false" :show-close="!loading" :before-close="beforeClose">
      <template #header="{ titleId, titleClass }"><div class="starter-generated-dialog-heading"><h2 :id="titleId" :class="titleClass">{{ t(editing ? 'crud.edit' : 'crud.create', { module: moduleLabel }) }}</h2><LanguagePicker /></div></template>
      <Feedback v-if="error" kind="error" :message="error" />
      <div v-if="!available" class="starter-panel"><Feedback v-if="contextError" kind="error" :message="contextError" /><el-button :disabled="loading" @click="recoverReading">{{ t('shell.refresh') }}</el-button></div>
      <div v-if="outcomeUnknown" class="starter-panel"><p>{{ t('crud.unknown') }}</p><el-button v-if="available" :disabled="loading" @click="recoverReading">{{ t('shell.refresh') }}</el-button><el-button v-if="canRead" :disabled="!available || loading" @click="inspectUnknown">{{ t('crud.inspectUnknown') }}</el-button><div v-if="unknownRows !== null"><p>{{ t('crud.unknownCheck') }}</p><ul><li v-for="row in unknownRows" :key="row.id"><EntityId :value="row.id" />{{ row.title }}</li></ul></div></div>
      <div v-if="conflict" class="starter-panel"><p>{{ t('crud.conflictHelp') }}</p><el-button :disabled="!available || loading" @click="compareCurrent">{{ t('crud.compare') }}</el-button><div v-if="comparison"><dl><dt>{{ fieldLabel('title') }}</dt><dd>{{ valueText('title', comparison.title) }}</dd></dl><el-button :disabled="!available || loading" @click="acceptComparison">{{ t('crud.acceptVersion') }}</el-button></div></div>
      <el-form :inert="!available" label-position="top" @submit.prevent="save">
        <fieldset class="starter-generated-group"><legend>{{ groupLabel('details') }}</legend>
          <el-form-item :label="fieldLabel('title')" :for="fieldId('title')" :error="fieldErrors.title ? fieldError('title') : ''">
            <p :id="helpId('title')">{{ fieldHelp('title') }}</p>
            <el-input class="starter-control" :ref="el => fieldRefs.title = el" :id="fieldId('title')" v-model="form.title" :aria-label="fieldLabel('title')" :aria-describedby="descriptionId('title')" :aria-invalid="!!fieldErrors.title" :maxlength="200 * 2" :disabled="!available || loading" @input="clearError('title')" />
            <template #error="{ error: message }"><p :id="errorId('title')" role="alert">{{ message }}</p></template>
          </el-form-item>
        </fieldset>
        <FormActions><el-button :disabled="loading" @click="closeEditor">{{ t('common.cancel') }}</el-button><el-button type="primary" native-type="submit" :disabled="!available || loading || conflict || outcomeUnknown">{{ t('common.save') }}</el-button></FormActions>
      </el-form>
    </el-dialog>
  </PageContainer>
</template>
<script setup>
import { computed, nextTick, onMounted, ref, shallowRef, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Refresh } from '@element-plus/icons-vue'
import { actionScope, canAct } from '@/starter/permissions'
import { isUnknownMutation } from '@/starter/errors'
import { readPage, invalidResponse, validRecordId } from '@/starter/records'
import { refreshContext } from '@/starter/context'
import { usePageContext, confirmAction, useDirty, usePageLoader, errorText } from '@/starter/page'
import { useModalPause } from '@/starter/presentation'
import { useWideViewport } from '@/starter/viewport'
import { locale, t } from '@/starter/locale'
import { formatNumber } from '@/starter/format'
import { readListQuery } from '@/starter/list-query'
import * as api from '@/api/starter/projects'
import PageContainer from '@/components/starter/PageContainer.vue'
import IconAction from '@/components/starter/IconAction.vue'
import EntityId from '@/components/starter/EntityId.vue'
import RecordTime from '@/components/starter/RecordTime.vue'

import LanguagePicker from '@/components/starter/LanguagePicker.vue'
import FormActions from '@/components/starter/FormActions.vue'
import RowActions from '@/components/starter/RowActions.vue'
import ListToolbar from '@/components/starter/ListToolbar.vue'
import Feedback from '@/components/starter/Feedback.vue'
import EmptyState from '@/components/starter/EmptyState.vue'
const { memberships, tenant, available, contextError } = usePageContext()
const route = useRoute(), router = useRouter(), wideViewport = useWideViewport()
// Only translated text resources are emitted as data; DTO and UI structure are compiled below.
const moduleLocales = {"en-US":{"label":"Projects","fields":{"title":{"label":"Project name","help":"Enter a clear name so people can find this record."}},"groups":{"details":"Details"}},"zh-CN":{"label":"项目","fields":{"title":{"label":"项目名称","help":"填写清晰的业务名称，便于查找。"}},"groups":{"details":"基本信息"}}}
const moduleLabel = computed(() => moduleLocales[locale.value].label)
const fieldLabel = field => moduleLocales[locale.value].fields[field].label
function constraintText(field) {
  if (field === 'title') return t('crud.stringConstraint', { max: 200 })
  return ''
}
const fieldHelp = field => moduleLocales[locale.value].fields[field].help + ' ' + constraintText(field)
const groupLabel = group => moduleLocales[locale.value].groups[group]
const fieldError = field => t('crud.fieldError', { label: fieldLabel(field), help: fieldHelp(field) })
const sortFields = ["id","title","createdAt","updatedAt"]
const filterOptions = {  }
const enumValues = {  }
function valueText(field, value) {
  if (field === 'title') { return value == null || value === '' ? t('common.notProvided') : String(value) }
  return t('common.notProvided')
}
const sortLabel = field => ['id', 'createdAt', 'updatedAt'].includes(field) ? t(`common.${field}`) : fieldLabel(field)
const prefix = useId(), fieldRefs = Object.create(null)
const fieldId = field => `${prefix}-${field}`
const helpId = field => `${prefix}-${field}-help`
const errorId = field => `${prefix}-${field}-error`
const unknownId = field => `${prefix}-${field}-unknown`
const descriptionId = field => [helpId(field), fieldErrors.value[field] ? errorId(field) : '', Object.hasOwn(enumValues, field) && !enumValues[field].includes(form.value[field]) ? unknownId(field) : ''].filter(Boolean).join(' ')
const rows = ref([]), detail = ref(null), offset = ref(0), hasMore = ref(false), loading = ref(false), dialog = ref(false)
const form = ref({}), editing = ref(null), conflict = ref(false), comparison = ref(null), outcomeUnknown = ref(false), unknownRows = ref(null)
const fieldErrors = ref(Object.create(null)), failure = shallowRef(null), succeeded = ref(false), resultId = ref('')
const searchText = ref(''), sortField = ref('id'), direction = ref('asc'), filterValues = ref({  })
const isDetail = computed(() => !!route.params.id)
const listLocation = computed(() => ({ name: 'StarterProjects', query: { ...route.query, tenant: tenant.value } }))
const detailLocation = row => ({ name: 'StarterProjectDetail', params: { id: row.id }, query: { ...route.query, tenant: tenant.value } })
const hasFilters = computed(() => !!route.query.q || Object.keys(route.query).some(key => key.startsWith('filter.')))
const canRead = computed(() => actionScope('projects', 'read') !== 'none')
const canCreate = computed(() => canAct('projects', 'create'))
const canWrite = row => validRecordId(row.id) && canAct('projects', 'update', row)
const canDelete = row => validRecordId(row.id) && canAct('projects', 'delete', row)
const notice = computed(() => succeeded.value ? t('common.success') + (resultId.value ? ' ' + t('common.id') + ': ' + resultId.value : '') : '')
const error = computed(() => { if (!failure.value) return ''; const { err, read } = failure.value; return err.stale ? '' : err.queryInvalid ? t('error.invalidQuery') : err.invalidResponse ? t('error.invalidResponse') : read && !err.response ? t('common.readFailed') : errorText(err) })
let targetTenant = '', originalForm = '', requestId = 0
useModalPause(dialog)
useDirty(() => dialog.value && JSON.stringify(form.value) !== originalForm)
function recordValue(row) {
  if (!row || typeof row.id !== 'string' || typeof row.ownerId !== 'string' || typeof row.tenantId !== 'string' || !Number.isSafeInteger(row.version) || row.version < 1) throw invalidResponse()
  if (typeof row.title !== 'string') throw invalidResponse()
  return row
}
async function load() {
  const current = ++requestId
  if (!available.value || !tenant.value || !canRead.value) return
  loading.value = true; failure.value = null; detail.value = null
  rows.value = []; hasMore.value = false
  try {
    const state = readListQuery(route.query, sortFields, filterOptions)
    offset.value = state.offset; searchText.value = state.query.q; sortField.value = state.query.sort; direction.value = state.query.direction
    for (const field of Object.keys(filterOptions)) filterValues.value[field] = state.query[`filter.${field}`] || ''
    const result = isDetail.value ? await api.get(tenant.value, route.params.id) : await api.list(tenant.value, offset.value, state.query)
    if (current === requestId) { if (isDetail.value) detail.value = recordValue(result.data); else { const page = readPage(result, { offset: offset.value }); rows.value = page.rows.map(recordValue); hasMore.value = page.hasMore } }
  } catch (err) { if (current === requestId) failure.value = { err, read: true } }
  finally { if (current === requestId) loading.value = false }
}
function page(delta) { return router.push({ query: { ...route.query, tenant: tenant.value, offset: Math.max(0, Math.min(100000, offset.value + delta)) } }) }
function resetQuery() { return router.push({ query: { tenant: tenant.value } }) }
function submitSearch() {
  const query = { tenant: tenant.value, q: searchText.value.trim(), sort: sortField.value, direction: direction.value, offset: 0 }
  for (const [field, value] of Object.entries(filterValues.value)) if (value !== '') query[`filter.${field}`] = value
  return router.push({ query })
}
function open(row = null) {
  if (!available.value || loading.value || outcomeUnknown.value) return
  editing.value = row ? { ...row } : null; targetTenant = tenant.value
  form.value = {
    title: row?.title ?? "",
  }
  originalForm = JSON.stringify(form.value); failure.value = null; fieldErrors.value = Object.create(null); conflict.value = false; comparison.value = null; unknownRows.value = null; dialog.value = true
}
async function focusField(field) { await nextTick(); if (fieldRefs[field]?.focus) fieldRefs[field].focus(); else document.getElementById(fieldId(field))?.focus() }
function clearError(field) { delete fieldErrors.value[field] }
async function save() {
  if (!available.value || loading.value || conflict.value || outcomeUnknown.value) return
  const values = { ...form.value }; fieldErrors.value = Object.create(null)
  if (typeof values.title === 'string') values.title = values.title.trim()
  if (typeof values.title !== 'string' || !values.title || [...values.title].length > 200 || /\p{Cc}/u.test(values.title)) fieldErrors.value.title = true
  const invalid = Object.keys(fieldErrors.value)[0]
  if (invalid) { await focusField(invalid); return }
  const target = targetTenant, row = editing.value
  await mutate(() => row ? api.update(target, row, values) : api.create(target, values), target)
}
async function mutate(run, target, { reload = true } = {}) {
  if (outcomeUnknown.value) return false
  succeeded.value = false; loading.value = true; failure.value = null
  try { const result = await run(); succeeded.value = true; resultId.value = result?.data?.id || ''; dialog.value = false; if (reload && tenant.value === target) await load(); return true }
  catch (err) {
    failure.value = { err, read: false }; conflict.value = err.response?.status === 409; comparison.value = null
    if (isUnknownMutation(err)) outcomeUnknown.value = true
    const field = err.response?.data?.error?.field
    if (["title"].includes(field)) { fieldErrors.value[field] = true; await focusField(field) }
    return false
  } finally { loading.value = false }
}
async function destroy(row) {
  const target = tenant.value, fromDetail = isDetail.value
  try { await confirmAction(t('crud.deleteConfirm', { module: moduleLabel.value }), t('projects.deleteTitle')); const saved = await mutate(() => api.remove(target, row), target, { reload: !fromDetail }); if (saved && fromDetail && tenant.value === target) await router.push(listLocation.value) }
  catch (err) { if (err !== 'cancel' && err !== 'close') failure.value = { err, read: false } }
}
async function compareCurrent() { if (!editing.value || !available.value || loading.value) return; loading.value = true; try { comparison.value = recordValue((await api.get(targetTenant, editing.value.id)).data) } catch (err) { failure.value = { err, read: true } } finally { loading.value = false } }
function acceptComparison() { if (!comparison.value) return; editing.value = { ...comparison.value }; comparison.value = null; conflict.value = false; failure.value = null }
async function recoverReading() { try { await refreshContext() } catch (err) { failure.value = { err, read: true } } }
async function inspectUnknown() {
  if (!canRead.value || !available.value || loading.value) return
  loading.value = true
  try { unknownRows.value = readPage(await api.list(targetTenant, 0, { q: [...String(form.value.title || '').trim()].slice(0, 100).join(''), sort: sortFields.includes('createdAt') ? 'createdAt' : 'id', direction: 'desc' })).rows.map(recordValue) }
  catch (err) { failure.value = { err, read: true } } finally { loading.value = false }
}
async function finishUnknown() { try { await confirmAction(t('crud.closeUnknown'), t('crud.finishUnknown')); outcomeUnknown.value = false; unknownRows.value = null; return true } catch { return false } }
async function closeEditor() { if (outcomeUnknown.value && !await finishUnknown()) return; dialog.value = false }
async function beforeClose(done) { await closeEditor(); if (!dialog.value) done() }
watch(() => route.fullPath, load)
usePageLoader(load)
onMounted(load)
</script>
<style scoped>
.starter-generated-group { min-inline-size: 0; border: 1px solid var(--starter-border); border-radius: .5rem; padding: 1rem; margin-block-end: 1rem; }
.starter-generated-group legend { font-weight: 650; }
.starter-generated-group p { margin-block: .25rem .5rem; }
.starter-generated-dialog-heading { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; padding-inline-end: 2rem; }
.starter-generated-dialog-heading h2 { margin: 0; font-size: 1.125rem; }
.starter-generated-search { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: end; gap: .5rem; max-inline-size: 42rem; }
.starter-generated-search > label { grid-column: 1 / -1; }
.starter-generated-options { margin-block-start: .5rem; }
.starter-generated-options > summary { min-block-size: max(44px, 2.75rem); padding-block: .625rem; box-sizing: border-box; cursor: pointer; }
.starter-generated-options .el-form-item { margin: 0; }
.starter-generated-cards { display: none; list-style: none; padding: 0; }
.starter-row-link { display: inline-flex; align-items: center; min-block-size: 44px; }
dl { margin-block: 0; }
dt { font-weight: 650; margin-block-start: 1rem; } dd { margin: .25rem 0 0; overflow-wrap: anywhere; }
@media (max-width: 50rem) { .starter-generated-desktop { display: none; } .starter-generated-cards { display: grid; gap: .75rem; } .starter-generated-cards h2 { margin-block: 0 .5rem; font-size: 1rem; } .starter-generated-cards p { margin-block: .5rem; } .starter-generated-cards .starter-row-actions { margin-block-start: .5rem; } }
@media (min-width: 50rem) { .starter-generated-options > summary { display: none; } }
</style>
