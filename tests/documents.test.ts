import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, onTestFinished, test, vi } from 'vitest'
import { batchAdd, parseEntries } from '#design/paste.ts'
import { blank, icons } from '#design/project.ts'
import { hasChanges, initialDocuments } from '#documents/documentState.ts'
import { crm, polaris } from '#documents/examples.ts'
import {
  filename,
  parseProject,
  serializeProject,
  readProject,
  writeProject,
  FileConflict,
  type ProjectFileHandle,
} from '#documents/files.ts'
import { markdown } from '#documents/markdown.ts'
import { questionsFor } from '#review/questions.ts'
import schema from '#schemas/polaris.schema.json' with { type: 'json' }

test('restoring the previous workspace skips broken entries and reopens its active design', () => {
  const project = blank('Recovered')
  const legacy = JSON.stringify({ projects: [null, blank('Second'), project], active: project.id })
  const docs = initialDocuments(legacy)
  expect(docs.map((doc) => doc.key)).toEqual([3, 0, 1, 2])
  expect(docs[0].project).toEqual(project)
  expect(docs.some(hasChanges)).toBe(false)
  expect(hasChanges({ ...docs[0], project: structuredClone(project) })).toBe(false)
  expect(hasChanges({ ...docs[0], project: { ...project, name: 'Changed' } })).toBe(true)
})

test.each([null, 'invalid', '{}', '{"projects":[]}'])('examples still open with legacy data %s', (legacy) => {
  expect(initialDocuments(legacy).map((doc) => doc.label)).toEqual(['Example', 'Code walkthrough'])
})

test.each(['crm', 'polaris'])('the %s example round-trips byte for byte', async (name) => {
  const source = await readFile('examples/' + name + '.json', 'utf8')
  expect(serializeProject(parseProject(source))).toBe(source)
})

test('the schema accepts exactly the icons supported by the editor', () => {
  expect(schema.$defs.feature.properties.icon.enum).toEqual(icons)
})

test('opening JSON with a byte order mark preserves only the saved questions on export', () => {
  const p = parseProject('\uFEFF' + serializeProject(crm()))
  expect(questionsFor(p)).toHaveLength(5)
  expect(parseProject(serializeProject(p)).questions).toEqual(crm().questions)
})

test('the reader distinguishes malformed JSON from an invalid project', () => {
  expect(() => parseProject('{"features":')).toThrow(/Invalid JSON/)
  expect(() => parseProject('{"id":""}')).toThrow(/id and a name/)
})

test('the published CRM design matches the Markdown export', async () => {
  expect(markdown(crm())).toBe(await readFile('docs/crm-design.md', 'utf8'))
})

test('download names keep accented letters and replace path separators', () => {
  expect(filename({ ...crm(), name: '  Café/Équipe  42  ' })).toBe('café-équipe-42')
})

test('the Markdown export reflects unsaved notes and preserves source references', () => {
  const project = polaris()
  project.features[0].implementation = 'Use the saved position.\nApply zoom only on screen.'
  const output = markdown(project)
  expect(output).toContain('- Implementation · Use the saved position.\n  Apply zoom only on screen.')
  expect(output).toContain('- Source · `apps/web/src/map/geometry.ts#curve`')
})

test('the Markdown export shows missing details in a newly pasted design', () => {
  const project = batchAdd(blank('Shop'), parseEntries('Orders\nShipments', []).entries)
  const [orders, shipments] = project.features
  project.links.push({
    id: 'dispatch',
    from: orders.id,
    to: shipments.id,
    kind: 'loose',
    label: 'dispatch',
    note: '',
  })
  const output = markdown(project)
  expect(output).toContain('### Orders · General\n\nNo description yet.')
  expect(output).toContain('### Orders → Component to be decided')
  expect(output).toContain('- Data · To be decided\n- Interface · To be decided')
  expect(output).toContain('- Loose → Shipments · dispatch')
})

