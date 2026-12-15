import { useWorkspace, useWorkspaceActions } from '#app/Workspace.tsx'
import type { FileAction } from '#app/workspace/types.ts'
import { between, hasFeaturePair, uid, type Link, type Question } from '#design/project.ts'
import { freePosition } from '#map/geometry.ts'
import type { Deletion } from '#shared/controls.tsx'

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
        component: '',
        data: '',
        contract: '',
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
    if (source && !project.features.some((f) => source.id !== f.id && !between(project, f.id, source.id))) {
      return announce('This feature is already linked to every other feature.')
    }
    connect(source?.id ?? '')
  }
  function ask(owner = '') {
    if (project.features.length) {
      open({ kind: 'ask', owner })
    } else {
      announce('Add a feature first.')
    }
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
    ask,
    fileAction,
    editLink: (value: Link) => open({ kind: 'link', value }),
    decide: (value: Question) => open({ kind: 'decision', value }),
    confirmDelete: (item: Deletion) => open({ kind: 'confirm', item }),
  }
}
