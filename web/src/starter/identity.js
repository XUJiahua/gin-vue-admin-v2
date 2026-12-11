import { ref, computed, onUnmounted } from 'vue'
import request from '@/api/starter/client'
import { application, refreshContext } from './context'
import { session } from './session'
import { isUnknownMutation } from './errors'
import { errorText } from './page'
const identityErrors = Object.freeze({ invalid_current_password: '当前密码不正确', password_unchanged: '新密码不能与当前密码（含临时密码）相同', tenant_id_conflict: '租户 ID 已被使用，请修改后重试', last_owner_or_admin: '操作会撤掉最后一位所有者或平台管理员，请先完成交接', last_login_path: '操作会导致没有可登录的平台管理员，请先验证其他登录方式' })
export const identityErrorText = error => identityErrors[error.response?.data?.identityCode] || errorText(error)
export async function identityAPI(path, method = 'get', data) {
  try { return await request({ url: `/starter${path}`, method, data }) }
  catch (error) { if (method !== 'get' && isUnknownMutation(error)) error.unknownIdentityWrite = true; throw error }
}
export const tenantURL = (suffix = '') => `/tenants/${encodeURIComponent(application.tenant)}${suffix}`
export const ownAccountId = () => application.context?.account.id
export const textOrEmpty = value => value || '未提供'
export const localProvision = () => application.context?.authenticationMode !== 'oidc'
export function useIdentityTask() {
  const error = ref(''), working = ref(false), unknown = ref(false), notice = ref(''), detail = ref(null)
  const busy = computed(() => working.value || unknown.value)
  let disposed = false
  onUnmounted(() => { disposed = true })
  async function run(operation) {
    if (busy.value || disposed) return
    const stamp = session.capture()
    working.value = true; error.value = ''; detail.value = null
    try { const value = await operation(); return !disposed && session.current(stamp) ? value : undefined }
    catch (err) { if (!err.stale && !disposed && session.current(stamp)) { unknown.value ||= !!err.unknownIdentityWrite; error.value = unknown.value ? '写入结果未知，请重新加载页面后核对记录；当前页面不会重试。' : identityErrorText(err); detail.value = err.response?.data?.data || null } }
    finally { if (!disposed) working.value = false }
  }
  return { error, busy, notice, detail, run }
}
export async function copy(value) { await navigator.clipboard.writeText(value || '') }
export async function refreshIdentity() { await refreshContext() }
export function slugFromName(name) {
  const slug = name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100).replace(/-+$/g, '')
  if (slug) return slug
  const random = new Uint8Array(3); crypto.getRandomValues(random)
  return `tenant-${Array.from(random, byte => byte.toString(16).padStart(2, '0')).join('')}`
}
