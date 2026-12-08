<template>
  <LayoutFrame class="application-frame">
    <template #header>
    <a href="#starter-main" :inert="drawer" class="skip-navigation" @click.prevent="focusMain">{{ t('nav.skip') }}</a>
    <HeaderFrame :inert="drawer" class="application-header">
      <div class="application-header-main">
      <IconAction id="application-navigation-trigger" ref="menuButton" :icon="Menu" :label="drawer ? t('nav.close') : t('nav.open')" aria-controls="application-drawer" class="mobile-menu" :aria-expanded="drawer" @click="drawer = !drawer" />
      <router-link to="/starter" class="application-brand" :aria-label="applicationName"><ApplicationBrand /></router-link>
      <ToolsDisclosure :label="t('shell.tools')"><div class="application-tools">
        <LanguagePicker />
        <IconAction :icon="Refresh" :label="t('shell.refresh')" @click="refresh" />
        <IconAction :icon="appStore.isDark ? Sunny : Moon" :label="appStore.isDark ? t('shell.light') : t('shell.dark')" @click="appStore.toggleTheme(!appStore.isDark)" />
        <AboutLicense />
        <IconAction :icon="SwitchButton" :label="t('shell.logout')" :disabled="authBusy" :loading="authBusy" @click="logout" />
      </div></ToolsDisclosure>
      </div>
      <div class="application-context">
      <nav :aria-label="t('nav.breadcrumb')" class="application-breadcrumb"><ol>
        <li><span v-if="route.name === 'StarterHome'" aria-current="page">{{ t('nav.home') }}</span><router-link v-else :to="{ path: '/starter', query: { tenant: application.tenant } }">{{ t('nav.home') }}</router-link></li>
        <li v-if="location.owner"><router-link :to="{ name: location.owner.name, query: { tenant: application.tenant } }">{{ pageTitle(location.owner) }}</router-link></li>
        <li v-if="route.name !== 'StarterHome'"><span aria-current="page">{{ routeTitle(route) }}</span></li>
      </ol></nav>
      <PreviewVersion class="application-build" :paused="modalOpen || application.dirty || authBusy" />
      <span v-if="application.context" class="application-user">{{ t('shell.account') }}{{ application.context.user?.displayName || application.context.principal.subject }}</span>
      <label class="tenant-label"><span class="tenant-caption">{{ t('shell.tenant') }}</span><el-select :model-value="application.tenant" :aria-label="t('shell.tenant')" @change="selectTenant"><el-option v-for="tenant in tenantRange()" :key="tenant" :label="tenant" :value="tenant" /></el-select></label>
      </div>
    </HeaderFrame>
    </template>
    <template #aside>
    <aside :inert="drawer" :class="{ collapsed }" class="application-sidebar"><ApplicationNav :active-name="location.activeName" :pages="visiblePages" :tenant="application.tenant" :collapsed="collapsed" /><IconAction class="collapse-navigation" :icon="collapsed ? Expand : Fold" :aria-expanded="!collapsed" :label="collapsed ? t('nav.expand') : t('nav.collapse')" @click="collapsed = !collapsed" /></aside>
    </template>
    <template #tabs><ApplicationTabs :inert="drawer" :items="application.tabs" @close="(tab) => closeApplicationTab(router, tab)" /></template>
    <el-drawer id="application-drawer" v-model="drawer" :title="t('nav.business')" direction="ltr" size="85%" class="starter-application application-drawer" @closed="restoreNavigationFocus"><ApplicationNav :active-name="location.activeName" :pages="visiblePages" :tenant="application.tenant" @navigate="drawer = false" /></el-drawer>
    <main :inert="drawer" id="starter-main" ref="main" tabindex="-1" class="application-main">
      <el-alert v-if="application.error || error" :title="error ? t(error) : application.error?.key ? t(application.error.key) : ''" type="error" :closable="false" />
      <template v-if="!application.context">
        <h1>{{ t('nav.home') }}</h1><p>{{ application.status === 'loading' ? t('shell.loading') : t('shell.unavailable') }}</p>
        <el-button @click="refresh">{{ t('common.retry') }}</el-button><router-link to="/login">{{ t('common.signIn') }}</router-link>
      </template>
      <template v-else-if="blocked"><h1>{{ routeTitle(route) }}</h1><el-result :title="blocked"><template #extra><router-link to="/starter">{{ t('shell.return') }}</router-link></template></el-result></template>
      <div v-else :inert="application.status !== 'ready' || epochs.status !== 'ready' || authBusy"><router-view v-slot="{ Component }"><component :is="Component" :key="epochs.viewEpoch" /></router-view></div>

    </main>
  </LayoutFrame>
</template>
<script setup>
import { t } from '@/starter/locale'
import { applicationName } from '@/starter/branding'
import ApplicationBrand from '@/components/starter/ApplicationBrand.vue'
import { pageTitle, routeTitle } from '@/starter/page-title'
import ToolsDisclosure from '@/components/starter/ToolsDisclosure.vue'
import LanguagePicker from '@/components/starter/LanguagePicker.vue'
import { useAppStore } from '@/pinia'
import { computed, onMounted, onUnmounted, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import LayoutFrame from './frame.vue'
import HeaderFrame from './header/frame.vue'
import PreviewVersion from '@/components/starter/PreviewVersion.vue'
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
  if (application.dirty) { try { await confirmAction(t('shell.logoutConfirm'), t('shell.logout')) } catch { return } }
  authBusy.value = true; error.value = ''
  try {
    session.retryAuthentication()
    await session.authenticate(() => endStarterSession())
    clearContext(); await router.replace('/login')
  } catch { error.value = 'shell.logoutUnknown' }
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
.application-tools { gap: .5rem; }
.application-build { order: 4; }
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
  .application-context { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .25rem .5rem; }
  .application-breadcrumb { grid-column: 1; }
  .application-build { grid-column: 2; grid-row: 1; justify-self: end; }
  .application-user { grid-column: 1; }
  .tenant-label { grid-column: 2; justify-self: end; }
  .tenant-label .el-select { inline-size: 7.5rem; }
  .tenant-caption { position: absolute; clip-path: inset(50%); inline-size: 1px; block-size: 1px; overflow: hidden; }
  .application-header-main { gap: .5rem; }
  .application-header-main > .starter-tools-disclosure { margin-inline-start: auto; }
  .application-header .starter-icon-action.mobile-menu { display: inline-flex; }
  .application-brand span { font-size: 1rem; }
  .application-main { padding: 1rem .75rem; }
}
</style>
