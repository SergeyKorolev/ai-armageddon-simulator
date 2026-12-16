import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const notices = 'THIRD_PARTY_NOTICES.md'
const mapCredit = 'Made with [Natural Earth](https://www.naturalearthdata.com/) 4.1.0 at 1:110m via world-atlas.'

// REQ: OSS-1. Vite collects installed license texts for modules in the bundle.
// Add the project license and map credit to both distributions.
function licenseNotices(single: boolean): Plugin {
  return {
    name: 'license-notices',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const project = readFileSync(new URL('./LICENSE', import.meta.url), 'utf8')
        const licenses = bundle[notices]
        if (licenses?.type !== 'asset' || typeof licenses.source !== 'string') this.error('Missing Vite license report')
        const text = `${licenses.source}\n## Map data\n\n${mapCredit}\n`
        if (!single) {
          this.emitFile({ type: 'asset', fileName: 'LICENSE', source: project })
          licenses.source = text
          return
        }

        const html = bundle['index.html']
        if (html?.type !== 'asset' || typeof html.source !== 'string') this.error('Missing standalone HTML')
        const safe = `${project}\n${text}`.replaceAll('<!--', '&lt;!--').replace(/--(!?)>/g, '--$1&gt;')
        const icon = readFileSync(new URL('./public/favicon.svg', import.meta.url), 'utf8')
        html.source = html.source.replace(/href="(?:\.\/|\/)?favicon\.svg"/, `href="data:image/svg+xml,${encodeURIComponent(icon)}"`)
        html.source += `\n<!--\n${safe}-->\n`
        delete bundle[notices]
      },
    },
  }
}

// `npm run build` makes a normal static site in dist/.
// `npm run build:single` inlines everything into one HTML file (used for the preview artifact).
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    publicDir: single ? false : 'public',
    plugins: [react(), licenseNotices(single), single && viteSingleFile()],
    build: { outDir: single ? 'dist-single' : 'dist', license: { fileName: notices } },
  }
})
