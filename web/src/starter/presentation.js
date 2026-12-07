import { computed, onUnmounted, reactive, watch } from 'vue'

// Presentation only: this never changes routing, session epochs or permissions.
const modals = reactive(new Set())
export const modalOpen = computed(() => modals.size > 0)
export function pauseForModal() {
  const token = Symbol('modal')
  modals.add(token)
  return () => modals.delete(token)
}
export function useModalPause(open) {
  let release
  watch(open, (value) => {
    release?.()
    release = value ? pauseForModal() : undefined
  }, { immediate: true, flush: 'sync' })
  onUnmounted(() => release?.())
}
