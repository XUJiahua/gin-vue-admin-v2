import { readApplication } from '../../scripts/validate-application-branding.mjs'

export const escapeHTML = value => value.replace(/[&<>"']/gu, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
export function applicationHead() {
  let root
  return {
    name: 'vite-plugin-application-head',
    configResolved(config) { root = config.root },
    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const application = await readApplication(root)
        const values = { __APPLICATION_NAME__: application.name['zh-CN'], __APPLICATION_FAVICON__: application.favicon || '/application-mark.svg', __APPLICATION_SUBTITLE__: application.subtitle['zh-CN'] }
        for (const [token, value] of Object.entries(values)) {
          if (!html.includes(token)) throw Error('Missing application HTML token: ' + token)
          html = html.replaceAll(token, escapeHTML(value))
        }
        return html
      }
    }
  }
}
