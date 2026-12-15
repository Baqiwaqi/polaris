import { createFileRoute, Outlet, useMatchRoute } from '@tanstack/react-router'
import { useWorkspace } from '#app/workspace/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useHistory } from '#app/workspace/useHistory.ts'
import { useFeaturePanel, useShowOnMap } from '#app/workspace/useSelection.ts'
import { FeatureDetails } from '#design/FeatureDetails.tsx'
import { adjacent, removeFeature } from '#design/project.ts'

export const Route = createFileRoute('/_features')({ component: FeaturesLayout })

function FeaturesLayout() {
  return (
    <>
      <Outlet />
      <FeaturePanel />
    </>
  )
}

function FeaturePanel() {
  const { project } = useWorkspace()
  const { inspected: feature, select, dismissPanel, closePanel } = useFeaturePanel()
  const editor = useEditor()
  const { commit } = useHistory()
  const showOnMap = useShowOnMap()
  const matchRoute = useMatchRoute()
  if (!feature) {
    return null
  }

  const { id, name } = feature
  function remove() {
    const count = adjacent(project, id).length
    editor.confirmDelete({
      label: name,
      text: `This will also delete its links (${count}).`,
      confirm: () => {
        commit(removeFeature(project, id), 'Feature deleted')
        select('')
      },
    })
  }
  return (
    <FeatureDetails
      key={id}
      p={project}
      f={feature}
      edit={() => editor.open({ kind: 'feature', value: feature })}
      remove={remove}
      editLink={editor.editLink}
      addLink={editor.addLink}
      close={closePanel}
      showOnMap={
        matchRoute({ to: '/list' })
          ? () => {
              showOnMap(id)
              dismissPanel()
            }
          : undefined
      }
    />
  )
}
