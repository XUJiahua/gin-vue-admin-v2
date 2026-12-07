<template>
  <PageContainer :notice="notice" title="业务附件">
    <template #actions>
        <IconAction :icon="Refresh" label="刷新数据" :disabled="!available || (loading)" @click="refresh" />
    </template>
    <el-alert v-if="error && !dialog" :title="error" type="error" :closable="false" />
    <el-empty v-if="!loading && !enabled" description="业务附件尚未启用。" />
    <el-empty v-else-if="!loading && !memberships.length" description="你还没有附件访问权限，请联系管理员。" />
    <section v-else>

      <div class="toolbar">
        <input ref="fileInput" class="starter-file-input" type="file" aria-label="选择附件" :disabled="!available || (loading || !canUpload)" @change="pickFile">
        <el-button type="primary" :disabled="!available || (loading || !canUpload || !file)" @click="upload">上传附件</el-button>
      </div>
      <el-alert v-if="!canRead" title="当前授权不允许读取附件列表。" type="info" :closable="false" />
      <p v-else-if="loading && !rows.length">正在加载附件…</p>
      <el-empty v-else-if="!rows.length && !error" description="暂无可访问的附件" />
      <div v-else-if="rows.length" class="starter-table-region" role="region" aria-label="附件列表，可横向滚动" tabindex="0">
      <el-table style="min-inline-size: 1070px" v-loading="loading" :data="rows" empty-text="暂无可访问的附件" :cell-style="{ padding: '.5rem 0' }">
        <el-table-column prop="name" label="文件名称" min-width="240" ><template #default="{ row }"><span class="starter-record-name">{{ row.name || '未命名记录' }}</span></template></el-table-column>
        <el-table-column label="大小" width="130"><template #default="{ row }">{{ row.sizeBytes }} bytes</template></el-table-column>
        <el-table-column prop="createdAt" label="创建时间" min-width="220"> <template #default="{ row }"><RecordTime :value="row.createdAt" /></template></el-table-column>
        <el-table-column label="完整标识" min-width="220"><template #default="{ row }"><EntityId :value="row.id" /></template></el-table-column>
        <el-table-column label="操作" width="240">
          <template #default="{ row }"><RowActions>
            <el-button link :disabled="!available || (loading)" @click="download(row)">下载</el-button>
            <el-button link :disabled="!available || (loading || !canWrite(row))" @click="edit(row)">重命名</el-button>
            <el-button link type="danger" :disabled="!available || (loading || !canDelete(row))" @click="remove(row)">撤销</el-button>
          </RowActions></template>
        </el-table-column>
      </el-table>
      </div>
      <div class="toolbar" v-if="canRead">
        <el-button :disabled="!available || (loading || offset === 0)" @click="page(-20)">上一页</el-button>
        <el-button :disabled="!available || (loading || rows.length < 20 || offset >= 100000)" @click="page(20)">下一页</el-button>
      </div>
    </section>
    <el-dialog align-center class="starter-form-dialog" width="min(40rem, calc(100vw - 2rem))" v-model="dialog" title="重命名附件" :close-on-click-modal="false" :show-close="!loading">
      <el-alert v-if="error && dialog" :title="error" type="error" :closable="false" />
      <el-form label-position="top" :inert="!available" @submit.prevent="saveName">
        <el-form-item label="文件名称"><el-input class="starter-control" v-model="name" aria-label="文件名称" :maxlength="200" :disabled="!available || (loading)" /></el-form-item>
        <el-button :disabled="!available || (loading)" @click="dialog = false">取消</el-button>
        <el-button type="primary" native-type="submit" :disabled="!available || (loading || !name.trim())">保存</el-button>
      </el-form>
    </el-dialog>
  </PageContainer>
