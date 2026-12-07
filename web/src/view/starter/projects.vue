<template>
  <PageContainer :notice="notice" title="项目管理">
    <template #actions>
        <IconAction :icon="Refresh" label="刷新" :disabled="!available || (!tenant || loading)" @click="load" />
        <el-button type="primary" :disabled="!available || (!canCreate || loading)" @click="create">新建项目</el-button>
    </template>
    <Feedback v-if="error" kind="error" :message="error" />
    <el-empty v-if="!loading && !memberships.length" description="你还没有租户访问权限，请联系管理员。" />
    <section v-else>

      <el-alert v-if="!canRead" title="当前授权不允许读取项目列表。" type="info" :closable="false" />
      <p v-else-if="loading && !rows.length">正在加载项目…</p>
      <EmptyState v-else-if="!rows.length && !error" kind="empty" message="暂无可访问的项目" />
      <div v-else-if="rows.length" class="starter-table-region" role="region" aria-label="项目列表，可横向滚动" tabindex="0">
      <el-table style="min-inline-size: 820px" v-loading="loading" :data="rows" empty-text="暂无可访问的项目" :cell-style="{ padding: '.5rem 0' }">
        <el-table-column prop="title" label="项目名称" min-width="200" ><template #default="{ row }"><span class="starter-record-name">{{ row.title || '未命名记录' }}</span></template></el-table-column>
        <el-table-column prop="updatedAt" label="更新时间" min-width="220"> <template #default="{ row }"><RecordTime :value="row.updatedAt" /></template></el-table-column>
        <el-table-column label="完整标识" min-width="220"><template #default="{ row }"><EntityId :value="row.id" /></template></el-table-column>
        <el-table-column label="操作" width="180">
          <template #default="{ row }"><RowActions>
            <el-button link type="primary" :disabled="!available || (!canWrite(row) || loading)" @click="edit(row)">编辑</el-button>
            <el-button link type="danger" :disabled="!available || (!canDelete(row) || loading)" @click="remove(row)">删除</el-button>
          </RowActions></template>
        </el-table-column>
      </el-table>
      </div>
      <div v-if="canRead" class="toolbar">
        <el-button :disabled="!available || (offset === 0 || loading)" @click="page(-20)">上一页</el-button>
        <span>第 {{ offset / 20 + 1 }} 页</span>
        <el-button :disabled="!available || (rows.length < 20 || loading || offset >= 100000)" @click="page(20)">下一页</el-button>
      </div>
    </section>
    <el-dialog align-center class="starter-form-dialog" width="min(40rem, calc(100vw - 2rem))" v-model="dialog" :title="editing ? '编辑项目' : '新建项目'" :close-on-click-modal="false">
      <el-alert v-if="error" :title="error" type="error" :closable="false" />
      <el-form label-position="top" :inert="!available" @submit.prevent="save"><el-form-item label="项目名称"><el-input class="starter-control" v-model="title" aria-label="项目名称" :maxlength="200" /></el-form-item>
        <FormActions>
        <el-button @click="dialog = false">取消</el-button><el-button native-type="submit" type="primary" :disabled="!available || (loading || !title.trim())">确定</el-button>
        </FormActions>
      </el-form>
    </el-dialog>
  </PageContainer>
</template>

<script setup>
import Feedback from '@/components/starter/Feedback.vue'
import EmptyState from '@/components/starter/EmptyState.vue'
import RecordTime from '@/components/starter/RecordTime.vue'
import RowActions from '@/components/starter/RowActions.vue'
import { actionScope, canAct } from '@/starter/permissions'
import FormActions from '@/components/starter/FormActions.vue'
import EntityId from '@/components/starter/EntityId.vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import IconAction from '@/components/starter/IconAction.vue'
import { Refresh } from '@element-plus/icons-vue'
import { useModalPause } from '@/starter/presentation'
import { usePageContext, confirmAction, useDirty, usePageLoader, errorText } from '@/starter/page'
const { memberships, tenant, available } = usePageContext()

import { computed, onMounted, ref } from 'vue'
import { createProject, deleteProject, listProjects, updateProject } from '@/api/starter/projects'
const notice = ref('')
const rows = ref([]), dialog = ref(false), title = ref(''), editing = ref(null)
useModalPause(dialog)
useDirty(() => dialog.value && title.value !== (editing.value?.title || ''))
const offset = ref(0)
const loading = ref(false)
const error = ref('')
let requestId = 0
const canRead = computed(() => actionScope('projects', 'read') !== 'none')
const canCreate = computed(() => canAct('projects', 'create'))
const canWrite = (row) => canAct('projects', 'update', row)
const canDelete = (row) => canAct('projects', 'delete', row)

async function load() {
  const current = ++requestId
  if (!available.value || !tenant.value || actionScope('projects', 'read') === 'none') return
  loading.value = true
  error.value = ''
  try {
    const result = await listProjects(tenant.value, offset.value)
    if (current === requestId) rows.value = result.data || []
  } catch (err) {
    if (current === requestId) error.value = errorText(err)
  } finally {
    if (current === requestId) loading.value = false
  }
}
function page(delta) { offset.value += delta; return load() }
async function mutate(operation, targetTenant) {
  notice.value = ''
  loading.value = true
  error.value = ''
  try {
    const result = await operation()
    notice.value = '操作成功。' + (result?.data?.id ? ' 标识：' + result.data.id : '')
    dialog.value = false
    if (tenant.value === targetTenant) await load()
  } catch (err) { error.value = errorText(err) }
  finally { loading.value = false }
}
function create() { editing.value = null; title.value = ''; error.value = ''; dialog.value = true }
function edit(row) { editing.value = row; title.value = row.title; error.value = ''; dialog.value = true }
async function save() {
  notice.value = ''
  const target = tenant.value, row = editing.value, value = title.value.trim()
  if (!value || [...value].length > 200) return
  await mutate(() => row ? updateProject(target, row, value) : createProject(target, value), target)
}
async function remove(row) {
  const target = tenant.value
  try {
    await confirmAction(`确认删除项目“${row.title}”？`, '删除项目', { type: 'warning' })
    await mutate(() => deleteProject(target, row), target)
  } catch (err) { if (err !== 'cancel' && err !== 'close') error.value = errorText(err) }
}
usePageLoader(load)
onMounted(load)

</script>

<style scoped>

p { margin-bottom: 12px; color: var(--starter-muted); }
.el-select { width: 220px; }
</style>
