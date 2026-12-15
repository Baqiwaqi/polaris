// @vitest-environment happy-dom
import { act, createElement, createRef, useImperativeHandle } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'
import { blank } from '#design/project.ts'
import { prepareBrowserGuides } from '#documents/agents/browserGuides.ts'
import { serializeProject, type ProjectFileHandle } from '#documents/files.ts'
import { listProjects } from '#documents/storage.ts'
import type { Documents } from '#documents/types.ts'
import { useDocuments } from '#documents/useDocuments.ts'

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

function documents() {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const onLoad = vi.fn<() => void>()
  const announce = vi.fn<(message: string) => void>()
  const documentsRef = createRef<Documents>()
  function View() {
    const files = useDocuments(onLoad, announce)
    useImperativeHandle(documentsRef, () => files)
    return createElement('input', { ref: files.input, type: 'file' })
  }
  const root = createRoot(document.createElement('div'))
  act(() => root.render(createElement(View)))
  onTestFinished(() => {
    act(() => root.unmount())
    vi.unstubAllGlobals()
  })
  return {
    get files() {
      return documentsRef.current!
    },
    onLoad,
    announce,
  }
}

function disk(name: string) {
  const file = { text: serializeProject(blank(name)) }
  const getFile = vi.fn<() => Promise<File>>(async () => new File([file.text], name))
  const handle: ProjectFileHandle = {
    kind: 'file',
    name,
    getFile,
    isSameEntry: async (other: FileSystemHandle) => handle === other,
    async createWritable() {
      let staged = ''
      return {
        async write(text: string) {
          staged = text
        },
        async close() {
          file.text = staged
        },
        async abort() {
          staged = ''
        },
      }
    },
  }
  return { file, handle, getFile }
}

test('the bundled examples open when the browser denies access to local storage', () => {
  vi.stubGlobal('localStorage', {
    getItem() {
      throw new DOMException('Access denied', 'SecurityError')
    },
  })
  const { files } = documents()
  expect(files.docs.map((doc) => doc.project.name)).toEqual(['CRM platform', 'Polaris'])
  expect(files.dirty).toBe(false)
})

test('reopening a file activates its existing document and preserves unsaved edits', async () => {
  const { handle, file } = disk('first.json')
  vi.stubGlobal('showOpenFilePicker', async () => [handle])
  const view = documents()
  await act(async () => view.files.open())
  expect(view.files.dirty).toBe(false)
  const edited = { ...view.files.active.project, name: 'Local' }
  act(() => view.files.update(edited))
  act(() => view.files.activate(view.files.docs[0]))
  await act(async () => view.files.open())
  expect(view.files.docs).toHaveLength(3)
  expect(view.files.active.project).toBe(edited)
  expect(view.announce).toHaveBeenLastCalledWith('This file is already open.')

  file.text = serializeProject(blank('External'))
  await act(async () => view.files.open())
  expect(view.files.issue).toMatch(/outside the app/)
  expect(view.files.active.project).toBe(edited)
  await act(async () => view.files.reload())
  expect(view.files.issue).toBe('')
  expect(view.files.active.project.name).toBe('External')
  expect(view.files.dirty).toBe(false)
})

test('save updates the baseline and Save As protects files owned by another open project', async () => {
  const { handle, file } = disk('map.json')
  vi.stubGlobal('showSaveFilePicker', async () => handle)
  const view = documents()
  act(() => view.files.add(blank('New project')))
  await act(async () => view.files.save())
  expect(file.text).toBe(serializeProject(view.files.active.project))
  expect(view.files.dirty).toBe(false)
  act(() => view.files.update({ ...view.files.active.project, name: 'Saved again' }))
  await act(async () => view.files.save())
  expect(file.text).toBe(serializeProject(view.files.active.project))
  const saved = file.text
  act(() => view.files.activate(view.files.docs[0]))
  await act(async () => view.files.save(true))
  expect(view.files.issue).toMatch(/Another project/)
  expect(file.text).toBe(saved)
  act(view.files.dismiss)
  expect(view.files.issue).toBe('')
})

