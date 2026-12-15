import { readFile, readdir, realpath, stat } from 'node:fs/promises'
import { resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { parseProject } from '#documents/files.ts'

const usage = 'Usage: pnpm check:designs [design.json ...] [--root directory]'

async function examples(root = fileURLToPath(new URL('../', import.meta.url))) {
  const dir = resolve(root, 'examples')
  return (await readdir(dir))
    .filter((name) => name !== 'package.json' && name.endsWith('.json'))
    .map((name) => relative(process.cwd(), resolve(dir, name)))
}

async function main() {
  const { values, positionals } = parseArgs({
    options: { root: { type: 'string' }, help: { type: 'boolean', short: 'h' } },
    allowPositionals: true,
  })
  if (values.help) {
    process.stdout.write(usage + '\n')
    return
  }
  const root = values.root === undefined ? undefined : await realpath(values.root)
  if (root && !(await stat(root)).isDirectory()) {
    throw new Error('Expected a directory after --root.')
  }
  const paths = positionals.length ? positionals : await examples(root)
  for (const path of paths) {
    try {
      const project = parseProject(await readFile(path, 'utf8'))
      process.stdout.write(`${path} — ${project.features.length} features, ${project.links.length} links\n`)
    } catch (error) {
      process.stderr.write(`${path} — ${error instanceof Error ? error.message : String(error)}\n`)
      process.exitCode = 1
    }
  }
}

try {
  await main()
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n${usage}\n`)
  process.exitCode = 1
}
