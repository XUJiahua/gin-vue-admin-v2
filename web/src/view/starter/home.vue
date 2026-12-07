<template>
  <PageContainer title="工作台" :description="`当前租户：${application.tenant || '尚无可用租户'}`">
    <el-empty v-if="!available.length" description="当前租户尚无可用业务，请联系管理员。" />
    <ul v-else class="starter-home-links">
      <li v-for="page in available" :key="page.name"><router-link :to="{ name: page.name, query: { tenant: application.tenant } }"><el-icon aria-hidden="true"><component :is="page.icon" /></el-icon><span>{{ page.title }}</span><ArrowRight aria-hidden="true" /></router-link></li>
    </ul>
  </PageContainer>
</template>
<script setup>
import { computed } from 'vue'
import { ArrowRight } from '@element-plus/icons-vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import { pages } from '@/starter/modules'
import { application } from '@/starter/context'
import { navigationPages } from '@/starter/modules/registry'
const available = computed(() => navigationPages(pages, application.context, application.tenant))
</script>
<style scoped>
.starter-home-links { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr)); gap: 1rem; list-style: none; padding: 0; }
li { min-inline-size: 0; }
a { display: flex; align-items: center; gap: .75rem; min-block-size: 5rem; padding: 1.25rem; border: 1px solid var(--starter-border); border-radius: var(--starter-radius); background: var(--starter-surface); color: var(--starter-text); text-decoration: none; font-size: 1rem; font-weight: 600; }
a:hover { border-color: var(--starter-accent); }
span { flex: 1; }
svg { inline-size: 1.25rem; block-size: 1.25rem; flex: none; color: var(--starter-accent); }
</style>
