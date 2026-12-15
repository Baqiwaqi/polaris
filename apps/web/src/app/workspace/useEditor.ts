import { useWorkspace, useWorkspaceActions } from '#app/workspace/Workspace.tsx'
import type { Deletion, FileAction } from '#app/workspace/types.ts'
import { canLink, hasFeaturePair, uid, type Link } from '#design/project.ts'
import { freePosition } from '#map/geometry.ts'

export function useEditor() {
  const { files, project, store, announce } = useWorkspace()
  const { open, close } = useWorkspaceActions()

  function addFeature() {
    open({
      kind: 'feature',
      value: {
        id: uid(),
        name: '',
        group: '',
        purpose: '',
        icon: 'folder',
        data: '',
        ...freePosition(project.features, store.getState().center),
      },
    })
  }
  function connect(from: string, to = '') {
    open({ kind: 'link', value: { id: uid(), from, to, kind: 'direct', label: '', note: '' } })
  }
  function addLink() {
    if (!hasFeaturePair(project)) {
      return announce('Add a second feature first.')
    }
    const { selected } = store.getState()
    const source = project.features.find((feature) => feature.id === selected)
    if (source && !canLink(project, source.id)) {
      return announce('This feature is already linked to every other feature.')
    }
    connect(source?.id ?? '')
  }
  function fileAction(action: FileAction) {
    if (files.dirty) {
      open({ kind: 'discard', action })
    } else {
      void files[action]()
    }
  }

  return {
    open,
    close,
    addFeature,
    addLink,
    connect,
    fileAction,
    editLink: (value: Link) => open({ kind: 'link', value }),
    confirmDelete: (item: Deletion) => open({ kind: 'confirm', item }),
  }
}
