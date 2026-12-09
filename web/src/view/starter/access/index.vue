<template>
  <PageContainer :title="t('access.rolesAndAccess')" :notice="notice">
    <template #filters>
      <label :for="`${prefix}-namespace`">{{ t('access.authorizationNamespace') }}</label>
      <select class="starter-native-field" :id="`${prefix}-namespace`" :value="namespace?.namespace.id" :disabled="busy || !available" @change="selectNamespace($event.target.value)">
        <option v-for="entry in namespaces" :key="entry.namespace.id" :value="entry.namespace.id">{{ entry.namespace.kind === 'platform' ? t('access.platformAuthorization') : t('access.tenantNamespace', { tenant: entry.namespace.tenantId }) }}</option>
      </select>
      <IconAction :icon="Refresh" :label="t('access.refreshAuthorization')" :disabled="busy || !available" @click="reload" />
    </template>
    <p>{{ t('access.summary') }}</p>
    <details class="access-help"><summary>{{ t('access.howItWorks') }}</summary>
      <p>{{ t('access.businessRolesDetermineAllowedActions') }}</p>
      <p>{{ t('access.youCannotApproveYourOwn') }}</p>
    </details>
    <div v-if="unknown" role="alert" class="starter-panel"><p>{{ t('crud.unknown') }}</p><el-button :disabled="busy" @click="resolveUnknown">{{ t('crud.finishUnknown') }}</el-button></div>
    <el-alert v-if="error" :title="error" type="error" :closable="false" />

    <template v-if="catalog && namespace">
      <div class="toolbar">
        <el-button :disabled="busy || !available || !canEdit" @click="editRole()">{{ t('access.createBusinessRole') }}</el-button>
        <label :for="`${prefix}-mode`">{{ t('access.managementView') }}</label>
        <select class="starter-native-field" :id="`${prefix}-mode`" v-model="mode" :disabled="busy || !!editor || !!bindingSet"><option v-if="canReadRoles" value="roles">{{ t('access.rolesAndPermissionMatrix') }}</option><option v-if="canReadBindings" value="bindings">{{ t('access.accountRoleAssignments') }}</option></select>
      </div>
      <template v-if="mode === 'roles'">
        <div class="table-region" role="region" :aria-label="t('access.roles')" tabindex="0">
          <table><caption>{{ t('access.rolesInThisNamespaceDisabling') }}</caption><thead><tr><th scope="col">{{ t('access.role') }}</th><th scope="col">{{ t('access.type') }}</th><th scope="col">{{ t('access.status') }}</th><th scope="col">{{ t('access.actions') }}</th></tr></thead>
            <tbody><tr v-for="role in catalog.roles" :key="role.id"><th scope="row">{{ role.name }}</th><td :data-label="t('access.type')">{{ role.administrative ? t('access.fixedAdministrativeRole') : t('access.businessRole') }}</td><td :data-label="t('access.status')"><StatusBadge :label="role.enabled ? t('access.enabled') : t('access.disabled')" :tone="role.enabled ? 'success' : 'neutral'" /></td><td><RowActions><el-button link :disabled="busy || !available" @click="editRole(role)">{{ role.administrative || !canEdit ? t('access.viewMatrix') : t('access.editMatrix') }}</el-button><el-button v-if="!role.administrative" link type="danger" :disabled="busy || !available || !canEdit" @click="editRole(role, true)">{{ t('access.delete') }}</el-button></RowActions></td></tr></tbody>
          </table>
        </div>
      </template>
      <section v-else :aria-label="t('access.accountRoleAssignments')">
        <ol class="access-steps" :aria-label="t('access.assignSteps')">
          <li v-for="(label, index) in [t('access.stepMember'), t('access.stepRoles'), t('access.stepConfirm')]" :key="label" :aria-current="assignStep === index + 1 ? 'step' : undefined" :class="{ done: assignStep > index + 1 }"><span aria-hidden="true">{{ index + 1 }}</span>{{ label }}<span v-if="assignStep > index + 1" class="starter-visually-hidden">{{ t('access.stepDone') }}</span></li>
        </ol>
        <form :aria-label="t('access.viewAccountRoleBindings')" class="toolbar" @submit.prevent="loadBindings">
          <label :for="`${prefix}-subject`">{{ t('access.existingAccountIdentifier') }}</label><input class="starter-native-field" :id="`${prefix}-subject`" v-model="subject" required maxlength="40" :disabled="busy || !!bindingSet" :placeholder="t('access.gvaUserUuid')">
          <button type="submit" :disabled="busy || !available || !subject.trim() || !!bindingSet">{{ t('access.viewCurrentBindings') }}</button>
        </form>
        <p>{{ t('access.youCanInspectAndRevoke') }}</p>
        <div v-if="!bindingSet && canBind" class="toolbar">
          <label :for="`${prefix}-candidate-role`">{{ t('access.roleToAssign') }}</label><select class="starter-native-field" :id="`${prefix}-candidate-role`" v-model="candidateRole" :disabled="busy || !available" @change="findCandidates(0)"><option value="">{{ t('access.selectARole') }}</option><option v-for="role in catalog.roles.filter((r) => r.enabled)" :key="role.id" :value="role.id">{{ role.name }}</option></select>
          <label :for="`${prefix}-candidate`">{{ t('access.eligibleNewHolder') }}</label><select class="starter-native-field" :id="`${prefix}-candidate`" v-model="subject" :disabled="busy || !available"><option value="">{{ t('access.selectAnAccount') }}</option><option v-for="user in candidates" :key="user.subject" :value="user.subject">{{ user.displayName }} · {{ user.subject }}</option></select>
          <el-button :disabled="busy || !candidateRole || candidateOffset === 0" @click="findCandidates(candidateOffset - 20)">{{ t('access.previousAccounts') }}</el-button><el-button :disabled="busy || !candidateRole || candidates.length < 20" @click="findCandidates(candidateOffset + 20)">{{ t('access.nextAccounts') }}</el-button>
        </div>
        <form :aria-label="t('access.assignAccountRoles')" v-if="bindingSet" @submit.prevent="reviewBindings">
          <fieldset :disabled="busy || !available || !canBind"><legend>{{ t('access.subjectRoles', { subject: bindingSet.subject }) }}</legend>
            <div v-for="role in bindingRoles" :key="role.id" class="binding-row"><label :for="`${prefix}-binding-${role.id}`"><input :id="`${prefix}-binding-${role.id}`" v-model="selectedRoles" type="checkbox" :value="role.id"> {{ role.name }}</label><span>{{ role.administrative ? t('access.administrativeRoleExactDelegationRequired') : t('access.businessRole') }}{{ bindingState(role.id) }}</span><label v-if="dormant(role.id)" :for="`${prefix}-reauthorize-${role.id}`"><input :id="`${prefix}-reauthorize-${role.id}`" v-model="reauthorizeRoles" type="checkbox" :value="role.id" :disabled="!selectedRoles.includes(role.id)">{{ t('access.reauthorize', { name: role.name }) }}</label></div>
          </fieldset>
          <div class="toolbar"><button type="button" :disabled="busy" @click="closeBindings">{{ t('access.closeAssignments') }}</button><button type="submit" :disabled="busy || !available || !canBind">{{ t('access.previewBindingChanges') }}</button></div>
        </form>
      </section>
      <form :aria-label="t('access.editBusinessRole')" v-if="editor" class="role-editor" @submit.prevent="reviewRole">
        <h2 ref="editorHeading" tabindex="-1">{{ editor.deleted ? t('access.deleteRole') : editor.administrative || !canEdit ? t('access.roleMatrix') : t('access.editBusinessRole') }}</h2>
        <fieldset :disabled="busy || !available || readonlyRole"><legend>{{ t('access.roleDefinition') }}</legend>
          <label :for="`${prefix}-name`">{{ t('access.roleName') }}</label><input class="starter-native-field" :id="`${prefix}-name`" v-model="editor.name" required maxlength="100">
          <label :for="`${prefix}-description`">{{ t('access.description') }}</label><textarea class="starter-native-field starter-native-textarea" :id="`${prefix}-description`" v-model="editor.description" maxlength="500" />
          <label :for="`${prefix}-enabled`"><input :id="`${prefix}-enabled`" v-model="editor.enabled" type="checkbox" :disabled="editor.deleted">{{ t('access.enableRole') }}</label>
        </fieldset>
        <!-- Grid: one row per module, standard actions as columns; extra module actions in the last column.
             Each control keeps the permission key as its accessible name. -->
        <div class="table-region" role="region" :aria-label="t('access.rolePermissionMatrix')" tabindex="0"><table class="access-grid"><caption>{{ t('access.setEachPermissionScopeIndependently') }}</caption>
          <thead><tr><th scope="col">{{ t('access.module') }}</th><th v-for="action in gridActions" :key="action" scope="col">{{ t(`access.action.${action}`) }}</th><th scope="col">{{ t('access.action.other') }}</th></tr></thead>
          <tbody><tr v-for="row in permissionGrid" :key="row.module"><th scope="row">{{ row.label }}<span class="access-grid-key">{{ row.module }}</span></th>
            <td v-for="action in gridActions" :key="action"><select v-if="row.cells[action]" class="starter-native-field" :id="`${prefix}-permission-${row.cells[action].key}`" :aria-label="row.cells[action].key" v-model="permissionValues[row.cells[action].key]" :data-scope="permissionValues[row.cells[action].key]" :disabled="busy || !available || readonlyRole"><option value="none">{{ t('scope.none') }}</option><option v-for="range in row.cells[action].ranges" :key="range" :value="range">{{ rangeLabel(range) }}</option></select><span v-else class="access-grid-none" :aria-label="t('access.notApplicable')">—</span></td>
            <td><label v-for="permission in row.others" :key="permission.key" class="starter-control-label access-grid-other">{{ permission.key.slice(row.module.length + 1) }}<select class="starter-native-field" :id="`${prefix}-permission-${permission.key}`" :aria-label="permission.key" v-model="permissionValues[permission.key]" :data-scope="permissionValues[permission.key]" :disabled="busy || !available || readonlyRole"><option value="none">{{ t('scope.none') }}</option><option v-for="range in permission.ranges" :key="range" :value="range">{{ rangeLabel(range) }}</option></select></label></td>
          </tr></tbody></table></div>
        <section v-if="editor.administrative" class="access-readable" :aria-label="t('access.adminProfile')">
          <p>{{ t('access.adminProfileIntro') }}</p>
          <dl><dt>{{ t('access.canEditRoles') }}</dt><dd>{{ editor.profile?.canEditRoles ? t('access.yes') : t('access.no') }}</dd><dt>{{ t('access.canBindRoles') }}</dt><dd>{{ editor.profile?.canBindRoles ? t('access.yes') : t('access.no') }}</dd></dl>
          <ul><li v-for="(range, key) in editor.profile?.grants || {}" :key="key">{{ permissionText(key) }}：{{ rangeLabel(range) }} <code>{{ key }}</code></li></ul>
        </section>
        <div class="toolbar"><button type="button" :disabled="busy" @click="editor = null; clearPreview()">{{ t('access.closeMatrix') }}</button><button v-if="!readonlyRole" type="submit" :disabled="busy || !available">{{ t('access.previewRoleChanges') }}</button></div>
      </form>
      <section v-if="report" class="change-preview" :aria-label="t('access.authorizationChangePreview')">
        <h2>{{ t('access.confirmAuthorizationImpact') }}</h2>
        <p>{{ t('access.theseChangesAffectExistingHolders') }}</p>
        <div v-if="pending.kind === 'role'" class="access-readable">
          <p>{{ t('access.roleImpactTitle', { name: pending.role.name, state: pending.role.deleted ? t('access.deleted') : pending.role.enabled ? t('access.enabled') : t('access.disabled') }) }}</p>
          <ul v-if="Object.keys(pending.role.permissions).length"><li v-for="(range, key) in pending.role.permissions" :key="key">{{ permissionText(key) }}：{{ rangeLabel(range) }} <code>{{ key }}</code></li></ul>
          <p v-else>{{ t('access.noPermissions') }}</p>
        </div>
        <div v-else class="access-readable">
          <p>{{ t('access.accountImpactTitle', { subject: pending.bindings.subject }) }}</p>
          <ul v-if="bindingChanges.length"><li v-for="change in bindingChanges" :key="change">{{ change }}</li></ul>
          <p v-else>{{ t('access.noChanges') }}</p>
        </div>
        <div v-if="report.holders?.length" class="table-region" role="region" :aria-label="t('access.affectedHolders')" tabindex="0"><table><caption>{{ t('access.includesPotentialHoldersWithDisabled') }}</caption><thead><tr><th scope="col">{{ t('access.account') }}</th><th scope="col">{{ t('access.bindingStatus') }}</th></tr></thead><tbody><tr v-for="holder in report.holders" :key="holder.id"><th scope="row">{{ holder.subject }}</th><td>{{ holder.enabled ? t('access.enabled') : t('access.disabled') }}</td></tr></tbody></table></div>
        <label :for="`${prefix}-confirm`"><input :id="`${prefix}-confirm`" v-model="ack" type="checkbox" :disabled="busy || !available">{{ t('access.iHaveReviewedTheFull') }}</label>
        <div class="toolbar"><button type="button" :disabled="busy" @click="clearPreview">{{ t('access.cancelPreview') }}</button><button type="button" :disabled="busy || !available || !ack || unknown" @click="commit">{{ t('access.applyAuthorizationChanges') }}</button></div>
      </section>
    </template>
  </PageContainer>
