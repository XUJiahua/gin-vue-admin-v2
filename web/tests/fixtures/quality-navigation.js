// Synthetic component state only; no API, identity or real downstream claim.
import { createApp, h, ref } from 'vue'
import { createRouter, createWebHashHistory, RouterView } from 'vue-router'
import ElementPlus, { ElDialog, ElSelect, ElOption, ElButton } from 'element-plus'
import 'element-plus/dist/index.css'
import StatusBadge from '../../src/components/starter/StatusBadge.vue'
const caption = '合成构造阶段', title = '合成任务详情', dialog = ref(false)
let release, requested = false
const gate = new Promise(resolve => { release = resolve })
const List = { setup: () => () => h('section', [
  h('h1', '合成任务列表'), h(StatusBadge, { label: caption, tone: 'neutral' }),
  h(ElButton, { onClick: () => { dialog.value = true } }, () => '编辑合成任务'),
  h(ElDialog, { modelValue: dialog.value, 'onUpdate:modelValue': v => { dialog.value = v }, title: '合成编辑', closeOnClickModal: false }, () => [
    h(ElSelect, { modelValue: 'constructor', placeholder: caption, 'aria-label': '合成任务状态' }, () => h(ElOption, { value: 'constructor', label: caption })),
    h(ElButton, { onClick: () => { dialog.value = false } }, () => '取消')
  ])
]) }
const Detail = { setup: () => () => h('section', [h('h1', title), h(StatusBadge, { label: caption, tone: 'neutral' })]) }
const router = createRouter({ history: createWebHashHistory(), routes: [{ path: '/', component: List }, { path: '/detail', component: async () => { requested = true; await gate; return Detail } }] })
const app = createApp({ setup: () => () => h('main', h(RouterView)) })
app.use(ElementPlus); app.use(router); await router.isReady(); app.mount('#fixture')
window.qualityNavigationFixture = { caption, title, release, requested: () => requested, duplicate: () => { const badge = document.querySelector('main .starter-status'); badge.after(badge.cloneNode(true)) } }
