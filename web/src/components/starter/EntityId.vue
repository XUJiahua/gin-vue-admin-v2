<template>
  <div class="entity-id">
    <span v-if="label" class="entity-name">{{ label }}</span>
    <details v-if="value"><summary>完整标识</summary><code>{{ value }}</code></details>
    <span v-else>暂无标识</span>
    <IconAction v-if="value" :icon="CopyDocument" :label="`复制标识 ${value}`" @click="copy" />
    <span role="status" aria-atomic="true">{{ feedback }}</span>
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { CopyDocument } from '@element-plus/icons-vue'
import IconAction from './IconAction.vue'
const props = defineProps({ value: { type: String, default: '' }, label: { type: String, default: '' } })
const feedback = ref('')
async function copy() {
  feedback.value = ''
  try { await navigator.clipboard.writeText(props.value); feedback.value = '已复制完整标识' }
  catch { feedback.value = '复制失败，请展开完整标识后选中复制' }
}
</script>
<style scoped>
.entity-id { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; min-inline-size: 0; }
.entity-name, details, code { max-inline-size: 100%; overflow-wrap: anywhere; }
.entity-name { font-weight: 600; }
summary { cursor: pointer; padding-block: .625rem; min-block-size: max(44px, 2.75rem); box-sizing: border-box; }
summary:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 2px; }
code { display: block; font-size: .8rem; user-select: all; }
</style>