</template>
<script setup>
import RecordTime from '@/components/starter/RecordTime.vue'
import RowActions from '@/components/starter/RowActions.vue'
import { actionScope, canAct } from '@/starter/permissions'
import EntityId from '@/components/starter/EntityId.vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import IconAction from '@/components/starter/IconAction.vue'
import { Refresh } from '@element-plus/icons-vue'
import { useModalPause } from '@/starter/presentation'
import { usePageContext, confirmAction, useDirty, usePageLoader, errorText } from '@/starter/page'
const { memberships, tenant, capabilities, available } = usePageContext()

import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { session } from '@/starter/session'
import { listAttachments, uploadAttachment, downloadAttachment, renameAttachment, deleteAttachment } from '@/api/starter/attachments'
const notice = ref('')
const rows = ref([]), enabled = computed(() => capabilities.value.attachments)
const loading = ref(false), error = ref(''), offset = ref(0), dialog = ref(false), name = ref(''), file = ref(null), fileInput = ref(null)
useModalPause(dialog)
useDirty(() => !!file.value || (dialog.value && name.value !== (editing?.name || '')))
let editing = null, targetTenant = '', requestId = 0
const canRead = computed(() => actionScope('attachments', 'read') !== 'none')
const canUpload = computed(() => canAct('attachments', 'create'))
const canWrite = (row) => canAct('attachments', 'update', row)
const canDelete = (row) => canAct('attachments', 'delete', row)
function clearFile() { file.value = null; if (fileInput.value) fileInput.value.value = '' }
function pickFile(event) {
  error.value = ''
  const selected = event.target.files?.[0]
  if (!selected || selected.size === 0 || selected.size > 5 * 1024 * 1024) { clearFile(); error.value = '请选择 1 byte–5 MiB 的文件。'; return }
  file.value = selected
}
async function load() {
  const current = ++requestId
  if (!available.value || !tenant.value || !canRead.value) return
  loading.value = true
  error.value = ''
  try { const response = await listAttachments(tenant.value, offset.value); if (current === requestId) rows.value = response.data || [] }
  catch (err) { if (current === requestId) error.value = errorText(err) }
  finally { if (current === requestId) loading.value = false }
}
async function refresh() { await load() }
function page(delta) { offset.value += delta; return load() }
async function mutate(run, target) {
  notice.value = ''
  loading.value = true; error.value = ''
  try { const result = await run(); notice.value = '操作成功。' + (result?.data?.id ? ' 标识：' + result.data.id : ''); dialog.value = false; clearFile(); if (tenant.value === target) await load() }
  catch (err) {
    error.value = errorText(err)
  } finally { loading.value = false }
}
async function upload() {
  const stamp = session.capture()
  const target = tenant.value, selected = file.value
  if (!selected) return
  await mutate(() => uploadAttachment(target, selected), target)
  if (session.current(stamp) && !error.value) ElMessage.success('附件已上传')
}
function edit(row) { editing = { ...row }; targetTenant = tenant.value; name.value = row.name; error.value = ''; dialog.value = true }
async function saveName() { const row = editing, target = targetTenant, value = name.value.trim(); await mutate(() => renameAttachment(target, row, value), target) }
async function remove(row) {
  const target = tenant.value
  try { await confirmAction(`确认撤销附件“${row.name}”？内容将被删除。`, '撤销附件'); await mutate(() => deleteAttachment(target, row), target) }
  catch (err) { if (err !== 'cancel' && err !== 'close') error.value = errorText(err) }
}
async function download(row) {
  const target = tenant.value
  loading.value = true; error.value = ''
  try {
    const response = await downloadAttachment(target, row)
    const url = URL.createObjectURL(response.data)
    const link = document.createElement('a'); link.href = url; link.download = row.name; link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (err) {
    if (err.response?.data instanceof Blob) {
      try { error.value = JSON.parse(await err.response.data.text()).msg || '下载失败' }
      catch { error.value = '下载失败，请刷新权限后重试。' }
    } else error.value = errorText(err)
  } finally { loading.value = false }
}
usePageLoader(load)
onMounted(refresh)
</script>
<style scoped>
.starter-file-input { min-block-size: max(44px, 2.75rem); }

.el-select { width: 220px; }
</style>
