<template>
  <StarterViewport><div class="starter-application starter-layout">
    <div class="starter-layout-header"><slot name="header" /></div>
    <div class="starter-layout-body">
      <slot name="aside" />
      <div class="starter-layout-content"><slot name="tabs" /><slot /></div>
    </div>
  </div></StarterViewport>
</template>
<script setup>
import StarterViewport from '@/components/starter/StarterViewport.vue'
</script>
<style scoped>
/* Column layout so the body (and the sidebar) fill the viewport height on short pages. */
.starter-layout { min-block-size: 100%; display: flex; flex-direction: column; background: var(--starter-page); }
.starter-layout-body { flex: 1; display: flex; align-items: stretch; min-inline-size: 0; }
.starter-layout-content { flex: 1; min-inline-size: 0; }
.starter-layout-header { border-block-end: 1px solid var(--starter-border); background: var(--starter-surface); }
</style>
