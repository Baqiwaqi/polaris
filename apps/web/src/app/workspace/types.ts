import type { ReactNode } from 'react'
import type { StoreApi } from 'zustand/vanilla'
import type { Feature, Link, Point, Project } from '#design/project.ts'
import type { Documents } from '#documents/types.ts'
import type { MapFocusRequest } from '#map/types.ts'

export type Announce = (message: string) => void
export type FileAction = 'reload' | 'close'
export type Deletion = { label: string; text: string; confirm: () => void }
export type Dialog =
  | { kind: 'feature'; value: Feature }
  | { kind: 'link'; value: Link }
  | { kind: 'confirm'; item: Deletion }
  | { kind: 'discard'; action: FileAction }
  | { kind: 'search' | 'new' | 'rename' | 'help' | 'batch' | 'settings' }

export type WorkspaceState = {
  selected: string
  focus: MapFocusRequest | null
  center: Point
  compact: boolean
  details: boolean
  dialog?: Dialog
  past: Array<Project>
  future: Array<Project>
  actions: {
    select: (id: string) => void
    focusFeature: (id: string) => void
    setCenter: (center: Point) => void
    setCompact: (compact: boolean) => void
    dismissPanel: () => void
    closePanel: () => void
    open: (dialog: Dialog) => void
    close: () => void
    record: (current: Project) => void
    undo: (current: Project) => Project | undefined
    redo: (current: Project) => Project | undefined
  }
}

export type WorkspaceProps = {
  files: Documents
  announce: Announce
  children: ReactNode
}

export type Workspace = {
  files: Documents
  announce: Announce
  project: Project
  store: StoreApi<WorkspaceState>
}
