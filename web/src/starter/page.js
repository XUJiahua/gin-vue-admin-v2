import { locale, t } from './locale'
import { errorMessage } from './errors'
import { computed, onUnmounted, watch } from 'vue'
import { ElMessageBox } from 'element-plus'
import { epochs, session } from './session'
import { application } from './context'
import { pauseForModal } from './presentation'
// A page receives only the committed application context; selection is never
// inferred again from a separate /me request or a private tenant dropdown.
export function usePageContext() {
  return {
    hasTenant: computed(() => application.context?.capabilities.spaces.some(space => space.kind === 'tenant' && space.tenantId === application.tenant) || false),
    principal: computed(() => application.context?.principal.subject || ''),
    tenant: computed(() => application.tenant),
    capabilities: computed(() => application.context?.capabilities || {}),
    contextError: computed(() => application.error?.key ? t(application.error.key) : ''),
    available: computed(() => application.status === 'ready' && epochs.status === 'ready')
  }
}
export function useDirty(value) {
  watch(value, (dirty) => { application.dirty = dirty }, { flush: 'sync' })
  onUnmounted(() => { application.dirty = false })
}
export const errorText = err => errorMessage(err, locale.value)

export function usePageLoader(load) {
  watch(() => application.status, (status, before) => { if (status === 'ready' && before !== 'ready') load() })
}

// Confirmations are UI actions scoped before the await, not just HTTP requests
// stamped afterwards. A departed view must never start a new mutation.
export async function confirmAction(message, title, options) {
  const stamp = session.capture()
  const release = pauseForModal()
  try { await ElMessageBox.confirm(message, title, { customClass: 'starter-application starter-confirmation', ...options, ...(options?.customClass ? { customClass: options.customClass } : {}) }) } finally { release() }
  if (!session.current(stamp)) throw Object.assign(new Error('操作所属视图已离开'), { stale: true })
}
