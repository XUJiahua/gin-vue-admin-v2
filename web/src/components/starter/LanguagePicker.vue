<template>
  <label class="starter-control-label starter-language">{{ t('common.language') }}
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
.starter-language select { inline-size: 100%; }
</style>
