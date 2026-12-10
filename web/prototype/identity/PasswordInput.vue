<script setup>
import { ref } from 'vue'
defineOptions({ inheritAttrs: false })
defineProps({ modelValue: { type: String, default: '' } })
defineEmits(['update:modelValue'])
const visible = ref(false)
</script>
<template>
  <span class="password-control">
    <input v-bind="$attrs" :value="modelValue" :type="visible ? 'text' : 'password'" @input="$emit('update:modelValue', $event.target.value)">
    <button type="button" class="password-toggle" :aria-label="`${visible ? '隐藏' : '显示'}${$attrs['aria-label'] || '密码'}`" :aria-pressed="visible" @click="visible = !visible">{{ visible ? '隐藏' : '显示' }}</button>
  </span>
</template>
