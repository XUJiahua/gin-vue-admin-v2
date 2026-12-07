<template>
  <el-tooltip :content="label" :visible="hint" :virtual-ref="hintAnchor" virtual-triggering placement="bottom" :show-arrow="false" />
    <button ref="actionButton" v-bind="$attrs" type="button" class="starter-icon-action" :aria-label="label" :aria-pressed="pressed" :aria-disabled="disabled || loading || undefined" :aria-busy="loading || undefined" @click="activate" @focus="hint = true" @blur="hint = false" @mouseenter="hint = true" @mouseleave="hint = false" @keydown.esc="hint = false">
      <component :is="loading ? Loading : icon" aria-hidden="true" focusable="false" :class="{ 'starter-icon-loading': loading }" />
    </button>
</template>
<script setup>
import { computed, ref } from 'vue'
import { Loading } from '@element-plus/icons-vue'
defineOptions({ inheritAttrs: false })
const props = defineProps({
  icon: { type: [Object, Function], required: true },
  label: { type: String, required: true },
  disabled: Boolean,
  loading: Boolean,
  pressed: { type: Boolean, default: undefined }
})
const emit = defineEmits(['click'])
const hint = ref(false)
const actionButton = ref(null)
// Geometry-only reference keeps Tooltip from owning the action's ARIA state.
const hintAnchor = computed(() => actionButton.value ? {
  getBoundingClientRect: () => actionButton.value.getBoundingClientRect(),
  contextElement: actionButton.value
} : undefined)
function activate(event) {
  if (!props.disabled && !props.loading) { hint.value = false; emit('click', event) }
}
</script>
<style scoped>
.starter-icon-action { display: inline-flex; flex: none; align-items: center; justify-content: center; min-inline-size: max(44px, 2.75rem); min-block-size: max(44px, 2.75rem); padding: .625rem; border: 1px solid transparent; border-radius: .5rem; background: transparent; color: var(--starter-muted, var(--el-text-color-regular)); cursor: pointer; }
.starter-icon-action svg { inline-size: 1.25rem; block-size: 1.25rem; pointer-events: none; }
.starter-icon-action:hover { background: var(--starter-tint, var(--el-fill-color-light)); color: var(--starter-accent, var(--el-color-primary)); }
.starter-icon-action:focus-visible { outline: 2px solid var(--starter-focus, var(--el-color-primary)); outline-offset: 2px; }
.starter-icon-action[aria-disabled="true"] { cursor: not-allowed; color: var(--starter-muted, var(--el-text-color-secondary)); border-style: dashed; border-color: currentColor; }
@media (forced-colors: active) { .starter-icon-action { border-color: ButtonText; color: ButtonText; } .starter-icon-action:focus-visible { outline-color: Highlight; } .starter-icon-action[aria-disabled="true"] { color: GrayText; } }
</style>