test('regaining focus while the file picker is open skips the background disk check', async () => {
  const { handle, getFile } = disk('first.json')
  vi.stubGlobal('showOpenFilePicker', async () => [handle])
  const view = documents()
  await act(async () => view.files.open())
  getFile.mockClear()
  vi.stubGlobal('showSaveFilePicker', async () => {
    window.dispatchEvent(new Event('focus'))
    throw new DOMException('Cancelled', 'AbortError')
  })
  await act(async () => view.files.save(true))
  expect(getFile).not.toHaveBeenCalled()
  expect(view.files.issue).toBe('')
  await act(async () => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(getFile).toHaveBeenCalledOnce()
})

test('focus checks report inaccessible files and preserve a more specific reload error', async () => {
  const { handle, file, getFile } = disk('map.json')
  vi.stubGlobal('showOpenFilePicker', async () => [handle])
  const view = documents()
  await act(async () => view.files.open())
  const original = view.files.active.project
  getFile.mockRejectedValueOnce(new Error('File removed'))
  await act(async () => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(view.files.issue).toMatch(/no longer available/)
  file.text = 'invalid'
  await act(async () => {
    window.dispatchEvent(new Event('focus'))
  })
  expect(view.files.issue).toMatch(/outside the app/)
  let finishCheck!: (result: File) => void
  getFile.mockReturnValueOnce(
    new Promise((resolve) => {
      finishCheck = resolve
    }),
  )
  window.dispatchEvent(new Event('focus'))
  await act(async () => view.files.reload())
  await act(async () => finishCheck(new File([file.text], handle.name)))
  expect(view.files.issue).toMatch(/Invalid JSON/)
  expect(view.files.active.project).toBe(original)
})

test('the picker runs only once at a time and treats cancellation separately from permission errors', async () => {
  const view = documents()
  const picker = vi
    .fn<() => Promise<Array<FileSystemFileHandle>>>()
    .mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'))
    .mockRejectedValueOnce(new DOMException('Denied', 'NotAllowedError'))
  vi.stubGlobal('showOpenFilePicker', picker)
  await act(async () => {
    await Promise.all([view.files.open(), view.files.open()])
  })
  expect(picker).toHaveBeenCalledTimes(1)
  expect(view.files.issue).toBe('')
  expect(view.files.busy).toBe(false)
  await act(async () => view.files.open())
  expect(view.files.issue).toMatch(/permissions/)
  expect(view.onLoad).not.toHaveBeenCalled()
})

test('embedded sessions use the file input even when the browser exposes a picker', async () => {
  const picker = vi.fn<() => Promise<Array<FileSystemFileHandle>>>()
  vi.stubGlobal('top', {})
  vi.stubGlobal('showOpenFilePicker', picker)
  const view = documents()
  const select = vi.spyOn(view.files.input.current!, 'click').mockImplementation(() => {})
  await act(async () => view.files.open())
  expect(picker).not.toHaveBeenCalled()
  expect(select).toHaveBeenCalledOnce()
})

test('without pickers, a selected copy can be saved as JSON or exported as Markdown', async () => {
  const view = documents()
  const select = vi.spyOn(view.files.input.current!, 'click').mockImplementation(() => {})
  const downloads = new Map<string, string>()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.set(this.download, decodeURIComponent(this.href.slice(this.href.indexOf(',') + 1)))
  })
  await act(async () => view.files.open())
  expect(select).toHaveBeenCalledOnce()
  const project = blank('Café')
  const copy = new File([serializeProject(project)], 'example.json')
  await act(async () => view.files.openCopy(copy))
  expect(view.files.active.label).toBe('Copy of example.json')
  const opened = view.files.active
  await act(async () => view.files.reload())
  expect(view.files.active).toBe(opened)
  await act(async () => view.files.save())
  expect(view.files.active.label).toBe('JSON download')
  view.files.download(view.files.active.project, 'md')
  expect(downloads.get('café.json')).toBe(serializeProject(project))
  expect(downloads.get('café.md')).toContain('# Café')
})

