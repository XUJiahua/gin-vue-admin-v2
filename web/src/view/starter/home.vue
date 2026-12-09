<template>
  <PageContainer :title="t('nav.home')" :description="t('home.tenant', { tenant: application.tenant || t('home.noTenant') })">
    <el-empty v-if="!groups.length" :description="t('home.empty')" />
    <section v-for="group in groups" :key="group.id" class="starter-home-group" :aria-labelledby="`home-${group.id}`">
      <h2 :id="`home-${group.id}`">{{ t(`nav.group.${group.id}`) }}</h2>
      <ul class="starter-home-cards">
        <li v-for="page in group.pages" :key="page.name" class="starter-home-card">
          <el-icon class="starter-home-icon" aria-hidden="true"><component :is="page.icon" /></el-icon>
          <div class="starter-home-body">
            <router-link class="starter-home-link" :to="{ name: page.name, query: { tenant: application.tenant } }">{{ pageTitle(page) }}</router-link>
            <p v-if="page.descriptions">{{ page.descriptions[locale] }}</p>
          </div>
          <!-- Data pages offer a direct create entry when the effective actions allow it. -->
          <router-link v-if="canCreate(page)" class="el-button starter-home-create" :to="{ name: page.name, query: { tenant: application.tenant, create: '1' } }" :aria-label="t('home.createIn', { page: pageTitle(page) })">{{ t('common.new') }}</router-link>
        </li>
      </ul>
    </section>
  </PageContainer>
</template>
<script setup>
import { locale, t } from '@/starter/locale'
import { pageTitle } from '@/starter/page-title'
import { computed } from 'vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import { pages } from '@/starter/modules'
import { application } from '@/starter/context'
import { navigationPages } from '@/starter/modules/registry'
import { canAct } from '@/starter/permissions'
const available = computed(() => navigationPages(pages, application.context, application.tenant))
const groups = computed(() => ['business', 'admin'].map(id => ({ id, pages: available.value.filter(page => page.group === id) })).filter(group => group.pages.length))
const canCreate = page => page.group === 'business' && page.sharedView === true && page.createShortcut !== false && canAct(page.module, 'create')
</script>
<style scoped>
.starter-home-group { margin-block-end: 1.5rem; }
.starter-home-group h2 { font-size: 1rem; color: var(--starter-muted); margin: 0 0 .75rem; }
.starter-home-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); gap: 1rem; list-style: none; padding: 0; margin: 0; }
.starter-home-card { position: relative; display: flex; align-items: flex-start; gap: .75rem; padding: 1.25rem; border: 1px solid var(--starter-border); border-radius: var(--starter-radius); background: var(--starter-surface); min-inline-size: 0; }
.starter-home-card:hover { border-color: var(--starter-accent); }
.starter-home-icon { flex: none; font-size: 1.25rem; color: var(--starter-accent); margin-block-start: .125rem; }
.starter-home-body { flex: 1; min-inline-size: 0; }
.starter-home-link { font-weight: 650; color: var(--starter-text); text-decoration: none; display: inline-flex; min-block-size: 24px; align-items: center; }
/* The whole card is the link target for pointers; the name stays the accessible link. */
.starter-home-link::after { content: ''; position: absolute; inset: 0; border-radius: inherit; }
.starter-home-link:focus-visible { outline: none; }
.starter-home-card:has(.starter-home-link:focus-visible) { outline: 2px solid var(--starter-focus); outline-offset: 2px; }
.starter-home-body p { margin: .25rem 0 0; color: var(--starter-muted); font-size: .875rem; line-height: 1.5; overflow-wrap: anywhere; }
.starter-home-create { position: relative; z-index: 1; flex: none; min-block-size: 44px; text-decoration: none; }
</style>
