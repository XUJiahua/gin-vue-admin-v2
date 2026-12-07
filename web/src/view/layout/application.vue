<template>
  <LayoutFrame class="application-frame">
    <template #header>
    <a href="#starter-main" :inert="drawer" class="skip-navigation" @click.prevent="focusMain">跳过导航</a>
    <HeaderFrame :inert="drawer" class="application-header">
      <div class="application-header-main">
      <IconAction id="application-navigation-trigger" ref="menuButton" :icon="Menu" :label="drawer ? '关闭业务导航' : '打开业务导航'" aria-controls="application-drawer" class="mobile-menu" :aria-expanded="drawer" @click="drawer = !drawer" />
      <router-link to="/starter" class="application-brand"><Logo /><span>{{ $GIN_VUE_ADMIN.appName }}</span></router-link>
      <div class="application-tools">
        <PreviewVersion :paused="modalOpen || application.dirty || authBusy" />
        <IconAction :icon="Refresh" label="刷新权限" @click="refresh" />
        <IconAction :icon="appStore.isDark ? Sunny : Moon" :label="appStore.isDark ? '切换主题：使用浅色' : '切换主题：使用深色'" @click="appStore.toggleTheme(!appStore.isDark)" />
        <AboutLicense />
        <IconAction :icon="SwitchButton" label="退出登录" :disabled="authBusy" :loading="authBusy" @click="logout" />
      </div>
      </div>
      <div class="application-context">
      <nav aria-label="面包屑" class="application-breadcrumb"><ol>
        <li><span v-if="route.name === 'StarterHome'" aria-current="page">工作台</span><router-link v-else :to="{ path: '/starter', query: { tenant: application.tenant } }">工作台</router-link></li>
        <li v-if="location.owner"><router-link :to="{ name: location.owner.name, query: { tenant: application.tenant } }">{{ location.owner.title }}</router-link></li>
        <li v-if="route.name !== 'StarterHome'"><span aria-current="page">{{ location.current?.title || route.meta.title }}</span></li>
      </ol></nav>
      <span v-if="application.context" class="application-user">当前账号：{{ application.context.user?.displayName || application.context.principal.subject }}</span>
      <label class="tenant-label">当前租户<el-select :model-value="application.tenant" aria-label="当前租户" @change="selectTenant"><el-option v-for="tenant in tenantRange()" :key="tenant" :label="tenant" :value="tenant" /></el-select></label>
      </div>
    </HeaderFrame>
    </template>
    <template #aside>
    <aside :inert="drawer" :class="{ collapsed }" class="application-sidebar"><ApplicationNav :active-name="location.activeName" :pages="visiblePages" :tenant="application.tenant" :collapsed="collapsed" /><IconAction class="collapse-navigation" :icon="collapsed ? Expand : Fold" :aria-expanded="!collapsed" :label="collapsed ? '展开导航' : '折叠导航'" @click="collapsed = !collapsed" /></aside>
    </template>
    <template #tabs><ApplicationTabs :inert="drawer" :items="application.tabs" @close="(tab) => closeApplicationTab(router, tab)" /></template>
    <el-drawer id="application-drawer" v-model="drawer" title="业务导航" direction="ltr" size="85%" class="starter-application application-drawer" @closed="restoreNavigationFocus"><ApplicationNav :active-name="location.activeName" :pages="visiblePages" :tenant="application.tenant" @navigate="drawer = false" /></el-drawer>
    <main :inert="drawer" id="starter-main" ref="main" tabindex="-1" class="application-main">
      <el-alert v-if="application.error || error" :title="error || application.error" type="error" :closable="false" />
      <template v-if="!application.context">
        <h1>工作台</h1><p>{{ application.status === 'loading' ? '正在确认身份与权限…' : '应用暂不可用，请重试或登录。' }}</p>
        <el-button @click="refresh">重试</el-button><router-link to="/login">登录</router-link>
      </template>
      <template v-else-if="blocked"><h1>{{ route.meta.title }}</h1><el-result :title="blocked"><template #extra><router-link to="/starter">返回工作台</router-link></template></el-result></template>
      <div v-else :inert="contentInert"><router-view v-slot="{ Component }"><component :is="Component" :key="epochs.viewEpoch" /></router-view></div>

    </main>
  </LayoutFrame>
