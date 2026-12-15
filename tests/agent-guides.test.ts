import { afterEach, expect, test, vi } from 'vitest'
import { get } from 'idb-keyval'
import { parseProject } from '#documents/files.ts'
import { loadStorage, prepareFolder } from '#documents/storage.ts'
import { compact, normal, projectPoint } from '#map/viewport.ts'

vi.mock('idb-keyval', () => ({ get: vi.fn() }))

afterEach(() => vi.unstubAllGlobals())

async function folder() {
  const files = new Map<string, string>()
  const write = vi.fn()
  const abort = vi.fn(async () => {})
  function directory(path: string) {
    return {
      async getDirectoryHandle(name: string) {
        return directory(path + name + '/')
      },
      async removeEntry(name: string) {
        files.delete(path + name)
      },
      async getFileHandle(name: string, options?: { create: boolean }) {
        const key = path + name
        if (!files.has(key)) {
          if (!options?.create) {
            throw new DOMException('Missing', 'NotFoundError')
          }
          files.set(key, '')
        }
        return {
          async getFile() {
            return new File([files.get(key)!], name)
          },
          async createWritable() {
            let staged = ''
            return {
              async write(text: string) {
                write(key)
                staged = text
              },
              async close() {
                files.set(key, staged)
              },
              abort,
            }
          },
        }
      },
    }
  }
  vi.stubGlobal('window', {})
  const root = directory('')
  vi.mocked(get).mockResolvedValueOnce({ folder: 'Designs', directory: root, autoSave: false })
  const settings = await loadStorage()
  return { files, write, abort, root, prepare: () => prepareFolder(settings) }
}

const skill = '.agents/skills/polaris-design/SKILL.md'

test('both guides point to one editable skill and only missing files are created', async () => {
  const { files, write, prepare } = await folder()
  await prepare()
  expect(files.size).toBe(3)
  expect(files.get('AGENTS.md')).toContain(skill)
  expect(files.get('CLAUDE.md')).toEqual(files.get('AGENTS.md'))
  files.set('AGENTS.md', '')
  files.set(skill, 'My own skill')
  files.delete('CLAUDE.md')
  write.mockClear()
  await prepare()
  expect(write).toHaveBeenCalledExactlyOnceWith('CLAUDE.md')
  expect(files.get('AGENTS.md')).toBe('')
  expect(files.get(skill)).toBe('My own skill')
})

test('the example in the installed skill opens in Polaris without overlapping features', async () => {
  const { files, prepare } = await folder()
  await prepare()
  const sample = files.get(skill)!.split('```json')[1].split('```')[0]
  const project = parseProject(sample)
  expect(project.features.length).toBeGreaterThan(1)
  expect(project.links.length).toBeGreaterThan(0)
  for (const layout of [normal, compact]) {
    const positions = project.features.map((feature) => projectPoint(feature, layout))
    for (const [index, a] of positions.entries()) {
      for (const b of positions.slice(index + 1)) {
        expect(Math.abs(a.x - b.x) >= layout.w || Math.abs(a.y - b.y) >= layout.h).toBe(true)
      }
    }
  }
})

test('a concurrent edit wins and permission errors never cause a replacement', async () => {
  const { root, prepare, files, abort, write } = await folder()
  const handle = root.getFileHandle
  vi.spyOn(root, 'getFileHandle').mockImplementation(async (name, options) => {
    if (name === 'CLAUDE.md') {
      throw new DOMException('Permission denied', 'NotAllowedError')
    }
    if (options?.create) {
      files.set(name, 'Concurrent edit')
    }
    return handle(name, options)
  })
  await expect(prepare()).rejects.toMatchObject({ name: 'NotAllowedError' })
  expect(abort).toHaveBeenCalledOnce()
  expect(files.get('AGENTS.md')).toBe('Concurrent edit')
  expect(write).toHaveBeenCalledExactlyOnceWith(skill)
})

test('a concurrent edit during the write is preserved', async () => {
  const { prepare, files, write, abort } = await folder()
  write.mockImplementationOnce(() => {
    files.set(skill, 'New guidance')
  })
  await prepare()
  expect(abort).toHaveBeenCalledOnce()
  expect(files.get(skill)).toBe('New guidance')
})

test('a failed guide write aborts the staged changes', async () => {
  const { prepare, files, abort, write } = await folder()
  abort.mockRejectedValueOnce(new Error('Already closed'))
  write.mockImplementationOnce(() => {
    throw new Error('Disk full')
  })
  await expect(prepare()).rejects.toThrow('Disk full')
  expect(abort).toHaveBeenCalledOnce()
  expect(files.has(skill)).toBe(false)
  await prepare()
  expect(files.get(skill)).toBeTruthy()
})