const preferences = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }))
vi.mock('idb-keyval', () => preferences)
vi.mock('#documents/agents/browserGuides.ts', () => ({ prepareBrowserGuides: vi.fn() }))

test('listing a saved folder waits for consent and opening a project reads the latest file', async () => {
  const first = disk('a.JSON')
  const second = disk('b.json')
  const third = disk('c.json')
  const broken = disk('broken.json')
  const unrelated = disk('notes.txt')
  first.file.text = serializeProject(blank('Planner'))
  second.file.text = serializeProject(blank('Planner'))
  third.file.text = serializeProject(blank('Agenda'))
  broken.file.text = '{}'
  const directory = {
    name: 'Designs',
    queryPermission: vi.fn(async () => 'prompt'),
    requestPermission: vi.fn(async () => 'granted'),
    values: vi.fn(() => [
      second.handle,
      broken.handle,
      unrelated.handle,
      { kind: 'directory', name: 'nested.json' },
      first.handle,
      third.handle,
    ]),
  }
  vi.stubGlobal('showDirectoryPicker', vi.fn())
  preferences.get.mockResolvedValueOnce({ folder: directory.name, directory, autoSave: false })
  const view = documents()
  await act(async () => {})
  const { settings } = view.files.storage
  expect(view.files.storage.permissionRequired).toBe(true)
  expect(prepareBrowserGuides).not.toHaveBeenCalled()
  expect(directory.requestPermission).not.toHaveBeenCalled()
  expect(directory.values).not.toHaveBeenCalled()
  await act(async () => view.files.storage.allowAccess())
  expect(view.files.storage.permissionRequired).toBe(false)
  expect(prepareBrowserGuides).toHaveBeenCalledWith(directory)
  const projects = await listProjects(settings)
  expect(directory.requestPermission).toHaveBeenCalledOnce()
  expect(unrelated.getFile).not.toHaveBeenCalled()
  expect(projects).toEqual([
    { name: 'Agenda', handle: third.handle },
    { name: 'Planner', handle: first.handle },
    { name: 'Planner', handle: second.handle },
  ])
  expect(view.onLoad).not.toHaveBeenCalled()
  first.file.text = serializeProject(blank('Updated'))
  await act(async () => view.files.openFile(first.handle))
  expect(view.files.active.project.name).toBe('Updated')
  expect(view.files.active.disk?.handle).toBe(first.handle)
  expect(view.files.dirty).toBe(false)
})

test('a project follows its name in the browser storage folder and still supports Save as', async () => {
  const occupied = disk('my-project.json')
  const original = occupied.file.text
  const target = disk('my-project-2.json')
  target.file.text = ''
  const next = disk('renamed.json')
  next.file.text = ''
  const copy = disk('copy.json')
  const directory = {
    name: 'Designs',
    requestPermission: vi.fn(async () => 'granted'),
    resolve: vi.fn(async () => [target.handle.name]),
    removeEntry: vi.fn(async () => {}),
    async getFileHandle(name: string, options?: { create: boolean }) {
      if (name === occupied.handle.name) {
        return occupied.handle
      }
      if (!options?.create) {
        throw new DOMException('Missing', 'NotFoundError')
      }
      return name === target.handle.name ? target.handle : next.handle
    },
  }
  vi.stubGlobal('showDirectoryPicker', async () => directory)
  const picker = vi.fn(async () => copy.handle)
  vi.stubGlobal('showSaveFilePicker', picker)
  const view = documents()
  await act(async () => {})
  expect(view.files.storage.settings.autoSave).toBe(false)
  await act(async () => view.files.storage.choose())
  expect(view.files.storage.settings.folder).toBe('Designs')
  await act(async () => view.files.storage.autoSave(true))
  expect(preferences.set).toHaveBeenLastCalledWith('polaris.storage', {
    autoSave: true,
    directory,
    folder: 'Designs',
  })
  await act(async () => view.files.storage.autoSave(false))
  act(() => view.files.add(blank('My Project')))
  await act(async () => view.files.save())
  expect(target.file.text).toBe(serializeProject(view.files.active.project))
  expect(occupied.file.text).toBe(original)
  expect(directory.requestPermission).toHaveBeenCalledOnce()
  expect(picker).not.toHaveBeenCalled()
  const renamed = { ...view.files.active.project, name: 'Renamed' }
  act(() => view.files.update(renamed))
  expect(directory.removeEntry).not.toHaveBeenCalled()
  await act(async () => view.files.save())
  expect(directory.removeEntry).toHaveBeenCalledWith(target.handle.name)
  expect(next.file.text).toBe(serializeProject(renamed))
  expect(view.files.active.disk?.handle).toBe(next.handle)
  await act(async () => view.files.save(true))
  expect(copy.file.text).toBe(serializeProject(renamed))
  expect(picker).toHaveBeenCalledWith(
    expect.objectContaining({ startIn: directory, suggestedName: 'renamed-copy.json' }),
  )
  await act(async () => view.files.storage.forget())
  expect(view.files.storage.settings).toEqual({ autoSave: false })
})

