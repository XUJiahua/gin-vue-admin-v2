<template><main class="starter-application identity-first-password"><h1>首次登录，请修改临时密码</h1><p>修改完成前只能改密或退出。新密码为 {{ passwordHint }}，且不能与临时密码相同。</p><form @submit.prevent="submit"><label class="starter-control-label">当前临时密码<PasswordField v-model="currentPassword" label="当前临时密码" autocomplete="current-password" required /></label><label class="starter-control-label">新密码<PasswordField v-model="newPassword" label="新密码" required /></label><label class="starter-control-label">再次输入新密码<PasswordField v-model="confirmation" label="再次输入新密码" required /></label><p v-if="error" role="alert">{{ error }}</p><el-button native-type="submit" type="primary" :loading="busy" :disabled="unknown">修改密码并重新登录</el-button><el-button :disabled="busy" @click="logout">退出</el-button></form></main></template>
<script setup>
import { ref, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/api/starter/client'
import { endStarterSession } from '@/api/starter/auth'
import { session } from '@/starter/session'
import { identityErrorText, passwordBytes, passwordHint } from '@/starter/identity'
import { isUnknownMutation } from '@/starter/errors'
import { clearContext } from '@/starter/context'
import PasswordField from '@/components/starter/identity/PasswordField.vue'
const currentPassword = ref(''), newPassword = ref(''), confirmation = ref(''), error = ref(''), busy = ref(false), unknown = ref(false), router = useRouter()
function clear() { currentPassword.value = ''; newPassword.value = ''; confirmation.value = '' }
async function logout() { if (busy.value) return; busy.value = true; try { await session.authenticate(endStarterSession); clear(); clearContext(); await router.replace('/login') } catch { error.value = '退出结果未知，请重试退出'; session.retryAuthentication() } finally { busy.value = false } }
async function submit() {
  if (busy.value || unknown.value) return
  if (newPassword.value !== confirmation.value) { error.value = '两次输入的新密码不一致'; return }
  if (passwordBytes(newPassword.value) < 12 || passwordBytes(newPassword.value) > 72) { error.value = `新密码须为 ${passwordHint}`; return }
  busy.value = true; error.value = ''
  try { await request({ url: '/starter/auth/change-password', method: 'post', publicRequest: true, sessionOnly: true, data: { currentPassword: currentPassword.value, newPassword: newPassword.value } }); clear(); await session.authenticate(endStarterSession); clearContext(); await router.replace('/login?password=changed') }
  catch (err) { unknown.value = isUnknownMutation(err); error.value = unknown.value ? '改密结果未知，请退出后用新密码重新登录核对；当前页面不会重试。' : identityErrorText(err) }
  finally { busy.value = false }
}
onUnmounted(clear)
</script>
<style scoped>.identity-first-password { max-inline-size: 32rem; margin: 3rem auto; padding: 1.5rem; }form { display: grid; gap: 1rem; }</style>
