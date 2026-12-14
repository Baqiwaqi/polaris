import { useRef } from 'react'
import type { Project } from '#design/project.ts'
import { download, pickFileToOpen, pickFileToSave } from '#documents/browserFiles.ts'
import { filename, FileConflict, parseProject, readProject, writeProject } from '#documents/files.ts'
import { useFileOperations } from '#documents/useFileOperations.ts'
import { useOpenDocuments } from '#documents/useOpenDocuments.ts'

export function useDocuments(onLoad: () => void, announce: (message: string) => void) {
  const { patch, ...documents } = useOpenDocuments(loaded)
  const { docs, active, activate, add } = documents
  const { busy, issue, run, report, dismiss } = useFileOperations(active.disk)
  const input = useRef<HTMLInputElement>(null)

  function loaded() {
    dismiss()
    onLoad()
  }
  async function existing(handle: FileSystemFileHandle) {
    for (const doc of docs) {
      if (doc.disk && (await handle.isSameEntry(doc.disk.handle))) {
        return doc
      }
    }
  }
  function open() {
    return run(async () => {
      const selection = pickFileToOpen()
      if (!selection) {
        return input.current?.click()
      }
      const [handle] = await selection
      const found = await existing(handle)
      if (found) {
        if (found.key !== active.key) {
          activate(found)
        }
        if (found.disk && (await (await handle.getFile()).text()) !== found.disk.text) {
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
      patch({ ...result, saved: result.project })
      loaded()
      announce('JSON reloaded')
    })
  }
  function save(as = false) {
    return run(async () => {
      const project = active.project
      let file = active.disk
      if (as || !file) {
        const selection = pickFileToSave(filename(project) + (file ? '-copy' : '') + '.json')
        if (!selection) {
          download(project, 'json')
          patch({ saved: project, label: 'JSON download' })
          dismiss()
          announce('JSON download started. Keep the file with your code.')
          return
        }
        const handle = await selection
        const found = await existing(handle)
        if (found && found.key !== active.key) {
          throw new Error('Another project has this file open. Choose a different name.')
        }
        file = found?.disk ?? { handle, text: await (await handle.getFile()).text() }
      }
      const disk = await writeProject(file, project)
      patch({ saved: project, disk })
      dismiss()
      announce('Saved to ' + disk.handle.name)
    })
  }

  return {
    ...documents,
    busy,
    issue,
    dismiss,
    input,
    open,
    openCopy,
    reload,
    save,
    download,
    update: (project: Project) => patch({ project }),
  }
}
