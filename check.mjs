import { readFile, readdir, stat } from 'node:fs/promises'
import { resolve, relative, isAbsolute, sep } from 'node:path'
import { parseProject } from './src/files.ts'
import { questionsFor } from './src/model.ts'

// Source paths are relative to the codebase, not the location of the JSON file.
const args = process.argv.slice(2)
const root = args.indexOf('--root')
const sources = root >= 0 ? args.splice(root, 2)[1] : undefined
if (root >= 0 && !sources) {
  console.error('Geef na --root de map met de broncode op.')
  process.exit(1)
}
if (!args.length) {
  args.push(
    ...(await readdir('ontwerpen'))
      .filter((name) => name.endsWith('.json'))
      .map((name) => 'ontwerpen/' + name),
  )
}
for (const path of args) {
  try {
    const p = parseProject(await readFile(path, 'utf8'))
    const open = questionsFor(p).filter((q) => !q.answer)
    if (sources) {
      for (const f of p.features) {
        for (const ref of f.sources || []) {
          const [name] = ref.split('#')
          const full = resolve(sources, name)
          const rel = relative(sources, full)
          if (
            !name ||
            isAbsolute(name) ||
            isAbsolute(rel) ||
            rel === '..' ||
            rel.startsWith('..' + sep) ||
            !(await stat(full).catch(() => null))?.isFile()
          )
            throw new Error(`Functie ${f.id} — bronbestand niet gevonden binnen de opgegeven map (${name}).`)
        }
      }
    }
    console.log(
      `${path} — ${p.features.length} functies, ${p.links.length} koppelingen, ${open.length} open vragen`,
    )
  } catch (e) {
    console.error(`${path} — ${e.message}`)
    process.exitCode = 1
  }
}
