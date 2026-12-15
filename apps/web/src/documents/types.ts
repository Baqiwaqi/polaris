import type { Project } from '#design/project.ts'
import type { DiskFile } from '#documents/files.ts'
import type { StorageSettings } from '#documents/storage.ts'
import type { useDocuments } from '#documents/useDocuments.ts'

type PickerOptions = {
  types: Array<{ description: string; accept: Record<string, Array<string>> }>
  suggestedName?: string
  startIn?: FileSystemDirectoryHandle
}

export type FilePickers = {
  showOpenFilePicker?: (options: PickerOptions) => Promise<Array<FileSystemFileHandle>>
  showSaveFilePicker?: (options: PickerOptions) => Promise<FileSystemFileHandle>
  showDirectoryPicker?: (options: {
    mode: 'readwrite'
    startIn?: FileSystemDirectoryHandle
  }) => Promise<FileSystemDirectoryHandle>
}

export type DocumentState = {
  key: number
  project: Project
  saved?: Project
  disk?: DiskFile
  autoSavePause?: { message?: string; settings: StorageSettings }
  label: string
}

export type Documents = ReturnType<typeof useDocuments>
