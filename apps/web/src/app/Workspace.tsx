import { createContext, useContext, useMemo } from 'react'
import { useStore } from 'zustand'
import type { Workspace, WorkspaceProps, WorkspaceState } from '#app/workspace/types.ts'
import { useWorkspaceStore } from '#app/workspace/useWorkspaceStore.ts'
import { questionsFor } from '#review/questions.ts'

const WorkspaceContext = createContext<Workspace | null>(null)

export function WorkspaceProvider({ files, announce, children }: WorkspaceProps) {
  const project = files.active.project
  const store = useWorkspaceStore(project)
  const questions = useMemo(() => questionsFor(project), [project])
  const openQuestions = useMemo(() => questions.filter((q) => !q.answer), [questions])

  return (
    <WorkspaceContext value={{ files, announce, store, project, questions, openQuestions }}>
      {children}
    </WorkspaceContext>
  )
}

export function useWorkspace() {
  const workspace = useContext(WorkspaceContext)
  if (!workspace) {
    throw new Error('Project views must render inside WorkspaceProvider.')
  }
  return workspace
}

export function useWorkspaceState<T>(select: (state: WorkspaceState) => T) {
  return useStore(useWorkspace().store, select)
}

export function useWorkspaceActions() {
  return useWorkspaceState((s) => s.actions)
}
