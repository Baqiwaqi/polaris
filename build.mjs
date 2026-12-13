import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'

const app = await build({
  entryPoints: ['src/App.tsx'],
  write: false,
  bundle: true,
  minify: true,
  legalComments: 'inline',
  target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"' },
})
const css = await build({
  entryPoints: ['src/style.css'],
  bundle: true,
  minify: true,
  write: false,
  loader: { '.woff2': 'dataurl' },
})
const license = await readFile('LICENSE', 'utf8')
const licenses = await Promise.all(
  ['@fontsource-variable/dm-sans', 'lucide-react', 'react', 'react-dom', 'scheduler'].map(
    async (dep) => dep + '\n' + (await readFile('node_modules/' + dep + '/LICENSE', 'utf8')),
  ),
)
const html = `<!doctype html>
<html lang="nl" data-type="software">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover">
<meta name="theme-color" content="#ffffff">
<meta name="page-type" content="software"><meta name="site-kind" content="software">
<title>Functiekaart · Functioneel ontwerp</title>
<meta name="description" content="Breng functies en afhankelijkheden in kaart, beantwoord ontwerpvragen en werk je technisch ontwerp uit.">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%232d60eb'/%3E%3Cpath fill='none' stroke='white' stroke-width='4' d='M9 10V23L23 9V22'/%3E%3C/svg%3E">
<style>${css.outputFiles[0].text}</style>
</head>
<body><div id="root"></div><script>${app.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>
<!--\n${license}\n${licenses.join('\n\n')}\n-->
</body></html>`
await writeFile('index.html', html)
