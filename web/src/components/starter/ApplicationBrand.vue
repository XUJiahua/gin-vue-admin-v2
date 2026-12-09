<template>
  <span class="application-identity"><Logo decorative /><span class="application-name">{{ applicationName }}</span></span>
</template>
<script setup>
import Logo from '@/components/logo/index.vue'
import { applicationName } from '@/starter/branding'
</script>
<style scoped>
.application-identity { display: inline-flex; align-items: center; gap: .5rem; min-inline-size: 0; max-inline-size: 100%; }
.application-name { min-inline-size: 0; overflow-wrap: anywhere; }
</style>
