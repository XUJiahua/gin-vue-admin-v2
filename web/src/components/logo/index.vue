<script setup>
import { computed, ref, watch } from 'vue'
import { useAppStore } from '@/pinia/modules/app.js'
import { application, applicationName } from '@/starter/branding'
defineProps({ size: { type: Number, default: 2 }, decorative: { type: Boolean, default: false } })
const appStore = useAppStore(), failedSource = ref('')
const candidate = computed(() => appStore.isDark ? application.logo.dark : application.logo.light)
watch(candidate, () => { failedSource.value = '' })
function failed(event) {
  const source = event.target.getAttribute('src')
  if (source === candidate.value) failedSource.value = source
}
</script>
<template>
  <span class="application-logo" :style="{ '--application-logo-size': `${size}rem` }">
    <img v-if="candidate && candidate !== failedSource" :key="candidate" :src="candidate" :alt="decorative ? '' : applicationName" :aria-hidden="decorative ? 'true' : undefined" width="32" height="32" @error="failed" />
    <svg v-else viewBox="0 0 32 32" width="32" height="32" :role="decorative ? undefined : 'img'" :aria-label="decorative ? undefined : applicationName" :aria-hidden="decorative ? 'true' : undefined" focusable="false" data-application-logo="neutral"><path fill="currentColor" d="M4 4h10v10H4zm14 0h10v10H18zM4 18h10v10H4zm14 0h10v10H18z" /></svg>
  </span>
</template>
<style scoped>
.application-logo { display: inline-flex; flex: none; inline-size: var(--application-logo-size); block-size: var(--application-logo-size); color: var(--starter-accent, currentColor); }
img, svg { inline-size: 100%; block-size: 100%; object-fit: contain; }
</style>
