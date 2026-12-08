import { readApplication } from '../../scripts/validate-application-branding.mjs'
import { resolve } from 'node:path'

export const escapeHTML = value => value.replace(/[&<>"']/gu, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character])
export function applicationHead() {
  let root
  return {
    name: 'vite-plugin-application-head',
    configResolved(config) { root = config.root },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, context) {
        if (resolve(context.filename) !== resolve(root, 'index.html')) return html
        const application = await readApplication(root)
        const values = { __APPLICATION_NAME__: application.name['zh-CN'], __APPLICATION_FAVICON__: application.favicon || '/application-mark.svg', __APPLICATION_SUBTITLE__: application.subtitle['zh-CN'] }
        for (const token of Object.keys(values)) {
          if (!html.includes(token)) throw Error('Missing application HTML token: ' + token)
        }
        return html.replace(/__APPLICATION_(?:NAME|FAVICON|SUBTITLE)__/gu, token => escapeHTML(values[token]))
      }
    }
  }
}
