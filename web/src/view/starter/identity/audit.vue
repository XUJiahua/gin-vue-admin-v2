<template><PageContainer :title="application.tenant ? '租户审计' : '平台审计'"><form class="identity-filter" @submit.prevent="search"><label class="starter-control-label">资源 ID<input v-model="resource" class="starter-native-field" maxlength="200" placeholder="留空查看全部"></label><el-button native-type="submit" :disabled="busy">查询</el-button></form><p v-if="error" role="alert">{{ error }}</p><el-table :data="rows" v-loading="busy" empty-text="没有匹配的审计记录"><el-table-column prop="createdAt" label="时间" min-width="190" /><el-table-column prop="action" label="事件" min-width="170" /><el-table-column prop="actor" label="操作者" min-width="160" /><el-table-column prop="reason" label="原因" min-width="180" /><el-table-column label="操作" width="100"><template #default="{ row }"><el-button @click="selected = row; opened = true">详情</el-button></template></el-table-column></el-table><el-button :disabled="busy || !offset" @click="page(-25)">上一页</el-button><el-button :disabled="busy || rows.length < 25" @click="page(25)">下一页</el-button><el-drawer v-model="opened" title="审计详情" size="min(700px, 100vw)" class="starter-application"><dl v-if="selected"><template v-for="field in fields" :key="field.key"><dt>{{ field.label }}</dt><dd>{{ selected[field.key] || '未提供' }}</dd></template></dl></el-drawer></PageContainer></template>
<script setup>
import { ref, onMounted } from 'vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import { application } from '@/starter/context'
import { identityAPI, tenantURL, useIdentityTask } from '@/starter/identity'
import { useModalPause } from '@/starter/presentation'
const rows = ref([]), resource = ref(''), query = ref(''), offset = ref(0), selected = ref(null), opened = ref(false), { error, busy, run } = useIdentityTask()
const fields = [{ key: 'id', label: '事件 ID' }, { key: 'createdAt', label: '时间' }, { key: 'actor', label: '操作者' }, { key: 'authMethod', label: '认证方式' }, { key: 'action', label: '事件' }, { key: 'resourceId', label: '资源 ID' }, { key: 'source', label: '来源' }, { key: 'reason', label: '原因' }, { key: 'before', label: '变更前' }, { key: 'after', label: '变更后' }, { key: 'requestId', label: '请求 ID' }]
useModalPause(opened)
const reload = () => run(async () => { rows.value = (await identityAPI(`${application.tenant ? tenantURL('/audit') : '/platform/audit'}?limit=25&offset=${offset.value}&resourceId=${encodeURIComponent(query.value)}`)).data })
function search() { query.value = resource.value.trim(); offset.value = 0; reload() }
function page(n) { offset.value += n; reload() }
onMounted(reload)
</script>
<style scoped>.identity-filter { display: flex; align-items: end; gap: 1rem; flex-wrap: wrap; margin-block-end: 1rem; }dd { margin: .5rem 0 1rem; white-space: pre-wrap; overflow-wrap: anywhere; }dt { font-weight: 600; }</style>
