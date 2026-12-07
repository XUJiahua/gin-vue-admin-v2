<template>
  <PageContainer title="产品质量任务详情" :notice="notice">
    <el-alert v-if="error" :title="error" type="error" :closable="false" role="alert" />
    <p v-if="loading">正在加载任务…</p>
    <template #actions><router-link :to="{ name: 'StarterQualitytasks', query: { tenant } }">返回产品质量任务</router-link></template>
    <template v-if="record"><div class="starter-detail-grid"><section class="starter-panel">
      <h2>{{ record.title || '未命名任务' }}</h2>
      <EntityId :value="record.id" />
      <StatusBadge :label="statusCaption(record.status)" :tone="statusTone(record.status)" /></section><section class="starter-panel"><h2>业务内容</h2>
      <el-form label-position="top" @submit.prevent="save">
        <el-form-item label="任务的完整业务名称与编号说明（必填）"><el-input v-model="title" aria-label="任务的完整业务名称与编号说明（必填）" :disabled="!available || loading || !canAct('qualitytasks', 'update', record)" /></el-form-item>
        <el-button native-type="submit" :disabled="!available || loading || !canAct('qualitytasks', 'update', record)">保存详情</el-button>
      </el-form>
    </section></div></template>
  </PageContainer>
</template>
<script setup>
// Finite downstream fixture: ordinary source, no runtime manifest interpreter.
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PageContainer from '@/components/starter/PageContainer.vue'
import StatusBadge from '@/components/starter/StatusBadge.vue'
import EntityId from '@/components/starter/EntityId.vue'
import request from '@/api/starter/client'
import { canAct } from '@/starter/permissions'
import { usePageContext, usePageLoader, useDirty, errorText } from '@/starter/page'
import * as api from '@/api/starter/generated/qualitytasks'
const route = useRoute()
const { tenant, available } = usePageContext()
const record = ref(null), title = ref(''), loading = ref(false), error = ref(''), notice = ref('')
const tones = { open: 'info', in_progress: 'warning', closed: 'success' }
const captions = { open: '待处理 & "复核"', in_progress: '处理中（已受理）', closed: '已关闭 / 完成', constructor: '构造阶段（默认色调）' }
const statusCaption = (value) => Object.hasOwn(captions, value) ? captions[value] : `未知状态（${value == null || value === '' ? '空值' : String(value)}）`
const statusTone = (value) => Object.hasOwn(tones, value) ? tones[value] : 'neutral'
useDirty(() => !!record.value && title.value !== record.value.title)
let generation = 0
async function load() {
  // Unchanged-context refresh preserves editing and its original version.
  // Confirmed permission changes already invalidate this component via viewEpoch.
  if (record.value && title.value !== record.value.title) return
  const current = ++generation, id = route.params.id
  record.value = null; error.value = ''
  if (typeof id !== 'string' || !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) { error.value = '任务标识缺失或格式不正确'; return }
  if (!available.value || !canAct('qualitytasks', 'read')) return
  loading.value = true
  try {
    const response = await request({ url: `/starter/tenants/${encodeURIComponent(tenant.value)}/qualitytasks/${encodeURIComponent(id)}`, method: 'get' })
    if (current === generation) { record.value = response.data; title.value = response.data.title }
  } catch (err) { if (current === generation) error.value = errorText(err) }
  finally { if (current === generation) loading.value = false }
}
async function save() {
  const current = generation, row = record.value, target = tenant.value
  loading.value = true; error.value = ''; notice.value = ''
  try {
    const response = await api.update(target, row, { title: title.value, status: row.status, priority: row.priority, urgent: row.urgent })
    if (current === generation) { record.value = response.data; title.value = response.data.title; notice.value = '保存成功' }
  } catch (err) { if (current === generation) error.value = errorText(err) }
  finally { if (current === generation) loading.value = false }
}
usePageLoader(load)
onMounted(load)
</script>
