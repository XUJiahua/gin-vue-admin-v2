<template>
  <PageContainer :title="t('access.rolesAndAccess')" :notice="notice">
    <template #filters>
      <label :for="`${prefix}-namespace`">{{ t('access.authorizationNamespace') }}</label>
      <select :id="`${prefix}-namespace`" :value="namespace?.namespace.id" :disabled="busy || !available" @change="selectNamespace($event.target.value)">
        <option v-for="entry in namespaces" :key="entry.namespace.id" :value="entry.namespace.id">{{ entry.namespace.kind === 'platform' ? t('access.platformAuthorization') : t('access.tenantNamespace', { tenant: entry.namespace.tenantId }) }}</option>
      </select>
      <IconAction :icon="Refresh" :label="t('access.refreshAuthorization')" :disabled="busy || !available" @click="reload" />
    </template>
    <p>{{ t('access.businessRolesDetermineAllowedActions') }}</p>
    <p>{{ t('access.youCannotApproveYourOwn') }}</p>
    <div v-if="unknown" role="alert" class="starter-panel"><p>{{ t('crud.unknown') }}</p><el-button :disabled="busy" @click="resolveUnknown">{{ t('crud.finishUnknown') }}</el-button></div>
    <el-alert v-if="error" :title="error" type="error" :closable="false" />

    <template v-if="catalog && namespace">
      <div class="toolbar">
        <el-button :disabled="busy || !available || !canEdit" @click="editRole()">{{ t('access.createBusinessRole') }}</el-button>
        <label :for="`${prefix}-mode`">{{ t('access.managementView') }}</label>
        <select :id="`${prefix}-mode`" v-model="mode" :disabled="busy || !!editor || !!bindingSet"><option v-if="canReadRoles" value="roles">{{ t('access.rolesAndPermissionMatrix') }}</option><option v-if="canReadBindings" value="bindings">{{ t('access.accountRoleAssignments') }}</option></select>
      </div>
      <template v-if="mode === 'roles'">
        <div class="table-region" role="region" :aria-label="t('access.roles')" tabindex="0">
          <table><caption>{{ t('access.rolesInThisNamespaceDisabling') }}</caption><thead><tr><th scope="col">{{ t('access.role') }}</th><th scope="col">{{ t('access.type') }}</th><th scope="col">{{ t('access.status') }}</th><th scope="col">{{ t('access.actions') }}</th></tr></thead>
            <tbody><tr v-for="role in catalog.roles" :key="role.id"><th scope="row">{{ role.name }}</th><td>{{ role.administrative ? t('access.fixedAdministrativeRole') : t('access.businessRole') }}</td><td><StatusBadge :label="role.enabled ? t('access.enabled') : t('access.disabled')" :tone="role.enabled ? 'success' : 'neutral'" /></td><td><RowActions><el-button link :disabled="busy || !available" @click="editRole(role)">{{ role.administrative || !canEdit ? t('access.viewMatrix') : t('access.editMatrix') }}</el-button><el-button v-if="!role.administrative" link type="danger" :disabled="busy || !available || !canEdit" @click="editRole(role, true)">{{ t('access.delete') }}</el-button></RowActions></td></tr></tbody>
          </table>
        </div>
      </template>
      <section v-else :aria-label="t('access.accountRoleAssignments')">
        <form :aria-label="t('access.viewAccountRoleBindings')" class="toolbar" @submit.prevent="loadBindings">
          <label :for="`${prefix}-subject`">{{ t('access.existingAccountIdentifier') }}</label><input :id="`${prefix}-subject`" v-model="subject" required maxlength="40" :disabled="busy || !!bindingSet" :placeholder="t('access.gvaUserUuid')">
          <button type="submit" :disabled="busy || !available || !subject.trim() || !!bindingSet">{{ t('access.viewCurrentBindings') }}</button>
        </form>
        <p>{{ t('access.youCanInspectAndRevoke') }}</p>
        <div v-if="!bindingSet && canBind" class="toolbar">
          <label :for="`${prefix}-candidate-role`">{{ t('access.roleToAssign') }}</label><select :id="`${prefix}-candidate-role`" v-model="candidateRole" :disabled="busy || !available" @change="findCandidates(0)"><option value="">{{ t('access.selectARole') }}</option><option v-for="role in catalog.roles.filter((r) => r.enabled)" :key="role.id" :value="role.id">{{ role.name }}</option></select>
          <label :for="`${prefix}-candidate`">{{ t('access.eligibleNewHolder') }}</label><select :id="`${prefix}-candidate`" v-model="subject" :disabled="busy || !available"><option value="">{{ t('access.selectAnAccount') }}</option><option v-for="user in candidates" :key="user.subject" :value="user.subject">{{ user.displayName }} · {{ user.subject }}</option></select>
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
        <h2>{{ editor.deleted ? t('access.deleteRole') : editor.administrative || !canEdit ? t('access.roleMatrix') : t('access.editBusinessRole') }}</h2>
        <fieldset :disabled="busy || !available || readonlyRole"><legend>{{ t('access.roleDefinition') }}</legend>
          <label :for="`${prefix}-name`">{{ t('access.roleName') }}</label><input :id="`${prefix}-name`" v-model="editor.name" required maxlength="100">
          <label :for="`${prefix}-description`">{{ t('access.description') }}</label><textarea :id="`${prefix}-description`" v-model="editor.description" maxlength="500" />
          <label :for="`${prefix}-enabled`"><input :id="`${prefix}-enabled`" v-model="editor.enabled" type="checkbox" :disabled="editor.deleted">{{ t('access.enableRole') }}</label>
        </fieldset>
        <div class="table-region" role="region" :aria-label="t('access.rolePermissionMatrix')" tabindex="0"><table><caption>{{ t('access.setEachPermissionScopeIndependently') }}</caption><thead><tr><th scope="col">{{ t('access.businessPermission') }}</th><th scope="col">{{ t('access.allowedScope') }}</th></tr></thead><tbody>
          <tr v-for="permission in visiblePermissions" :key="permission.key"><th scope="row"><label :for="`${prefix}-permission-${permission.key}`">{{ permission.key }}</label></th><td><select :id="`${prefix}-permission-${permission.key}`" v-model="permissionValues[permission.key]" :disabled="busy || !available || readonlyRole"><option value="none">{{ t('access.noAccess') }}</option><option v-for="range in permission.ranges" :key="range" :value="range">{{ rangeLabel(range) }}</option></select></td></tr>
        </tbody></table></div>
        <p v-if="editor.administrative">{{ t('access.profileReadOnly', { grants: JSON.stringify(editor.profile?.grants), edit: editor.profile?.canEditRoles ? t('access.yes') : t('access.no'), bind: editor.profile?.canBindRoles ? t('access.yes') : t('access.no') }) }}</p>
        <div class="toolbar"><button type="button" :disabled="busy" @click="editor = null; clearPreview()">{{ t('access.closeMatrix') }}</button><button v-if="!readonlyRole" type="submit" :disabled="busy || !available">{{ t('access.previewRoleChanges') }}</button></div>
      </form>
      <section v-if="report" class="change-preview" :aria-label="t('access.authorizationChangePreview')">
        <h2>{{ t('access.confirmAuthorizationImpact') }}</h2>
        <p>{{ t('access.theseChangesAffectExistingHolders') }}</p>
        <p v-if="pending.kind === 'role'">{{ t('access.roleImpact', { name: pending.role.name, state: pending.role.deleted ? t('access.deleted') : pending.role.enabled ? t('access.enabled') : t('access.disabled'), permissions: JSON.stringify(pending.role.permissions) }) }}</p>
        <p v-else>{{ t('access.accountImpact', { subject: pending.bindings.subject, changes: bindingChanges.join('; ') || t('access.noChanges') }) }}</p>
        <div v-if="report.holders?.length" class="table-region" role="region" :aria-label="t('access.affectedHolders')" tabindex="0"><table><caption>{{ t('access.includesPotentialHoldersWithDisabled') }}</caption><thead><tr><th scope="col">{{ t('access.account') }}</th><th scope="col">{{ t('access.bindingStatus') }}</th><th scope="col">{{ t('access.membershipGeneration') }}</th></tr></thead><tbody><tr v-for="holder in report.holders" :key="holder.id"><th scope="row">{{ holder.subject }}</th><td>{{ holder.enabled ? t('access.enabled') : t('access.disabled') }}</td><td>{{ holder.membershipGeneration }}</td></tr></tbody></table></div>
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
import { computed, onMounted, ref, useId, watch } from 'vue'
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
const catalog = ref(null), mode = ref(canReadRoles.value ? 'roles' : 'bindings'), busy = ref(false)
const editor = ref(null), permissionValues = ref({}), report = ref(null), pending = ref(null), ack = ref(false)
const reauthorizeRoles = ref([])
const subject = ref(''), bindingSet = ref(null), selectedRoles = ref([]), candidates = ref([]), candidateRole = ref(''), candidateOffset = ref(0)
const visiblePermissions = computed(() => (catalog.value?.permissions || []).filter((p) => editor.value?.administrative || !p.key.startsWith('access.')))
const readonlyRole = computed(() => editor.value?.administrative || !canEdit.value)
const bindingRoles = computed(() => {
  const roles = [...(catalog.value?.roles || [])]
  for (const binding of bindingSet.value?.bindings || []) if (!roles.some((r) => r.id === binding.roleId)) roles.push({ id: binding.roleId, name: t('access.fallbackRole', { id: binding.roleId }) })
  return roles
})
useDirty(() => !!editor.value || !!bindingSet.value || !!report.value)
function clearPreview() { report.value = null; pending.value = null; ack.value = false }
watch([editor, permissionValues, selectedRoles, reauthorizeRoles], clearPreview, { deep: true })
function rangeLabel(scope) { return { own: t('access.ownData'), tenant: t('access.thisTenant'), platform: t('access.platform') }[scope] || t('access.noAccess') }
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
  return b ? t('access.bindingState', { state: b.enabled ? t('access.enabled') : t('access.disabled'), generation: b.membershipGeneration }) : ''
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
onMounted(load)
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
</style>