</template>

<script setup>
import { isUnknownMutation } from '@/starter/errors'
import RowActions from '@/components/starter/RowActions.vue'
import { t } from '@/starter/locale'
import { pages } from '@/starter/modules'
import { pageTitle } from '@/starter/page-title'
import { computed, nextTick, onMounted, ref, useId, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import IconAction from '@/components/starter/IconAction.vue'
import StatusBadge from '@/components/starter/StatusBadge.vue'
import { Refresh } from '@element-plus/icons-vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import { useDirty, usePageContext, usePageLoader, errorText, confirmAction } from '@/starter/page'
import { application, refreshContext } from '@/starter/context'
import { requestNavigation } from '@/starter/navigation'
import * as api from '@/api/starter/access'
const route = useRoute(), router = useRouter(), prefix = useId()
const { available, capabilities } = usePageContext()
const namespaces = computed(() => (capabilities.value.namespaces || []).filter((n) => Object.keys(n.actions[`access${n.namespace.kind}`] || {}).length))
const namespace = computed(() => namespaces.value.find((n) => n.namespace.id === route.query.authorization) || namespaces.value.find((n) => n.namespace.tenantId === application.tenant) || namespaces.value[0])
const target = computed(() => namespace.value?.namespace.tenantId || '')
const management = computed(() => namespace.value?.actions[`access${namespace.value.namespace.kind}`] || {})
const canReadRoles = computed(() => !!management.value['roles.read'])
const canEdit = computed(() => !!management.value['roles.write']), canBind = computed(() => !!management.value['bindings.write']), canReadBindings = computed(() => !!management.value['bindings.read'])
const unknown = ref(false), failure = ref(null), noticeKey = ref('')
const error = computed(() => failure.value ? errorText(failure.value) : '')
const notice = computed(() => noticeKey.value ? t(noticeKey.value) : '')
// ?assign=<subject> (from the members page) opens role assignment for that account.
const catalog = ref(null), mode = ref(route.query.assign && canReadBindings.value ? 'bindings' : canReadRoles.value ? 'roles' : 'bindings'), busy = ref(false)
const editorHeading = ref(null), editor = ref(null), permissionValues = ref({}), report = ref(null), pending = ref(null), ack = ref(false)
const reauthorizeRoles = ref([])
const subject = ref(''), bindingSet = ref(null), selectedRoles = ref([]), candidates = ref([]), candidateRole = ref(''), candidateOffset = ref(0)
const visiblePermissions = computed(() => (catalog.value?.permissions || []).filter((p) => editor.value?.administrative || !p.key.startsWith('access.')))
const gridActions = ['read', 'create', 'update', 'delete']
const moduleLabel = (id) => { const page = pages.find((item) => item.module === id && !item.hidden); return page ? pageTitle(page) : id }
// Group "module.action" keys into rows; keys outside the standard actions stay visible in the last column.
const permissionGrid = computed(() => {
  const rows = new Map()
  for (const permission of visiblePermissions.value) {
    const dot = permission.key.indexOf('.'), module = dot > 0 ? permission.key.slice(0, dot) : permission.key, action = permission.key.slice(dot + 1)
    if (!rows.has(module)) rows.set(module, { module, label: moduleLabel(module), cells: {}, others: [] })
    const row = rows.get(module)
    if (gridActions.includes(action)) row.cells[action] = permission; else row.others.push(permission)
  }
  return [...rows.values()]
})
// Assignment steps: 1 choose member, 2 choose roles, 3 review and confirm.
const assignStep = computed(() => report.value && pending.value?.kind === 'bindings' ? 3 : bindingSet.value ? 2 : 1)
const readonlyRole = computed(() => editor.value?.administrative || !canEdit.value)
const bindingRoles = computed(() => {
  const roles = [...(catalog.value?.roles || [])]
  for (const binding of bindingSet.value?.bindings || []) if (!roles.some((r) => r.id === binding.roleId)) roles.push({ id: binding.roleId, name: t('access.fallbackRole', { id: binding.roleId }) })
  return roles
})
useDirty(() => !!editor.value || !!bindingSet.value || !!report.value)
function clearPreview() { report.value = null; pending.value = null; ack.value = false }
watch([editor, permissionValues, selectedRoles, reauthorizeRoles], clearPreview, { deep: true })
function rangeLabel(scope) { return { own: t('scope.own'), tenant: t('scope.tenant'), platform: t('scope.platform') }[scope] || t('scope.none') }
function selectNamespace(id) { requestNavigation(router, { path: route.path, query: { ...route.query, authorization: id } }) }
async function run(work, clearNotice = true) {
  if (busy.value || !available.value) return
  busy.value = true; if (clearNotice) { failure.value = null; noticeKey.value = '' }
  try { await work() } catch (err) { failure.value = err } finally { busy.value = false }
}
async function load() {
  if (!namespace.value) return
  await run(async () => { catalog.value = canReadRoles.value ? (await api.listRoles(target.value)).data : { namespace: namespace.value.namespace, roles: [], permissions: [] } }, false)
}
async function reload() { failure.value = null; await refreshContext(); await load() }
function editRole(role, remove = false) {
  editor.value = role ? { ...role, permissions: { ...role.permissions }, deleted: remove, enabled: remove ? false : role.enabled } : { name: '', description: '', enabled: true, deleted: false, administrative: false, version: 0 }
  permissionValues.value = Object.fromEntries(catalog.value.permissions.map((p) => [p.key, role?.permissions[p.key] || 'none']))
  clearPreview()
  // The editor opens below the role list; bring it into view and start at its heading.
  nextTick(() => { editorHeading.value?.scrollIntoView({ block: 'start' }); editorHeading.value?.focus() })
}
// "projects.read" -> "项目管理 · 读取"; unknown actions keep their key.
function permissionText(key) {
  const dot = key.indexOf('.'), action = key.slice(dot + 1)
  return moduleLabel(key.slice(0, dot)) + ' · ' + (gridActions.includes(action) ? t(`access.action.${action}`) : action)
}
async function reviewRole() {
  const role = { ...editor.value, permissions: Object.fromEntries(Object.entries(permissionValues.value).filter(([, range]) => range !== 'none')) }
  delete role.profile; delete role.namespace
  await review({ kind: 'role', expectedRevision: catalog.value.namespace.revision, role })
}
async function review(input) {
  clearPreview()
  await run(async () => { const result = await api.preview(target.value, input); report.value = result.data; pending.value = input })
}
async function findCandidates(offset) {
  candidates.value = []; candidateOffset.value = offset
  if (candidateRole.value) await run(async () => { candidates.value = (await api.assignableSubjects(target.value, candidateRole.value, offset)).data })
}
async function loadBindings() {
  await run(async () => {
    bindingSet.value = (await api.listBindings(target.value, subject.value.trim())).data
    reauthorizeRoles.value = []
    selectedRoles.value = bindingSet.value.bindings.filter((b) => b.enabled).map((b) => b.roleId)
    clearPreview()
  })
}
function dormant(id) {
  const binding = bindingSet.value?.bindings.find((b) => b.roleId === id)
  return binding?.enabled && bindingSet.value.membership && binding.membershipGeneration !== bindingSet.value.membership.generation
}
function bindingState(id) {
  const b = bindingSet.value?.bindings.find((row) => row.roleId === id)
  // Internal generations stay hidden; a binding from an earlier membership is shown as needing re-approval.
  return b ? ' · ' + (b.enabled ? t('access.enabled') : t('access.disabled')) + (dormant(id) ? ' · ' + t('access.needsReapproval') : '') : ''
}
const bindingChanges = computed(() => bindingRoles.value.flatMap((role) => {
  const before = !!bindingSet.value?.bindings.find((b) => b.roleId === role.id)?.enabled, after = selectedRoles.value.includes(role.id)
  return before === after ? after && reauthorizeRoles.value.includes(role.id) ? [t('access.reauthorize', { name: role.name })] : [] : [t('access.assignmentChange', { action: after ? t('access.assign') : t('access.revoke'), name: role.name })]
}))
async function reviewBindings() {
  const previous = bindingSet.value
  const roleIDs = new Set([...previous.bindings.map((b) => b.roleId), ...selectedRoles.value])
  await review({ kind: 'bindings', expectedRevision: previous.namespace.revision, bindings: { subject: previous.subject, setHash: previous.setHash, items: [...roleIDs].map((roleId) => ({ roleId, enabled: selectedRoles.value.includes(roleId), reauthorize: selectedRoles.value.includes(roleId) && reauthorizeRoles.value.includes(roleId) })) } })
}
function closeBindings() { bindingSet.value = null; selectedRoles.value = []; clearPreview() }
async function resolveUnknown() { try { await confirmAction(t('crud.closeUnknown'), t('crud.finishUnknown')); unknown.value = false; editor.value = null; bindingSet.value = null; clearPreview(); await reload() } catch { /* Keep the draft and write lock until explicit confirmation. */ } }
async function commit() {
  if (!ack.value || !report.value || unknown.value) return
  const input = { ...pending.value, previewHash: report.value.previewHash }
  let applied = false
  await run(async () => {
    try { await api.apply(target.value, input) } catch (err) { if (isUnknownMutation(err)) unknown.value = true; throw err }
    applied = true
    editor.value = null; bindingSet.value = null; clearPreview()
    catalog.value = (await api.listRoles(target.value)).data
    noticeKey.value = 'access.authorizationChangesSaved'
  })
  if (applied) await refreshContext().catch(() => {})
}
usePageLoader(load)
onMounted(async () => {
  await load()
  if (typeof route.query.assign === 'string' && mode.value === 'bindings' && !bindingSet.value) { subject.value = route.query.assign; await loadBindings() }
})
</script>

<style scoped>
p { margin-block: .75rem; overflow-wrap: anywhere; }
.toolbar, .binding-row { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; margin-block: 1rem; }
input:not([type=checkbox]), select, textarea, button { min-block-size: max(44px, 2.75rem); border: 1px solid var(--el-border-color); border-radius: .25rem; padding: .5rem; background: var(--el-bg-color); color: var(--el-text-color-primary); max-inline-size: 100%; }
button { cursor: pointer; } button:disabled { cursor: default; opacity: .6; }
input[type=checkbox] { margin-inline-end: .5rem; }
fieldset { display: grid; gap: .75rem; margin-block: 1rem; padding: 1rem; border: 1px solid var(--el-border-color); }
.table-region { overflow: auto; max-block-size: 32rem; margin-block: 1rem; }
table { border-collapse: collapse; inline-size: 100%; }
caption { text-align: start; padding: .75rem; }
th, td { text-align: start; padding: .65rem; border-block-end: 1px solid var(--el-border-color); overflow-wrap: anywhere; }
thead th { position: sticky; inset-block-start: 0; background: var(--el-bg-color); }
th[scope=row] { min-inline-size: 12rem; }
.role-editor, .change-preview { margin-block: 1.5rem; padding: 1rem; border: 1px solid var(--el-border-color); border-radius: .5rem; }
h2 { font-size: 1.2rem; font-weight: 600; }
:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 2px; }

