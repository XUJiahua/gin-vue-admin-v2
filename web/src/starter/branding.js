import { computed } from 'vue'
import declaration from '../../application.json'
import { locale } from './locale'

// Ordinary build-time application source, not an API, preference or runtime manifest.
export const application = declaration
export const openPageTabs = application.navigation?.openPageTabs === true
export const applicationName = computed(() => application.name[locale.value])
export const applicationSubtitle = computed(() => application.subtitle[locale.value])
export const applicationAbout = computed(() => application.about[locale.value])
export const applicationLinks = computed(() => application.links.map(link => ({ href: link.href, label: link.label[locale.value] })))
export const applicationTitle = page => page ? `${page} · ${applicationName.value}` : applicationName.value