test.each(['available', 'taken'])(
  'removing a number from the project name when the shorter filename is %s',
  async (availability) => {
    const taken = availability === 'taken'
    const original = disk('cargo-portal-2.json')
    original.file.text = serializeProject(blank('Cargo Portal 2'))
    const shorter = disk('cargo-portal.json')
    const occupied = shorter.file.text
    const directory = {
      name: 'Designs',
      resolve: async () => [original.handle.name],
      removeEntry: vi.fn(async () => {}),
      async getFileHandle(name: string, options?: { create: boolean }) {
        expect(name).toBe(shorter.handle.name)
        if (!taken) {
          if (!options?.create) {
            throw new DOMException('Missing', 'NotFoundError')
          }
          shorter.file.text = ''
        }
        return shorter.handle
      },
    }
    vi.stubGlobal('showDirectoryPicker', async () => directory)
    vi.stubGlobal('showOpenFilePicker', async () => [original.handle])
    const view = documents()
    await act(async () => view.files.storage.choose())
    await act(async () => view.files.open())
    const renamed = { ...view.files.active.project, name: 'Cargo Portal' }
    act(() => view.files.update(renamed))
    await act(async () => view.files.save())
    await act(async () => view.files.save())
    expect(view.files.issue).toBe('')
    const target = taken ? original : shorter
    expect(view.files.active.disk?.handle).toBe(target.handle)
    expect(target.file.text).toBe(serializeProject(renamed))
    if (taken) {
      expect(shorter.file.text).toBe(occupied)
      expect(directory.removeEntry).not.toHaveBeenCalled()
    } else {
      expect(directory.removeEntry).toHaveBeenCalledExactlyOnceWith(original.handle.name)
    }
  },
)

test('saving a project outside the storage folder preserves the chosen filename', async () => {
  const opened = disk('my-file.json')
  const directory = { name: 'Designs', resolve: vi.fn(async () => null) }
  vi.stubGlobal('showDirectoryPicker', async () => directory)
  vi.stubGlobal('showOpenFilePicker', async () => [opened.handle])
  const view = documents()
  await act(async () => view.files.storage.choose())
  await act(async () => view.files.open())
  act(() => view.files.update({ ...view.files.active.project, name: 'Other project' }))
  await act(async () => view.files.save())
  expect(directory.resolve).toHaveBeenCalledWith(opened.handle)
  expect(view.files.active.disk?.handle).toBe(opened.handle)
  expect(opened.file.text).toBe(serializeProject(view.files.active.project))
})

