import type { ReactNode } from 'react'
import type { StoreApi } from 'zustand/vanilla'
import type { Feature, Link, Point, Project, Question } from '#design/project.ts'
import type { Documents } from '#documents/types.ts'
import type { Layer, MapFocus } from '#map/types.ts'
import type { Deletion } from '#shared/controls.tsx'

export type Announce = (message: string) => void
export type FileAction = 'reload' | 'close'
export type Dialog =
  | { kind: 'feature'; value: Feature }
  | { kind: 'link'; value: Link }
  | { kind: 'decision'; value: Question }
  | { kind: 'ask'; owner: string; question?: Question }
  | { kind: 'confirm'; item: Deletion }
  | { kind: 'discard'; action: FileAction }
  | { kind: 'search' | 'new' | 'rename' | 'help' | 'batch' }

export type WorkspaceState = {
  selected: string
  layer: Layer
  focus: MapFocus | null
  center: Point
  compact: boolean
  details: boolean
  dialog?: Dialog
  past: Array<Project>
  future: Array<Project>
  actions: {
    select: (id: string) => void
    focusFeature: (id: string) => void
    setLayer: (layer: Layer) => void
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
  questions: Array<Question>
  openQuestions: Array<Question>
  store: StoreApi<WorkspaceState>
}
