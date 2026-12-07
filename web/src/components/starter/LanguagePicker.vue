<template>
  <label class="starter-language">{{ t('common.language') }}
    <select class="starter-native-field" :value="locale" @change="setLocale($event.target.value)">
      <option value="zh-CN" lang="zh-CN">简体中文</option>
      <option value="en-US" lang="en-US">English</option>
    </select>
  </label>
</template>
<script setup>
import { locale, setLocale, t } from '@/starter/locale'
</script>
<style scoped>
.starter-language { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
select { min-block-size: max(44px, 2.75rem); max-inline-size: 100%; border: 1px solid var(--starter-input-border); border-radius: .5rem; padding: .5rem; }
</style>
