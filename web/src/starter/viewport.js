import { onMounted, onUnmounted, ref } from 'vue'
export function useWideViewport() {
  const wide = ref(true)
  let media
  const update = () => { wide.value = media.matches }
  onMounted(() => { media = window.matchMedia('(min-width: 50rem)'); update(); media.addEventListener('change', update) })
  onUnmounted(() => media?.removeEventListener('change', update))
  return wide
}
