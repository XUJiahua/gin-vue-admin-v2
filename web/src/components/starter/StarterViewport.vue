<template>
  <div class="starter-viewport" :style="{ '--starter-brand-clearance': `${clearance}px` }"><slot /></div>
</template>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'

// Keep the upstream build notice untouched. Its measured footprint belongs to
// the viewport; application content scrolls in the remaining space, including
// when text-only zoom makes the notice wrap onto more lines.
const noticeText = '本框架版权归属 北京翻转极光科技有限责任公司'
const clearance = ref(0)
let notice, sizes, additions
function measure() {
  if (!notice?.isConnected) return
  const bounds = notice.getBoundingClientRect()
  clearance.value = bounds.height > 0 ? Math.max(0, window.innerHeight - bounds.top) + 8 : 0
}
function discover() {
  const found = [...document.body.children].find((node) =>
    node.textContent.trim().replace(/\s+/g, ' ') === noticeText && getComputedStyle(node).position === 'fixed')
  if (found !== notice) {
    sizes.disconnect()
    notice = found
    if (notice) sizes.observe(notice)
    else clearance.value = 0
  }
  measure()
}
onMounted(() => {
  sizes = new ResizeObserver(measure)
  additions = new MutationObserver(discover)
  additions.observe(document.body, { childList: true })
  window.addEventListener('resize', measure)
  discover()
})
onUnmounted(() => {
  sizes?.disconnect()
  additions?.disconnect()
  window.removeEventListener('resize', measure)
})
</script>

<style scoped>
.starter-viewport { block-size: calc(100dvh - var(--starter-brand-clearance, 0px)); overflow: auto; scroll-padding-block: .75rem; }
</style>
