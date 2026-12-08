<template>
  <span v-if="message" role="status" :aria-label="message" class="preview-version" :class="{ compact }">{{ compactMessage }}</span>
</template>
<script setup>
import { t } from '@/starter/locale'
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
const props = defineProps({ paused: Boolean, compact: Boolean })
const messageKey = ref(import.meta.env.DEV ? 'preview.development' : '')
const message = computed(() => messageKey.value ? t(messageKey.value, { version: shownBuild?.slice(0, 8) }) : '')
const compactMessage = computed(() => props.compact && ['preview.version', 'preview.development'].includes(messageKey.value) ? t('preview.label') : props.compact && messageKey.value === 'preview.newVersion' ? t('preview.shortNewVersion') : message.value)
const enabled = import.meta.env.VITE_STARTER_PREVIEW === '1'
const shownBuild = import.meta.env.VITE_STARTER_BUILD_ID
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/
let instance, timer, controller, disposed = false
async function check() {
  if (!enabled || disposed || props.paused || controller) return
  controller = new AbortController()
  const timeout = setTimeout(() => controller?.abort(), 3000)
  try {
    const response = await fetch('/__starter/preview', { credentials: 'omit', cache: 'no-store', redirect: 'error', signal: controller.signal })
    if (response.status === 404) { clearInterval(timer); return }
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return
    const value = await response.json()
    if (!uuid.test(value.instanceId) || !uuid.test(value.buildId) || !/^[a-f0-9]{64}$/.test(value.sourceHash)) return
    if (disposed || props.paused) return
    if (instance && instance !== value.instanceId) messageKey.value = 'preview.changed'
    else {
      instance = value.instanceId
      messageKey.value = value.buildId === shownBuild ? 'preview.version' : 'preview.newVersion'
    }
  } catch { /* Version status never changes authentication or clears a draft. */ }
  finally { clearTimeout(timeout); controller = undefined }
}
onMounted(() => { if (enabled) { timer = setInterval(check, 30000); check() } })
watch(() => props.paused, (paused) => { if (!paused) check() })
onUnmounted(() => { disposed = true; clearInterval(timer); controller?.abort() })
</script>
<style scoped>
.preview-version { max-inline-size: 100%; overflow-wrap: anywhere; font-size: .8rem; color: var(--el-text-color-secondary); }
.preview-version.compact { padding: .125rem .375rem; border: 1px solid var(--starter-border); border-radius: .375rem; font-size: .75rem; color: var(--starter-muted); }
</style>
