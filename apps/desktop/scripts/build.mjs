import { createHash } from 'node:crypto'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import manifest from '#package.json' with { type: 'json' }

const { name, version, productName } = manifest
const source = new URL(import.meta.resolve('@polaris/web/polaris.html'))
const html = await readFile(source, 'utf8')
const script = html.match(/<script type="module"[^>]*>(.*?)<\/script>/s)?.[1]
if (!script) {
  throw new Error('Expected the standalone web build to contain an inline module')
}
const hash = createHash('sha256').update(script).digest('base64')
const policy = [
  "default-src 'none'",
  `script-src 'sha256-${hash}'`,
  "style-src 'unsafe-inline'",
  'img-src data:',
  'font-src data:',
  "base-uri 'none'",
  "form-action 'none'",
].join('; ')
const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`
await writeFile('dist/polaris.html', html.replace('<head>', '<head>' + meta))
await copyFile(new URL(import.meta.resolve('@polaris/web/agents/guide.md')), 'dist/guide.md')
await copyFile(new URL(import.meta.resolve('@polaris/web/agents/polaris-design/SKILL.md')), 'dist/SKILL.md')
await writeFile(
  'dist/package.json',
  JSON.stringify({
    name,
    version,
    productName,
    type: 'module',
    main: 'main.js',
    imports: { '#storage.ts': './storage.js' },
  }),
)
