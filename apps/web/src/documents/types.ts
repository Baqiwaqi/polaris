import type { Project } from '#design/project.ts'
import type { DiskFile } from '#documents/files.ts'
import type { useDocuments } from '#documents/useDocuments.ts'

type PickerOptions = {
  types: { description: string; accept: Record<string, string[]> }[]
  suggestedName?: string
}

export type FilePickers = {
  showOpenFilePicker?: (options: PickerOptions) => Promise<FileSystemFileHandle[]>
  showSaveFilePicker?: (options: PickerOptions) => Promise<FileSystemFileHandle>
}

export type DocumentState = {
  key: number
  project: Project
  saved?: Project
  disk?: DiskFile
  label: string
}

export type Documents = ReturnType<typeof useDocuments>
