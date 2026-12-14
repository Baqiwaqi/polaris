import type { Project } from '#design/project.ts'
import { filename, serializeProject } from '#documents/files.ts'
import { markdown } from '#documents/markdown.ts'
import type { FilePickers } from '#documents/types.ts'

const types = [{ description: 'Polaris', accept: { 'application/json': ['.json'] } }]

// Some embedded previews expose the picker methods but block all calls.
function filePickers(): FilePickers {
  return window.self === window.top ? (window as Window & FilePickers) : {}
}

export function pickFileToOpen() {
  return filePickers().showOpenFilePicker?.({ types })
}

export function pickFileToSave(suggestedName: string) {
  return filePickers().showSaveFilePicker?.({ types, suggestedName })
}

export function download(p: Project, format: 'md' | 'json') {
  const json = format === 'json'
  const blob = new Blob([json ? serializeProject(p) : markdown(p)], {
    type: json ? 'application/json' : 'text/markdown;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename(p) + '.' + format
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
