import { useEffect, useEffectEvent, useRef } from 'react'
import type { Project } from '#design/project.ts'
import { download } from '#documents/browserFiles.ts'
import { hasChanges } from '#documents/documentState.ts'
import {
  filename,
  FileConflict,
  parseProject,
  readProject,
  readText,
  writeProject,
  type DiskFile,
} from '#documents/files.ts'
import { pickProject, saveProject } from '#documents/storage.ts'
import type { DocumentState } from '#documents/types.ts'
import { useFileOperations } from '#documents/useFileOperations.ts'
import { useOpenDocuments } from '#documents/useOpenDocuments.ts'
import { useStorage } from '#documents/useStorage.ts'

const autoSaveDelayMs = 1000

export function useDocuments(onLoad: () => void, announce: (message: string) => void) {
  const { patch, ...documents } = useOpenDocuments(loaded)
  const { docs, active, activate, add } = documents
  const storage = useStorage()
  const { settings } = storage
  const { busy, blocking, issue, run, report, dismiss } = useFileOperations(active.disk)
  const input = useRef<HTMLInputElement>(null)

  function loaded() {
    dismiss()
    onLoad()
  }
  async function existing(handle: DiskFile['handle']) {
    for (const doc of docs) {
      const other = doc.disk?.handle
      if (
        handle.kind === 'desktop'
          ? other?.kind === 'desktop' && other.id === handle.id
          : other?.kind === 'file' && (await other.isSameEntry(handle))
      ) {
        return doc
      }
    }
  }
  function openFile(selected?: DiskFile['handle']) {
    return run(async () => {
      const handle = selected ?? (await pickProject(settings))
      if (!handle) {
        return input.current?.click()
      }
      const found = await existing(handle)
      if (found) {
        if (found.key !== active.key) {
          activate(found)
        }
        if (found.disk && (await readText(handle)) !== found.disk.text) {
          report(new FileConflict().message)
        } else {
          announce('This file is already open.')
        }
        return
      }
      const file = await readProject(handle)
      add(file.project, file.disk)
    })
  }
  function openCopy(file: File) {
    return run(async () => {
      add(parseProject(await file.text()), undefined, 'Copy of ' + file.name)
      announce('Opened a copy. Save downloads a new JSON file.')
    })
  }
  function reload() {
    const file = active.disk
    if (!file) {
      return
    }
    return run(async () => {
      const result = await readProject(file.handle)
      patch({ ...result, saved: result.project, autoSavePause: undefined })
      loaded()
      announce('JSON reloaded')
    })
  }
  async function persist(doc: DocumentState, mode: 'save' | 'saveAs' | 'automatic') {
    const { project } = doc
    const automatic = mode === 'automatic'
    let disk: DiskFile
    if (mode === 'saveAs' || (!doc.disk && !settings.folder)) {
      const handle = await pickProject(settings, filename(project) + (doc.disk ? '-copy' : '') + '.json')
      if (!handle) {
        download(project, 'json')
        patch({ saved: project, label: 'JSON download', autoSavePause: undefined })
        dismiss()
        announce('JSON download started. Keep the file with your code.')
        return
      }
      const found = await existing(handle)
      if (found && found.key !== doc.key) {
        throw new Error('Another project has this file open. Choose a different name.')
      }
      const file = found?.disk ?? { handle, text: await readText(handle) }
      disk = await writeProject(file, project)
    } else {
      disk = await saveProject(settings, doc, automatic)
    }
    patch({ saved: project, disk, autoSavePause: undefined }, doc.key)
    if (!automatic) {
      dismiss()
      announce('Saved to ' + disk.handle.name)
    }
  }

  function save(as = false) {
    return run(() => persist(active, as ? 'saveAs' : 'save'))
  }

  const pending =
    settings.autoSave && !storage.pending && !busy
      ? docs.find(
          (doc) =>
            doc.autoSavePause?.settings !== settings && (doc.disk || settings.folder) && hasChanges(doc),
        )
      : undefined
  const autoSave = useEffectEvent((doc: DocumentState) => {
    void run(
      () => persist(doc, 'automatic'),
      (message) => {
        patch({ autoSavePause: { message, settings } }, doc.key)
        announce('Could not save ' + doc.project.name + '.')
      },
    )
  })
  useEffect(() => {
    if (!pending) {
      return
    }
    const timer = window.setTimeout(() => autoSave(pending), autoSaveDelayMs)
    return () => window.clearTimeout(timer)
  }, [pending])

  return {
    ...documents,
    storage,
    busy: busy || storage.pending,
    blocking: blocking || storage.pending,
    issue: issue || active.autoSavePause?.message || '',
    dismiss() {
      dismiss()
      if (active.autoSavePause) {
        patch({ autoSavePause: { settings: active.autoSavePause.settings } })
      }
    },
    input,
    open: () => openFile(),
    openFile,
    openCopy,
    reload,
    save,
    download,
    update: (project: Project) => patch({ project, autoSavePause: undefined }),
  }
}
