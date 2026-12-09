<template>
  <el-tooltip :visible="hint" :virtual-ref="hintAnchor" virtual-triggering placement="bottom" :show-arrow="false" :popper-style="{ pointerEvents: hint ? 'auto' : 'none', padding: 0 }">
    <template #content><span class="starter-icon-hint" @mouseenter="enterHint" @mouseleave="hintHovered = false">{{ label }}</span></template>
  </el-tooltip>
    <button ref="actionButton" v-bind="$attrs" type="button" class="starter-icon-action" :aria-label="label" :aria-pressed="pressed" :aria-disabled="disabled || loading || undefined" :aria-busy="loading || undefined" @click="activate" @focus="focusHint" @blur="focused = false" @mouseenter="enterTrigger" @mouseleave="leaveTrigger" @keydown.esc="dismissHint">
      <component :is="loading ? Loading : icon" aria-hidden="true" focusable="false" :class="{ 'starter-icon-loading': loading }" />
    </button>
</template>
<script>
// One active hint: moving focus to another action dismisses the previous hint.
let dismissActiveHint
export function dismissActionHints() { dismissActiveHint?.() }
</script>
<script setup>
import { computed, onUnmounted, ref, watch } from 'vue'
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
const focused = ref(false), hovered = ref(false), hintHovered = ref(false)
const grace = ref(false), dismissed = ref(false)
const hint = computed(() => !dismissed.value && (focused.value || hovered.value || hintHovered.value || grace.value))
let leaveTimer
function clearGrace() { clearTimeout(leaveTimer); grace.value = false }
function claimHint() {
  if (dismissActiveHint && dismissActiveHint !== dismissHint) dismissActiveHint()
  dismissActiveHint = dismissHint; dismissed.value = false
}
function focusHint() { claimHint(); focused.value = true; clearGrace() }
function enterTrigger() { claimHint(); hovered.value = true; clearGrace() }
function leaveTrigger() {
  hovered.value = false; clearGrace(); grace.value = true
  leaveTimer = setTimeout(clearGrace, 150)
}
function enterHint() { hintHovered.value = true; clearGrace() }
function dismissHint() { dismissed.value = true; hintHovered.value = false; clearGrace() }
function escapeHint(event) { if (event.key === 'Escape') dismissHint() }
watch(hint, (visible) => {
  if (visible) window.addEventListener('keydown', escapeHint)
  else window.removeEventListener('keydown', escapeHint)
}, { flush: 'sync' })
onUnmounted(() => {
  clearGrace(); window.removeEventListener('keydown', escapeHint)
  if (dismissActiveHint === dismissHint) dismissActiveHint = undefined
})
const actionButton = ref(null)
// Geometry-only reference keeps Tooltip from owning the action's ARIA state.
const hintAnchor = computed(() => actionButton.value ? {
  getBoundingClientRect: () => actionButton.value.getBoundingClientRect(),
  contextElement: actionButton.value
} : undefined)
function activate(event) {
  if (!props.disabled && !props.loading) { dismissHint(); emit('click', event) }
}
</script>
<style scoped>
.starter-icon-hint { display: block; padding: 5px 11px; }
.starter-icon-action { display: inline-flex; flex: none; align-items: center; justify-content: center; min-inline-size: max(44px, 2.75rem); min-block-size: max(44px, 2.75rem); padding: .625rem; border: 1px solid transparent; border-radius: .5rem; background: transparent; color: var(--starter-muted, var(--el-text-color-regular)); cursor: pointer; }
.starter-icon-action svg { inline-size: 1.25rem; block-size: 1.25rem; pointer-events: none; }
.starter-icon-action:hover { background: var(--starter-tint, var(--el-fill-color-light)); color: var(--starter-accent, var(--el-color-primary)); }
.starter-icon-action:focus-visible { outline: 2px solid var(--starter-focus, var(--el-color-primary)); outline-offset: 2px; }
.starter-icon-action[aria-disabled="true"] { cursor: not-allowed; color: var(--starter-muted, var(--el-text-color-secondary)); border-style: dashed; border-color: currentColor; }
@media (forced-colors: active) { .starter-icon-action { border-color: ButtonText; color: ButtonText; } .starter-icon-action:focus-visible { outline-color: Highlight; } .starter-icon-action[aria-disabled="true"] { color: GrayText; } }
</style>
