import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const outputFileName = 'polaris.html'
const licenseFile = 'licenses.md'

export default defineConfig({
  build: { license: { fileName: licenseFile } },
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: false, addExtensions: true }),
    react(),
    tailwindcss(),
    viteSingleFile({ outputFileName }),
    {
      name: 'polaris-standalone',
      configurePreviewServer({ middlewares }) {
        middlewares.use((req, _res, next) => {
          if (req.url?.split('?')[0] === '/') {
            req.url = `/${outputFileName}`
          }
          next()
        })
      },
      // Include local shadcn/ui sources and the CSS font alongside dependency licenses.
      generateBundle: {
        order: 'post',
        handler(_, bundle) {
          const html = bundle['index.html']
          const licenses = bundle[licenseFile]
          if (html?.type !== 'asset' || licenses?.type !== 'asset') {
            this.error('Missing HTML or licenses')
          }
          const font = new URL('LICENSE', import.meta.resolve('@fontsource-variable/dm-sans/package.json'))
          const notices = [
            readFileSync(new URL('../../LICENSE', import.meta.url), 'utf8'),
            'shadcn/ui\n' + readFileSync('src/shared/ui/LICENSE', 'utf8'),
            '@fontsource-variable/dm-sans\n' + readFileSync(font, 'utf8'),
            licenses.source,
          ]
          html.source = String(html.source).replace(
            '</body>',
            () => `<!--\n${notices.join('\n\n')}\n-->\n</body>`,
          )
          delete bundle[licenseFile]
        },
      },
    },
  ],
})
