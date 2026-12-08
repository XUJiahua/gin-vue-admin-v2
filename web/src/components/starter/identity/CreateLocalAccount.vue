<template><el-dialog :model-value="modelValue" title="新建本地账号" width="min(35rem, calc(100vw - 1rem))" class="starter-application" :close-on-click-modal="false" @close="close"><template v-if="password"><p>账号已创建为裸账号，尚未加入任何租户。</p><OncePassword :password="password" /><div class="identity-actions"><el-button @click="close">我已安全保存，关闭</el-button></div></template><form v-else @submit.prevent="submit"><label class="starter-control-label">本地用户名<input v-model="form.username" class="starter-native-field" required pattern="[a-z0-9][a-z0-9._\-]{4,63}" autocomplete="off" aria-describedby="identity-username-hint"></label><p id="identity-username-hint" class="identity-hint">5–64 位小写字母、数字、点、下划线或连字符，以字母或数字开头。</p><label class="starter-control-label">显示名<input v-model="form.displayName" class="starter-native-field" maxlength="100"></label><label class="starter-control-label">邮箱（可选）<input v-model="form.email" class="starter-native-field" type="email" maxlength="320"></label><p class="identity-hint">临时密码由系统随机生成，创建成功后只显示一次。</p><label class="starter-control-label">创建原因<input v-model="form.reason" class="starter-native-field" required maxlength="500"></label><p v-if="error" role="alert">{{ error }}</p><div class="identity-actions"><el-button :disabled="busy" @click="close">取消</el-button><el-button type="primary" native-type="submit" :loading="busy">创建裸账号</el-button></div></form></el-dialog></template>
<script setup>
import { reactive, ref, watch, onUnmounted } from 'vue'
import { identityAPI, useIdentityTask } from '@/starter/identity'
import { useModalPause } from '@/starter/presentation'
import OncePassword from './OncePassword.vue'
const props = defineProps({ modelValue: Boolean, endpoint: { type: String, default: '/platform/accounts' } })
const emit = defineEmits(['update:modelValue', 'created'])
const form = reactive({ username: '', displayName: '', email: '', reason: '' }), password = ref('')
const { error, busy, run } = useIdentityTask()
useModalPause(() => props.modelValue)
function clear() { password.value = ''; Object.assign(form, { username: '', displayName: '', email: '', reason: '' }); error.value = '' }
function close() { if (busy.value) return; clear(); emit('update:modelValue', false) }
function submit() { return run(async () => { const { temporaryPassword, ...account } = (await identityAPI(props.endpoint, 'post', { ...form })).data; password.value = temporaryPassword; emit('created', account) }) }
watch(() => props.modelValue, value => { if (!value) clear() })
onUnmounted(clear)
</script>
<style scoped>form { display: grid; gap: 1rem; }.identity-hint { margin: -.5rem 0 0; color: var(--starter-muted); font-size: .875rem; }.identity-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .75rem; margin-block-start: 1rem; }.identity-actions .el-button { margin: 0; }</style>
