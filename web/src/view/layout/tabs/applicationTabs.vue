<template>
  <nav v-if="items.length" aria-label="已打开页面" class="application-tabs">
    <div v-for="item in items" :key="item.fullPath" class="application-tab">
      <router-link :to="item.fullPath" custom v-slot="{ href, navigate }"><a :href="href" :aria-current="route.fullPath === item.fullPath ? 'page' : undefined" @click="navigate">{{ item.title }}</a></router-link>
      <IconAction :icon="Close" :label="`关闭${item.title}`" @click="emit('close', item)" />
    </div>
  </nav>
</template>
<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
import IconAction from '@/components/starter/IconAction.vue'
import { Close } from '@element-plus/icons-vue'
defineProps({ items: { type: Array, required: true } })
const emit = defineEmits(['close'])
</script>
<style scoped>
.application-tabs { display: flex; gap: .5rem; overflow-x: auto; flex-shrink: 0; padding: .5rem; border-bottom: 1px solid var(--starter-border); background: var(--starter-surface); }
.application-tab { display: flex; align-items: center; gap: .5rem; flex-shrink: 0; max-inline-size: min(100%, 24rem); padding-inline: .5rem; border: 1px solid var(--el-border-color); border-radius: var(--el-border-radius-base); }
a { color: inherit; text-decoration: none; padding: .5rem .25rem; min-inline-size: 0; }
a[aria-current="page"] { font-weight: 700; text-decoration: underline; text-underline-offset: .3rem; }
</style>
