<template><el-dialog :model-value="modelValue" title="新建本地账号" width="min(35rem, calc(100vw - 1rem))" class="starter-application" :close-on-click-modal="false" @close="close"><template v-if="created"><h2>临时密码仅显示这一次</h2><p>账号已创建为裸账号，尚未加入任何租户。临时密码 24 小时内有效，首次登录必须修改。</p><p>请安全告知用户；关闭后无法再次查看。</p><code class="identity-once-password">{{ password }}</code><el-button @click="copyPassword">复制临时密码</el-button><el-button @click="close">继续</el-button><p role="status">{{ copied ? '已复制' : '' }}</p></template><form v-else @submit.prevent="submit"><label class="starter-control-label">本地用户名<input v-model="form.username" class="starter-native-field" required pattern="[a-z0-9][a-z0-9._\-]{4,63}" autocomplete="off"></label><label class="starter-control-label">显示名<input v-model="form.displayName" class="starter-native-field" maxlength="100"></label><label class="starter-control-label">邮箱（可选）<input v-model="form.email" class="starter-native-field" type="email" maxlength="320"></label><label class="starter-control-label">临时密码（12–72 字节）<PasswordField v-model="password" label="临时密码" required /></label><label class="starter-control-label">创建原因<input v-model="form.reason" class="starter-native-field" required maxlength="500"></label><p v-if="error" role="alert">{{ error }}</p><el-button :disabled="busy" @click="close">取消</el-button><el-button type="primary" native-type="submit" :loading="busy">创建裸账号</el-button></form></el-dialog></template>
<script setup>
import { reactive, ref, watch, onUnmounted } from 'vue'
import { identityAPI, copy, useIdentityTask } from '@/starter/identity'
import { useModalPause } from '@/starter/presentation'
import PasswordField from './PasswordField.vue'
const props = defineProps({ modelValue: Boolean, endpoint: { type: String, default: '/platform/accounts' } })
const emit = defineEmits(['update:modelValue', 'created'])
const form = reactive({ username: '', displayName: '', email: '', reason: '' }), password = ref(''), created = ref(false), copied = ref(false)
const { error, busy, run } = useIdentityTask()
useModalPause(() => props.modelValue)
function clear() { password.value = ''; Object.assign(form, { username: '', displayName: '', email: '', reason: '' }); created.value = false; copied.value = false; error.value = '' }
function close() { if (busy.value) return; clear(); emit('update:modelValue', false) }
function submit() { return run(async () => { const result = await identityAPI(props.endpoint, 'post', { ...form, temporaryPassword: password.value }); created.value = true; emit('created', result.data) }) }
async function copyPassword() { try { await copy(password.value); copied.value = true } catch { error.value = '复制失败，请手动复制' } }
watch(() => props.modelValue, value => { if (!value) clear() })
onUnmounted(clear)
</script>
<style scoped>form { display: grid; gap: 1rem; }.identity-once-password { display: block; overflow-wrap: anywhere; margin: 1rem 0; padding: 1rem; background: var(--starter-raised); }</style>