test('an edit during a browser rename preserves the original and rolls back only the new file', async () => {
  const original = disk('before.json')
  const next = disk('after.json')
  next.file.text = ''
  const directory = {
    name: 'Designs',
    resolve: async () => [original.handle.name],
    async getFileHandle(name: string, options?: { create: boolean }) {
      if (!options?.create) {
        throw new DOMException('Missing', 'NotFoundError')
      }
      expect(name).toBe(next.handle.name)
      original.file.text = 'external edit'
      return next.handle
    },
    removeEntry: vi.fn(async () => {}),
  }
  vi.stubGlobal('showDirectoryPicker', async () => directory)
  vi.stubGlobal('showOpenFilePicker', async () => [original.handle])
  const view = documents()
  await act(async () => view.files.storage.choose())
  await act(async () => view.files.open())
  act(() => view.files.update({ ...view.files.active.project, name: 'After' }))
  await act(async () => view.files.save())
  expect(view.files.issue).toMatch(/outside the app/)
  expect(view.files.active.disk?.handle).toBe(original.handle)
  expect(view.files.dirty).toBe(true)
  expect(original.file.text).toBe('external edit')
  expect(directory.removeEntry).toHaveBeenCalledExactlyOnceWith(next.handle.name)
})

test('restored folders require permission and cancellation preserves settings', async () => {
  const directory = {
    name: 'Saved',
    queryPermission: vi.fn(async () => 'prompt'),
    requestPermission: vi.fn(async () => 'granted'),
    getFileHandle: vi.fn().mockRejectedValue(new DOMException('Unavailable', 'NotAllowedError')),
  }
  const picker = vi
    .fn()
    .mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'))
    .mockRejectedValueOnce(new Error('Unavailable'))
  vi.stubGlobal('showDirectoryPicker', picker)
  preferences.get.mockResolvedValueOnce({ folder: directory.name, directory, autoSave: true })
  vi.useFakeTimers()
  const view = documents()
  await act(async () => {})
  expect(view.files.storage.settings.folder).toBe('Saved')
  await act(async () => view.files.storage.choose())
  expect(view.files.storage.error).toBe('')
  await act(async () => view.files.storage.choose())
  expect(view.files.storage.error).toMatch(/permissions/)
  expect(view.files.storage.settings.folder).toBe('Saved')
  expect(directory.queryPermission).toHaveBeenCalledOnce()
  directory.queryPermission.mockClear()
  act(() => view.files.add(blank('New project')))
  await act(async () => vi.advanceTimersByTimeAsync(1100))
  expect(view.files.issue).toMatch(/Allow access/)
  expect(directory.requestPermission).not.toHaveBeenCalled()
  expect(directory.queryPermission).toHaveBeenCalledOnce()
  expect(view.files.dirty).toBe(true)
  act(view.files.dismiss)
  await act(async () => vi.advanceTimersByTimeAsync(2000))
  expect(view.files.issue).toBe('')
  expect(directory.queryPermission).toHaveBeenCalledOnce()
  await act(async () => view.files.save())
  expect(view.files.issue).toMatch(/permissions/)
  expect(view.files.dirty).toBe(true)
})

test('storage loading errors leave manual saving available', async () => {
  vi.stubGlobal('showDirectoryPicker', vi.fn())
  preferences.get.mockRejectedValueOnce(new Error('Storage disabled'))
  const view = documents()
  await act(async () => {})
  expect(view.files.storage.error).toMatch(/Could not load/)
  expect(view.files.busy).toBe(false)
  const { handle } = disk('manual.json')
  vi.stubGlobal('showSaveFilePicker', async () => handle)
  await act(async () => view.files.save())
  expect(view.files.active.disk?.handle).toBe(handle)
})

test('agent instruction errors leave existing projects accessible', async () => {
  const project = disk('data.json')
  const directory = { name: 'Designs', values: () => [project.handle] }
  vi.stubGlobal('showDirectoryPicker', vi.fn())
  preferences.get.mockResolvedValueOnce({ folder: directory.name, directory, autoSave: false })
  vi.mocked(prepareBrowserGuides).mockRejectedValueOnce(new Error('Read only'))
  const view = documents()
  await act(async () => {})
  expect(view.files.storage.error).toMatch(/agent instructions/)
  expect(view.files.busy).toBe(false)
  expect(view.files.storage.permissionRequired).toBe(false)
  const [saved] = await listProjects(view.files.storage.settings)
  await act(async () => view.files.openFile(saved.handle))
  expect(view.files.active.disk?.handle).toBe(project.handle)
})

