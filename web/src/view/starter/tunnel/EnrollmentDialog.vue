<template>
  <dialog ref="dialog" class="tunnel-material tunnel-page" :aria-labelledby="`${id}-title`" @cancel="clear" @close="closed">
    <h2 :id="`${id}-title`">一次性注册材料</h2>
    <p>仅本次显示，有效至 {{ material?.expiresAt }}。妥善保存到私有文件后，使用 starteredge register 注册。下载文件包含敏感令牌。</p>
    <p>关闭或丢失响应后不能重新读取。请重新轮换材料；旧代次将立即失效。</p>
    <dl class="tunnel-summary"><dt>设备</dt><dd>{{ material?.agentId }}</dd><dt>凭据代次</dt><dd>{{ material?.generation }}</dd></dl>
    <div class="tunnel-field"><label :for="`${id}-token`">注册令牌</label><el-input :id="`${id}-token`" :key="displayGeneration" ref="tokenInput" :model-value="material?.token || ''" :type="revealed ? 'text' : 'password'" readonly autocomplete="off" /></div>
    <p v-if="message" role="status">{{ message }}</p>
    <div class="tunnel-actions">
      <el-button @click="revealed = !revealed">{{ revealed ? '隐藏令牌' : '显示令牌' }}</el-button>
      <el-button @click="copy">复制令牌</el-button>
      <el-button @click="download">下载注册材料</el-button>
      <el-button type="primary" autofocus @click="close">关闭并清除</el-button>
    </div>
  </dialog>
</template>
<script setup>
import { onBeforeUnmount, ref, useId, watch } from 'vue'
import { usePageContext } from '@/starter/page'
import { useModalPause } from '@/starter/presentation'
import { epochs } from '@/starter/session'
const emit = defineEmits(['cleared'])
const id = useId(), dialog = ref(null), tokenInput = ref(null), material = ref(null), revealed = ref(false), message = ref('')
const displayGeneration = ref(0)
const { tenant, available, capabilities } = usePageContext()
const open = ref(false)
useModalPause(open)
let downloadURL = '', downloadTimer
function revokeDownload() { clearTimeout(downloadTimer); downloadTimer = undefined; if (downloadURL) URL.revokeObjectURL(downloadURL); downloadURL = '' }
function clear() {
  const heldMaterial = material.value !== null || open.value
  material.value = null; revealed.value = false; message.value = ''; open.value = false
  // Native close is synchronous, but its close event and Vue's DOM patch are
  // queued. Erase this owned native value before hide/unmount, then Vue follows.
  const input = tokenInput.value?.input
  if (input) { input.value = ''; input.defaultValue = ''; input.removeAttribute('value') }
  revokeDownload()
  if (heldMaterial) emit('cleared')
}
function close() { clear(); dialog.value?.close() }
function closed() { if (!dialog.value?.open) clear(); if (dialog.value) dialog.value.returnValue = '' }
watch([tenant, available, capabilities, () => epochs.sessionEpoch, () => epochs.viewEpoch], close, { flush: 'sync' })
onBeforeUnmount(close)
function show(value, invoker) {
  displayGeneration.value++ // A new native input even when a batched reopen has the same value.
  material.value = value; revealed.value = false; message.value = ''
  if (invoker?.isConnected) invoker.focus()
  dialog.value.showModal(); open.value = true
}
async function copy() {
  const value = material.value
  if (!value) return
  try { await navigator.clipboard.writeText(value.token); if (material.value === value) message.value = '已复制。请勿粘贴到日志或工单。' } catch { if (material.value === value) message.value = '浏览器未允许复制，可显示令牌或下载材料。' }
}
function download() {
  if (!material.value) return
  revokeDownload()
  downloadURL = URL.createObjectURL(new Blob([JSON.stringify(material.value, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a'); link.href = downloadURL; link.download = `starteredge-enrollment-${material.value.agentId}.json`; link.click()
  downloadTimer = setTimeout(revokeDownload, 1000)
  message.value = '已请求下载。请将文件权限设为 600，并在注册完成后删除。'
}
defineExpose({ show, close })
</script>
<style scoped>
.tunnel-material { color: var(--starter-text); background: var(--starter-surface, var(--el-bg-color)); inline-size: min(38rem, calc(100vw - 2rem)); max-block-size: calc(100dvh - 2rem); padding: 1.25rem; border: 1px solid var(--el-border-color); border-radius: 12px; overflow: auto; overscroll-behavior: contain; }
.tunnel-material::backdrop { background: rgb(0 0 0 / .5); overflow: hidden; overscroll-behavior: contain; }
.tunnel-material p { line-height: 1.65; }
.tunnel-material .tunnel-actions { margin-block-start: 1rem; }
</style>
