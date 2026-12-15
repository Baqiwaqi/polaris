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
  expect(initialDocuments(legacy).map((doc) => doc.project.name)).toEqual(['CRM platform', 'Polaris'])
})

test.each(['crm', 'polaris'])('the %s example round-trips byte for byte', async (name) => {
  const source = await readFile('examples/' + name + '.json', 'utf8')
  expect(serializeProject(parseProject(source))).toBe(source)
})

test('the schema accepts exactly the icons supported by the editor', () => {
  expect(schema.$defs.feature.properties.icon.enum).toEqual(icons)
})

test('opening JSON with a byte order mark preserves the complete design', () => {
  const p = parseProject('\uFEFF' + serializeProject(crm()))
  expect(p).toEqual(crm())
})

test('the reader distinguishes malformed JSON from an invalid project', () => {
  expect(() => parseProject('{"features":')).toThrow(/Invalid JSON/)
  expect(() => parseProject('{"id":""}')).toThrow(/id and a name/)
})

test('the CRM export includes the published feature descriptions and links', async () => {
  const published = await readFile('docs/crm-design.md', 'utf8')
  expect(markdown(crm())).toBe(published.split('## Open design questions')[0].trimEnd() + '\n')
})

test('download names keep accented letters and replace path separators', () => {
  expect(filename({ ...crm(), name: '  Café/Équipe  42  ' })).toBe('café-équipe-42')
})

test('older files and recovered projects drop technical fields and keep the rest of the design', () => {
  const project = polaris()
  Object.assign(project.features[0], { color: 'blue' })
  const legacy = structuredClone(project)
  Object.assign(legacy.features[0], {
    component: 'Canvas',
    contract: 'move(id, point)',
    implementation: 'Update the camera.',
    sources: ['src/Canvas.tsx#Canvas'],
  })
  const original = JSON.stringify(legacy)
  expect(parseProject(original)).toEqual(project)
  const restored = initialDocuments(JSON.stringify({ active: legacy.id, projects: [legacy] }))[0]
  expect(restored.project).toEqual(project)
  expect(hasChanges(restored)).toBe(false)
  expect(serializeProject(legacy)).toBe(serializeProject(project))
  expect(markdown(legacy)).toBe(markdown(project))
  expect(JSON.stringify(legacy)).toBe(original)
})

test('the Markdown export groups tags and links under each feature once', () => {
  const project = batchAdd(blank('Shop'), parseEntries('Orders | | | cart, delivery\nShipments', []).entries)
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
  expect(output).toContain('### Orders · General\n\nNo description yet.\n\n- Tags · cart, delivery')
  expect(output).toContain('- Orders → Shipments · dispatch (loose)')
  expect(output.match(/^### .+$/gm)).toEqual(['### Orders · General', '### Shipments · General'])
  expect(output).not.toContain('Technical design')
})

test('a new design only needs its identity, features and links', () => {
  const project = blank('Library')
  expect(parseProject(serializeProject(project))).toEqual({
    id: project.id,
    name: 'Library',
    features: [],
    links: [],
  })
  expect(schema.required).toEqual(['id', 'name', 'features', 'links'])
})

test('legacy questions and decisions round-trip in JSON and stay out of visual design documentation', () => {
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
  expect(parseProject(serializeProject(project)).questions).toEqual(project.questions)
  expect(markdown(project)).toEqual(markdown(crm()))
  expect(markdown(project)).not.toMatch(/questions|decisions|When to invoice/i)
})

test('saving identifies the feature with invalid tags', () => {
  const p = crm()
  Object.assign(p.features[0], { data: [] })
  expect(() => serializeProject(p)).toThrow(/contact.+data/)
})

test('saving identifies the question that refers to an unrelated link', () => {
  const p = crm()
  p.questions = [{ id: 'accept', owner: 'quote', link: 'people-task', text: 'When to invoice?' }]
  expect(() => serializeProject(p)).toThrow(/accept.+link/)
})

test('saving identifies the link and its missing endpoint', () => {
  const p = crm()
  p.links[0].to = 'missing'
  expect(() => serializeProject(p)).toThrow(/people-quote.+missing/)
})

async function openFileWithStagedWrites(duringWrite?: (path: string) => Promise<void>) {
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

const external = serializeProject({ ...crm(), name: 'CRM-external' })

test('a stale save detects a same-size external edit before asking for write access', async () => {
  const { path, disk, local } = await openFileWithStagedWrites()
  expect(Buffer.byteLength(external)).toBe(Buffer.byteLength(disk.text))
  const createWritable = vi.spyOn(disk.handle, 'createWritable')
  await writeFile(path, external)
  await expect(writeProject(disk, local)).rejects.toBeInstanceOf(FileConflict)
  expect(createWritable).not.toHaveBeenCalled()
  expect(await readFile(path, 'utf8')).toBe(external)
})

test('an edit during a save aborts the staged write and preserves the external changes', async () => {
  const { path, disk, local, abort } = await openFileWithStagedWrites((path) => writeFile(path, external))
  await expect(writeProject(disk, local)).rejects.toBeInstanceOf(FileConflict)
  expect(abort).toHaveBeenCalled()
  expect(await readFile(path, 'utf8')).toBe(external)
})

test('a successful save updates the baseline for the next save', async () => {
  const { path, disk, local } = await openFileWithStagedWrites()
  const saved = await writeProject(disk, local)
  expect(await readFile(path, 'utf8')).toBe(saved.text)
  expect((await readProject(saved.handle)).project).toEqual(local)
  await writeProject(saved, { ...local, name: 'Second revision' })
  expect((await readProject(saved.handle)).project.name).toBe('Second revision')
})

test('a failed write leaves the original intact and surfaces the error even if cleanup fails', async () => {
  const full = new Error('Disk full')
  const { path, disk, local, abort } = await openFileWithStagedWrites(async () => {
    throw full
  })
  abort.mockRejectedValueOnce(new Error('Stream closed'))
  await expect(writeProject(disk, local)).rejects.toBe(full)
  expect(abort).toHaveBeenCalled()
  expect(await readFile(path, 'utf8')).toBe(disk.text)
})
