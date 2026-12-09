<template>
  <PageContainer :title="t('members.members')">
    <Feedback v-if="notice" kind="success" dismissible :message="notice" @dismiss="noticeKey = ''"><template v-if="added" #actions><RouterLink :to="{ name: 'StarterAccess', query: { tenant, assign: added } }">{{ t('members.assignRoles') }}</RouterLink></template></Feedback>
    <template #actions>
        <IconAction :icon="Refresh" :label="t('members.recheckPermissions')" :disabled="!available || (loading)" @click="refresh" />
        <el-button type="primary" :disabled="!available || (loading || !tenant || !canManage)" @click="open()">{{ t('members.addMember') }}</el-button>
    </template>
    <div v-if="unknown && !dialog" role="alert" class="starter-panel"><p>{{ t('crud.unknown') }}</p><el-button :disabled="loading" @click="resolveUnknown">{{ t('crud.finishUnknown') }}</el-button></div>
    <el-alert v-if="error && !dialog" :title="error" type="error" :closable="false" show-icon />
    <el-alert :title="t('members.membershipSetsTheTenantAnd')" type="warning" :closable="false" />
    <el-empty v-if="!loading && !enabled" :description="t('members.membershipManagementIsNotEnabled')" />
    <el-empty v-else-if="!loading && !tenants.length" :description="t('members.youDoNotHaveMembership')" />
    <section v-else>

      <p v-if="loading && !rows.length">{{ t('members.loadingMembers') }}</p>
      <el-empty v-else-if="!rows.length && !error" :description="t('members.thisTenantHasNoMembers')" />
      <ul v-if="rows.length" class="member-cards"><li v-for="row in rows" :key="row.subject" class="starter-panel"><h2 class="member-name">{{ memberName(row) }}</h2><EntityId :value="row.subject" :label="t('members.accountIdentifier')" /><dl><dt>{{ t('members.readScope') }}</dt><dd>{{ scopeLabels[row.readScope] }}</dd><dt>{{ t('members.writeScope') }}</dt><dd>{{ scopeLabels[row.writeScope] }}</dd><dt>{{ t('members.status') }}</dt><dd><StatusBadge :label="revoked(row) ? t('members.revoked') : t('members.active')" :tone="revoked(row) ? 'neutral' : 'success'" /></dd></dl><RowActions><el-button :disabled="!available || loading || unknown || !canManage" @click="open(row)">{{ t('members.edit') }}</el-button><el-button v-if="!row.self" type="danger" :disabled="!available || loading || unknown || revoked(row) || !canManage" @click="open(row, true)">{{ t('members.revoke') }}</el-button></RowActions></li></ul>
      <div v-if="rows.length" class="starter-table-region member-desktop" role="region" :aria-label="t('members.membersHorizontallyScrollable')" tabindex="0">
      <el-table style="min-inline-size: 830px" v-loading="loading" :data="rows" :empty-text="t('members.thisTenantHasNoMembers')" :cell-style="{ padding: '.5rem 0' }">
        <el-table-column :label="t('members.name')" min-width="160"><template #default="{ row }"><span class="member-name">{{ memberName(row) }}</span></template></el-table-column>
        <el-table-column :label="t('members.accountIdentifier')" min-width="220"><template #default="{ row }"><EntityId :value="row.subject" /></template></el-table-column>
        <el-table-column :label="t('members.readScope')" min-width="120"><template #default="{ row }">{{ scopeLabels[row.readScope] }}</template></el-table-column>
        <el-table-column :label="t('members.writeScope')" min-width="120"><template #default="{ row }">{{ scopeLabels[row.writeScope] }}</template></el-table-column>
        <el-table-column :label="t('members.status')" min-width="100"><template #default="{ row }"><StatusBadge :label="revoked(row) ? t('members.revoked') : t('members.active')" :tone="revoked(row) ? 'neutral' : 'success'" /></template></el-table-column>
        <el-table-column :label="t('members.actions')" width="160">
          <template #default="{ row }"><RowActions>
            <el-button link :disabled="!available || (loading || !canManage)" @click="open(row)">{{ t('members.edit') }}</el-button>
            <el-button v-if="!row.self" link type="danger" :disabled="!available || (loading || revoked(row) || !canManage)" @click="open(row, true)">{{ t('members.revoke') }}</el-button>
          </RowActions></template>
        </el-table-column>
      </el-table>
      </div>
      <div class="toolbar">
        <el-button :disabled="!available || (loading || offset === 0)" @click="page(-20)">{{ t('members.previous') }}</el-button>
        <el-button :disabled="!available || (loading || rows.length < 20 || offset >= 100000)" @click="page(20)">{{ t('members.next') }}</el-button>
      </div>
    </section>
    <el-dialog append-to-body align-center class="starter-application starter-form-dialog" width="min(40rem, calc(100vw - 2rem))" v-model="dialog" :title="revoking ? t('members.revokeMembership') : editing ? t('members.editMember') : t('members.addMember')" :close-on-click-modal="false" :show-close="!loading && !unknown" :close-on-press-escape="!unknown">
      <template #header="{ titleId, titleClass }"><div class="member-dialog-heading"><h2 :id="titleId" :class="titleClass">{{ revoking ? t('members.revokeMembership') : editing ? t('members.editMember') : t('members.addMember') }}</h2></div></template>
      <div v-if="unknown" role="alert" class="starter-panel"><p>{{ t('crud.unknown') }}</p><el-button :disabled="loading" @click="resolveUnknown">{{ t('crud.finishUnknown') }}</el-button></div>
      <el-alert v-if="error && dialog" :title="error" type="error" :closable="false" />
      <el-alert v-if="alreadyMember && dialog" :title="t('members.alreadyMember')" type="warning" :closable="false" />
      <el-form :inert="!available" label-position="top" @submit.prevent="save">
        <el-form-item :label="t('members.accountIdentifier')" :for="`${formPrefix}-subject`">
          <p v-if="!editing" :id="`${formPrefix}-subject-help`" class="starter-field-help">{{ t('members.enterAnExistingAccountIdentifier') }}</p>
          <el-input class="starter-control" :id="`${formPrefix}-subject`" v-model="subject" :aria-describedby="editing ? undefined : `${formPrefix}-subject-help`" :placeholder="t('members.idPlaceholder')" :maxlength="40" :disabled="!available || (loading || !!editing)" />
        </el-form-item>
        <template v-if="!revoking">
          <p class="starter-field-help">{{ t('members.scopeIsCeiling') }} <RouterLink :to="{ name: 'StarterAccess', query: { tenant } }">{{ t('members.rolesLink') }}</RouterLink></p>
          <label class="starter-control-label member-field">{{ t('members.readScope') }}<select class="starter-native-field" v-model="readScope" :disabled="!available || loading"><option v-for="(label, value) in scopeLabels" :key="value" :value="value">{{ label }}</option></select></label>
          <label class="starter-control-label member-field">{{ t('members.writeScope') }}<select class="starter-native-field" v-model="writeScope" :disabled="!available || loading"><option v-for="(label, value) in scopeLabels" :key="value" :value="value">{{ label }}</option></select></label>
          <!-- New members are always enabled; deactivating is an edit of an existing membership. -->
          <label v-if="editing" class="starter-check member-field"><input v-model="memberEnabled" type="checkbox" role="switch" :aria-describedby="editing.self ? `${formPrefix}-self` : undefined" :disabled="editing.self || !available || loading">{{ t('members.enableMembership') }}</label>
          <p v-if="editing?.self" :id="`${formPrefix}-self`" class="starter-field-help">{{ t('members.selfNoRevoke') }}</p>
        </template>
        <p v-else>{{ t('members.disablingMembershipRemovesAccessTo') }}</p>
        <label class="starter-check member-field" :for="`${formPrefix}-ack`"><input :id="`${formPrefix}-ack`" v-model="ack" type="checkbox" :disabled="!available || loading">{{ t('members.iConfirmThisChangeAffects') }}</label>
        <FormActions class="member-actions">
          <el-button :disabled="!available || (loading)" @click="unknown ? resolveUnknown() : dialog = false">{{ t('members.cancel') }}</el-button>
          <el-button :type="revoking ? 'danger' : 'primary'" native-type="submit" :disabled="!available || (loading || unknown || !ack || !subject.trim())">{{ revoking ? t('members.confirmRevocation') : t('members.save') }}</el-button>
        </FormActions>
      </el-form>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import { isUnknownMutation } from '@/starter/errors'
