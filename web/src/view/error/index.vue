<template>
  <StarterViewport><main class="starter-application application-not-found">
    <ApplicationBrand />
    <h1>{{ t('shell.notFound') }}</h1>
    <p>{{ t('shell.checkAddress') }}</p>
    <router-link class="starter-button" to="/starter">{{ t('shell.return') }}</router-link>
  </main></StarterViewport>
</template>
<script setup>
import ApplicationBrand from '@/components/starter/ApplicationBrand.vue'
import StarterViewport from '@/components/starter/StarterViewport.vue'
import { t } from '@/starter/locale'
</script>
<style scoped>
.application-not-found { min-block-size: 100%; box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1rem; padding: 1.5rem; overflow-wrap: anywhere; text-align: center; }
h1, p { margin: 0; }
</style>
