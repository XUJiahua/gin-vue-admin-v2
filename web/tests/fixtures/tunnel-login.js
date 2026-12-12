// Actual Login/client/session/router, synthetic noncredential HTTP fixture only.
import { createApp, h, onMounted } from 'vue'
import { createRouter, createWebHashHistory, RouterView } from 'vue-router'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import { store } from '../../src/pinia'
import { refreshContext, application } from '../../src/starter/context'
import { epochs } from '../../src/starter/session'
// Preload this actual SFC: the regression concerns request/document lifetimes,
// not a second lazy dependency scan while the synthetic router is transitioning.
import Login from '../../src/view/login/index.vue'

const OldAccount = {
  setup() {
    onMounted(() => { refreshContext().catch(() => {}) })
    return () => h('section', [h('h1', '合成先前账号'), h('button', { type: 'button', onClick: () => refreshContext().catch(() => {}) }, '请求旧账号状态')])
  }
}
const router = createRouter({ history: createWebHashHistory(), routes: [
  { path: '/starter', component: OldAccount },
  { path: '/login', component: Login }
] })
const app = createApp({ render: () => h(RouterView) })
app.use(store); app.use(router); app.use(ElementPlus); app.mount('#fixture')
window.tunnelLoginFixture = { snapshot: () => ({ ready: application.status === 'ready' && epochs.status === 'ready', expired: epochs.status === 'expired', epochChanged: epochs.sessionEpoch > 0 }) }