.access-grid th[scope="row"] { white-space: nowrap; }
.access-grid-key { display: block; font-weight: 400; font-size: .75rem; color: var(--starter-muted); }
.access-grid td { vertical-align: top; }
.access-grid select { min-inline-size: 8rem; }
.access-grid select[data-scope="none"] { color: var(--starter-muted); }
.access-grid-none { color: var(--starter-muted); }
.access-grid-other { margin-block-end: .5rem; }
.access-steps { display: flex; flex-wrap: wrap; gap: .5rem 1.5rem; list-style: none; padding: 0; margin: 0 0 1rem; color: var(--starter-muted); }
.access-steps li { display: flex; align-items: center; gap: .5rem; }
.access-steps li span { display: inline-grid; place-items: center; inline-size: 1.75rem; block-size: 1.75rem; border-radius: 50%; border: 1px solid currentColor; font-size: .875rem; }
.access-steps li[aria-current="step"] { color: var(--starter-text); font-weight: 650; }
.access-steps li[aria-current="step"] span { background: var(--starter-accent); border-color: var(--starter-accent); color: #fff; }
.access-steps li.done span { border-color: var(--starter-success); color: var(--starter-success); }
.starter-native-textarea { padding-block: .5rem; min-block-size: 5rem; }
.access-help { margin-block: 0 1rem; }
.access-help summary { min-block-size: 44px; display: inline-flex; align-items: center; cursor: pointer; color: var(--starter-accent); }
.access-help p { color: var(--starter-muted); }
.access-readable ul { margin: .25rem 0 .75rem; padding-inline-start: 1.25rem; }
.access-readable code { font-size: .75rem; color: var(--starter-muted); }
.access-readable dl { display: grid; grid-template-columns: max-content 1fr; gap: .25rem 1rem; }
.access-readable dd { margin: 0; }
.role-editor h2:focus-visible { outline: 2px solid var(--starter-focus); outline-offset: 2px; }
/* Role list becomes stacked cards on narrow screens instead of squeezing columns. */
@media (max-width: 50rem) {
  .table-region:has(> table:not(.access-grid)) table, .table-region:has(> table:not(.access-grid)) tbody, .table-region:has(> table:not(.access-grid)) tr { display: block; }
  .table-region:has(> table:not(.access-grid)) caption { display: block; text-align: start; margin-block-end: .5rem; color: var(--starter-muted); }
  .table-region:has(> table:not(.access-grid)) thead { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
  .table-region:has(> table:not(.access-grid)) tr { border-block-end: 1px solid var(--starter-border); padding: .75rem 0; }
  .table-region:has(> table:not(.access-grid)) th, .table-region:has(> table:not(.access-grid)) td { display: flex; gap: .5rem; align-items: center; border: 0; padding: .25rem 0; }
  .table-region:has(> table:not(.access-grid)) td[data-label]::before { content: attr(data-label); color: var(--starter-muted); min-inline-size: 4rem; }
}
</style>
