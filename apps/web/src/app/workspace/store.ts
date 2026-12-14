import { createStore } from 'zustand/vanilla'
import type { WorkspaceState } from '#app/workspace/types.ts'
import type { Project } from '#design/project.ts'

const historyLimit = 60

export function createWorkspaceStore(project: Project, compact: boolean) {
  return createStore<WorkspaceState>()((set, get) => ({
    selected: project.features.find((f) => f.id === 'quote')?.id ?? project.features[0]?.id ?? '',
    layer: 'function',
    focus: null,
    center: { x: 0, y: 0 },
    compact,
    details: !compact,
    past: [],
    future: [],
    actions: {
      select: (id) => set({ selected: id, details: !!id }),
      focusFeature: (id) => set({ selected: id, details: !!id, focus: { id } }),
      setLayer: (layer) => set({ layer }),
      setCenter: (center) => set({ center }),
      setCompact: (compact) => set({ compact, details: !compact }),
      dismissPanel() {
        if (get().compact) {
          set({ details: false })
        }
      },
      closePanel() {
        if (get().compact) {
          set({ details: false })
        } else {
          get().actions.select('')
        }
      },
      open: (dialog) => set({ dialog }),
      close: () => set({ dialog: undefined }),
      // The active document owns the current version. Only keep previous and undone versions here.
      record(current) {
        set(({ past }) => ({ past: [...past, current].slice(-historyLimit), future: [], dialog: undefined }))
      },
      undo(current) {
        const { past, future } = get()
        const previous = past.at(-1)
        if (!previous) {
          return
        }
        set({ past: past.slice(0, -1), future: [...future, current] })
        return previous
      },
      redo(current) {
        const { past, future } = get()
        const next = future.at(-1)
        if (!next) {
          return
        }
        set({ past: [...past, current], future: future.slice(0, -1) })
        return next
      },
    },
  }))
}
