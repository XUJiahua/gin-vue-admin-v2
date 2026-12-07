<template>
  <div class="entity-id">
    <span v-if="label" class="entity-name">{{ label }}</span>
    <details v-if="value"><summary>完整标识 <span class="entity-id-preview">{{ summary }}</span></summary><code>{{ value }}</code></details>
    <span v-else>暂无标识</span>
    <IconAction v-if="value" :icon="CopyDocument" :label="`复制标识 ${value}`" @click="copy" />
    <span :id="feedbackId" role="status" aria-atomic="true">{{ feedback }}</span>
    <label v-if="copyFailed" :for="`${feedbackId}-copy`" class="entity-copy-fallback">完整标识，可选中复制<input :id="`${feedbackId}-copy`" ref="fallback" :value="value" readonly :aria-describedby="feedbackId" @focus="$event.target.select()"></label>
  </div>
</template>
<script setup>
import { computed, nextTick, ref, useId } from 'vue'
import { CopyDocument } from '@element-plus/icons-vue'
import IconAction from './IconAction.vue'
const props = defineProps({ value: { type: String, default: '' }, label: { type: String, default: '' } })
const summary = computed(() => { const points = Array.from(props.value || ''); return points.length > 18 ? points.slice(0, 8).join('') + '…' + points.slice(-6).join('') : props.value })
const feedback = ref(''), copyFailed = ref(false), fallback = ref(), feedbackId = useId()
async function copy() {
  feedback.value = ''; copyFailed.value = false
  try { await navigator.clipboard.writeText(props.value); feedback.value = '已复制完整标识' }
  catch { feedback.value = '复制失败，请在完整标识文本框中选中复制'; copyFailed.value = true; await nextTick(); fallback.value?.focus() }
}
</script>
<style scoped>
.entity-id { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; min-inline-size: 0; }
.entity-name, details, code { max-inline-size: 100%; overflow-wrap: anywhere; }
.entity-name { font-weight: 600; }
summary { cursor: pointer; padding-block: .625rem; min-block-size: max(44px, 2.75rem); box-sizing: border-box; }
summary:focus-visible { outline: 2px solid var(--el-color-primary); outline-offset: 2px; }
.entity-copy-fallback { display: grid; gap: .25rem; inline-size: 100%; font-size: .875rem; }
.entity-copy-fallback input { min-block-size: max(44px, 2.75rem); box-sizing: border-box; inline-size: 100%; min-inline-size: 0; border: 1px solid var(--starter-input-border, var(--el-border-color)); border-radius: .25rem; padding: .5rem; }
.entity-id-preview { font-family: monospace; font-size: .875rem; color: var(--starter-muted, var(--el-text-color-secondary)); }
code { display: block; font-size: 1rem; user-select: all; }
</style>
