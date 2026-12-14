// @vitest-environment happy-dom
import { act, createElement, createRef, useImperativeHandle } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, onTestFinished, test, vi } from 'vitest'
import { blank } from '#design/project.ts'
import { serializeProject, type ProjectFileHandle } from '#documents/files.ts'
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
  vi.useFakeTimers()
  const view = documents()
  const select = vi.spyOn(view.files.input.current!, 'click').mockImplementation(() => {})
  const downloads: Array<string> = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    downloads.push(this.download)
  })
  const revoke = vi.spyOn(URL, 'revokeObjectURL')
  await act(async () => view.files.open())
  expect(select).toHaveBeenCalledOnce()
  const copy = new File([serializeProject(blank('Example'))], 'example.json')
  await act(async () => view.files.openCopy(copy))
  expect(view.files.active.label).toBe('Copy of example.json')
  const opened = view.files.active
  await act(async () => view.files.reload())
  expect(view.files.active).toBe(opened)
  await act(async () => view.files.save())
  expect(view.files.active.label).toBe('JSON download')
  view.files.download(view.files.active.project, 'md')
  expect(downloads).toEqual(['example.json', 'example.md'])
  vi.advanceTimersByTime(2000)
  expect(revoke).toHaveBeenCalledTimes(2)
})
