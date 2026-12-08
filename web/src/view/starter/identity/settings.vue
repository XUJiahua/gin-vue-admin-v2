<template><PageContainer title="租户设置" :notice="notice"><p v-if="error" role="alert">{{ error }}</p><form v-if="row" @submit.prevent="save"><label class="starter-control-label">租户名称<input v-model="name" class="starter-native-field" required maxlength="100" :readonly="!canAct('tenant', 'update')"></label><p class="identity-break">租户 ID：{{ row.id }} <el-button @click="copy(row.id)">复制 ID</el-button></p><p>ID 创建后不能修改。状态：{{ row.enabled ? '启用' : '停用' }}</p><label v-if="canAct('tenant', 'update')" class="starter-control-label">修改原因<input v-model="reason" class="starter-native-field" required maxlength="500"></label><el-button v-if="canAct('tenant', 'update')" native-type="submit" type="primary" :disabled="busy">保存</el-button><el-button @click="reload">刷新</el-button></form></PageContainer></template>
<script setup>
import { ref, onMounted } from 'vue'
import PageContainer from '@/components/starter/PageContainer.vue'
import { identityAPI, tenantURL, copy, useIdentityTask, refreshIdentity } from '@/starter/identity'
import { canAct } from '@/starter/permissions'
import { useDirty } from '@/starter/page'
const row = ref(null), name = ref(''), reason = ref(''), { error, busy, notice, run } = useIdentityTask()
useDirty(() => !!row.value && (name.value !== row.value.displayName || !!reason.value))
async function load() { row.value = (await identityAPI(tenantURL())).data; name.value = row.value.displayName; reason.value = '' }
const reload = () => run(load)
const save = () => run(async () => { await identityAPI(tenantURL(), 'patch', { displayName: name.value, version: row.value.version, reason: reason.value }); notice.value = '租户名称已更新'; await load(); await refreshIdentity() })
onMounted(reload)
</script>
<style scoped>form { max-inline-size: 40rem; display: grid; gap: 1rem; }.identity-break { overflow-wrap: anywhere; }</style>
