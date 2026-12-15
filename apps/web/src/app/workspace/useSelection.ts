import { useMatchRoute, useNavigate } from '@tanstack/react-router'
import { useWorkspace, useWorkspaceActions, useWorkspaceState } from '#app/workspace/Workspace.tsx'

export function useSelection() {
  const selected = useWorkspaceState((s) => s.selected)
  const { select } = useWorkspaceActions()
  return { selected, select }
}

export function useFeaturePanel() {
  const { project } = useWorkspace()
  const { selected, select } = useSelection()
  const details = useWorkspaceState((s) => s.details)
  const { dismissPanel, closePanel } = useWorkspaceActions()
  return {
    select,
    dismissPanel,
    closePanel,
    inspected: details ? project.features.find((f) => f.id === selected) : undefined,
  }
}

export function useShowOnMap() {
  const matchRoute = useMatchRoute()
  const navigate = useNavigate()
  const { focusFeature } = useWorkspaceActions()

  return (id: string) => {
    if (!matchRoute({ to: '/map' })) {
      void navigate({ to: '/map' })
    }
    focusFeature(id)
  }
}
