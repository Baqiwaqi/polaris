import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crm } from '../src/crm.ts'
import { icons, markdown, questionsFor, validateProject, recordDecision } from '../src/model.ts'
import { parseProject, serializeProject, readProject, writeProject, FileConflict } from '../src/files.ts'
import schema from '../functiekaart.schema.json' with { type: 'json' }

test('examples round-trip in the same readable format, without storing generated questions', async () => {
  for (const name of ['crm', 'functiekaart']) {
    const source = await readFile('ontwerpen/' + name + '.json', 'utf8')
    assert.equal(serializeProject(parseProject(source)), source)
  }
  assert.deepEqual(schema.$defs.feature.properties.icon.enum, icons)
  assert.equal(parseProject(serializeProject(crm())).questions.length, 4)
  assert.throws(() => parseProject('{"features":'), /Ongeldige JSON/)
})

test('turning off control questions retains manual questions and prior decisions', () => {
  const p = crm()
  const pending = questionsFor(p).at(-1)!
  const resolved = recordDecision(p, pending, 'Dezelfde bron houden.', 'keep')
  const manual = { ...resolved, suggestions: false }
  assert.equal(questionsFor(manual).length, 5)
  assert.equal(questionsFor(manual).at(-1)?.answer, 'Dezelfde bron houden.')
  assert.equal(questionsFor({ ...p, suggestions: false }).length, 4)
})

test('validation points to the specific broken reference before saving', () => {
  const p = crm()
  assert.throws(() => validateProject({ ...p, id: '' }), /id/)
  p.features[0].sources = ['']
  assert.throws(() => serializeProject(p), /contact.+sources/)
  p.features[0].sources = ['src/contacten.ts#ophalen']
  assert.match(markdown(p), /src\/contacten.ts#ophalen/)
  p.questions[0].link = 'people-task'
  assert.throws(() => serializeProject(p), /accept.+koppeling/)
  p.links[0].to = 'missing'
  assert.throws(() => serializeProject(p), /people-quote.+missing/)
})

// Disk-backed adapter with the staged-write semantics of FileSystemWritableFileStream.
test('stale or concurrent writes never replace an intervening external edit', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'functiekaart-files-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const path = join(dir, 'kaart.json')
  const source = serializeProject(crm())
  await writeFile(path, source)
  const external = source.replace('CRM-platform', 'CRM-external')
  let concurrent = false
  let aborted = false
  const handle = {
    async getFile() {
      return { text: () => readFile(path, 'utf8') }
    },
    async createWritable() {
      let staged = ''
      return {
        async write(text: string) {
          staged = text
          if (concurrent) await writeFile(path, external)
        },
        async close() {
          await writeFile(path, staged)
        },
        async abort() {
          aborted = true
        },
      }
    },
  } as unknown as FileSystemFileHandle
  const start = await readProject(handle)
  const local = { ...start.project, name: 'Eigen analyse' }
  await writeFile(path, external)
  await assert.rejects(writeProject(start.disk, local), FileConflict)
  assert.equal(await readFile(path, 'utf8'), external)
  await writeFile(path, source)
  concurrent = true
  await assert.rejects(writeProject(start.disk, local), FileConflict)
  assert.ok(aborted)
  assert.equal(await readFile(path, 'utf8'), external)
  concurrent = false
  const latest = await readProject(handle)
  const saved = await writeProject(latest.disk, local)
  assert.equal(await readFile(path, 'utf8'), saved.text)
  assert.equal((await readProject(handle)).project.name, local.name)
})
