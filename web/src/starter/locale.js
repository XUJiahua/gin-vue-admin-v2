import { ref, watch } from 'vue'
import { initialLocale, supportedLocales, defaultLocale, translate } from './locales/messages'
let preference = null
try { preference = localStorage.getItem('starter.locale') } catch { /* Private browsing can reject storage. */ }
export const locale = ref(initialLocale(preference, typeof navigator === 'undefined' ? [] : navigator.languages))
export const t = (key, params) => translate(locale.value, key, params)
export function setLocale(value) {
  locale.value = supportedLocales.includes(value) ? value : defaultLocale
  try { localStorage.setItem('starter.locale', locale.value) } catch { /* Switching remains usable without persistence. */ }
}
watch(locale, value => { if (typeof document !== 'undefined') document.documentElement.lang = value }, { immediate: true, flush: 'sync' })