test('the Markdown export keeps a multiline decision and its context together', () => {
  const project = crm()
  project.suggestions = false
  project.questions = [
    {
      id: 'terms',
      owner: 'quote',
      text: 'When to invoice?',
      reason: 'Delayed shipments.\nSplit deliveries.',
      answer: 'Invoice on delivery.\nAllow partial invoices.',
    },
  ]
  const output = markdown(project)
  expect(output).toContain('## Open design questions\n\nNone.\n\n## Design decisions')
  expect(output).toContain(
    [
      '**Quotes** · When to invoice?',
      '  - Context · Delayed shipments.',
      '    Split deliveries.',
      '  - Invoice on delivery.',
      '    Allow partial invoices.',
    ].join('\n'),
  )
})

test('saving identifies the feature with a blank source reference', () => {
  const p = crm()
  p.features[0].sources = ['']
  expect(() => serializeProject(p)).toThrow(/contact.+sources/)
})

test('saving identifies the question that refers to an unrelated link', () => {
  const p = crm()
  p.questions[0].link = 'people-task'
  expect(() => serializeProject(p)).toThrow(/accept.+link/)
})

test('saving identifies the link and its missing endpoint', () => {
  const p = crm()
  p.links[0].to = 'missing'
  expect(() => serializeProject(p)).toThrow(/people-quote.+missing/)
})

// Chrome commits staged bytes only on close. Use real files for both reads and external edits.
async function openFile(duringWrite?: (path: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'polaris-files-'))
  onTestFinished(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'map.json')
  await writeFile(path, serializeProject(crm()))
  const abort = vi.fn<() => Promise<void>>().mockResolvedValue(undefined)
  const handle: ProjectFileHandle = {
    kind: 'file',
    name: 'map.json',
    isSameEntry: async (other) => handle === other,
    async getFile() {
      return new File([await readFile(path)], 'map.json')
    },
    async createWritable() {
      let staged = ''
      return {
        async write(text: string) {
          staged = text
          await duringWrite?.(path)
        },
        close: () => writeFile(path, staged),
        abort,
      }
    },
  }
  const { project, disk } = await readProject(handle)
  return { path, disk, local: { ...project, name: 'My analysis' }, abort }
}

// Keep the byte count unchanged to catch checks that only compare file size.
const external = serializeProject({ ...crm(), name: 'CRM-external' })

test('a stale save detects an external edit before asking for write access', async () => {
  const { path, disk, local } = await openFile()
  const createWritable = vi.spyOn(disk.handle, 'createWritable')
  await writeFile(path, external)
  await expect(writeProject(disk, local)).rejects.toBeInstanceOf(FileConflict)
  expect(createWritable).not.toHaveBeenCalled()
  expect(await readFile(path, 'utf8')).toBe(external)
})

test('an edit during a save aborts the staged write and preserves the external changes', async () => {
  const { path, disk, local, abort } = await openFile((path) => writeFile(path, external))
  await expect(writeProject(disk, local)).rejects.toBeInstanceOf(FileConflict)
  expect(abort).toHaveBeenCalled()
  expect(await readFile(path, 'utf8')).toBe(external)
})

test('a successful save updates the baseline for the next save', async () => {
  const { path, disk, local } = await openFile()
  const saved = await writeProject(disk, local)
  expect(await readFile(path, 'utf8')).toBe(saved.text)
  expect((await readProject(saved.handle)).project).toEqual(local)
  await writeProject(saved, { ...local, name: 'Second revision' })
  expect((await readProject(saved.handle)).project.name).toBe('Second revision')
})

test('a failed write leaves the original intact and surfaces the error even if cleanup fails', async () => {
  const full = new Error('Disk full')
  const { path, disk, local, abort } = await openFile(async () => {
    throw full
  })
  abort.mockRejectedValueOnce(new Error('Stream closed'))
  await expect(writeProject(disk, local)).rejects.toBe(full)
  expect(abort).toHaveBeenCalled()
  expect(await readFile(path, 'utf8')).toBe(disk.text)
})
