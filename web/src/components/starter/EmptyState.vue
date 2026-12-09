<template><section class="starter-empty" :data-state="kind"><el-empty :description="message || t(`state.${kind}`)" /><div v-if="$slots.default" class="starter-empty-actions"><slot /></div></section></template>
<script setup>
import { t } from '@/starter/locale'
defineProps({ kind: { type: String, required: true, validator: value => ['empty', 'no-results', 'disabled', 'forbidden'].includes(value) }, message: { type: String, default: '' } })
</script>
<style scoped>
.starter-empty-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: .75rem; margin-block-end: 1rem; }
</style>
