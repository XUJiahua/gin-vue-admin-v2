const languages = ['zh-CN', 'en-US']
const fail = message => { throw new Error('Invalid application branding: ' + message) }
function fields(value, keys, name) {
  if (!value || Object.getPrototypeOf(value) !== Object.prototype || Object.keys(value).sort().join() !== [...keys].sort().join()) fail(name + ' fields')
}
function text(value, name, limit, empty = false) {
  if (typeof value !== 'string' || (!empty && !value.trim()) || value.trim() !== value || [...value].length > limit || [...value].some(character => character.codePointAt(0) < 32 || character.codePointAt(0) === 127)) fail(name + ' text')
}
function localized(value, name, limit, empty = false) {
  fields(value, languages, name)
  for (const language of languages) text(value[language], name + '.' + language, limit, empty)
}
export function applicationAsset(value, name, empty = false) {
  if (empty && value === '') return
  if (typeof value !== 'string' || value.length > 200 || !/^\/[a-zA-Z0-9][a-zA-Z0-9_./-]*\.(?:svg|png|jpe?g|webp|avif|ico)$/u.test(value) || value.includes('//') || value.split('/').some(segment => segment === '.' || segment === '..')) fail(name + ' local static asset')
}
export function validateApplication(value) {
  const keys = ['format', 'name', 'subtitle', 'logo', 'favicon', 'about', 'links']
  fields(value, value.navigation === undefined ? keys : [...keys, 'navigation'], 'application')
  // Optional navigation settings; the open-page tabs bar is off unless enabled here.
  if (value.navigation !== undefined) {
    fields(value.navigation, ['openPageTabs'], 'navigation')
    if (typeof value.navigation.openPageTabs !== 'boolean') fail('navigation.openPageTabs')
  }
  if (value.format !== 'starter-application/v1') fail('format')
  localized(value.name, 'name', 120)
  localized(value.subtitle, 'subtitle', 240, true)
  localized(value.about, 'about', 1000, true)
  fields(value.logo, ['light', 'dark'], 'logo')
  for (const theme of ['light', 'dark']) applicationAsset(value.logo[theme], 'logo.' + theme, true)
  applicationAsset(value.favicon, 'favicon', true)
  if (!Array.isArray(value.links) || value.links.length > 6) fail('links')
  const hrefs = new Set()
  for (const link of value.links) {
    fields(link, ['label', 'href'], 'link')
    localized(link.label, 'link.label', 80)
    text(link.href, 'link.href', 500)
    if (/[\s\\<>"']/u.test(link.href) || link.href.startsWith('//')) fail('link URL')
    if (!link.href.startsWith('/')) {
      let url
      try { url = new URL(link.href) } catch { fail('link URL') }
      if (url.protocol !== 'https:' || url.username || url.password) fail('link HTTPS URL')
    }
    if (hrefs.has(link.href)) fail('duplicate link')
    hrefs.add(link.href)
  }
  return value
}
