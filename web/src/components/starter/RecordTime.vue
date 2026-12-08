<template><time class="starter-record-time" :datetime="value" :title="value">{{ formatTimestamp(value, locale) || t('common.notProvided') }}</time></template>
<script setup>
import { formatTimestamp } from '@/starter/format'
import { locale, t } from '@/starter/locale'
defineProps({ value: { type: String, default: '' } })
</script>
<style scoped>
.starter-record-time { display: block; font: inherit; line-height: 1.5; overflow-wrap: anywhere; }
</style>