import FormActions from '@/components/starter/FormActions.vue'
import EntityId from '@/components/starter/EntityId.vue'
import { t } from '@/starter/locale'
import RowActions from '@/components/starter/RowActions.vue'
import { actionScope } from '@/starter/permissions'
import PageContainer from '@/components/starter/PageContainer.vue'
import Feedback from '@/components/starter/Feedback.vue'
import StatusBadge from '@/components/starter/StatusBadge.vue'
import IconAction from '@/components/starter/IconAction.vue'
import { Refresh } from '@element-plus/icons-vue'
import { useModalPause } from '@/starter/presentation'
import { usePageContext, useDirty, usePageLoader, errorText, confirmAction } from '@/starter/page'
const { tenant, capabilities, available } = usePageContext()
const tenants = computed(() => capabilities.value.managedTenants || [])

import { computed, onMounted, ref, useId } from 'vue'
const formPrefix = useId()
import { listMembers, createMember, updateMember, revokeMember } from '@/api/starter/members'

const scopeLabels = computed(() => ({ none: t('scope.none'), own: t('scope.own'), tenant: t('scope.tenant') }))
const noticeKey = ref(''), failure = ref(null), unknown = ref(false)
const notice = computed(() => noticeKey.value ? t(noticeKey.value) : '')
const error = computed(() => failure.value ? errorText(failure.value) : '')
const rows = ref([]), offset = ref(0)
const enabled = computed(() => capabilities.value.memberManagement), loading = ref(false), dialog = ref(false)
const memberEnabled = ref(true)
const canManage = computed(() => actionScope('members', 'manage') !== 'none')
const subject = ref(''), readScope = ref('own'), writeScope = ref('none'), ack = ref(false)
const editing = ref(null), revoking = ref(false), added = ref(''), alreadyMember = ref(false)
// Accept a bare account ID or the full "gva:" subject; the service validates either way.
const accountSubject = (value) => { const v = value.trim(); return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) ? 'gva:' + v.toLowerCase() : v }
useModalPause(dialog)
useDirty(() => dialog.value && (subject.value !== (editing.value?.subject || '') || readScope.value !== (editing.value?.readScope || 'own') || writeScope.value !== (editing.value?.writeScope || 'none') || memberEnabled.value !== (editing.value?.enabled ?? true) || ack.value))
let targetTenant = '', requestId = 0
const revoked = (row) => !row.enabled
// Display names come from the tenant membership lookup; the identifier stays available beside it.
const memberName = (row) => (row.displayName || t('owner.unnamed')) + (row.self ? ' ' + t('members.you') : '')
function handleError(err) {
  failure.value = err
}
async function load() {
  const current = ++requestId
  if (!available.value || !tenant.value) return
  loading.value = true
  failure.value = null
  try {
    const result = await listMembers(tenant.value, offset.value)
    if (current === requestId) rows.value = result.data || []
  } catch (err) { if (current === requestId) handleError(err) }
  finally { if (current === requestId) loading.value = false }
}
async function refresh() { await load() }
function page(delta) { offset.value += delta; return load() }
function open(row = null, revoke = false) {
  if (unknown.value || loading.value || !available.value) return
  editing.value = row ? { ...row } : null
  revoking.value = revoke
  targetTenant = tenant.value
  subject.value = row?.subject || ''
  readScope.value = row?.readScope || 'own'
  writeScope.value = row?.writeScope || 'none'
  memberEnabled.value = row?.enabled ?? true
  ack.value = false
  failure.value = null
  alreadyMember.value = false
  added.value = ''
  dialog.value = true
}
async function resolveUnknown() { try { await confirmAction(t('crud.closeUnknown'), t('crud.finishUnknown')); unknown.value = false; dialog.value = false; await load() } catch { /* Explicit confirmation is required. */ } }
async function save() {
  noticeKey.value = ''
  if (!ack.value || loading.value || !available.value || unknown.value) return
  const target = targetTenant, row = editing.value
  const values = { enabled: memberEnabled.value, readScope: readScope.value, writeScope: writeScope.value, ackSharedPolicy: ack.value }
  loading.value = true
  failure.value = null
  try {
    if (revoking.value) await revokeMember(target, row, ack.value)
    else if (row) await updateMember(target, row, values)
    else await createMember(target, accountSubject(subject.value), values)
    noticeKey.value = 'members.membershipChangesSaved'
    added.value = !row && !revoking.value ? accountSubject(subject.value) : ''
    dialog.value = false
    if (tenant.value === target) await load()
  } catch (err) {
    if (isUnknownMutation(err)) unknown.value = true
    // Creating a membership has no prior version, so a conflict means the account is already a member.
    if (!row && !revoking.value && err.response?.status === 409) { failure.value = null; alreadyMember.value = true }
    else handleError(err)
  } finally { loading.value = false }
}
usePageLoader(load)
onMounted(refresh)
</script>

<style scoped>

.member-field { margin-block-end: 1rem; }
.member-field select { inline-size: min(100%, 16rem); }
.starter-check { display: flex; align-items: center; gap: .5rem; min-block-size: 44px; color: var(--starter-text); }
.starter-check input { inline-size: 1.125rem; block-size: 1.125rem; }
.member-dialog-heading { display: flex; flex-wrap: wrap; gap: .75rem; align-items: center; padding-inline-end: 2rem; }
.member-dialog-heading h2 { margin: 0; font-size: 1.125rem; }
.member-cards { display: none; list-style: none; padding: 0; }
@media (max-width: 50rem) { .member-desktop { display: none; } .member-cards { display: grid; gap: .75rem; } .member-cards dl { display: grid; grid-template-columns: 1fr 1fr; gap: .5rem; } .member-cards dd { margin: 0; } }
.member-actions { justify-content: flex-end; }
</style>
