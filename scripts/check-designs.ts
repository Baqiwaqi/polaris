import { readFile, readdir, realpath, stat } from 'node:fs/promises'
import { resolve, relative, isAbsolute, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import type { Project } from '#design/project.ts'
import { parseProject } from '#documents/files.ts'
import { questionsFor } from '#review/questions.ts'

const usage = 'Usage: pnpm check:designs [design.json ...] [--root source-directory]'

async function examples() {
  const dir = fileURLToPath(new URL('../examples/', import.meta.url))
  return (await readdir(dir))
    .filter((name) => name !== 'package.json' && name.endsWith('.json'))
    .map((name) => relative(process.cwd(), resolve(dir, name)))
}

function inside(root: string, file: string) {
  const path = relative(root, file)
  return !isAbsolute(path) && path !== '..' && !path.startsWith('..' + sep)
}

// A source reference is relative to the codebase. The optional symbol is for human readers.
async function checkSources(project: Project, root: string) {
  for (const feature of project.features) {
    for (const ref of feature.sources ?? []) {
      const [name] = ref.split('#')
      const file = resolve(root, name)
      const target = !isAbsolute(name) && inside(root, file) && (await realpath(file).catch(() => null))
      if (!target || !inside(root, target) || !(await stat(target)).isFile()) {
        throw new Error(
          `Feature ${feature.id} — source file missing or outside the specified directory (${name}).`,
        )
      }
    }
  }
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
  const paths = positionals.length ? positionals : await examples()
  for (const path of paths) {
    try {
      const project = parseProject(await readFile(path, 'utf8'))
      if (root) {
        await checkSources(project, root)
      }
      const open = questionsFor(project).filter((q) => !q.answer)
      process.stdout.write(
        `${path} — ${project.features.length} features, ${project.links.length} links, ${open.length} open questions\n`,
      )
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
