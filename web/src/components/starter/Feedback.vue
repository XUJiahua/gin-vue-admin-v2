<template>
  <div class="starter-feedback" :class="`starter-feedback-${kind}`" :role="kind === 'error' ? 'alert' : kind === 'success' ? 'status' : undefined">
    <p>{{ message }}</p><div v-if="$slots.actions" class="starter-feedback-actions"><slot name="actions" /></div>
  </div>
</template>
<script setup>
defineProps({ kind: { type: String, default: 'info', validator: value => ['info', 'success', 'error'].includes(value) }, message: { type: String, required: true } })
</script>
<style scoped>
.starter-feedback { border: 1px solid var(--starter-border); border-inline-start: .25rem solid var(--starter-muted); border-radius: .5rem; background: var(--starter-surface); padding: .75rem 1rem; margin-block: .75rem; overflow-wrap: anywhere; }
p { margin: 0; }
.starter-feedback-success { border-inline-start-color: var(--starter-success); }
.starter-feedback-error { border-inline-start-color: var(--starter-danger); }
.starter-feedback-actions { display: flex; flex-wrap: wrap; gap: .75rem; margin-block-start: .5rem; }
@media (forced-colors: active) { .starter-feedback { border-color: CanvasText; } }
</style>
