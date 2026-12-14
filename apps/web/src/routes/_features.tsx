import { createFileRoute, Outlet, useNavigate } from '@tanstack/react-router'
import { useWorkspace } from '#app/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useHistory } from '#app/workspace/useHistory.ts'
import { useFeaturePanel, useLayer } from '#app/workspace/useSelection.ts'
import { FeatureDetails } from '#design/FeatureDetails.tsx'
import { adjacent, between, removeFeature } from '#design/project.ts'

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
  const { project, questions, announce } = useWorkspace()
  const { inspected: feature, select, dismissPanel, closePanel } = useFeaturePanel()
  const { layer, technical, setLayer } = useLayer()
  const editor = useEditor()
  const { commit } = useHistory()
  const navigate = useNavigate()
  if (!feature) {
    return null
  }

  const { id, name } = feature
  function newLink() {
    if (project.features.length < 2) {
      return announce('Add a second feature first.')
    }
    if (!project.features.some((f) => id !== f.id && !between(project, f.id, id))) {
      return announce('This feature is already linked to every other feature.')
    }
    editor.connect(id)
  }
  function remove() {
    const count = adjacent(project, id).length
    editor.confirmDelete({
      label: name,
      text: `This will also delete its links (${count}), questions and decisions.`,
      confirm: () => {
        commit(removeFeature(project, id), 'Feature deleted')
        select('')
      },
    })
  }
  return (
    <FeatureDetails
      key={id + layer}
      p={project}
      f={feature}
      qs={questions}
      technical={technical}
      edit={() => editor.open({ kind: 'feature', value: feature })}
      remove={remove}
      editLink={editor.editLink}
      addLink={newLink}
      showQuestion={editor.decide}
      addQuestion={() => editor.ask(id)}
      close={closePanel}
      toggle={() => setLayer(technical ? 'function' : 'tech')}
      showAll={() => {
        dismissPanel()
        void navigate({ to: '/questions' })
      }}
    />
  )
}
