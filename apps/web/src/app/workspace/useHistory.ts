import { useWorkspace, useWorkspaceActions, useWorkspaceState } from '#app/workspace/Workspace.tsx'
import type { Project } from '#design/project.ts'

export function useHistory() {
  const { files, project, announce } = useWorkspace()
  const { record, undo, redo } = useWorkspaceActions()
  const canUndo = useWorkspaceState((s) => s.past.length > 0)
  const canRedo = useWorkspaceState((s) => s.future.length > 0)

  function commit(next: Project, message: string) {
    record(project)
    files.update(next)
    if (message) {
      announce(message)
    }
  }
  function restore(version: Project | undefined, message: string) {
    if (!version) {
      return
    }
    files.update(version)
    announce(message)
  }
  return {
    commit,
    undo: canUndo ? () => restore(undo(project), 'Change undone') : undefined,
    redo: canRedo ? () => restore(redo(project), 'Change redone') : undefined,
  }
}
