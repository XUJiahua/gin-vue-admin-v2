import { createRouter, createWebHashHistory } from 'vue-router'
import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import { refreshContext, chooseTenant, commitNavigation } from '../../src/starter/context'
import GeneratedInstances from './GeneratedInstances.vue'

// Exactly one app, sharing the original server-confirmed Starter context.
// No fake principal, per-app ID prefixes, production route or component switches.
try {
  await refreshContext()
  const route = { fullPath: '/starter/workorders?tenant=alpha', query: { tenant: 'alpha' }, name: 'StarterWorkorders', meta: { title: '工单管理' } }
  commitNavigation(route, chooseTenant(route))
  const router = createRouter({ history: createWebHashHistory(), routes: [{ path: '/starter/workorders', name: 'StarterWorkorders', component: GeneratedInstances }] })
  await router.push('/starter/workorders?tenant=alpha')
  await router.isReady()
  createApp(GeneratedInstances).use(router).use(ElementPlus).mount('#app')
} catch (error) {
  document.getElementById('fixture-error').textContent = error.message
}
