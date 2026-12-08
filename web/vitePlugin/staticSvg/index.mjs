import { readdir, readFile } from 'node:fs/promises'
import { join, basename, extname } from 'node:path'

// Only compile the project's explicit, local SVG sources. No browser script or licensing hook.
export function svgSymbol(source, id) {
  if (!/^[a-zA-Z][\w-]*$/u.test(id)) throw Error('Invalid SVG symbol name')
  const clean = source.replace(/<\?xml[^>]*\?>/gu, '').replace(/<!--[\s\S]*?-->/gu, '').trim()
  const match = /^<svg\b([^>]*)>([\s\S]*)<\/svg>$/u.exec(clean)
  if (!match || /<(?:script|foreignObject|iframe|image)\b|\bon[a-z]+\s*=|(?:href|src)\s*=\s*["'](?!#)/iu.test(clean)) throw Error('Unsupported active or external SVG content: ' + id)
  const viewBox = /\bviewBox\s*=\s*["']([\d.\s,+-]+)["']/u.exec(match[1])
  if (!viewBox) throw Error('SVG viewBox required: ' + id)
  const innerIds = [...match[2].matchAll(/\bid\s*=\s*["']([\w.-]+)["']/gu)].map(match => match[1])
  let body = match[2]
  for (const original of innerIds) {
    const escaped = original.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
    body = body.replace(new RegExp(`(\\bid\\s*=\\s*["'])${escaped}(["'])`, 'gu'), `$1${id}--${original}$2`)
      .replace(new RegExp(`#${escaped}(?=["')\\s])`, 'gu'), `#${id}--${original}`)
  }
  return `<symbol id="${id}" viewBox="${viewBox[1]}">${body}</symbol>`
}
export async function svgSprite(directory) {
  const files = []
  async function visit(path) {
    for (const entry of (await readdir(path, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      if (entry.isSymbolicLink()) throw Error('SVG source symlink refused')
      if (entry.isDirectory()) await visit(join(path, entry.name))
      else if (entry.isFile() && extname(entry.name) === '.svg') files.push(join(path, entry.name))
    }
  }
  await visit(directory)
  const ids = new Set(), symbols = []
  for (const file of files) {
    const id = basename(file, '.svg')
    if (ids.has(id)) throw Error('Duplicate SVG symbol: ' + id)
    ids.add(id); symbols.push(svgSymbol(await readFile(file, 'utf8'), id))
  }
  return symbols.join('')
}
export function localSvgSprite() {
  let root
  return {
    name: 'vite-plugin-local-svg-sprite',
    configResolved(config) { root = config.root },
    async transformIndexHtml() {
      return [{ tag: 'svg', attrs: { id: 'application-svg-symbols', xmlns: 'http://www.w3.org/2000/svg', 'xmlns:xlink': 'http://www.w3.org/1999/xlink', 'aria-hidden': 'true', focusable: 'false', width: '0', height: '0', style: 'position:absolute;overflow:hidden' }, children: await svgSprite(join(root, 'src/assets/icons')), injectTo: 'body-prepend' }]
    }
  }
}
