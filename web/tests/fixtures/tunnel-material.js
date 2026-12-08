// Component-only synthetic state. No login, API, real token or permission claim.
/* global document, navigator, window */
import { createApp, h, nextTick, ref } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import EnrollmentDialog from '../../src/view/starter/tunnel/EnrollmentDialog.vue'
import { application } from '../../src/starter/context'
import { epochs } from '../../src/starter/session'
import { modalOpen } from '../../src/starter/presentation'

application.tenant = 'component-fixture'
application.context = { principal: { subject: 'synthetic-component-only' }, memberships: [], capabilities: {} }
application.status = 'ready'; epochs.status = 'ready'
const mounted = ref(true), component = ref(null)
let cleared = 0, copies = 0, retainedInput, cancelCleared = false, resolveCopy
const blobURLs = new Set(), createURL = URL.createObjectURL.bind(URL), revokeURL = URL.revokeObjectURL.bind(URL)
URL.createObjectURL = (blob) => { const url = createURL(blob); blobURLs.add(url); return url }
URL.revokeObjectURL = (url) => { blobURLs.delete(url); revokeURL(url) }
Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => { copies++; return new Promise(resolve => { resolveCopy = resolve }) } }, configurable: true })
document.addEventListener('click', event => { if (event.target.closest('a[download]')) event.preventDefault() }, true)
const button = label => [...document.querySelectorAll('dialog button')].find(node => node.textContent.trim() === label)
const show = () => component.value.show({ token: 'NOT A VALID DEVICE CREDENTIAL (component fixture)', agentId: 'synthetic-only', generation: 1, expiresAt: 'fixture' }, document.querySelector('#invoker'))
const app = createApp({ setup: () => () => h('section', [h('h1', '合成材料组件回归'), h('button', { id: 'invoker', type: 'button', onClick: show }, '打开合成材料'), mounted.value ? h(EnrollmentDialog, { ref: component, onCleared: () => cleared++ }) : null]) })
app.use(ElementPlus); app.mount('#fixture')
const snapshot = () => {
  const dialog = document.querySelector('dialog'), input = dialog?.querySelector('input') || retainedInput
  return { open: Boolean(dialog?.open), blank: input?.value === '', clearEvents: cleared, copies, liveBlobs: blobURLs.size, modalPaused: modalOpen.value, invokerFocused: document.activeElement?.id === 'invoker', cancelCleared }
}
window.tunnelMaterialFixture = {
  snapshot,
  retain: () => { retainedInput = document.querySelector('dialog input'); document.querySelector('dialog').addEventListener('cancel', () => { cancelCleared = snapshot().blank && cleared > 0 }, { once: true }) },
  button: label => button(label).click(),
  close: () => component.value.close(),
  cancel: () => document.querySelector('dialog').requestClose(),
  unmount: async () => { mounted.value = false; await nextTick() },
  transition: mode => {
    if (mode === 'tenant') application.tenant = 'other-component-fixture'
    if (mode === 'unavailable') application.status = 'unavailable'
    if (mode === 'session') epochs.sessionEpoch++
    if (mode === 'permissions') application.context = { ...application.context, capabilities: { fingerprint: 'synthetic-change' } }
  },
  reopen: async () => {
    const closed = new Promise(resolve => document.querySelector('dialog').addEventListener('close', resolve, { once: true }))
    button('关闭并清除').click(); show(); await closed; await nextTick()
  },
  resolveCopy: async () => { resolveCopy?.(); await Promise.resolve(); await nextTick() },
  exerciseHiddenActions: () => { button('复制令牌')?.click(); button('下载注册材料')?.click() }
}
