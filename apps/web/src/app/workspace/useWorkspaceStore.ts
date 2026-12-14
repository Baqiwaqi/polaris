import { useEffect, useState } from 'react'
import { createWorkspaceStore } from '#app/workspace/store.ts'
import type { Project } from '#design/project.ts'

export function useWorkspaceStore(project: Project) {
  const [compact] = useState(() => matchMedia('(max-width: 1030px)'))
  const [store] = useState(() => createWorkspaceStore(project, compact.matches))

  useEffect(() => {
    const { setCompact, dismissPanel } = store.getState().actions
    const resize = () => setCompact(compact.matches)
    compact.addEventListener('change', resize)
    window.addEventListener('popstate', dismissPanel)
    return () => {
      compact.removeEventListener('change', resize)
      window.removeEventListener('popstate', dismissPanel)
    }
  }, [compact, store])

  return store
}
