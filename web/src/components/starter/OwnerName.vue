<!-- Tenant-scoped owner display from the server: a name, a neutral placeholder, or "former member". -->
<template><span class="starter-owner" :data-former="owner?.former || undefined">{{ text }}</span></template>
<script setup>
import { computed } from 'vue'
import { t } from '@/starter/locale'
const props = defineProps({ owner: { type: Object, default: null } })
const text = computed(() => !props.owner ? t('common.notProvided') : props.owner.former ? t('owner.former') : props.owner.name || t('owner.unnamed'))
</script>
<style scoped>
.starter-owner { display: block; }
.starter-owner[data-former] { color: var(--starter-muted); }
</style>
