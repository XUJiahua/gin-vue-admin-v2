<template>
  <div class="starter-about-entry">
    <IconAction :icon="InfoFilled" label="关于与许可" @click="show" />
    <dialog ref="dialog" class="starter-about" :aria-labelledby="heading" @close="opened = false">
      <header class="starter-about-heading"><h1 :id="heading">关于与许可</h1><IconAction v-if="opened" :icon="Close" label="关闭关于与许可" autofocus @click="dialog.close()" /></header>
      <div class="starter-about-content" role="region" aria-label="许可全文，可滚动" tabindex="0">
        <BottomInfo class="starter-about-branding" />
        <p>Copyright 2019 北京翻转极光科技有限责任公司 · <a href="https://www.apache.org/licenses/LICENSE-2.0">Apache License 2.0</a></p>
        <p class="starter-about-source">以下原文来自已批准的V2设计声明；保留其来源措辞。</p>
        <p>版权所有方：flipped-aurora开源团队。剔除授权标识需购买<a href="https://plugin.gin-vue-admin.com/license">商用授权</a>。未经授权的商用使用可能导致后续索赔，索赔金额将不低于高级授权费的十倍；授权联系微信 shouzi_1994。本研究保留上游声明，不代表新的商用授权。</p>
        <h2>上游文件声明</h2>
        <p class="starter-about-source">来源：未修改的 bottomInfo.vue 文件头。以下保留其完整原文。</p>
        <pre>{{ originalNotice }}</pre>
        <nav aria-label="项目资源" class="starter-resource-links">
          <a href="https://www.gin-vue-admin.com/">项目文档</a><a href="https://support.qq.com/product/371961">客服</a><a href="https://github.com/flipped-aurora/gin-vue-admin">GitHub</a><a href="https://space.bilibili.com/322210472">视频站</a>
        </nav>
        <h2>Apache License 2.0 完整文本</h2>
        <p class="starter-about-source">来源：仓库根 LICENSE，随本应用构建打包。</p>
        <pre lang="en">{{ license }}</pre>
      </div>
      <footer><button type="button" class="starter-button" @click="dialog.close()">关闭</button></footer>
    </dialog>
  </div>
</template>
<script setup>
import { nextTick, ref, useId } from 'vue'
import { Close, InfoFilled } from '@element-plus/icons-vue'
import IconAction from './IconAction.vue'
import BottomInfo from '@/components/bottomInfo/bottomInfo.vue'
import original from '@/components/bottomInfo/bottomInfo.vue?raw'
import license from '../../../../LICENSE?raw'
import { useModalPause } from '@/starter/presentation'
const dialog = ref(), opened = ref(false), heading = useId()
const originalNotice = original.slice(original.indexOf('<!--') + 4, original.indexOf('-->')).trim()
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
h2 { margin-block: 1.5rem .5rem; font-size: 1.0625rem; font-weight: 650; }
.starter-about-content { min-block-size: 0; overflow: auto; padding: 1rem; line-height: 1.6; overscroll-behavior: contain; }
p { margin-block: .75rem; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; font-size: .875rem; }
a { color: var(--starter-accent); text-decoration: underline; text-underline-offset: .2em; overflow-wrap: anywhere; }
.starter-about-branding { color: var(--starter-muted) !important; font-size: 1rem; }
.starter-about-source { color: var(--starter-muted); font-size: .875rem; }
.starter-resource-links { display: flex; flex-wrap: wrap; gap: 1rem; }
footer { justify-content: flex-end; border-block-start: 1px solid var(--starter-border); }
@media (forced-colors: active) { .starter-about { border-color: CanvasText; } .starter-about::backdrop { background: Canvas; opacity: .8; } }
</style>