test('auto-save follows edits across project switches, renames the file and stops on external changes', async () => {
  vi.useFakeTimers()
  const folder = '/designs'
  const handle = disk('con-project.json').handle
  const stored = { text: '' }
  const desktop = {
    async settings() {
      return { folder: '/original', autoSave: false }
    },
    prepareGuides: vi.fn(async () => {}),
    async list() {
      return [{ id: 'one', name: handle.name, projectName: 'CON' }]
    },
    async choose() {
      return { folder, autoSave: false }
    },
    async autoSave(enabled: boolean) {
      return { folder, autoSave: enabled }
    },
    async show() {},
    create: vi.fn(async (stem: string, text: string) => {
      stored.text = text
      return { id: 'one', name: stem + '.json' }
    }),
    async read() {
      return stored.text
    },
    pick: vi
      .fn<NonNullable<Window['polarisStorage']>['pick']>()
      .mockResolvedValue({ id: 'one', name: handle.name }),
    write: vi.fn(async (_id: string, original: string, text: string, stem?: string) => {
      if (stored.text !== original) {
        return null
      }
      stored.text = text
      return stem ? stem + '.json' : handle.name
    }),
  } satisfies NonNullable<Window['polarisStorage']>
  vi.stubGlobal('polarisStorage', desktop)
  const view = documents()
  await act(async () => {})
  expect(view.files.storage.settings.folder).toBe('/original')
  expect(desktop.prepareGuides).toHaveBeenCalledOnce()
  await act(async () => view.files.storage.choose())
  await act(async () => view.files.storage.autoSave(true))
  expect(desktop.prepareGuides).toHaveBeenCalledTimes(2)
  act(() => view.files.add(blank('CON')))
  const added = view.files.active
  await act(async () => vi.advanceTimersByTimeAsync(800))
  const edit = { ...added.project, suggestions: true }
  act(() => view.files.update(edit))
  act(() => view.files.activate(view.files.docs[0]))
  await act(async () => vi.advanceTimersByTimeAsync(500))
  expect(desktop.create).not.toHaveBeenCalled()
  await act(async () => vi.advanceTimersByTimeAsync(600))
  expect(desktop.create).toHaveBeenCalledWith('con-project', serializeProject(edit))
  expect(view.files.active.disk).toBeUndefined()
  expect(view.files.docs.at(-1)?.disk?.handle.name).toBe(handle.name)
  expect(await listProjects(view.files.storage.settings)).toMatchObject([
    { name: 'CON', handle: { name: handle.name, id: 'one' } },
  ])
  await act(async () => view.files.open())
  expect(view.files.active.key).toBe(added.key)
  expect(view.files.dirty).toBe(false)
  desktop.pick.mockResolvedValueOnce(null)
  await act(async () => view.files.save(true))
  expect(view.files.issue).toBe('')
  expect(view.files.active.disk?.handle.name).toBe(handle.name)
  act(() => view.files.update({ ...edit, name: 'Second revision' }))
  await act(async () => vi.advanceTimersByTimeAsync(1200))
  expect(stored.text).toBe(serializeProject(view.files.active.project))
  expect(view.files.active.disk?.handle.name).toBe('second-revision.json')
  expect(desktop.create).toHaveBeenCalledOnce()
  const external = blank('Edited elsewhere')
  stored.text = serializeProject(external)
  act(() => view.files.update(edit))
  await act(async () => vi.advanceTimersByTimeAsync(5000))
  expect(view.files.issue).toMatch(/outside the app/)
  expect(view.files.dirty).toBe(true)
  expect(stored.text).toBe(serializeProject(external))
  expect(desktop.write).toHaveBeenCalledTimes(2)
  await act(async () => view.files.reload())
  expect(view.files.active.project).toEqual(external)
  expect(view.files.issue).toBe('')
})
