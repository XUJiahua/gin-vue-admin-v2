<!-- Shows a server-generated temporary password exactly once. The value lives only in the
     caller's memory and is cleared when this panel is dismissed; it is never stored. -->
<template>
  <div class="identity-once">
    <h2 v-if="heading">临时密码仅显示这一次</h2>
    <p>{{ subject }}临时密码由系统随机生成，24 小时内有效，首次登录必须修改为新的密码。</p>
    <p>请通过安全渠道告知本人。关闭后无法再次查看，只能重新重置。</p>
    <div class="identity-once-value"><code>{{ password }}</code><el-button type="primary" @click="copyPassword">复制临时密码</el-button></div>
    <p role="status" class="identity-hint">{{ feedback }}</p>
    <label v-if="failed" class="starter-control-label">复制失败，请手动选中复制<input class="starter-native-field" :value="password" readonly @focus="$event.target.select()"></label>
  </div>
</template>
<script setup>
import { ref } from 'vue'
const props = defineProps({ password: { type: String, required: true }, subject: { type: String, default: '' }, heading: { type: Boolean, default: true } })
const feedback = ref(''), failed = ref(false)
async function copyPassword() {
  try { await navigator.clipboard.writeText(props.password); feedback.value = '已复制到剪贴板'; failed.value = false } catch { feedback.value = ''; failed.value = true }
}
</script>
<style scoped>
.identity-once { display: grid; gap: .75rem; }
.identity-once h2 { margin: 0; font-size: 1.0625rem; font-weight: 650; }
.identity-once p { margin: 0; line-height: 1.6; }
.identity-once-value { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem; padding: .875rem 1rem; border: 1px solid var(--starter-border); border-radius: var(--starter-control-radius); background: var(--starter-raised); }
.identity-once-value code { flex: 1 1 14rem; font-size: 1.125rem; letter-spacing: .04em; overflow-wrap: anywhere; user-select: all; }
.identity-once-value .el-button { margin: 0; }
.identity-hint { color: var(--starter-muted); font-size: .875rem; min-block-size: 1.4em; }
</style>