</template>
<script setup>
import { useAppStore } from '@/pinia'
import { computed, onMounted, onUnmounted, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LayoutFrame from './frame.vue'
import HeaderFrame from './header/frame.vue'
import PreviewVersion from '@/components/starter/PreviewVersion.vue'
import Logo from '@/components/logo/index.vue'
import IconAction from '@/components/starter/IconAction.vue'
import AboutLicense from '@/components/starter/AboutLicense.vue'
import { Menu, Refresh, Sunny, Moon, SwitchButton, Expand, Fold } from '@element-plus/icons-vue'
import { modalOpen, useModalPause } from '@/starter/presentation'
import ApplicationTabs from './tabs/applicationTabs.vue'
import ApplicationNav from './aside/applicationNav.vue'
import { application, clearContext, refreshContext, tenantRange } from '@/starter/context'
import { pageStatus, requestNavigation, closeApplicationTab, cancelNavigationConfirmation } from '@/starter/navigation'
import { navigationPages, navigationLocation } from '@/starter/modules/registry'
import { pages } from '@/starter/modules'
import { epochs, session } from '@/starter/session'
import { endStarterSession } from '@/api/starter/auth'
import { confirmAction } from '@/starter/page'
const appStore = useAppStore()
const route = useRoute(); const router = useRouter()
const collapsed = ref(false)
const drawer = ref(false); const menuButton = ref(); const main = ref(); const error = ref(''); const authBusy = ref(false)
useModalPause(drawer)
const visiblePages = computed(() => navigationPages(pages, application.context, application.tenant))
const location = computed(() => navigationLocation(pages, route.name, application.context, application.tenant))
const blocked = computed(() => pageStatus(route))
// Keep a tunnel draft focused during a background refresh. Its available=false
// still blocks every write; confirmed context changes retain viewEpoch unmount.
const contentInert = computed(() => epochs.status !== 'ready' || authBusy.value || (application.status !== 'ready' && !(application.status === 'refreshing' && location.value.current?.module === 'tunnel')))
async function restoreNavigationFocus(event) {
  event?.preventDefault()
  drawer.value = false
  await nextTick()
  document.getElementById('application-navigation-trigger')?.focus()
}
const focusMain = () => main.value?.focus()
async function refresh() { try { await refreshContext() } catch { /* Store presents retry. */ } }
const selectTenant = (tenant) => requestNavigation(router, { path: route.path, query: { ...route.query, tenant } })
async function logout() {
  if (application.dirty) { try { await confirmAction('退出将丢失未保存修改。', '退出登录') } catch { return } }
  authBusy.value = true; error.value = ''
  try {
    session.retryAuthentication()
    await session.authenticate(() => endStarterSession())
    clearContext(); await router.replace('/login')
  } catch { error.value = '退出结果未知，已锁定操作，请重试退出。' }
  finally { authBusy.value = false }
}
watch(() => epochs.status, (status) => { if (status === 'expired') { cancelNavigationConfirmation(); clearContext(); router.replace('/login') } })
watch(() => epochs.viewEpoch, cancelNavigationConfirmation)
const beforeUnload = (event) => { if (application.dirty) { event.preventDefault(); event.returnValue = '' } }
onMounted(() => { window.addEventListener('focus', refresh); window.addEventListener('beforeunload', beforeUnload) })
onUnmounted(() => { cancelNavigationConfirmation(); window.removeEventListener('focus', refresh); window.removeEventListener('beforeunload', beforeUnload) })
</script>
<style>
.application-sidebar { inline-size: 14rem; flex-shrink: 0; border-inline-end: 1px solid var(--starter-border); background: var(--starter-surface); }
.application-sidebar.collapsed { inline-size: 4.75rem; }
.collapse-navigation { margin: .75rem; }
.application-header { padding: .75rem 1.25rem; }
.application-header-main, .application-context, .application-tools { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; min-inline-size: 0; }
.application-header-main { justify-content: space-between; }
.application-tools { gap: .25rem; }
.application-context { margin-block-start: .5rem; padding-block-start: .75rem; border-block-start: 1px solid var(--starter-border); }
.application-brand { display: flex; align-items: center; gap: .5rem; font-size: 1.125rem; font-weight: 700; color: inherit; text-decoration: none; min-inline-size: 0; }
.application-breadcrumb { flex: 1; min-inline-size: 0; overflow-wrap: anywhere; }
.application-breadcrumb ol { display: flex; flex-wrap: wrap; gap: .5rem; list-style: none; padding: 0; margin: 0; }
.application-breadcrumb li + li::before { content: "/" / ""; margin-inline-end: .5rem; color: var(--starter-muted); }
.application-breadcrumb [aria-current] { font-weight: 600; }
.application-breadcrumb a { color: var(--starter-accent); }
.application-user { max-inline-size: 20rem; overflow-wrap: anywhere; color: var(--starter-muted); font-size: .875rem; }
.tenant-label { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; min-inline-size: 0; }
.tenant-label .el-select { inline-size: 10rem; max-inline-size: 100%; }
.application-main { min-inline-size: 0; padding: 1.75rem; }
.application-main .starter-projects { max-width: none; margin: 0; padding: 0; }
.skip-navigation { position: fixed; inset-block-start: -100px; z-index: 3000; background: var(--starter-surface); padding: .75rem; }
.skip-navigation:focus { inset-block-start: 0; }
.application-header .starter-icon-action.mobile-menu { display: none; }
.application-drawer { max-inline-size: min(22rem, calc(100vw - 1rem)); }
@media (max-width: 50rem) {
  .application-sidebar { display: none; }
  .application-header { padding: .75rem; }
  .application-header-main { justify-content: flex-start; }
  .application-tools { margin-inline-start: auto; }
  .application-breadcrumb { flex-basis: 100%; }
  .application-header .starter-icon-action.mobile-menu { display: inline-flex; }
  .application-brand span { font-size: 1rem; }
  .application-main { padding: 1rem .75rem; }
}
</style>
