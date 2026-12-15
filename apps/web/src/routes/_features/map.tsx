import { createFileRoute } from '@tanstack/react-router'
import { useWorkspace, useWorkspaceActions, useWorkspaceState } from '#app/Workspace.tsx'
import { useEditor } from '#app/workspace/useEditor.ts'
import { useHistory } from '#app/workspace/useHistory.ts'
import { useLayer, useSelection } from '#app/workspace/useSelection.ts'
import Canvas from '#map/Canvas.tsx'

export const Route = createFileRoute('/_features/map')({ component: MapRoute })

function MapRoute() {
  const { project, openQuestions, files } = useWorkspace()
  const { selected, select } = useSelection()
  const { technical, setLayer } = useLayer()
  const focus = useWorkspaceState((s) => s.focus)
  const { setCenter, dismissPanel } = useWorkspaceActions()
  const editor = useEditor()
  const { commit, undo, redo } = useHistory()
  return (
    <Canvas
      p={project}
      busy={files.busy}
      onLinkStart={dismissPanel}
      selected={selected}
      select={select}
      technical={technical}
      setLayer={setLayer}
      focus={focus}
      onCenter={setCenter}
      open={openQuestions}
      question={editor.decide}
      add={editor.addFeature}
      search={() => editor.open({ kind: 'search' })}
      help={() => editor.open({ kind: 'help' })}
      editLink={editor.editLink}
      connect={editor.connect}
      move={(id, point) => {
        const features = project.features.map((f) => (f.id === id ? { ...f, ...point } : f))
        commit({ ...project, features }, '')
      }}
      undo={undo}
      redo={redo}
    />
  )
}
