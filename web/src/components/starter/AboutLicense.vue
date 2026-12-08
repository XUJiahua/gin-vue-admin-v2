<template>
  <div class="starter-about-entry">
    <IconAction :icon="InfoFilled" :label="t('about.title')" @click="show" />
    <dialog ref="dialog" class="starter-about" :aria-labelledby="heading" @close="opened = false">
      <header class="starter-about-heading"><h1 :id="heading">{{ t('about.title') }}</h1><IconAction v-if="opened" :icon="Close" :label="t('about.close')" autofocus @click="dialog.close()" /></header>
      <div class="starter-about-content" role="region" :aria-label="t('about.region')" tabindex="0">
        <h2>{{ applicationName }}</h2>
        <p v-if="applicationAbout">{{ applicationAbout }}</p>
        <dl><dt>{{ t('about.version') }}</dt><dd>{{ packageInfo.version }}</dd><dt>{{ t('about.build') }}</dt><dd>{{ buildId || t('about.development') }}</dd></dl>
        <nav v-if="applicationLinks.length" :aria-label="t('about.resources')" class="starter-resource-links">
          <a v-for="link in applicationLinks" :key="link.href" :href="link.href" rel="noreferrer">{{ link.label }}</a>
        </nav>
      </div>
      <footer><button type="button" class="starter-button" @click="dialog.close()">{{ t('common.close') }}</button></footer>
    </dialog>
  </div>
</template>
<script setup>
import { t } from '@/starter/locale'
import { nextTick, ref, useId } from 'vue'
import { Close, InfoFilled } from '@element-plus/icons-vue'
import IconAction from './IconAction.vue'
import { applicationName, applicationAbout, applicationLinks } from '@/starter/branding'
import packageInfo from '../../../package.json'
import { useModalPause } from '@/starter/presentation'
const buildId = import.meta.env.VITE_STARTER_BUILD_ID
const dialog = ref(), opened = ref(false), heading = useId()
useModalPause(opened)
async function show() { opened.value = true; await nextTick(); dialog.value.showModal() }
</script>
<style scoped>
.starter-about-entry { display: inline-flex; }
.starter-about { box-sizing: border-box; inline-size: min(48rem, calc(100vw - 1.5rem)); max-block-size: calc(100dvh - 1.5rem); margin: auto; padding: 0; border: 1px solid var(--starter-border); border-radius: var(--starter-radius); background: var(--starter-surface); color: var(--starter-text); }
.starter-about[open] { display: flex; flex-direction: column; }
.starter-about:modal { overscroll-behavior: contain; }
.starter-about::backdrop { background: #09142699; overflow: hidden; overscroll-behavior: contain; }
.starter-about-heading, footer { display: flex; flex: none; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem; padding: .75rem 1rem; }
.starter-about-heading { border-block-end: 1px solid var(--starter-border); }
h1 { font-size: 1.25rem; line-height: 1.5; font-weight: 700; margin: 0; }
h2 { margin-block: 0 .5rem; font-size: 1.0625rem; font-weight: 650; overflow-wrap: anywhere; }
.starter-about-content { min-block-size: 0; overflow: auto; padding: 1rem; line-height: 1.6; overscroll-behavior: contain; }
p { margin-block: .75rem; }
dl { display: flex; flex-wrap: wrap; gap: .5rem 1rem; }
dd { margin: 0; min-inline-size: 0; overflow-wrap: anywhere; }
a { color: var(--starter-accent); text-decoration: underline; text-underline-offset: .2em; overflow-wrap: anywhere; }
.starter-resource-links { display: flex; flex-wrap: wrap; gap: 1rem; }
footer { justify-content: flex-end; border-block-start: 1px solid var(--starter-border); }
@media (forced-colors: active) { .starter-about { border-color: CanvasText; } .starter-about::backdrop { background: Canvas; opacity: .8; } }
</style>
