<template><div class="identity-password"><input :id="id" class="starter-native-field" :value="modelValue" :type="shown ? 'text' : 'password'" :autocomplete="autocomplete" :required="required" :aria-label="label" :minlength="minlength" maxlength="4096" @input="$emit('update:modelValue', $event.target.value)"><button type="button" class="el-button" :aria-pressed="shown" :aria-label="`${shown ? '隐藏' : '显示'}${label}`" @click="shown = !shown">{{ shown ? '隐藏' : '显示' }}</button></div></template>
<script setup>
import { ref, useId } from 'vue'
defineProps({ modelValue: { type: String, default: '' }, label: { type: String, default: '密码' }, required: Boolean, minlength: { type: Number, default: 12 }, autocomplete: { type: String, default: 'new-password' } })
defineEmits(['update:modelValue'])
const shown = ref(false), id = useId()
</script>
<style scoped>.identity-password { display: flex; align-items: center; gap: .5rem; min-inline-size: 0; inline-size: 100%; }.identity-password input { flex: 1; min-inline-size: 0; inline-size: 100%; }</style>
