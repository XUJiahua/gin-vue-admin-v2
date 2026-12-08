import { reactive } from 'vue'
import request, { clientEvents } from '@/api/starter/client'
import { session } from './session'
import { nextView } from './modules/registry'
export const application = reactive({ context: null, tenant: '', status: 'initial', error: '', location: '', view: '', dirty: false, tabs: [], notice: '' })
let pending = null
let sequence = 0
export function tenantRange(context = application.context) {
  return context?.capabilities.spaces.filter(space => space.kind === 'tenant').map(space => space.tenantId) || []
}
export function spaceOptions(context = application.context) {
  return context?.capabilities.spaces.map(space => ({ value: space.kind === 'platform' ? '' : space.tenantId, label: space.displayName })) || []
}
function validate(me, capabilities) {
  if (typeof me?.account?.id !== 'string' || capabilities?.format !== 'starter-capabilities/v4' || typeof capabilities.fingerprint !== 'string' || !Array.isArray(capabilities.spaces) || !Array.isArray(capabilities.enabledModules) || capabilities.enabledModules.some(id => typeof id !== 'string' || !/^[a-z][a-z0-9]*$/.test(id)) || new Set(capabilities.enabledModules).size !== capabilities.enabledModules.length || capabilities.spaces.some(space => !['platform', 'tenant'].includes(space.kind) || typeof space.displayName !== 'string' || !space.actions || !space.permissions || space.kind === 'tenant' && !/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/.test(space.tenantId))) throw Error('应用上下文版本不兼容')
  return { ...me, principal: { subject: `gva:${me.account.id}` }, capabilities }
}
export function clearContext() {
  sequence++; pending = null
  Object.assign(application, { context: null, tenant: '', status: 'initial', error: '', location: '', view: '', dirty: false, tabs: [], notice: '' })
}
export function refreshContext() {
  if (session.reconcile()) clearContext()
  if (pending) return pending
  const stamp = session.capture(); const seq = ++sequence
  application.status = application.context ? 'refreshing' : 'loading'
  const promise = Promise.all([
    request({ url: '/starter/me', method: 'get', sessionOnly: true }),
    request({ url: '/starter/capabilities', method: 'get', sessionOnly: true })
  ]).then(([me, caps]) => {
    if (!session.sameSession(stamp) || seq !== sequence) return
    const context = validate(me.data, caps.data)
    const previous = application.context
    if (previous && previous.principal.subject !== context.principal.subject) {
      session.invalidate(stamp); clearContext(); throw Error('账号已变化，请重新确认登录')
    }
    // Confirmed permission changes remove protected state; network errors do not.
    const reduced = previous && (previous.capabilities.fingerprint !== context.capabilities.fingerprint || previous.capabilities.enabledModules.join(',') !== context.capabilities.enabledModules.join(','))
    if (reduced) {
      session.changeView(); application.dirty = false
    }
    application.context = context; application.status = 'ready'; application.error = ''; session.confirm()
    return context
  }).catch((err) => {
    if (session.sameSession(stamp) && seq === sequence) { application.status = 'unavailable'; application.error = err.message === '应用上下文版本不兼容' ? { key: 'shell.incompatible' } : err.message === '账号已变化，请重新确认登录' ? { key: 'shell.accountChanged' } : { key: 'shell.contextUnavailable' } }
    throw err
  }).finally(() => { if (pending === promise) pending = null })
  pending = promise
  return promise
}
export function chooseTenant(route) {
  const range = tenantRange(); const platform = application.context?.capabilities.spaces.some(space => space.kind === 'platform')
  if (platform && (route.query.space === 'platform' || route.path.startsWith('/starter/platform/'))) return ''
  const hint = route.query.tenant
  if (range.includes(hint)) return hint
  if (range.includes(application.tenant)) return application.tenant
  if (platform) return ''
  return range.length === 1 ? range[0] : ''
}
export function commitNavigation(route, tenant) {
  const { view, changed } = nextView(application, route, tenant)
  if (changed) {
    session.changeView(); application.dirty = false
  }
  application.location = route.fullPath; application.view = view; application.tenant = tenant
  if (route.name !== 'StarterHome') {
    const key = `${route.path}:${tenant}`
    const tab = application.tabs.find(item => item.key === key)
    if (tab) { tab.fullPath = route.fullPath; tab.title = route.meta.title }
    else application.tabs.push({ key, fullPath: route.fullPath, title: route.meta.title })
  }
}

clientEvents.addEventListener('forbidden', () => { refreshContext().catch(() => {}) })
clientEvents.addEventListener('unavailable', () => {
  application.status = 'unavailable'
  application.error = { key: 'shell.permissionUnavailable' }
})
