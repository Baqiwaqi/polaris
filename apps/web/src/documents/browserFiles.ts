import type { Project } from '#design/project.ts'
import { filename, serializeProject } from '#documents/files.ts'
import { markdown } from '#documents/markdown.ts'
import type { FilePickers } from '#documents/types.ts'

const types = [{ description: 'Polaris', accept: { 'application/json': ['.json'] } }]

// Some embedded previews expose the picker methods but block all calls.
function filePickers(): FilePickers {
  return window.self === window.top ? (window as Window & FilePickers) : {}
}

export function directoryPicker() {
  return filePickers().showDirectoryPicker
}

export function pickFileToOpen(startIn?: FileSystemDirectoryHandle) {
  return filePickers().showOpenFilePicker?.({ types, startIn })
}

export function pickFileToSave(suggestedName: string, startIn?: FileSystemDirectoryHandle) {
  return filePickers().showSaveFilePicker?.({ types, suggestedName, startIn })
}

export function download(p: Project, format: 'md' | 'json') {
  const type = format === 'json' ? 'application/json' : 'text/markdown'
  const text = format === 'json' ? serializeProject(p) : markdown(p)
  downloadFile(p, format, `data:${type};charset=utf-8,${encodeURIComponent(text)}`)
}

export function downloadFile(p: Project, format: 'md' | 'json' | 'png', url: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename(p) + '.' + format
  a.click()
}
