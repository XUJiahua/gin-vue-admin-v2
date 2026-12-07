<template>
  <nav :aria-label="t('nav.business')" :class="{ collapsed }" class="application-nav">
    <router-link :to="{ path: '/starter', query: { tenant } }" @click="emit('navigate')">{{ t('nav.home') }}</router-link>
    <router-link v-for="page in pages" :key="page.name" :to="{ name: page.name, query: { tenant } }" custom v-slot="{ href, navigate }">
    <a :href="href" :aria-label="pageTitle(page)" :aria-current="activeName === page.name ? (route.name === page.name ? 'page' : 'location') : undefined" @click="(event) => { navigate(event); emit('navigate') }">
      <el-icon aria-hidden="true"><component :is="page.icon" /></el-icon><span>{{ pageTitle(page) }}</span></a>
    </router-link>
  </nav>
</template>
<script setup>
import { t } from '@/starter/locale'
import { pageTitle } from '@/starter/page-title'
import { useRoute } from 'vue-router'
const route = useRoute()
defineProps({ activeName: { type: String, default: '' }, pages: { type: Array, required: true }, collapsed: { type: Boolean, default: false }, tenant: { type: String, default: '' } })
const emit = defineEmits(['navigate'])
</script>
<style scoped>
.application-nav { display: grid; gap: .25rem; padding: .5rem; }
a { display: flex; align-items: center; gap: .75rem; padding: .9rem; color: var(--starter-muted); text-decoration: none; border-inline-start: 3px solid transparent; border-radius: .5rem; min-block-size: 2.75rem; box-sizing: border-box; }
a[aria-current] { border-inline-start-color: var(--el-color-primary); background: var(--starter-tint); color: var(--starter-text); font-weight: 650; }
.collapsed a span { display: none; }
a:hover { color: var(--starter-accent); background: var(--starter-raised); }
@media (forced-colors: active) { a[aria-current] { border-color: Highlight; } }
</style>
